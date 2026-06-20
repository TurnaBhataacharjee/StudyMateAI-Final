import React, { useState, useCallback, useEffect, useRef } from 'react';

const isMobile = () => window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;

export default function SnipTool({ onCapture, onCancel }) {
  const [mobile]   = useState(isMobile);
  const [step,     setStep]     = useState('idle'); // idle | selecting | done
  const [dragging, setDragging] = useState(false);
  const [startPos, setStartPos] = useState(null);
  const [rect,     setRect]     = useState(null);
  const overlayRef = useRef(null);

  // ── Helpers ─────────────────────────────────────────────────────────────────
  const getXY = (e) => {
    if (e.touches?.length)        return { x: e.touches[0].clientX,        y: e.touches[0].clientY };
    if (e.changedTouches?.length) return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
    return { x: e.clientX, y: e.clientY };
  };

  const captureRect = useCallback(async (r) => {
    const canvases = Array.from(document.querySelectorAll('.react-pdf__Page__canvas'));
    if (!canvases.length) { alert('PDF canvas not found.'); onCancel(); return; }
    const dpr = window.devicePixelRatio || 1;
    const out = document.createElement('canvas');
    out.width  = Math.round(r.w * dpr);
    out.height = Math.round(r.h * dpr);
    const ctx = out.getContext('2d');
    ctx.scale(dpr, dpr);
    for (const canvas of canvases) {
      const cr = canvas.getBoundingClientRect();
      if (cr.right < r.x || cr.left > r.x + r.w) continue;
      if (cr.bottom < r.y || cr.top  > r.y + r.h) continue;
      const sx = Math.max(0, (r.x - cr.left) * dpr);
      const sy = Math.max(0, (r.y - cr.top)  * dpr);
      const sw = Math.min(canvas.width  - sx, r.w * dpr);
      const sh = Math.min(canvas.height - sy, r.h * dpr);
      const dx = Math.max(0, cr.left - r.x);
      const dy = Math.max(0, cr.top  - r.y);
      if (sw > 0 && sh > 0) ctx.drawImage(canvas, sx, sy, sw, sh, dx, dy, sw / dpr, sh / dpr);
    }
    onCapture(out.toDataURL('image/png'));
  }, [onCapture, onCancel]);

  // ── Capture the FULL visible page (mobile shortcut) ──────────────────────────
  const captureFullPage = useCallback(async () => {
    // Find the most visible PDF canvas
    const canvases = Array.from(document.querySelectorAll('.react-pdf__Page__canvas'));
    if (!canvases.length) { alert('PDF canvas not found.'); onCancel(); return; }

    // Pick the canvas with the most area visible in the viewport
    let best = null, bestArea = 0;
    for (const canvas of canvases) {
      const cr = canvas.getBoundingClientRect();
      const visW = Math.max(0, Math.min(cr.right, window.innerWidth)  - Math.max(cr.left, 0));
      const visH = Math.max(0, Math.min(cr.bottom, window.innerHeight) - Math.max(cr.top,  0));
      const area = visW * visH;
      if (area > bestArea) { bestArea = area; best = canvas; }
    }
    if (!best) { onCancel(); return; }

    const cr = best.getBoundingClientRect();
    // Clamp to viewport
    const x = Math.max(cr.left, 0);
    const y = Math.max(cr.top,  0);
    const w = Math.min(cr.right,  window.innerWidth)  - x;
    const h = Math.min(cr.bottom, window.innerHeight) - y;
    await captureRect({ x, y, w, h });
  }, [captureRect, onCancel]);

  // ── Mouse/touch drag handlers (desktop + mobile selecting mode) ─────────────
  const onStart = useCallback((e) => {
    e.preventDefault();
    const { x, y } = getXY(e);
    setDragging(true);
    setStartPos({ x, y });
    setRect(null);
  }, []);

  const onMove = useCallback((e) => {
    if (!dragging || !startPos) return;
    e.preventDefault();
    const { x, y } = getXY(e);
    setRect({ x: Math.min(x, startPos.x), y: Math.min(y, startPos.y), w: Math.abs(x - startPos.x), h: Math.abs(y - startPos.y) });
  }, [dragging, startPos]);

  const onEnd = useCallback(async () => {
    if (!dragging) return;
    setDragging(false);
    const r = rect;
    if (!r || r.w < 10 || r.h < 10) return;
    await captureRect(r);
  }, [dragging, rect, captureRect]);

  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onCancel]);

  // ════════════════════════════════════════════════════════════════════════════
  // MOBILE UI — two floating buttons, nothing blocks the PDF
  // ════════════════════════════════════════════════════════════════════════════
  if (mobile && step === 'idle') {
    return (
      <div style={{
        position: 'fixed', bottom: 90, left: 0, right: 0,
        zIndex: 10000, display: 'flex', flexDirection: 'column',
        alignItems: 'center', gap: 10, pointerEvents: 'none',
      }}>
        <div style={{ background: 'rgba(0,0,0,0.75)', color: '#fff', borderRadius: 10, padding: '6px 14px', fontSize: 12 }}>
          Scroll to the area you want, then tap a button below
        </div>
        <div style={{ display: 'flex', gap: 12, pointerEvents: 'auto' }}>
          <button onPointerDown={() => captureFullPage()} style={fabBtn('#f59e0b', '#000')}>
            📸 Capture Visible Page
          </button>
          <button onPointerDown={() => setStep('selecting')} style={fabBtn('#6366f1', '#fff')}>
            ✂️ Select Region
          </button>
          <button onPointerDown={() => onCancel()} style={fabBtn('#ef4444', '#fff')}>
            ✕
          </button>
        </div>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════════
  // MOBILE SELECTING MODE — overlay active for drag selection
  // ════════════════════════════════════════════════════════════════════════════
  if (mobile && step === 'selecting') {
    return (
      <>
        <div style={{
          position: 'fixed', bottom: 90, left: 0, right: 0,
          zIndex: 10001, display: 'flex', justifyContent: 'center',
          pointerEvents: 'none',
        }}>
          <div style={{ display: 'flex', gap: 10, pointerEvents: 'auto' }}>
            <div style={{ background: 'rgba(0,0,0,0.8)', color: '#fff', borderRadius: 10, padding: '6px 14px', fontSize: 12 }}>
              Touch and drag to select
            </div>
            <button onPointerDown={() => { setStep('idle'); setRect(null); }} style={fabBtn('#ef4444', '#fff')}>
              ✕ Cancel
            </button>
          </div>
        </div>
        <div
          ref={overlayRef}
          style={{
            position: 'fixed', inset: 0, zIndex: 10000,
            background: 'rgba(0,0,0,0.2)', cursor: 'crosshair', touchAction: 'none',
          }}
          onMouseDown={onStart} onMouseMove={onMove} onMouseUp={onEnd}
          onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd}
        >
          {rect && rect.w > 4 && rect.h > 4 && (
            <div style={{
              position: 'fixed', left: rect.x, top: rect.y, width: rect.w, height: rect.h,
              border: '2px dashed #f59e0b', background: 'rgba(245,158,11,0.15)',
              pointerEvents: 'none', boxSizing: 'border-box',
            }} />
          )}
        </div>
      </>
    );
  }

  // ════════════════════════════════════════════════════════════════════════════
  // DESKTOP UI — classic drag overlay
  // ════════════════════════════════════════════════════════════════════════════
  return (
    <>
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 10001,
        background: 'rgba(0,0,0,0.85)', color: '#fff',
        padding: '10px 16px', display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', touchAction: 'auto',
      }}>
        <span style={{ fontSize: 14 }}>Drag to select a region</span>
        <button onPointerDown={() => onCancel()} style={fabBtn('#ef4444', '#fff')}>✕ Cancel</button>
      </div>
      <div
        style={{
          position: 'fixed', top: 44, left: 0, right: 0, bottom: 0,
          zIndex: 10000, background: 'rgba(0,0,0,0.2)', cursor: 'crosshair', touchAction: 'none',
        }}
        onMouseDown={onStart} onMouseMove={onMove} onMouseUp={onEnd}
        onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd}
      >
        {rect && rect.w > 4 && rect.h > 4 && (
          <div style={{
            position: 'fixed', left: rect.x, top: rect.y, width: rect.w, height: rect.h,
            border: '2px dashed #f59e0b', background: 'rgba(245,158,11,0.15)',
            pointerEvents: 'none', boxSizing: 'border-box',
          }} />
        )}
      </div>
    </>
  );
}

function fabBtn(bg, color) {
  return {
    background: bg, color, border: 'none', borderRadius: 20,
    padding: '10px 18px', fontSize: 13, fontWeight: 700,
    cursor: 'pointer', boxShadow: '0 2px 12px rgba(0,0,0,0.4)',
    WebkitTapHighlightColor: 'transparent', userSelect: 'none', touchAction: 'auto',
  };
}
