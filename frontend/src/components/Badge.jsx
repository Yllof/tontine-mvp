import { statusColors, statusLabels } from '../utils/format.js';

export default function Badge({ status }) {
  const color = statusColors[status] || 'bg-white/8 text-white/50 border border-white/10';
  const label = statusLabels[status] || status;
  return <span className={`badge ${color}`}>{label}</span>;
}
