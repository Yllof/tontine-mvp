import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { formatXOF, formatDate, formatPhoneTG } from '../utils/format.js';
import { haptic, HAPTIC } from '../utils/haptic.js';
import Badge from '../components/Badge.jsx';
import Modal from '../components/Modal.jsx';
import Avatar from '../components/Avatar.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import SwipeRow from '../components/SwipeRow.jsx';
import MemberPills from '../components/MemberPills.jsx';
import { SkeletonTable, SkeletonCard } from '../components/Skeleton.jsx';
import { useToast } from '../components/Toast.jsx';

export default function CycleDetail() {
  const { toast } = useToast();
  const { id } = useParams();
  const [cycle, setCycle]           = useState(null);
  const [providers, setProviders]   = useState({ providers: ['mock'], default: 'mock' });
  const [payOpen, setPayOpen]       = useState(false);
  const [target, setTarget]         = useState(null);
  const [provider, setProvider]     = useState('mock');
  const [pendingPay, setPendingPay] = useState(null);
  const [pollTick, setPollTick]     = useState(0);
  const [confirmPayout, setConfirmPayout] = useState(false);

  const load = useCallback(() => api.getCycle(id).then(setCycle), [id]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { api.listProviders().then(setProviders); }, []);

  useEffect(() => {
    if (!pendingPay) return;
    const t = setInterval(async () => {
      try {
        const result = await api.getPaymentStatus(pendingPay.id);
        if (result.status !== 'pending') {
          setPendingPay(null);
          load();
          haptic(HAPTIC.success);
        } else setPollTick(n => n + 1);
      } catch { /* ignore */ }
    }, 10000);
    return () => clearInterval(t);
  }, [pendingPay, load]);

  if (!cycle) return (
    <div className="space-y-4">
      <SkeletonCard height={120} />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[0,1,2,3].map(i => <SkeletonCard key={i} height={72} />)}
      </div>
      <SkeletonTable rows={5} />
    </div>
  );

  const togglePaid = async (c) => {
    if (c.status === 'paid') await api.markUnpaid(c.id);
    else await api.markPaid(c.id);
    haptic(HAPTIC.confirm);
    load();
  };

  const sendReminder = async (c) => {
    await api.sendReminder(c.member_id, cycle.id);
    haptic(HAPTIC.confirm);
    toast(`Rappel envoyé à ${c.full_name}`, 'success');
  };

  const initiatePayment = async () => {
    try {
      const payment = await api.initiatePayment(target.id, provider);
      setPayOpen(false);
      if (payment.checkout_url) {
        window.open(payment.checkout_url, '_blank', 'noopener');
        setPendingPay({ id: payment.id, checkout_url: payment.checkout_url });
        haptic(HAPTIC.success);
      } else if (payment.status === 'confirmed') {
        haptic(HAPTIC.success);
        load();
      } else {
        setPendingPay({ id: payment.id, checkout_url: null });
        load();
      }
    } catch (e) {
      haptic(HAPTIC.error);
      toast(e.message, 'error');
    }
  };

  const payout = async () => {
    await api.payoutCycle(cycle.id);
    haptic(HAPTIC.success);
    load();
  };

  return (
    <div className="space-y-4">

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <Link to={`/groupes/${cycle.group_id}`}
                className="inline-flex items-center gap-1 text-sm text-teal-dark mb-2 fluid"
                style={{ minHeight: 44 }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4">
              <path strokeLinecap="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
            Groupe
          </Link>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="page-title">
              Cycle #{cycle.cycle_number}
            </h2>
            <Badge status={cycle.status} />
          </div>
          <p className="text-muted text-sm mt-1">
            Bénéficiaire : <strong className="text-slate-800">{cycle.recipient_name || '—'}</strong>
            {' · '}Échéance {formatDate(cycle.due_date)}
            {cycle.payout_date && ` · Versé ${formatDate(cycle.payout_date)}`}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <a href={api.exportCycleUrl(cycle.id)} className="btn-ghost btn-sm">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
              <path strokeLinecap="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            CSV
          </a>
          {cycle.status !== 'paid_out' && (
            <button className="btn-teal btn-sm" onClick={() => setConfirmPayout(true)}
                    style={{ minWidth: 44, minHeight: 44 }}>Marquer versé</button>
          )}
        </div>
      </div>

      {/* Pending payment banner */}
      {pendingPay && (
        <div className="card flex items-center justify-between gap-3 flex-wrap"
             style={{ background: '#fffbeb', borderColor: '#fcd34d', borderWidth: 1 }}>
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse flex-shrink-0" />
            <div>
              <p className="text-amber-700 font-semibold text-sm">Paiement en attente</p>
              <p className="text-amber-600/70 text-xs" suppressHydrationWarning>
                Vérification auto toutes les 10s · {pollTick > 0 ? `vérification #${pollTick}` : 'en attente…'}
              </p>
            </div>
          </div>
          {pendingPay.checkout_url && (
            <a href={pendingPay.checkout_url} target="_blank" rel="noopener noreferrer"
               className="btn-ghost btn-sm text-amber-700">
              Ouvrir FedaPay ↗
            </a>
          )}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Attendu',  value: formatXOF(cycle.expected) },
          { label: 'Collecté', value: formatXOF(cycle.collected), teal: true },
          { label: 'Manquant', value: formatXOF(cycle.shortfall), warn: cycle.shortfall > 0 },
          { label: 'Taux',     value: `${cycle.rate}%`, teal: true }
        ].map(({ label, value, teal, warn }) => (
          <div key={label} className="stat-card">
            <span className="stat-label">{label}</span>
            <span className={`font-extrabold text-base fluid ${
              teal ? 'text-teal-dark' : warn ? 'text-red-500' : 'text-slate-800'
            }`}>{value}</span>
          </div>
        ))}
      </div>

      {/* Countdown */}
      {cycle.status !== 'paid_out' && cycle.status !== 'closed' && (
        <div className="card !p-4 flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0" />
          <p className="text-xs text-muted font-semibold uppercase tracking-wide flex-shrink-0">Temps restant</p>
          <CountdownTimer dueDate={cycle.due_date} />
        </div>
      )}

      {/* Member pills */}
      <MemberPills contributions={cycle.contributions} />

      {/* Contributions — cards on mobile, table on desktop */}
      {cycle.contributions.length === 0 ? (
        <div className="card text-center py-10">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center mx-auto mb-3">
            <svg className="w-6 h-6 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
            </svg>
          </div>
          <p className="font-semibold text-slate-800">Aucune contribution</p>
          <p className="text-muted text-sm mt-1">Les contributions apparaîtront ici une fois les membres payés.</p>
        </div>
      ) : (
        <>
          {/* Mobile + tablet card list */}
          <div className="md:hidden space-y-2 sm:space-y-0 sm:grid sm:grid-cols-2 sm:gap-2">
            {cycle.contributions.map(c => {
              const isBeneficiary = c.member_id === cycle.recipient_id;
              if (isBeneficiary) {
                return (
                  <div key={c.id} className="!p-4 flex items-center gap-3 rounded-3xl"
                    style={{ background: '#007F66', border: '1px solid #007F66' }}>
                    <Avatar name={c.full_name} size="sm" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate text-white">{c.full_name}</p>
                      <p className="text-xs" style={{ color: 'rgba(255,255,255,0.65)' }}>{formatPhoneTG(c.phone)}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-semibold text-white">{formatXOF(c.amount)}</p>
                      <span className="badge text-xs" style={{ background: 'rgba(255,255,255,0.2)', border: '1px solid rgba(255,255,255,0.3)', color: '#fff' }}>
                        Bénéficiaire
                      </span>
                    </div>
                  </div>
                );
              }
              return (
                <SwipeRow
                  key={c.id}
                  actions={
                    <div className="flex gap-1.5 pr-2">
                      <button onClick={() => { togglePaid(c); }}
                        className="flex items-center justify-center px-4 rounded-xl font-semibold text-xs text-white transition active:scale-95"
                        style={{ background: c.status === 'paid' ? '#6B7280' : '#00B894', minWidth: 60 }}>
                        {c.status === 'paid' ? 'Annuler' : 'Payé'}
                      </button>
                      {c.status !== 'paid' && (
                        <button onClick={() => { setTarget(c); setProvider(providers.default || 'mock'); setPayOpen(true); }}
                          className="flex items-center justify-center px-4 rounded-xl font-semibold text-xs text-white transition active:scale-95"
                          style={{ background: '#3B82F6', minWidth: 60 }}>
                          Mobile
                        </button>
                      )}
                    </div>
                  }
                >
                  <div className="card !p-4 flex items-center gap-3">
                    <Avatar name={c.full_name} size="sm" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-800 text-sm truncate">{c.full_name}</p>
                      <p className="text-xs text-muted">{formatPhoneTG(c.phone)}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-semibold text-slate-800">{formatXOF(c.amount)}</p>
                      <Badge status={c.status} />
                    </div>
                  </div>
                </SwipeRow>
              );
            })}
          </div>

          {/* Desktop table (md+) */}
          <div className="hidden md:block card !p-0 overflow-hidden">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Membre</th>
                  <th>Téléphone</th>
                  <th className="text-right">Montant</th>
                  <th className="text-center">Statut</th>
                  <th className="text-right pr-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {cycle.contributions.map(c => {
                  const isBeneficiary = c.member_id === cycle.recipient_id;
                  return (
                    <tr key={c.id} style={isBeneficiary ? { background: '#007F66' } : {}}>
                      <td style={isBeneficiary ? { background: '#007F66', color: '#fff' } : {}}>
                        <div className="flex items-center gap-2.5">
                          <Avatar name={c.full_name} size="sm" />
                          <span className={`font-medium text-sm ${isBeneficiary ? 'text-white' : 'text-slate-800'}`}>{c.full_name}</span>
                        </div>
                      </td>
                      <td style={isBeneficiary ? { color: 'rgba(255,255,255,0.75)' } : {}}>{formatPhoneTG(c.phone)}</td>
                      <td className="text-right font-medium" style={isBeneficiary ? { color: '#fff' } : {}}>{formatXOF(c.amount)}</td>
                      <td className="text-center">
                        {isBeneficiary ? (
                          <span className="badge text-xs" style={{ background: 'rgba(255,255,255,0.2)', border: '1px solid rgba(255,255,255,0.3)', color: '#fff' }}>
                            Bénéficiaire
                          </span>
                        ) : <Badge status={c.status} />}
                      </td>
                      <td className="text-right pr-2">
                        {isBeneficiary ? null : (
                          <div className="flex justify-end gap-1.5 flex-wrap">
                            <button onClick={() => { togglePaid(c); }}
                              className="text-xs text-teal-dark hover:text-[#005A4A] font-medium px-3 py-2 rounded-xl hover:bg-[#00B894]/8 transition fluid"
                              style={{ minWidth: 48, minHeight: 44 }}>
                              {c.status === 'paid' ? 'Annuler' : 'Payé ✓'}
                            </button>
                            {c.status !== 'paid' && (
                              <>
                                <button onClick={() => { setTarget(c); setProvider(providers.default || 'mock'); setPayOpen(true); }}
                                  className="text-xs text-blue-600 hover:text-blue-700 font-medium px-3 py-2 rounded-xl hover:bg-blue-50 transition fluid"
                                  style={{ minWidth: 48, minHeight: 44 }}>
                                  Mobile
                                </button>
                                <button onClick={() => sendReminder(c)}
                                  className="text-xs text-amber-600 hover:text-amber-700 font-medium px-3 py-2 rounded-xl hover:bg-amber-50 transition fluid"
                                  style={{ minWidth: 48, minHeight: 44 }}>
                                  Rappel
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Confirm payout */}
      <ConfirmModal
        open={confirmPayout}
        onClose={() => setConfirmPayout(false)}
        onConfirm={payout}
        title="Marquer le cycle comme versé ?"
        message="Confirmez que le montant total a été remis au bénéficiaire."
        confirmLabel="Oui, versé"
      />

      {/* Payment bottom sheet */}
      <Modal open={payOpen} onClose={() => setPayOpen(false)} title="Paiement mobile" size="sm">
        {target && (
          <div className="space-y-4">
            <div className="rounded-2xl p-4 space-y-2"
                 style={{ background: '#F8FAFC', border: '1px solid rgba(0,0,0,0.07)' }}>
              <Row label="Membre"    val={target.full_name} />
              <Row label="Téléphone" val={formatPhoneTG(target.phone)} />
              <Row label="Montant"   val={<span className="text-teal-dark font-bold">{formatXOF(target.amount)}</span>} />
            </div>
            <div>
              <label className="label">Opérateur</label>
              <select className="input" value={provider} onChange={e => setProvider(e.target.value)}>
                {providers.providers?.map(p => (
                  <option key={p} value={p}>{p.toUpperCase()}</option>
                ))}
              </select>
              <p className="text-xs text-muted mt-1.5">
                {provider === 'fedapay'
                  ? 'FedaPay sandbox — une page de paiement s\'ouvrira dans un nouvel onglet.'
                  : 'Simulation instantanée (dev uniquement).'}
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-ghost" onClick={() => setPayOpen(false)}
                style={{ minWidth: 44, minHeight: 44 }}>Annuler</button>
              <button type="button" className="btn-teal" onClick={() => { initiatePayment(); haptic(HAPTIC.confirm); }}
                style={{ minWidth: 44, minHeight: 44 }}>Initier</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Row({ label, val }) {
  return (
    <div className="flex justify-between items-center text-sm py-0.5">
      <span className="text-muted">{label}</span>
      <span className="text-slate-800 font-medium">{val}</span>
    </div>
  );
}

function calcRemaining(dueDate) {
  const total = new Date(dueDate + 'T23:59:59') - Date.now();
  if (total <= 0) return { total: 0, days: 0, hours: 0, minutes: 0 };
  const days = Math.floor(total / 86400000);
  const hours = Math.floor((total % 86400000) / 3600000);
  const minutes = Math.floor((total % 3600000) / 60000);
  return { total, days, hours, minutes };
}

function CountdownTimer({ dueDate }) {
  const [r, setR] = useState(() => calcRemaining(dueDate));
  useEffect(() => {
    const t = setInterval(() => {
      const rem = calcRemaining(dueDate);
      setR(rem);
      if (rem.total <= 0) clearInterval(t);
    }, 1000);
    return () => clearInterval(t);
  }, [dueDate]);
  if (r.total <= 0) return <span className="text-red-500 font-bold text-sm">Cycle terminé</span>;
  return <span className="font-bold text-slate-800 text-sm">{r.days}j · {String(r.hours).padStart(2, '0')}h · {String(r.minutes).padStart(2, '0')}min</span>;
}
