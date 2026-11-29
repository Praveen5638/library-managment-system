import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { AlertTriangle, Camera, Keyboard, ScanLine } from 'lucide-react';
import { Button, Input, Modal } from './ui';
import { ScanRings } from './illustrations';

export function CameraScanner({ open, onClose, onDetect }) {
  const videoRef = useRef(null);
  const detectRef = useRef(onDetect);
  detectRef.current = onDetect;
  const foundRef = useRef(false);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const [manual, setManual] = useState('');

  useEffect(() => {
    if (!open) return undefined;
    foundRef.current = false;
    setError('');
    setReady(false);
    setManual('');
    let stream = null;
    let raf = 0;
    let cancelled = false;

    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Camera API is not available in this browser. Use the manual code box below.');
        }
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        setReady(true);

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const tick = () => {
          if (cancelled || foundRef.current) return;
          if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(img.data, img.width, img.height);
            if (code?.data) {
              foundRef.current = true;
              detectRef.current(code.data);
              return;
            }
          }
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      } catch (e) {
        const msg =
          e?.name === 'NotAllowedError' || /denied/i.test(e?.message || '')
            ? 'Camera permission was denied. Allow camera access, or type/paste the pass code below.'
            : e?.message || 'Camera is unavailable on this device.';
        setError(msg);
      }
    }

    start();
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [open]);

  const handleManual = () => {
    if (!manual.trim()) return;
    foundRef.current = true;
    detectRef.current(manual.trim());
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Scan member pass"
      subtitle="Point the camera at a StudyDesk QR pass, or paste the pass code manually."
      size="lg"
    >
      <div className="scanner">
        <div className={`scanner-stage${ready ? ' live' : ''}`}>
          <video ref={videoRef} playsInline muted className="scanner-video" />
          {!ready && !error && (
            <div className="scanner-placeholder">
              <ScanRings size={86} />
              <p>Starting camera…</p>
            </div>
          )}
          {error && (
            <div className="scanner-placeholder error">
              <AlertTriangle size={30} />
              <p>{error}</p>
            </div>
          )}
          <div className="scanner-frame" aria-hidden="true">
            <span /><span /><span /><span />
            {ready && <i className="scan-beam" />}
          </div>
        </div>

        <div className="scanner-hint-row">
          <span className="chip"><Camera size={14} /> Camera scanner</span>
          <span className="chip"><ScanLine size={14} /> USB scanners work too — they type the code here</span>
        </div>

        <div className="manual-scan">
          <Input
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleManual()}
            placeholder="e.g. SDP-1042 · STUDYDESK|MEMBER|SDP-1042|br-pry · phone"
            aria-label="Manual pass code"
          />
          <Button onClick={handleManual} icon={<Keyboard size={15} />}>Check in / out</Button>
        </div>
      </div>
    </Modal>
  );
}