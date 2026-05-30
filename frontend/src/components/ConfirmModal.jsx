import { useState, useRef } from 'react';
import { haptic } from '../utils/haptic.js';

export default function ConfirmModal({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirmer', danger = false }) {
  const [busy, setBusy] = useState(false);
  const sheetRef = useRef(null);

  if (!open) return null;

  const close = () => {
    if (sheetRef.current) {
      sheetRef.current.style.animation = 'sheet-down 0.25s cubic-bezier(0.4,0,0.2,1) both';
      setTimeout(onClose, 220);
    } else {
      onClose();
    }
  };

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
      close();
    }
  };

  return (
    /* Backdrop */
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        background: 'rgba(0,0,0,0.4)',
      }}
      onClick={(e) => e.target === e.currentTarget && !busy && close()}
    >
      {/* Sheet — inline styles only for layout */}
      <div
        ref={sheetRef}
        className="animate-sheet-up"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 50,
          maxHeight: '80vh',
          maxWidth: 400,
          margin: '0 auto',
          background: '#ffffff',
          borderRadius: '16px 16px 0 0',
          boxShadow: '0 -4px 30px rgba(0,0,0,0.15)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Drag handle */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 4px', flexShrink: 0 }}>
          <div style={{ width: 40, height: 4, borderRadius: 9999, background: 'rgba(0,0,0,0.15)' }} />
        </div>

        {/* Scrollable body — title + message only */}
        <div
          style={{
            flex: '1 1 auto',
            overflowY: 'auto',
            WebkitOverflowScrolling: 'touch',
            padding: '16px 24px',
            minHeight: 0,
          }}
        >
          <h3 className="font-bold text-slate-800 text-base mb-2">{title}</h3>
          <p className="text-muted text-sm leading-relaxed">{message}</p>
        </div>

        {/* Buttons — OUTSIDE scroll area, always visible */}
        <div
          style={{
            flexShrink: 0,
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 12,
            padding: 16,
            borderTop: '1px solid rgba(0,0,0,0.07)',
          }}
        >
          <button
            className="btn-ghost flex-1 sm:flex-none"
            onClick={() => { close(); haptic(10); }}
            disabled={busy}
            style={{ minWidth: 44, minHeight: 44 }}
          >
            Annuler
          </button>
          <button
            className={danger ? 'btn-danger flex-1 sm:flex-none' : 'btn-teal flex-1 sm:flex-none'}
            onClick={() => { haptic(30); handleConfirm(); }}
            disabled={busy}
            style={{ minWidth: 44, minHeight: 44 }}
          >
            {busy ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              </span>
            ) : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
