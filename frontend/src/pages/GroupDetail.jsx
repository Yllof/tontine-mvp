import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { formatXOF, formatDate, formatPhoneTG } from '../utils/format.js';
import { haptic, HAPTIC } from '../utils/haptic.js';
import Badge from '../components/Badge.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import Avatar from '../components/Avatar.jsx';
import { SkeletonCard } from '../components/Skeleton.jsx';
import { useToast } from '../components/Toast.jsx';

export default function GroupDetail() {
  const { toast } = useToast();
  const { id } = useParams();
  const [group, setGroup]       = useState(null);
  const [summary, setSummary]   = useState(null);
  const [tab, setTab]           = useState('members');
  const [memberOpen, setMemberOpen]   = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [dragId, setDragId]     = useState(null);
  const [dragOver, setDragOver] = useState(null);
  const [confirmShuffle, setConfirmShuffle] = useState(false);
  const [cycleLoading, setCycleLoading] = useState(false);

  const load = async () => {
    const [g, s] = await Promise.all([api.getGroup(id), api.groupSummary(id)]);
    setGroup(g); setSummary(s);
  };
  useEffect(() => { load(); }, [id]);

  if (!group) return (
    <div className="space-y-4">
      <SkeletonCard height={140} />
      <SkeletonCard lines={4} />
    </div>
  );

  const receivedIds = new Set(
    group.cycles.filter(c => c.recipient_id && c.status === 'paid_out').map(c => c.recipient_id)
  );
  const nextCycle = group.cycles.find(c => c.status === 'collecting' || c.status === 'open');

  const handleNewCycle = async () => {
    setCycleLoading(true);
    try { await api.createCycle(id); load(); haptic(HAPTIC.success); toast('Nouveau cycle créé', 'success'); }
    catch (e) { haptic(HAPTIC.error); toast(e.message, 'error'); }
    finally { setCycleLoading(false); }
  };

  const handleShuffle = async () => {
    await api.shuffleMembers(id); load(); haptic(HAPTIC.confirm);
  };

  const moveUp = async (idx) => {
    if (idx === 0) return;
    const ids = group.members.map(m => m.id);
    [ids[idx], ids[idx - 1]] = [ids[idx - 1], ids[idx]];
    await api.reorderMembers(id, ids); load(); haptic(HAPTIC.tap);
  };

  const moveDown = async (idx) => {
    if (idx === group.members.length - 1) return;
    const ids = group.members.map(m => m.id);
    [ids[idx], ids[idx + 1]] = [ids[idx + 1], ids[idx]];
    await api.reorderMembers(id, ids); load(); haptic(HAPTIC.tap);
  };

  const onDrop = async (targetId) => {
    if (!dragId || dragId === targetId) return;
    const ids = group.members.map(m => m.id);
    const from = ids.indexOf(dragId), to = ids.indexOf(targetId);
    ids.splice(from, 1); ids.splice(to, 0, dragId);
    await api.reorderMembers(id, ids);
    setDragId(null); setDragOver(null); load(); haptic(HAPTIC.tap);
  };

  const handleTouchMove = useCallback((e) => {
    if (!dragId) return;
    const touch = e.touches[0];
    const el = document.elementFromPoint(touch.clientX, touch.clientY);
    const li = el?.closest('[data-member-id]');
    if (li) {
      const targetId = li.dataset.memberId;
      if (targetId !== dragOver && targetId !== dragId) {
        setDragOver(targetId);
      }
    }
  }, [dragId, dragOver]);

  const handleTouchEnd = () => {
    if (dragId && dragOver && dragId !== dragOver) {
      const memberIds = group.members.map(m => m.id);
      const from = memberIds.indexOf(dragId), to = memberIds.indexOf(dragOver);
      memberIds.splice(from, 1); memberIds.splice(to, 0, dragId);
      api.reorderMembers(id, memberIds).then(() => { load(); haptic(HAPTIC.tap); });
    }
    setDragId(null); setDragOver(null);
  };

  const TABS = [
    { key: 'members', label: 'Membres' },
    { key: 'order',   label: 'Ordre' },
    { key: 'cycles',  label: 'Cycles' }
  ];

  return (
    <div className="space-y-4">

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div className="min-w-0 flex-1">
          <Link to="/groupes" className="inline-flex items-center gap-1 text-sm text-teal-dark mb-2 fluid"
                style={{ minHeight: 44 }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4">
              <path strokeLinecap="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
            Groupes
          </Link>
          <h2 className="page-title truncate">{group.name}</h2>
          <p className="text-muted text-sm truncate">
            {group.frequency === 'weekly' ? 'Hebdomadaire' : 'Mensuel'} · {formatXOF(group.contribution_amount)}
          </p>
        </div>
        <button className="btn-teal flex-shrink-0" onClick={() => { handleNewCycle(); haptic(HAPTIC.confirm); }} disabled={cycleLoading}
          style={{ minWidth: 44, minHeight: 44 }}>
          {cycleLoading ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            </span>
          ) : 'Nouveau cycle'}
        </button>
      </div>

      {/* Current cycle banner */}
      {summary?.current_cycle ? (
        <div className="card-teal">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-widest text-teal-dark mb-1">Cycle en cours</p>
              <p className="font-bold text-slate-800 truncate">
                #{summary.current_cycle.cycle_number} → {summary.current_cycle.recipient_name}
              </p>
              <p className="text-muted text-sm mt-0.5">
                Échéance {formatDate(summary.current_cycle.due_date)}
              </p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="font-bold text-slate-800">{formatXOF(summary.collected)}</p>
              <p className="text-muted text-xs">/ {formatXOF(summary.expected)}</p>
              <p className="text-teal-dark text-xs font-bold mt-1">{summary.collection_rate}%</p>
            </div>
          </div>
          <div className="progress-track mt-3">
            <div className="progress-fill fluid" style={{ width: `${summary.collection_rate}%` }} />
          </div>
          <Link to={`/cycles/${summary.current_cycle.id}`}
                className="link-teal mt-3 inline-block">
            Détail du cycle →
          </Link>
        </div>
      ) : (
        <div className="card text-center py-8">
          <p className="text-muted text-sm">Aucun cycle en cours</p>
          <button className="btn-teal mt-3" onClick={handleNewCycle} disabled={cycleLoading}
            style={{ minWidth: 44, minHeight: 44 }}>
            {cycleLoading ? (
              <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : 'Démarrer un cycle'}
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="tab-bar">
        {TABS.map(t => (
          <button key={t.key} onClick={() => { setTab(t.key); haptic(HAPTIC.tap); }}
            className={`tab-item fluid ${tab === t.key ? 'active' : ''}`}
            style={{ minHeight: 44 }}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Members ─────────────────────────────── */}
      {tab === 'members' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button className="btn-teal btn-sm"
              onClick={() => { setEditingMember(null); setMemberOpen(true); haptic(HAPTIC.tap); }}
              style={{ minWidth: 44, minHeight: 44 }}>
              + Membre
            </button>
          </div>
          {!group.members.length ? (
            <EmptyMembers onCreate={() => { setEditingMember(null); setMemberOpen(true); haptic(HAPTIC.tap); }} />
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {group.members.map(m => (
                <div key={m.id} className="card flex items-center gap-3">
                  {m.photo_path
                    ? <img src={m.photo_path} alt="" className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover flex-shrink-0" />
                    : <Avatar name={m.full_name} status={m.status} size="md" />
                  }
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-800 text-sm truncate">{m.full_name}</p>
                    <p className="text-xs text-muted truncate">{formatPhoneTG(m.phone)}</p>
                    <p className="text-xs text-faint truncate">{m.id_type} {m.id_number}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2 flex-shrink-0">
                    <Badge status={m.status} />
                    <button className="text-xs text-muted hover:text-teal-dark transition px-2 py-1.5 rounded-lg hover:bg-[#00B894]/8 fluid"
                      onClick={() => { setEditingMember(m); setMemberOpen(true); haptic(HAPTIC.tap); }}
                      style={{ minWidth: 44, minHeight: 44 }}>
                      Modifier
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Order ───────────────────────────────── */}
      {tab === 'order' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="text-xs text-muted">Tirer le handle ⠿ pour réordonner</p>
            <button className="btn-ghost btn-sm" onClick={() => setConfirmShuffle(true)}
              style={{ minWidth: 44, minHeight: 44 }}>
              🎲 Mélanger
            </button>
          </div>
          <ol className="space-y-2" onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}>
            {group.members.map((m, idx) => {
              const received = receivedIds.has(m.id);
              const isNext   = nextCycle?.recipient_id === m.id;
              const isDragging = dragId === m.id;
              return (
                <li
                  key={m.id}
                  data-member-id={m.id}
                  draggable
                  onDragStart={() => setDragId(m.id)}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(m.id); }}
                  onDragLeave={() => setDragOver(null)}
                  onDrop={() => onDrop(m.id)}
                  onDragEnd={() => { setDragId(null); setDragOver(null); }}
                  className={`card flex items-center gap-2 sm:gap-3 cursor-grab active:cursor-grabbing transition-all fluid ${
                    isNext ? 'ring-2 ring-[#00B894]/40 bg-[#00B894]/5' : ''
                  } ${received ? 'opacity-50' : ''} ${
                    isDragging ? 'opacity-40' : ''
                  } ${
                    dragOver === m.id && dragId !== m.id ? 'ring-2 ring-blue-300 bg-blue-50/30' : ''
                  }`}
                >
                  <span className="text-slate-300 select-none text-sm"
                    style={{ touchAction: 'none' }}
                    onTouchStart={(e) => { e.stopPropagation(); setDragId(m.id); }}>
                    ⠿
                  </span>
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                       style={{ background: 'rgba(0,0,0,0.06)', color: '#6B7280' }}>
                    {idx + 1}
                  </div>
                  <Avatar name={m.full_name} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-800 text-sm truncate">{m.full_name}</p>
                    <p className="text-xs text-muted hidden sm:block">{formatPhoneTG(m.phone)}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {received && (
                      <span className="badge bg-emerald-50 text-emerald-700 border border-emerald-200 hidden sm:inline-flex">✓ Reçu</span>
                    )}
                    {isNext && (
                      <span className="badge bg-[#00B894]/10 text-teal-dark border border-[#00B894]/25">Prochain</span>
                    )}
                    <div className="flex flex-col gap-0.5">
                      <button onClick={() => moveUp(idx)} disabled={idx === 0}
                        className="w-9 h-9 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-700 disabled:opacity-25 transition active:scale-90 fluid"
                        style={{ background: 'rgba(0,0,0,0.05)', minWidth: 44, minHeight: 44 }}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-3.5 h-3.5">
                          <path d="M4.5 15.75l7.5-7.5 7.5 7.5" />
                        </svg>
                      </button>
                      <button onClick={() => moveDown(idx)} disabled={idx === group.members.length - 1}
                        className="w-9 h-9 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-700 disabled:opacity-25 transition active:scale-90 fluid"
                        style={{ background: 'rgba(0,0,0,0.05)', minWidth: 44, minHeight: 44 }}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-3.5 h-3.5">
                          <path d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="text-xs text-faint text-center">
            Chaque membre reçoit la cagnotte une fois avant qu'un autre ne reçoive deux fois.
          </p>
        </div>
      )}

      {/* ── Cycles ──────────────────────────────── */}
      {tab === 'cycles' && (
        <div className="space-y-2">
          {!group.cycles.length ? (
            <div className="card text-center py-10">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.992 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182" />
                </svg>
              </div>
              <p className="font-semibold text-slate-800">Aucun cycle</p>
              <p className="text-muted text-sm mt-1">Créez le premier cycle pour démarrer la collecte.</p>
              <button className="btn-teal mt-4" onClick={() => { handleNewCycle(); haptic(HAPTIC.confirm); }} disabled={cycleLoading}
                style={{ minWidth: 44, minHeight: 44 }}>
                {cycleLoading ? (
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                ) : 'Démarrer le cycle 1'}
              </button>
            </div>
          ) : (
            group.cycles.map(c => (
              <Link key={c.id} to={`/cycles/${c.id}`}
                className="card-hover flex items-center justify-between gap-3 block fluid"
                style={{ minHeight: 60 }}>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-800 text-sm truncate">
                    Cycle #{c.cycle_number}
                    {c.recipient_name && <span className="text-muted font-normal"> → {c.recipient_name}</span>}
                  </p>
                  <p className="text-xs text-muted truncate">
                    {formatDate(c.due_date)}
                    {c.payout_date && ` · Versé le ${formatDate(c.payout_date)}`}
                  </p>
                </div>
                <Badge status={c.status} />
              </Link>
            ))
          )}
        </div>
      )}

      {/* Confirm shuffle */}
      <ConfirmModal
        open={confirmShuffle}
        onClose={() => setConfirmShuffle(false)}
        onConfirm={() => { setConfirmShuffle(false); handleShuffle(); }}
        title="Mélanger l'ordre ?"
        message="L'ordre de passage des membres sera réorganisé aléatoirement."
        confirmLabel="Oui, mélanger"
      />

      <MemberModal
        open={memberOpen}
        onClose={() => setMemberOpen(false)}
        groupId={id}
        member={editingMember}
        onSaved={() => { setMemberOpen(false); load(); }}
      />
    </div>
  );
}

function MemberModal({ open, onClose, groupId, member, onSaved }) {
  const { toast } = useToast();
  const [form, setForm] = useState({
    full_name: '', phone: '+228 ', id_type: 'CNI', id_number: '', status: 'active'
  });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setForm(member
      ? { full_name: member.full_name, phone: member.phone, id_type: member.id_type || 'CNI',
          id_number: member.id_number || '', status: member.status }
      : { full_name: '', phone: '+228 ', id_type: 'CNI', id_number: '', status: 'active' }
    );
    setFile(null);
    setPreview(null);
    setErrors({});
  }, [member, open]);

  const handleFile = (e) => {
    const f = e.target.files[0];
    setFile(f);
    if (f) {
      const reader = new FileReader();
      reader.onload = () => setPreview(reader.result);
      reader.readAsDataURL(f);
    } else {
      setPreview(null);
    }
  };

  const validate = () => {
    const errs = {};
    if (!form.full_name.trim()) errs.full_name = 'Le nom est requis';
    else if (form.full_name.trim().length < 2) errs.full_name = 'Minimum 2 caractères';
    const digits = form.phone.replace(/\D/g, '');
    if (digits.length < 8) errs.phone = 'Numéro incomplet';
    else {
      const local = digits.startsWith('228') ? digits.slice(3) : digits;
      if (local.length !== 8) errs.phone = 'Le numéro togolais fait 8 chiffres';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('group_id', groupId);
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (file) fd.append('photo', file);
      if (member) await api.updateMember(member.id, fd);
      else await api.createMember(fd);
      haptic(HAPTIC.success);
      toast(member ? 'Membre modifié' : 'Membre ajouté', 'success');
      onSaved();
    } catch (e) {
      haptic(HAPTIC.error);
      toast(e.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async () => {
    try {
      await api.deleteMember(member.id);
      toast('Membre supprimé', 'success');
      onSaved();
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  return (
    <>
      <Modal open={open} onClose={onClose} title={member ? 'Modifier le membre' : 'Ajouter un membre'}>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div>
            <label className="label">Nom complet</label>
            <input className={`input fluid ${errors.full_name ? '!border-red-400 !bg-red-50' : ''}`}
              placeholder="ex : Aïcha Kodjo"
              value={form.full_name}
              onChange={e => { setForm({ ...form, full_name: e.target.value }); setErrors(f => ({ ...f, full_name: '' })); }} />
            {errors.full_name && <p className="text-red-500 text-xs mt-1 ml-1">{errors.full_name}</p>}
          </div>
          <div>
            <label className="label">Téléphone (Togo)</label>
            <input className={`input fluid ${errors.phone ? '!border-red-400 !bg-red-50' : ''}`}
              placeholder="+228 90 11 22 33" type="tel"
              value={form.phone}
              onChange={e => { setForm({ ...form, phone: e.target.value }); setErrors(f => ({ ...f, phone: '' })); }} />
            {errors.phone ? (
              <p className="text-red-500 text-xs mt-1 ml-1">{errors.phone}</p>
            ) : (
              <p className="text-xs text-muted mt-1 ml-1">Format : +228 XX XX XX XX</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Type de pièce</label>
              <select className="input fluid" value={form.id_type}
                onChange={e => setForm({ ...form, id_type: e.target.value })}>
                <option>CNI</option><option>Passeport</option><option>Permis</option>
              </select>
            </div>
            <div>
              <label className="label">N° de pièce</label>
              <input className="input fluid" placeholder="TG-001-A"
                value={form.id_number} onChange={e => setForm({ ...form, id_number: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">Statut KYC</label>
            <select className="input fluid" value={form.status}
              onChange={e => setForm({ ...form, status: e.target.value })}>
              <option value="active">Actif (KYC complet)</option>
              <option value="pending_kyc">KYC en attente</option>
              <option value="suspended">Suspendu</option>
            </select>
          </div>
          <div>
            <label className="label">Photo d'identité</label>
            <div className="flex items-center gap-4">
              <label className="flex-1 flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer transition fluid"
                style={{ background: '#F8FAFC', border: '1px solid rgba(0,0,0,0.1)' }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="#00B894" strokeWidth="2" className="w-5 h-5 flex-shrink-0">
                  <path strokeLinecap="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                </svg>
                <span className="text-sm text-slate-500 truncate">{file ? file.name : 'Choisir une photo'}</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
              </label>
              {preview && (
                <img src={preview} alt="preview" className="w-12 h-12 rounded-xl object-cover border border-slate-200 flex-shrink-0" />
              )}
            </div>
          </div>
          <div className="flex justify-between pt-1">
            {member
              ? <button type="button" className="btn-danger" onClick={() => setConfirmDelete(true)}
                  style={{ minWidth: 44, minHeight: 44 }}>Supprimer</button>
              : <span />}
            <div className="flex gap-2">
              <button type="button" className="btn-ghost" onClick={onClose}
                style={{ minWidth: 44, minHeight: 44 }}>Annuler</button>
              <button type="submit" className="btn-teal" disabled={submitting}
                style={{ minWidth: 44, minHeight: 44 }}>
                {submitting ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  </span>
                ) : 'Enregistrer'}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={remove}
        title="Supprimer ce membre ?"
        message="Cette action est irréversible."
        confirmLabel="Supprimer"
        danger
      />
    </>
  );
}

function EmptyMembers({ onCreate }) {
  return (
    <div className="card text-center py-10">
      <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto mb-3">
        <span className="text-xl">👤</span>
      </div>
      <p className="font-semibold text-slate-800">Aucun membre</p>
      <p className="text-muted text-sm mt-1">Ajoutez les membres pour démarrer.</p>
      <button className="btn-teal mt-4" onClick={onCreate}
        style={{ minWidth: 44, minHeight: 44 }}>+ Ajouter un membre</button>
    </div>
  );
}
