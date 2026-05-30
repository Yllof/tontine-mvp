import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { formatXOF, formatDate } from '../utils/format.js';
import { haptic, HAPTIC } from '../utils/haptic.js';
import Modal from '../components/Modal.jsx';
import DatePicker from '../components/DatePicker.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import PullToRefresh from '../components/PullToRefresh.jsx';
import { SkeletonCard } from '../components/Skeleton.jsx';
import { useToast } from '../components/Toast.jsx';

export default function Groups() {
  const { toast } = useToast();
  const [groups, setGroups]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen]       = useState(false);
  const [form, setForm]       = useState({
    name: '', contribution_amount: 25000, frequency: 'monthly',
    start_date: new Date().toISOString().slice(0, 10), order_mode: 'manual'
  });
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setGroups(await api.listGroups());
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Le nom est requis';
    else if (form.name.trim().length < 2) errs.name = 'Minimum 2 caractères';
    if (!form.contribution_amount || form.contribution_amount < 100) errs.contribution_amount = 'Minimum 100 FCFA';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await api.createGroup({ ...form, contribution_amount: Number(form.contribution_amount) });
      setOpen(false);
      setForm(f => ({ ...f, name: '' }));
      setFormErrors({});
      load();
      haptic(HAPTIC.success);
      toast('Groupe créé avec succès', 'success');
    } catch (e) {
      haptic(HAPTIC.error);
      toast(e.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.deleteGroup(deleteTarget);
      setDeleteTarget(null);
      load();
      toast('Groupe supprimé', 'success');
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PullToRefresh onRefresh={load}>
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="page-title">Groupes</h2>
        <button className="btn-teal" onClick={() => { setOpen(true); haptic(HAPTIC.tap); }}
          style={{ minWidth: 44, minHeight: 44 }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4">
            <path strokeLinecap="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Nouveau
        </button>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 gap-3">
          {[0,1].map(i => <SkeletonCard key={i} lines={4} />)}
        </div>
      ) : !groups.length ? (
        <EmptyGroups onCreate={() => { setOpen(true); haptic(HAPTIC.tap); }} />
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {groups.map(g => (
            <Link key={g.id} to={`/groupes/${g.id}`} className="card-hover block group fluid"
              onClick={() => haptic(HAPTIC.tap)}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-[#00B894]/15 flex items-center justify-center text-teal-dark font-bold text-sm flex-shrink-0">
                      {g.name?.[0] || '?'}
                    </div>
                    <p className="font-bold text-slate-800 truncate">{g.name}</p>
                  </div>
                  <p className="text-xs text-muted mt-2 ml-10 truncate">
                    {g.frequency === 'weekly' ? 'Hebdomadaire' : 'Mensuel'} · {formatXOF(g.contribution_amount)} · depuis {formatDate(g.start_date)}
                  </p>
                </div>
                <button
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); setDeleteTarget(g.id); haptic(HAPTIC.tap); }}
                  className="opacity-0 group-hover:opacity-100 transition text-slate-300 hover:text-red-500 p-2 ml-2 fluid"
                  title="Supprimer"
                  style={{ minWidth: 44, minHeight: 44 }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                    <path strokeLinecap="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/>
                  </svg>
                </button>
              </div>

              <div className="flex items-center gap-3 pt-3" style={{ borderTop: '1px solid rgba(0,0,0,0.06)' }}>
                <Chip label={`${g.member_count} membre${g.member_count > 1 ? 's' : ''}`} />
                <Chip label={`${g.cycle_count} cycle${g.cycle_count > 1 ? 's' : ''}`} />
              </div>
            </Link>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Nouveau groupe">
        <form className="space-y-4" onSubmit={submit} noValidate>
          <div>
            <label className="label">Nom du groupe</label>
            <input className={`input fluid ${formErrors.name ? '!border-red-400 !bg-red-50' : ''}`}
              placeholder="ex : Tontine Famille Lomé"
              value={form.name} onChange={e => { setForm({ ...form, name: e.target.value }); setFormErrors(f => ({ ...f, name: '' })); }} />
            {formErrors.name && <p className="text-red-500 text-xs mt-1 ml-1">{formErrors.name}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Cotisation/personne (FCFA)</label>
              <input className={`input fluid ${formErrors.contribution_amount ? '!border-red-400 !bg-red-50' : ''}`}
                type="number" min="100"
                value={form.contribution_amount}
                onChange={e => { setForm({ ...form, contribution_amount: e.target.value }); setFormErrors(f => ({ ...f, contribution_amount: '' })); }} />
              {formErrors.contribution_amount && <p className="text-red-500 text-xs mt-1 ml-1">{formErrors.contribution_amount}</p>}
            </div>
            <div>
              <label className="label">Fréquence</label>
              <select className="input fluid" value={form.frequency}
                onChange={e => setForm({ ...form, frequency: e.target.value })}>
                <option value="monthly">Mensuelle</option>
                <option value="weekly">Hebdomadaire</option>
              </select>
              <p className="text-xs text-muted mt-1 ml-1">À quelle fréquence les membres cotisent</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Date de début</label>
              <DatePicker value={form.start_date}
                onChange={v => setForm({ ...form, start_date: v })} />
            </div>
            <div>
              <label className="label">Ordre de passage</label>
              <select className="input fluid" value={form.order_mode}
                onChange={e => setForm({ ...form, order_mode: e.target.value })}>
                <option value="manual">Manuel</option>
                <option value="random">Aléatoire</option>
              </select>
              <p className="text-xs text-muted mt-1 ml-1">Qui reçoit la cagnotte à chaque cycle</p>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" className="btn-ghost" onClick={() => setOpen(false)}
              style={{ minWidth: 44, minHeight: 44 }}>Annuler</button>
            <button type="submit" className="btn-teal" disabled={submitting}
              style={{ minWidth: 44, minHeight: 44 }}>
              {submitting ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Création…
                </span>
              ) : 'Créer le groupe'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={remove}
        title="Supprimer ce groupe ?"
        message="Toutes les données associées (cycles, cotisations, membres) seront définitivement supprimées."
        confirmLabel="Supprimer"
        danger
      />
    </div>
    </PullToRefresh>
  );
}

function Chip({ label }) {
  return (
    <span className="text-xs text-muted px-3 py-1.5 rounded-full fluid"
          style={{ background: 'rgba(0,0,0,0.05)', border: '1px solid rgba(0,0,0,0.06)' }}>
      {label}
    </span>
  );
}

function EmptyGroups({ onCreate }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-16 h-16 rounded-2xl bg-[#00B894]/10 border border-[#00B894]/20 flex items-center justify-center mb-4">
        <span className="text-3xl">👥</span>
      </div>
      <p className="font-bold text-slate-800 mb-1">Aucun groupe</p>
      <p className="text-muted text-sm mb-5">Commencez par créer votre premier groupe de tontine.</p>
      <button className="btn-teal" onClick={onCreate} style={{ minWidth: 44, minHeight: 44 }}>+ Créer un groupe</button>
    </div>
  );
}
