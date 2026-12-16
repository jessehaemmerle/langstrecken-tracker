// iCalendar feed of all races, so a phone calendar can subscribe and stay current.
const esc = s => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const stamp = d => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

// Lines longer than 75 octets are folded (RFC 5545 §3.1).
function fold(line) {
  const out = [];
  let cur = '', bytes = 0;
  for (const ch of line) {
    const b = Buffer.byteLength(ch);
    if (bytes + b > 74) { out.push(cur); cur = ' '; bytes = 1; }
    cur += ch; bytes += b;
  }
  out.push(cur);
  return out.join('\r\n');
}

export function toIcs(events, now = new Date()) {
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//langstrecken-tracker//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:Langstrecke & Tourenwagen', 'X-WR-TIMEZONE:Europe/Vienna', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H',
  ];
  for (const e of events) {
    lines.push(
      'BEGIN:VEVENT',
      'UID:' + e.id + '@langstrecken-tracker',
      'DTSTAMP:' + stamp(now),
      'DTSTART:' + stamp(e.start),
      'DTEND:' + stamp(e.end),
      'SUMMARY:' + esc(`${e.name} · ${e.seriesName}`),
      'LOCATION:' + esc(`${e.circuit}, ${e.land}`),
      'DESCRIPTION:' + esc(`${e.seriesName}${e.round ? ' · Runde ' + e.round : ''}\n${e.estimated ? 'Startzeit geschätzt, die Veranstalter bestätigen sie später.\n' : ''}${e.url}`),
      'URL:' + e.url,
      'CATEGORIES:' + (e.cat === 'tour' ? 'Tourenwagen' : 'Langstrecke'),
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
