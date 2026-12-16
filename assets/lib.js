// Pure helpers for the page: time, countdown, sun, ribbon drawing. No DOM here, so node:test covers them.

export const DAY = 864e5;
const FMT = new Map();
export const fmt = (ms, tz, o) => {
  const key = tz + JSON.stringify(o);
  if (!FMT.has(key)) FMT.set(key, new Intl.DateTimeFormat('de-AT', { timeZone: tz, ...o }));
  return FMT.get(key).format(ms);
};
export const wd = (ms, tz) => fmt(ms, tz, { weekday: 'short' }).replace('.', '').slice(0, 2);
export const dm = (ms, tz) => fmt(ms, tz, { day: '2-digit', month: '2-digit' });
export const dShort = (ms, tz) => fmt(ms, tz, { day: 'numeric', month: 'numeric' });
export const hm = (ms, tz) => fmt(ms, tz, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export const pad = n => String(n).padStart(2, '0');

// Calendar day number of an instant in a zone.
export function dayNo(ms, tz) {
  const p = {};
  for (const { type, value } of new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(ms)) p[type] = +value;
  return Date.UTC(p.year, p.month - 1, p.day) / DAY;
}
export const daysUntil = (ms, now, tz) => dayNo(ms, tz) - dayNo(now, tz);

// UTC offset of a zone in hours at an instant.
export function offsetH(ms, tz) {
  const p = {};
  for (const { type, value } of new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(ms)) p[type] = +value;
  return (Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute) - Math.floor(ms / 6e4) * 6e4) / 36e5;
}

// The widget's countdown: whole days until the last 24 hours, then a timer; during the race, time to the flag.
export function state(e, now) {
  const s = Date.parse(e.start), en = Date.parse(e.end);
  if (now >= en) return 'done';
  if (now >= s) return 'live';
  if (s - now < DAY) return 'soon';
  return 'later';
}
export function clock(ms) {
  ms = Math.max(0, ms);
  return pad(Math.floor(ms / 36e5)) + ':' + pad(Math.floor(ms / 6e4) % 60) + ':' + pad(Math.floor(ms / 1e3) % 60);
}
export const days = n => (n === 1 ? '1 Tag' : n + ' Tage');
export function big(e, now, tz) {
  const st = state(e, now);
  if (st === 'done') return 'Vorbei';
  if (st === 'live') return clock(Date.parse(e.end) - now);
  if (st === 'soon') return clock(Date.parse(e.start) - now);
  return days(Math.max(1, daysUntil(Date.parse(e.start), now, tz)));
}
export function shortLeft(e, now, tz) {
  const st = state(e, now);
  if (st === 'done') return 'vorbei';
  if (st === 'live') return 'Live';
  if (st === 'soon') return hm(Date.parse(e.start), tz);
  return days(Math.max(1, daysUntil(Date.parse(e.start), now, tz)));
}
export function split(ms) {
  ms = Math.max(0, ms);
  return { d: Math.floor(ms / DAY), h: pad(Math.floor(ms / 36e5) % 24), m: pad(Math.floor(ms / 6e4) % 60), s: pad(Math.floor(ms / 1e3) % 60) };
}

// Sun altitude in degrees (low-precision formula, plenty for day/dusk/night).
export function sunAlt(ms, lat, lon) {
  const RAD = Math.PI / 180, d = ms / DAY - 10957.5;
  const g = (357.529 + 0.98560028 * d) * RAD, q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * RAD, ep = (23.439 - 0.00000036 * d) * RAD;
  const ra = Math.atan2(Math.cos(ep) * Math.sin(L), Math.cos(L)) / RAD, dec = Math.asin(Math.sin(ep) * Math.sin(L));
  const gmst = 18.697374558 + 24.06570982441908 * d, ha = ((gmst * 15 + lon - ra) % 360) * RAD;
  return Math.asin(Math.sin(lat * RAD) * Math.sin(dec) + Math.cos(lat * RAD) * Math.cos(dec) * Math.cos(ha)) / RAD;
}
// Day/night along a race: segments of equal length and the share in the dark (dusk counts half).
export function daylight(e) {
  if (e.lat == null) return null;
  const s = Date.parse(e.start), len = Math.min(e.hours, 24) * 36e5, n = Math.max(4, Math.min(24, Math.ceil(e.hours)));
  let dark = 0;
  const segs = Array.from({ length: n }, (_, k) => {
    const a = sunAlt(s + (k + 0.5) * len / n, e.lat, e.lon);
    const kind = a > 0 ? 'day' : a > -6 ? 'dusk' : 'night';
    dark += kind === 'night' ? 1 : kind === 'dusk' ? 0.5 : 0;
    return { kind, at: s + k * len / n };
  });
  return { segs, pct: Math.round(dark / n * 100) };
}

// Faint contour rings behind a ribbon: decoration, not the real terrain. Same formula as the widget.
export function topo(seed) {
  let d = '';
  for (let i = 0; i < 5; i++) {
    const sc = 0.18 + i * 0.11;
    for (let k = 0; k <= 40; k++) {
      const th = k / 40 * Math.PI * 2, rr = sc * (1 + 0.08 * Math.sin(3 * th + seed + i * 0.7) + 0.05 * Math.cos(5 * th + seed * 1.7));
      d += (k ? 'L' : 'M') + ((0.5 + rr * Math.cos(th) * 0.5 / 0.62) * 100).toFixed(1) + ',' + ((0.5 + rr * Math.sin(th)) * 100).toFixed(1) + ' ';
    }
    d += 'Z ';
  }
  return d;
}

// Ribbon layers: one stroke per flag color, laid diagonally apart, first color on top.
export function layers(colors, unit) {
  const n = colors.length;
  return colors.map((c, i) => ({ c, off: (i - (n - 1) / 2) * unit })).reverse();
}

export const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

export function zoneName(tz) {
  const city = (tz.split('/').pop() || tz).replace(/_/g, ' ');
  const DE = { Vienna: 'Wien', Zurich: 'Zürich', Munich: 'München', Rome: 'Rom', Brussels: 'Brüssel', Prague: 'Prag', Warsaw: 'Warschau', Lisbon: 'Lissabon', Copenhagen: 'Kopenhagen', Moscow: 'Moskau' };
  const c = DE[city] || city;
  return { city: c, adj: c === 'Wien' ? 'Wiener Zeit' : 'Zeit ' + c };
}
