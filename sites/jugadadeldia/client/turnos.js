const TZ = 'America/Argentina/Buenos_Aires';
const DAY = /^\d{4}-\d\d-\d\d$/, HM = /^\d\d:\d\d$/;
const URL_ = '/data/feeds/programa.json';

export function monthAr() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return p.year + '-' + p.month;
}
export function goodProgram(p) {
  return !!p && Array.isArray(p.rows) && p.rows.length > 0 && DAY.test(p.from || '') && DAY.test(p.to || '') &&
    p.rows.every(r => Array.isArray(r) && r.length === 5 && DAY.test(r[1]) && HM.test(r[2]) && typeof r[3] === 'string' && Array.isArray(r[4]));
}
export function current(rows, ym) {
  const c = rows.filter(r => r[1].slice(0, 7) >= ym);
  return c.length ? c : rows;
}
export function timesOf(rows, type, wd) {
  const rs = rows.filter(r => r[3] === type && (wd === undefined || new Date(r[1] + 'T12:00:00Z').getUTCDay() === wd));
  return [...new Set(rs.map(r => r[2]))];
}
export function regularTime(rows, type, wd) {
  const n = {};
  for (const r of rows) if (r[3] === type && (wd === undefined || new Date(r[1] + 'T12:00:00Z').getUTCDay() === wd)) n[r[2]] = (n[r[2]] || 0) + 1;
  const best = Object.entries(n).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
  return best ? best[0] : null;
}
const dm = d => +d.slice(8, 10) + '/' + d.slice(5, 7);
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1];
export function timesText(rows, type, wd) {
  const reg = regularTime(rows, type, wd);
  if (!reg) return '';
  const other = {};
  for (const r of rows) if (r[3] === type && r[2] !== reg && (wd === undefined || new Date(r[1] + 'T12:00:00Z').getUTCDay() === wd)) (other[r[2]] = other[r[2]] || []).push(r[1]);
  const ex = Object.keys(other).sort().map(t => list([...new Set(other[t])].sort().map(dm)) + ': ' + t);
  return ex.length ? reg + ' (' + ex.join('; ') + ')' : reg;
}
let req = null;
export function programa() {
  if (!req) req = fetch(URL_, { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).then(j => (j && goodProgram(j.data) ? j.data : null)).catch(() => null);
  return req;
}
function fill(p) {
  const rows = current(p.rows, monthAr());
  for (const el of document.querySelectorAll('[data-tt]')) {
    const wd = el.dataset.wd ? +el.dataset.wd : undefined;
    const t = el.dataset.ts ? regularTime(rows, el.dataset.tt, wd) : timesText(rows, el.dataset.tt, wd);
    if (t) el.textContent = t;
  }
}
if (typeof document === 'object' && document.querySelector('[data-tt]')) programa().then(p => { if (p) fill(p); });
