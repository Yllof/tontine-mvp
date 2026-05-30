import { useState, useRef, useEffect } from 'react';
import { haptic, HAPTIC } from '../utils/haptic.js';

const MONTHS = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
const DAYS = ['Di','Lu','Ma','Me','Je','Ve','Sa'];

function sameDay(a, b) {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate();
}

function formatDisplay(s) {
  if (!s) return 'Sélectionner une date';
  const d = new Date(s + 'T12:00:00');
  if (isNaN(d)) return s;
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
}

export default function DatePicker({ value, onChange }) {
  const isTouch = useRef(
    typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  );

  const [open, setOpen] = useState(false);
  const initDate = value ? new Date(value + 'T12:00:00') : new Date();
  const [viewDate, setViewDate] = useState(initDate);
  const [selected, setSelected] = useState(value ? new Date(value + 'T12:00:00') : null);
  const sheetRef = useRef(null);
  const closeTimer = useRef(null);
  const nativeRef = useRef(null);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();

  const close = () => {
    if (sheetRef.current) {
      sheetRef.current.style.animation = 'sheet-down 0.25s cubic-bezier(0.4,0,0.2,1) both';
      closeTimer.current = setTimeout(() => setOpen(false), 220);
    } else {
      setOpen(false);
    }
  };

  const handleReset = () => {
    haptic(HAPTIC.tap);
    const now = new Date();
    setViewDate(now);
    setSelected(now);
  };

  const handleConfirm = () => {
    if (selected) {
      haptic(HAPTIC.confirm);
      const y = selected.getFullYear();
      const m = String(selected.getMonth() + 1).padStart(2, '0');
      const d = String(selected.getDate()).padStart(2, '0');
      onChange(`${y}-${m}-${d}`);
    }
    close();
  };

  const handleDayClick = (day) => {
    setSelected(new Date(year, month, day));
    haptic(HAPTIC.tap);
  };

  const days = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(i);

  /* ── Touch device: native <input type="date"> overlaid on styled button ── */
  if (isTouch.current) {
    const handleNativeChange = (e) => {
      if (e.target.value) {
        const date = new Date(e.target.value);
        const formatted = date.toLocaleDateString('fr-FR', { 
          day: '2-digit', 
          month: 'long', 
          year: 'numeric' 
        });
        onChange(e.target.value);
        haptic(HAPTIC.confirm);
      }
    };

    return (
      <div className="relative" style={{ minHeight: 44 }}>
        {/* Styled backdrop — looks like the button */}
        <div className="input fluid text-left flex items-center justify-between pointer-events-none" style={{ minHeight: 44 }}>
          <span className={value ? 'text-slate-800' : 'text-slate-400'}>
            {formatDisplay(value)}
          </span>
          <svg className="w-4 h-4 text-slate-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
          </svg>
        </div>
        {/* Native input on top — directly tappable, iOS-safe */}
        <input
          ref={nativeRef}
          type="date"
          value={value || ''}
          onChange={handleNativeChange}
          className="absolute inset-0 w-full h-full opacity-0"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, fontSize: 16 }}
        />
      </div>
    );
  }

  /* ── Desktop: custom calendar bottom sheet ── */
  return (
    <>
      <button
        type="button"
        className="input fluid text-left flex items-center justify-between"
        onClick={() => { haptic(HAPTIC.tap); setViewDate(selected || new Date()); setOpen(true); }}
        style={{ minHeight: 44 }}
      >
        <span className={value ? 'text-slate-800' : 'text-slate-400'}>
          {formatDisplay(value)}
        </span>
        <svg className="w-4 h-4 text-slate-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
        </svg>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          style={{ background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
          onClick={(e) => e.target === e.currentTarget && close()}
        >
          <div
            ref={sheetRef}
            className="w-full max-w-sm rounded-t-3xl sm:rounded-3xl animate-sheet-up sm:animate-none flex flex-col"
            style={{
              background: '#ffffff',
              border: '1px solid rgba(0,0,0,0.08)',
              boxShadow: '0 25px 60px rgba(0,0,0,0.15)',
              maxHeight: '85vh',
            }}
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-3 pb-1 sm:hidden flex-shrink-0">
              <div className="w-10 h-1 rounded-full" style={{ background: 'rgba(0,0,0,0.15)' }} />
            </div>

            {/* Month/year nav */}
            <div className="flex items-center justify-between px-6 pt-2 pb-3 flex-shrink-0">
              <button
                type="button"
                onClick={() => setViewDate(new Date(year, month - 1, 1))}
                className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 active:scale-90 fluid"
                aria-label="Mois précédent"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
                </svg>
              </button>
              <span className="font-bold text-slate-800 text-base">{MONTHS[month]} {year}</span>
              <button
                type="button"
                onClick={() => setViewDate(new Date(year, month + 1, 1))}
                className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 active:scale-90 fluid"
                aria-label="Mois suivant"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                </svg>
              </button>
            </div>

            {/* Day headers */}
            <div className="grid grid-cols-7 px-4 mb-1 flex-shrink-0">
              {DAYS.map(d => (
                <div key={d} className="text-center text-xs font-semibold text-slate-400 py-1">{d}</div>
              ))}
            </div>

            {/* Day grid (scrollable) */}
            <div className="grid grid-cols-7 px-4 gap-y-1 pb-2 overflow-y-auto flex-1 min-h-0">
              {days.map((day, i) => {
                if (day === null) return <div key={`e${i}`} />;
                const date = new Date(year, month, day);
                const isSelected = selected && sameDay(date, selected);
                const isToday = sameDay(date, today);
                return (
                  <button
                    key={`d${day}`}
                    type="button"
                    onClick={() => handleDayClick(day)}
                    className={`w-10 h-10 flex items-center justify-center text-sm fluid active:scale-90 mx-auto ${
                      isSelected
                        ? 'bg-teal-500 text-white font-bold rounded-full shadow-sm'
                        : isToday
                          ? 'border border-teal-300 rounded-full text-slate-800 font-medium'
                          : 'text-slate-600 hover:bg-slate-100 rounded-full'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            {/* Sticky footer */}
            <div
              className="flex items-center justify-between gap-3 px-6 pt-3 pb-2 pb-safe flex-shrink-0 sticky bottom-0"
              style={{ background: '#ffffff', borderTop: '1px solid rgba(0,0,0,0.07)' }}
            >
              <button
                type="button"
                onClick={handleReset}
                className="text-sm font-medium text-slate-500 hover:text-slate-700 px-4 rounded-full active:scale-95 fluid"
                style={{ minHeight: 44 }}
              >
                Aujourd'hui
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="w-12 h-12 rounded-full bg-teal-500 text-white flex items-center justify-center shadow-md active:scale-90 fluid hover:bg-teal-600"
                style={{ minWidth: 44, minHeight: 44 }}
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
