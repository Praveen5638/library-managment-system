import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Plus, Trash2 } from 'lucide-react';
import { branchSeats, branchZones, pad2, uid } from '../lib/utils';
import { Badge, Button, Drawer, Field, Input, useToast } from './ui';

const TONES = ['emerald', 'indigo', 'amber'];

export function CapacityDrawer({ open, onClose, branch, branchMembers, onSave }) {
  const toast = useToast();
  const currentZones = useMemo(() => branchZones(branch), [branch]);
  const currentSeats = useMemo(() => branchSeats(branch), [branch]);

  const allocatedSeatIds = useMemo(
    () => new Set(branchMembers.map((m) => Number(m.seat))),
    [branchMembers]
  );

  const [total, setTotal] = useState(currentSeats.length);
  const [zones, setZones] = useState([]);
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const initZones = currentZones.map((z, idx) => {
      const zSeats = currentSeats.filter((s) => s.zoneId === z.id);
      const defaultPrefix = z.prefix || (z.id === 'silent' ? 'SZ' : z.id === 'ac' ? 'AC' : z.id === 'discussion' ? 'DZ' : `Z${idx + 1}`);
      return {
        id: z.id,
        name: z.name,
        floor: z.floor || 'Ground Floor',
        desc: z.desc || 'Study desks',
        prefix: defaultPrefix,
        tone: z.tone || TONES[idx % TONES.length],
        count: zSeats.length
      };
    });
    setTotal(currentSeats.length);
    setZones(initZones);
    setStep(1);
    setError('');
  }, [open, currentZones, currentSeats]);

  const assignedSum = useMemo(() => zones.reduce((s, z) => s + (Number(z.count) || 0), 0), [zones]);
  const remaining = total - assignedSum;
  const delta = total - currentSeats.length;

  const previewResult = useMemo(() => {
    // Preserve existing seat IDs where possible; append new IDs or safely archive unallocated ones
    let maxId = currentSeats.reduce((mx, s) => Math.max(mx, Number(s.id) || 0), 0);
    const nextSeats = [];
    const blockedRemovals = [];

    zones.forEach((z) => {
      const targetCount = Math.max(0, Number(z.count) || 0);
      const existingForZone = currentSeats.filter((s) => s.zoneId === z.id);
      const keep = [];

      if (existingForZone.length <= targetCount) {
        existingForZone.forEach((s, idx) => {
          keep.push({
            ...s,
            code: `${z.prefix || 'ST'}-${pad2(idx + 1)}`,
            zoneId: z.id,
            row: Math.floor(idx / 6),
            col: idx % 6
          });
        });
        for (let idx = existingForZone.length; idx < targetCount; idx++) {
          maxId += 1;
          keep.push({
            id: maxId,
            label: pad2(maxId),
            code: `${z.prefix || 'ST'}-${pad2(idx + 1)}`,
            zoneId: z.id,
            row: Math.floor(idx / 6),
            col: idx % 6,
            maintenance: false,
            isNew: true
          });
        }
      } else {
        // Reduce: protect allocated seats first
        const allocated = existingForZone.filter((s) => allocatedSeatIds.has(s.id));
        const unallocated = existingForZone.filter((s) => !allocatedSeatIds.has(s.id));
        if (allocated.length > targetCount) {
          blockedRemovals.push(`${z.name} has ${allocated.length} allocated seats (minimum ${allocated.length} required).`);
        }
        const combined = [...allocated, ...unallocated].slice(0, targetCount);
        combined.forEach((s, idx) => {
          keep.push({
            ...s,
            code: `${z.prefix || 'ST'}-${pad2(idx + 1)}`,
            zoneId: z.id,
            row: Math.floor(idx / 6),
            col: idx % 6
          });
        });
      }
      nextSeats.push(...keep);
    });

    // Check if any removed zone still has allocated seats
    currentZones.forEach((cz) => {
      if (!zones.some((z) => z.id === cz.id)) {
        const hadAllocated = currentSeats.some((s) => s.zoneId === cz.id && allocatedSeatIds.has(s.id));
        if (hadAllocated) {
          blockedRemovals.push(`Zone "${cz.name}" has active member allocations and cannot be removed.`);
        }
      }
    });

    const finalZones = zones.map((z) => {
      const cnt = Math.max(0, Number(z.count) || 0);
      const cols = 6;
      return {
        id: z.id,
        name: z.name.trim() || 'Study Zone',
        floor: z.floor.trim() || 'Ground Floor',
        desc: z.desc.trim() || 'Study desks',
        prefix: (z.prefix || 'ST').trim().toUpperCase().slice(0, 4),
        tone: z.tone || 'indigo',
        cols,
        rows: Math.max(1, Math.ceil(cnt / cols))
      };
    });

    return { nextSeats, finalZones, blockedRemovals };
  }, [zones, currentSeats, currentZones, allocatedSeatIds]);

  const updateZone = (idx, patch) => {
    setZones((prev) => prev.map((z, i) => (i === idx ? { ...z, ...patch } : z)));
  };

  const addZone = () => {
    const idx = zones.length + 1;
    setZones((prev) => [
      ...prev,
      {
        id: uid('zone'),
        name: `Zone ${idx}`,
        floor: 'Ground Floor',
        desc: 'Study desks',
        prefix: `Z${idx}`,
        tone: TONES[idx % TONES.length],
        count: Math.max(0, remaining)
      }
    ]);
  };

  const removeZone = (idx) => {
    const target = zones[idx];
    const hasAllocated = currentSeats.some((s) => s.zoneId === target.id && allocatedSeatIds.has(s.id));
    if (hasAllocated) {
      setError(`Cannot remove "${target.name}" — seats inside it are currently allocated.`);
      return;
    }
    setError('');
    setZones((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = () => {
    if (total < 1) {
      setError('Total seats must be at least 1.');
      return;
    }
    if (remaining !== 0) {
      setError(remaining > 0 ? `${remaining} seats still need a zone.` : `Over-allocated by ${Math.abs(remaining)} seats.`);
      return;
    }
    if (previewResult.blockedRemovals.length > 0) {
      setError(previewResult.blockedRemovals[0]);
      return;
    }

    onSave({
      zones: previewResult.finalZones,
      seats: previewResult.nextSeats.map(({ isNew, ...rest }) => rest)
    });
    toast(
      delta > 0
        ? `${delta} seat${delta === 1 ? '' : 's'} added (${total} total)`
        : delta < 0
        ? `Capacity updated to ${total} seats`
        : 'Seat inventory & zones updated'
    );
    onClose();
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Manage Seat Capacity"
      subtitle="Set total physical seats and distribute them across zones without touching existing allocations."
      footer={
        <div className="cap-footer">
          {step > 1 ? (
            <Button variant="outline" onClick={() => setStep((s) => s - 1)}>Back</Button>
          ) : (
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
          )}
          {step < 3 ? (
            <Button
              onClick={() => {
                if (step === 2 && remaining !== 0) {
                  setError(remaining > 0 ? `${remaining} seats still need a zone.` : `Over-allocated by ${Math.abs(remaining)} seats.`);
                  return;
                }
                setError('');
                setStep((s) => s + 1);
              }}
            >
              Continue
            </Button>
          ) : (
            <Button onClick={handleSave} disabled={remaining !== 0 || previewResult.blockedRemovals.length > 0}>
              {delta > 0 ? `Add ${delta} Seats (${total} Total)` : delta < 0 ? `Reduce to ${total} Seats` : `Save ${total} Seats`}
            </Button>
          )}
        </div>
      }
    >
      <div className="cap-summary-bar">
        <div><span>Current</span><strong className="mono">{currentSeats.length}</strong></div>
        <div><span>Allocated</span><strong className="mono">{allocatedSeatIds.size}</strong></div>
        <div><span>Target</span><strong className="mono">{total}</strong></div>
      </div>

      {error && (
        <div className="cap-error" role="alert">
          <AlertTriangle size={15} />
          <span>{error}</span>
        </div>
      )}

      {step === 1 && (
        <div className="cap-step">
          <Field label="Total active seats" hint="Example: enter 50 for a 50-seat reading room.">
            <div className="cap-stepper">
              <button type="button" className="cap-step-btn" onClick={() => setTotal((t) => Math.max(1, t - 1))}>−</button>
              <Input
                type="number"
                min={1}
                max={500}
                value={total}
                onChange={(e) => setTotal(Math.max(1, Math.min(500, Number(e.target.value) || 1)))}
                className="mono"
              />
              <button type="button" className="cap-step-btn" onClick={() => setTotal((t) => Math.min(500, t + 1))}>+</button>
            </div>
          </Field>

          <div className="cap-quick-chips">
            {[5, 10, 20].map((inc) => (
              <button key={inc} type="button" className="cap-chip" onClick={() => setTotal((t) => Math.min(500, t + inc))}>
                +{inc} seats
              </button>
            ))}
          </div>

          <div className="cap-preview-note">
            You are configuring <strong className="mono">{total}</strong> active seats
            {delta !== 0 && (
              <span> ({delta > 0 ? `+${delta} new` : `${Math.abs(delta)} to archive`})</span>
            )}.
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="cap-step">
          <div className="cap-sum-pill">
            <span>Zone distribution</span>
            <Badge tone={remaining === 0 ? 'green' : 'amber'}>
              {assignedSum} / {total} assigned
            </Badge>
          </div>

          <div className="cap-zone-list">
            {zones.map((z, idx) => (
              <div key={z.id} className="cap-zone-card">
                <div className="cap-zone-row">
                  <Input
                    value={z.name}
                    onChange={(e) => updateZone(idx, { name: e.target.value })}
                    placeholder="Zone name"
                    aria-label="Zone name"
                  />
                  <Input
                    value={z.prefix}
                    onChange={(e) => updateZone(idx, { prefix: e.target.value.toUpperCase().slice(0, 4) })}
                    placeholder="Prefix"
                    className="mono cap-prefix-input"
                    aria-label="Seat prefix"
                  />
                  <Input
                    type="number"
                    min={0}
                    max={500}
                    value={z.count}
                    onChange={(e) => updateZone(idx, { count: Math.max(0, Number(e.target.value) || 0) })}
                    className="mono cap-count-input"
                    aria-label="Zone seat count"
                  />
                  {zones.length > 1 && (
                    <button type="button" className="icon-btn" onClick={() => removeZone(idx)} aria-label="Remove zone">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
                <div className="cap-zone-sub">
                  Preview: <span className="mono">{z.count > 0 ? `${z.prefix}-01 … ${z.prefix}-${pad2(z.count)}` : 'Empty zone'}</span>
                </div>
              </div>
            ))}
          </div>

          <Button variant="outline" size="sm" icon={<Plus size={14} />} onClick={addZone}>
            Add another zone
          </Button>
        </div>
      )}

      {step === 3 && (
        <div className="cap-step">
          <div className="cap-preview-banner">
            <Check size={15} />
            <span>Preview — not saved yet</span>
          </div>

          <div className="cap-review-list">
            {previewResult.finalZones.map((z) => {
              const cnt = previewResult.nextSeats.filter((s) => s.zoneId === z.id).length;
              return (
                <div key={z.id} className="cap-review-row">
                  <div>
                    <strong>{z.name}</strong>
                    <span className="mono">{cnt > 0 ? `${z.prefix}-01 – ${z.prefix}-${pad2(cnt)}` : '0 seats'}</span>
                  </div>
                  <Badge tone="indigo">{cnt} seats</Badge>
                </div>
              );
            })}
          </div>

          {previewResult.blockedRemovals.length > 0 && (
            <div className="cap-error" role="alert">
              <AlertTriangle size={15} />
              <span>{previewResult.blockedRemovals[0]}</span>
            </div>
          )}
        </div>
      )}
    </Drawer>
  );
}
