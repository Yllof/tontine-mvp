import { useEffect, useState, useCallback } from 'react';
import { api } from '../api.js';
import { formatDate, formatPhoneTG } from '../utils/format.js';
import { haptic, HAPTIC } from '../utils/haptic.js';
import Badge from '../components/Badge.jsx';
import PullToRefresh from '../components/PullToRefresh.jsx';
import { SkeletonTable } from '../components/Skeleton.jsx';
import { useToast } from '../components/Toast.jsx';

export default function Reminders() {
  const { toast } = useToast();
  const [items, setItems]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setItems(await api.listReminders());
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  const runNow = async () => {
    setRunning(true);
    haptic(HAPTIC.confirm);
    const { processed } = await api.processReminders();
    setRunning(false);
    await load();
    haptic(HAPTIC.success);
    toast(`${processed} rappel${processed > 1 ? 's' : ''} traité${processed > 1 ? 's' : ''}.`, 'success');
  };

  const pending = items.filter(r => r.status === 'pending').length;
  const sent    = items.filter(r => r.status === 'sent').length;

  return (
    <PullToRefresh onRefresh={load}>
    <div className="space-y-4">

      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h2 className="page-title">Rappels</h2>
          <p className="text-muted text-sm">J-3, J-1 et J-jour avant chaque échéance</p>
        </div>
        <button className="btn-teal flex-shrink-0" onClick={runNow} disabled={running}
          style={{ minWidth: 44, minHeight: 44 }}>
          {running ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              Traitement…
            </span>
          ) : '▶ Traiter'}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { label: 'Total',      value: items.length },
          { label: 'En attente', value: pending, warn: pending > 0 },
          { label: 'Envoyés',    value: sent }
        ].map(({ label, value, warn }) => (
          <div key={label} className="stat-card !py-3 sm:!py-4">
            <span className="stat-label">{label}</span>
            <span className={`text-lg sm:text-xl font-extrabold fluid ${warn ? 'text-amber-600' : 'text-slate-800'}`}>
              {value}
            </span>
          </div>
        ))}
      </div>

      {/* Info banner */}
      <div className="card !p-4 flex items-start gap-3"
           style={{ background: '#EFF6FF', border: '1px solid #BFDBFE' }}>
        <div className="w-8 h-8 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0 text-blue-500 font-bold text-sm">
          ℹ
        </div>
        <p className="text-blue-700 text-xs leading-relaxed">
          Les rappels sont simulés — affichés dans la console du backend.
          En production, connectez un SMS ou un service push à{' '}
          <code className="text-blue-800 font-mono text-[11px]">reminderService.js</code>.
        </p>
      </div>

      {/* Table */}
      {loading ? (
        <SkeletonTable rows={5} />
      ) : !items.length ? (
        <div className="card text-center py-14">
          <svg className="block mb-3 mx-auto" width="48" height="48" viewBox="0 0 24 24" fill="none"
               stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
          </svg>
          <p className="font-semibold text-slate-800">Aucun rappel</p>
          <p className="text-muted text-sm mt-1">
            Les rappels sont créés automatiquement à chaque nouveau cycle.
          </p>
        </div>
      ) : (
        <div className="card !p-0 overflow-x-auto">
          <table className="tbl min-w-[500px]">
            <thead>
              <tr>
                <th>Membre</th>
                <th>Prévu pour</th>
                <th className="text-center">Délai</th>
                <th className="text-center">Statut</th>
              </tr>
            </thead>
            <tbody>
              {items.map(r => (
                <tr key={r.id}>
                  <td>
                    <p className="font-medium text-slate-800 text-sm">{r.full_name}</p>
                    <p className="text-xs text-muted">{formatPhoneTG(r.phone)}</p>
                  </td>
                  <td className="text-sm">{formatDate(r.scheduled_for)}</td>
                  <td className="text-center">
                    <span className="badge bg-slate-100 text-slate-500 border border-slate-200 text-xs">
                      {r.offset_days === 0 ? 'Jour J' : `J-${r.offset_days}`}
                    </span>
                  </td>
                  <td className="text-center"><Badge status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
    </PullToRefresh>
  );
}
