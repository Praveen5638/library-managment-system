import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'managers.json');

// Load .env if present (without external dotenv dependency)
function loadEnv() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnv();

const PORT = Number(process.env.AUTH_PORT) || 8787;
const SESSION_SECRET = process.env.AUTH_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const COOKIE_NAME = 'sd_manager_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

// Password hashing via Node's native scrypt + random salt
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = String(stored || '').split(':');
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

// Persistent manager store (server-only)
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readManagers() {
  ensureDataDir();
  if (!fs.existsSync(USERS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeManagers(list) {
  ensureDataDir();
  fs.writeFileSync(USERS_FILE, JSON.stringify(list, null, 2), 'utf8');
}

// One-time secure bootstrap from environment variables (never hardcoded in frontend)
function bootstrapInitialManager() {
  const existing = readManagers();
  if (existing.length > 0) return;
  const email = process.env.INITIAL_MANAGER_EMAIL?.trim().toLowerCase();
  const password = process.env.INITIAL_MANAGER_PASSWORD;
  if (!email || !password || password === 'REPLACE_WITH_A_UNIQUE_LOCAL_DEV_PASSWORD') return;

  writeManagers([
    {
      id: 'mgr_initial_1',
      email,
      name: 'Branch Manager',
      role: 'manager',
      disabled: false,
      mustChangePassword: true,
      passwordHash: hashPassword(password),
      sessionVersion: 1,
      createdAt: new Date().toISOString()
    }
  ]);
  console.log(`[auth] Provisioned initial manager account for ${email} (mustChangePassword=true)`);
}

bootstrapInitialManager();

// Signed HttpOnly session token (HMAC-SHA256)
function signToken(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!data.exp || Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const raw = req.headers.cookie || '';
  const out = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

// Progressive rate limiting (by IP + account)
const attempts = new Map();
function checkRateLimit(key) {
  const entry = attempts.get(key);
  if (!entry) return { blocked: false };
  if (entry.lockUntil && Date.now() < entry.lockUntil) {
    return { blocked: true, retryAfterSec: Math.ceil((entry.lockUntil - Date.now()) / 1000) };
  }
  return { blocked: false };
}

function recordFailure(key) {
  const entry = attempts.get(key) || { count: 0, lockUntil: 0 };
  entry.count += 1;
  if (entry.count >= 5) {
    const backoffSec = Math.min(300, 15 * Math.pow(2, entry.count - 5));
    entry.lockUntil = Date.now() + backoffSec * 1000;
  }
  attempts.set(key, entry);
}

function clearFailures(key) {
  attempts.delete(key);
}

function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    ...extraHeaders
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 32768) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function getAuthenticatedManager(req) {
  const cookies = parseCookies(req);
  const token = cookies[COOKIE_NAME];
  const decoded = verifyToken(token);
  if (!decoded) return null;
  const managers = readManagers();
  const user = managers.find((m) => m.id === decoded.sub);
  if (!user || user.disabled || user.sessionVersion !== decoded.sv) return null;
  if (user.role !== 'manager' && user.role !== 'admin') return null;
  return user;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const ip = req.socket.remoteAddress || 'unknown';

  if (req.method === 'GET' && url.pathname === '/api/auth/me') {
    const user = getAuthenticatedManager(req);
    if (!user) return sendJson(res, 401, { error: 'Unauthenticated' });
    return sendJson(res, 200, {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        mustChangePassword: Boolean(user.mustChangePassword)
      }
    });
  }

  if (req.method === 'POST' && url.pathname === '/api/auth/login') {
    let body;
    try {
      body = await readBody(req);
    } catch {
      return sendJson(res, 400, { error: 'Invalid request payload.' });
    }

    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const remember = Boolean(body.remember);

    if (!email || !password || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendJson(res, 400, { error: 'Please enter a valid email and password.' });
    }

    const rateKey = `${ip}:${email}`;
    const rl = checkRateLimit(rateKey);
    if (rl.blocked) {
      return sendJson(res, 429, { error: `Too many login attempts. Please try again in ${rl.retryAfterSec}s.` });
    }

    const managers = readManagers();
    const user = managers.find((m) => m.email === email);

    if (!user || !verifyPassword(password, user.passwordHash)) {
      recordFailure(rateKey);
      return sendJson(res, 401, { error: 'Email or password is incorrect.' });
    }

    if (user.disabled) {
      return sendJson(res, 403, { error: 'This manager account is currently disabled. Contact your administrator.' });
    }

    if (user.role !== 'manager' && user.role !== 'admin') {
      return sendJson(res, 403, { error: 'Access restricted to authorised library managers.' });
    }

    clearFailures(rateKey);
    const ttl = remember ? SESSION_TTL_MS * 14 : SESSION_TTL_MS;
    const token = signToken({ sub: user.id, role: user.role, sv: user.sessionVersion, exp: Date.now() + ttl });
    const maxAge = Math.floor(ttl / 1000);

    return sendJson(
      res,
      200,
      {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          mustChangePassword: Boolean(user.mustChangePassword)
        }
      },
      {
        'Set-Cookie': `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`
      }
    );
  }

  if (req.method === 'POST' && url.pathname === '/api/auth/change-password') {
    const user = getAuthenticatedManager(req);
    if (!user) return sendJson(res, 401, { error: 'Session expired. Please sign in again.' });

    let body;
    try {
      body = await readBody(req);
    } catch {
      return sendJson(res, 400, { error: 'Invalid request payload.' });
    }

    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '');

    if (!user.mustChangePassword && !verifyPassword(currentPassword, user.passwordHash)) {
      return sendJson(res, 400, { error: 'Current password is incorrect.' });
    }

    if (newPassword.length < 10 || !/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      return sendJson(res, 400, {
        error: 'New password must be at least 10 characters and include an uppercase letter and a number.'
      });
    }

    const managers = readManagers();
    const nextVersion = (user.sessionVersion || 1) + 1;
    const updated = managers.map((m) =>
      m.id === user.id
        ? { ...m, passwordHash: hashPassword(newPassword), mustChangePassword: false, sessionVersion: nextVersion }
        : m
    );
    writeManagers(updated);

    const token = signToken({ sub: user.id, role: user.role, sv: nextVersion, exp: Date.now() + SESSION_TTL_MS });
    return sendJson(
      res,
      200,
      {
        user: { id: user.id, email: user.email, name: user.name, role: user.role, mustChangePassword: false }
      },
      {
        'Set-Cookie': `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`
      }
    );
  }

  if (req.method === 'POST' && url.pathname === '/api/auth/forgot-password') {
    // SMTP is not configured in this local setup — return honest admin-managed recovery guidance
    return sendJson(res, 200, {
      smtpConfigured: false,
      message: 'Automated email delivery (SMTP) is not configured on this server. Please contact your branch administrator to issue a temporary password reset.'
    });
  }

  if (req.method === 'POST' && url.pathname === '/api/auth/logout') {
    return sendJson(
      res,
      200,
      { ok: true },
      {
        'Set-Cookie': `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
      }
    );
  }

  return sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[auth] StudyDesk Pro Auth Server listening on http://127.0.0.1:${PORT}`);
});
