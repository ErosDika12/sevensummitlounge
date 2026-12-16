// Albanian date for Admin screens, e.g. "17 nëntor 2026".
// Written out by hand because many browsers ship without Albanian locale data,
// so toLocaleDateString('sq-AL') silently falls back to English.
const MONTHS = ['janar', 'shkurt', 'mars', 'prill', 'maj', 'qershor', 'korrik', 'gusht', 'shtator', 'tetor', 'nëntor', 'dhjetor'];

export function formatDateSq(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
