import { useState, useRef, useCallback } from 'react';
import { haptic, HAPTIC } from '../utils/haptic.js';

export default function PullToRefresh({ onRefresh, children }) {
  const [state, setState] = useState('idle');
  const startY = useRef(0);
  const pullDist = useRef(0);

  const handleTouchStart = useCallback((e) => {
    if (window.scrollY > 0) return;
    startY.current = e.touches[0].clientY;
    pullDist.current = 0;
  }, []);

  const handleTouchMove = useCallback((e) => {
    if (startY.current === 0) return;
    const dist = e.touches[0].clientY - startY.current;
    if (dist > 0 && window.scrollY === 0) {
      pullDist.current = Math.min(dist * 0.5, 120);
      if (pullDist.current > 60) {
        if (state !== 'ready') setState('ready');
      } else {
        setState('pulling');
      }
    }
  }, [state]);

  const handleTouchEnd = useCallback(async () => {
    if (state === 'ready') {
      setState('refreshing');
      haptic(HAPTIC.confirm);
      try { await onRefresh(); } catch {}
      setState('idle');
    } else {
      setState('idle');
    }
    startY.current = 0;
    pullDist.current = 0;
  }, [state, onRefresh]);

  const pull = pullDist.current;

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{ overscrollBehaviorY: 'contain' }}
    >
      {(state === 'pulling' || state === 'ready') && (
        <div
          className="flex items-center justify-center text-xs text-muted transition-all duration-300"
          style={{ height: Math.max(pull * 0.6, 0), overflow: 'hidden' }}
        >
          <span className={`transition-all duration-300 ${state === 'ready' ? 'font-semibold text-teal-dark' : ''}`}>
            {state === 'ready' ? 'Relâchez pour actualiser' : 'Tirez pour actualiser'}
          </span>
        </div>
      )}
      {state === 'refreshing' && (
        <div className="flex items-center justify-center py-3">
          <span className="w-5 h-5 border-2 border-[#00B894]/30 border-t-[#00B894] rounded-full animate-spin" />
        </div>
      )}
      {children}
    </div>
  );
}
