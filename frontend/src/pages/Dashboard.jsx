import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { formatXOF, formatDate } from '../utils/format.js';
import { haptic, HAPTIC } from '../utils/haptic.js';
import ProgressRing from '../components/ProgressRing.jsx';
import { SkeletonCard } from '../components/Skeleton.jsx';
import Badge from '../components/Badge.jsx';
import PullToRefresh from '../components/PullToRefresh.jsx';

export default function Dashboard() {
  const [groups, setGroups]       = useState([]);
  const [summaries, setSummaries] = useState({});
  const [loading, setLoading]     = useState(true);

  const load = useCallback(async () => {
    const gs = await api.listGroups();
    setGroups(gs);
    const sums = {};
    await Promise.all(gs.map(async g => { sums[g.id] = await api.groupSummary(g.id); }));
    setSummaries(sums);
  }, []);

  useEffect(() => {
    (async () => { await load(); setLoading(false); })();
  }, [load]);

  if (loading) return <LoadingSkeleton />;
  if (!groups.length) return (
    <PullToRefresh onRefresh={load}>
      <EmptyState />
    </PullToRefresh>
  );

  const hero  = groups.find(g => summaries[g.id]?.current_cycle) || groups[0];
  const heroS = summaries[hero.id];

  const totalMembers   = groups.reduce((s, g) => s + (g.member_count || 0), 0);
  const totalCycles    = groups.reduce((s, g) => s + (g.cycle_count || 0), 0);
  const totalCollected = Object.values(summaries).reduce((s, x) => s + (x?.collected || 0), 0);

  return (
    <PullToRefresh onRefresh={load}>
    <div className="space-y-4">

      {/* ── Hero ─────────────────────────────────────── */}
      {heroS?.current_cycle ? (
        <div className="card-teal">
          <div className="flex flex-col sm:flex-row items-start gap-4">
            <div className="flex-1 min-w-0 w-full">
              <p className="text-xs font-semibold uppercase tracking-widest text-teal-dark mb-1">
                Groupe actif
              </p>
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-800 leading-tight">{hero.name}</h1>
              <p className="text-slate-500 text-sm mt-1">
                Cycle #{heroS.current_cycle.cycle_number} · Bénéficiaire :{' '}
                <span className="text-slate-800 font-semibold">{heroS.current_cycle.recipient_name}</span>
              </p>
              <p className="text-teal-dark text-sm font-semibold mt-1">
                Échéance {formatDate(heroS.current_cycle.due_date)}
              </p>

              {/* Pot amount */}
              <div className="mt-4 p-4 rounded-2xl bg-white/60 border border-black/5">
                <p className="stat-label mb-0.5">Cagnotte attendue</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">
                  {formatXOF(heroS.expected)}
                </p>
                <div className="flex items-center gap-3 mt-2">
                  <div className="progress-track flex-1">
                    <div className="progress-fill fluid" style={{ width: `${heroS.collection_rate}%` }} />
                  </div>
                  <span className="text-xs text-slate-500 flex-shrink-0">
                    {formatXOF(heroS.collected)}
                  </span>
                </div>
              </div>
            </div>

            {/* Progress ring */}
            <div className="flex flex-row sm:flex-col items-center gap-3 sm:gap-1 flex-shrink-0 self-center sm:self-start w-full sm:w-auto justify-center sm:justify-start">
              <ProgressRing percentage={heroS.collection_rate} size={100} strokeWidth={10}>
                <span className="text-xl font-extrabold text-slate-800">
                  {heroS.collection_rate}%
                </span>
                <span className="text-[10px] text-slate-400">collecté</span>
              </ProgressRing>
              <Link
                to={`/cycles/${heroS.current_cycle.id}`}
                className="link-teal mt-1"
              >
                Détail →
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="card text-center py-8">
          <div className="w-14 h-14 rounded-2xl bg-[#00B894]/10 border border-[#00B894]/20 flex items-center justify-center mx-auto mb-3">
            <span className="text-2xl">📊</span>
          </div>
          <p className="font-semibold text-slate-800">{hero.name}</p>
          <p className="text-muted text-sm mt-1">Aucun cycle en cours</p>
          <Link to={`/groupes/${hero.id}`} className="btn-teal mt-4 inline-flex"
            style={{ minWidth: 44, minHeight: 44 }}>
            Démarrer un cycle
          </Link>
        </div>
      )}

      {/* ── Stats row ────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3">
        {[
          { label: 'Groupes',  value: groups.length },
          { label: 'Membres',  value: totalMembers },
          { label: 'Cycles',   value: totalCycles },
          { label: 'Collecté', value: formatXOF(totalCollected), small: true }
        ].map(({ label, value, small }) => (
          <div key={label} className="stat-card !p-4">
            <span className="stat-label">{label}</span>
            <span className={`font-extrabold text-slate-800 fluid ${small ? 'text-sm sm:text-base truncate' : 'text-xl sm:text-2xl'}`}>{value}</span>
          </div>
        ))}
      </div>

      {/* ── All groups ───────────────────────────────── */}
      {groups.length > 1 && (
        <>
          <h2 className="page-title">Tous les groupes</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {groups.map(g => {
              const s = summaries[g.id];
              return (
                <Link key={g.id} to={`/groupes/${g.id}`} className="card-hover block fluid"
                  onClick={() => haptic(HAPTIC.tap)}>
                  <div className="flex items-start justify-between mb-3 gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 truncate">{g.name}</p>
                      <p className="text-xs text-muted mt-0.5 truncate">
                        {g.frequency === 'weekly' ? 'Hebdomadaire' : 'Mensuel'} · {formatXOF(g.contribution_amount)}
                      </p>
                    </div>
                    <span className="text-xs text-muted flex-shrink-0">{g.member_count}</span>
                  </div>
                  {s?.current_cycle ? (
                    <>
                      <div className="flex items-center justify-between mb-1.5 gap-2">
                        <span className="text-xs text-muted truncate">
                          #{s.current_cycle.cycle_number} → {s.current_cycle.recipient_name}
                        </span>
                        <Badge status={s.current_cycle.status} />
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill fluid" style={{ width: `${s.collection_rate}%` }} />
                      </div>
                      <p className="text-xs text-muted mt-1.5">
                        {s.collection_rate}% · {formatXOF(s.collected)} / {formatXOF(s.expected)}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-faint italic">Aucun cycle</p>
                  )}
                </Link>
              );
            })}
          </div>
        </>
      )}
    </div>
    </PullToRefresh>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      <SkeletonCard height={260} />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[0,1,2,3].map(i => <SkeletonCard key={i} height={80} />)}
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-6">
      <div className="w-20 h-20 rounded-3xl bg-[#00B894]/10 border border-[#00B894]/20 flex items-center justify-center mb-5">
        <span className="text-4xl">🤝</span>
      </div>
      <h2 className="text-xl font-bold text-slate-800 mb-2">Bienvenue dans Tontine</h2>
      <p className="text-muted max-w-xs mb-6">
        Créez votre premier groupe de tontine pour commencer à gérer les cotisations.
      </p>
      <Link to="/groupes" className="btn-teal" style={{ minWidth: 44, minHeight: 44 }}>Créer un groupe</Link>
    </div>
  );
}
