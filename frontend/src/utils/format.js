export function formatXOF(n) {
  return Number(n || 0).toLocaleString('fr-FR') + ' FCFA';
}

export function formatDate(s) {
  if (!s) return '—';
  const d = new Date(s);
  if (isNaN(d)) return s;
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatPhoneTG(raw) {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  let local = digits;
  if (digits.startsWith('228') && digits.length === 11) local = digits.slice(3);
  if (local.length !== 8) return raw;
  return `+228 ${local.slice(0,2)} ${local.slice(2,4)} ${local.slice(4,6)} ${local.slice(6)}`;
}

export const statusLabels = {
  active:      'Actif',
  suspended:   'Suspendu',
  pending_kyc: 'KYC en attente',
  open:        'Ouvert',
  collecting:  'En cours',
  paid_out:    'Versé',
  closed:      'Clôturé',
  paid:        'Payé',
  unpaid:      'Non payé',
  pending:     'En attente',
  confirmed:   'Confirmé',
  failed:      'Échoué',
  sent:        'Envoyé'
};

export const statusColors = {
  active:      'bg-emerald-50 text-emerald-700 border border-emerald-200',
  suspended:   'bg-red-50 text-red-600 border border-red-200',
  pending_kyc: 'bg-amber-50 text-amber-700 border border-amber-200',
  open:        'bg-slate-100 text-slate-500 border border-slate-200',
  collecting:  'bg-blue-50 text-blue-600 border border-blue-200',
  paid_out:    'bg-emerald-50 text-emerald-700 border border-emerald-200',
  closed:      'bg-slate-50 text-slate-400 border border-slate-200',
  paid:        'bg-emerald-50 text-emerald-700 border border-emerald-200',
  unpaid:      'bg-amber-50 text-amber-700 border border-amber-200',
  pending:     'bg-amber-50 text-amber-700 border border-amber-200',
  confirmed:   'bg-emerald-50 text-emerald-700 border border-emerald-200',
  failed:      'bg-red-50 text-red-600 border border-red-200',
  sent:        'bg-blue-50 text-blue-600 border border-blue-200'
};

const AVATAR_COLORS = [
  '#00B894','#E17055','#0984E3','#6C5CE7','#00CEC9',
  '#FDCB6E','#E84393','#2ECC71','#E67E22','#8E44AD'
];
export function getAvatarColor(name = '?') {
  const hash = [...name].reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}
