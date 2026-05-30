import { useEffect } from 'react';

export default function Modal({ open, onClose, title, children, size = 'md' }) {
  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;

  const maxW = { sm: 400, md: 512, lg: 672 }[size];

  const close = () => {
    onClose();
  };

  return (
    /* Backdrop */
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        background: 'rgba(0,0,0,0.4)',
        overflowY: 'auto',
        display: 'flex',
        alignItems: 'flex-start',
        padding: '20px',
      }}
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      {/* Card — inline styles only for layout */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '16px',
          maxWidth: maxW,
          width: '100%',
          margin: 'auto',
          padding: '24px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '20px',
          }}
        >
          <h3 className="font-bold text-slate-800 text-base">{title}</h3>
          <button
            onClick={close}
            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 transition active:scale-90"
            style={{ background: 'rgba(0,0,0,0.06)', minWidth: 44, minHeight: 44 }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div>
          {children}
        </div>
      </div>
    </div>
  );
}
