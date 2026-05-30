export function sanitize(str) {
  if (str == null) return '';
  return String(str).trim().replace(/<[^>]*>/g, '');
}
