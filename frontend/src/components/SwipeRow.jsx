import { useState, useRef, useCallback } from 'react';

export default function SwipeRow({ children, actions, threshold = 60 }) {
  const [open, setOpen] = useState(false);
  const startX = useRef(0);
  const moved = useRef(false);

  const handleTouchStart = useCallback((e) => {
    startX.current = e.touches[0].clientX;
    moved.current = false;
  }, []);

  const handleTouchMove = useCallback((e) => {
    const dx = startX.current - e.touches[0].clientX;
    if (dx > 10) moved.current = true;
    if (dx > threshold && !open) {
      setOpen(true);
    } else if (dx < 10 && open) {
      setOpen(false);
    }
  }, [threshold, open]);

  const handleTouchEnd = useCallback(() => {
    if (!moved.current && open) {
      setOpen(false);
    }
  }, [open]);

  return (
    <div className="swipe-container">
      <div className={`swipe-actions fluid ${open ? 'open' : ''}`}>
        {actions}
      </div>
      <div
        className={`swipe-content ${open ? 'open' : ''}`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={() => { if (open) setOpen(false); }}
      >
        {children}
      </div>
    </div>
  );
}
