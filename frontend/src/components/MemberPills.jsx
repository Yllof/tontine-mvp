import { haptic, HAPTIC } from '../utils/haptic.js';
import { getAvatarColor } from '../utils/format.js';

export default function MemberPills({ contributions }) {
  if (!contributions?.length) return null;

  const paid = contributions.filter(c => c.status === 'paid').length;
  const total = contributions.length;

  return (
    <div className="card !p-4 space-y-3">
      <div className="flex flex-wrap gap-2">
        {contributions.map(c => {
          const isPaid = c.status === 'paid';
          const initial = (c.full_name || '?')[0].toUpperCase();
          const color = getAvatarColor(c.full_name);
          return (
            <button
              key={c.id}
              onClick={() => haptic(HAPTIC.tap)}
              className="fluid active:scale-90"
              style={{ minWidth: 32, minHeight: 32 }}
              title={`${c.full_name} — ${isPaid ? 'Payé' : 'En attente'}`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-all duration-300 ${
                  isPaid
                    ? 'text-white shadow-sm'
                    : 'text-slate-400 border border-slate-200'
                }`}
                style={{
                  background: isPaid ? color : 'rgba(0,0,0,0.05)',
                }}
              >
                {initial}
              </div>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted">
        {paid} / {total} ont cotisé
      </p>
    </div>
  );
}
