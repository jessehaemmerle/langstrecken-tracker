// Season page wikitext -> race events. Pure functions; update.mjs does the fetching and writing.
import { findCalendarTable, parseTable, clean, firstLink, flagCode, stripRefs, mapCoordinates, parseDateRange, parseHours } from './wikitext.mjs';
import { findCircuit, FLAG_CC, LANDS, zoneFor } from './circuits.mjs';

const DAY = 86400000;
const norm = s => clean(s).toLowerCase().replace(/[^a-z0-9äöüé ]/g, ' ').replace(/\s+/g, ' ').trim();
const slug = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Wall-clock time in a zone -> UTC ms (iterates twice to settle on DST edges).
export function zonedToUtc(dateIso, hhmm, tz) {
  const [y, m, d] = dateIso.split('-').map(Number), [h, mi] = hhmm.split(':').map(Number);
  const want = Date.UTC(y, m - 1, d, h, mi);
  let t = want;
  for (let k = 0; k < 3; k++) t = want - (wall(t, tz) - t);
  return t;
}
const FMT = new Map();
function wall(ms, tz) {
  if (!FMT.has(tz)) FMT.set(tz, new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }));
  const p = {};
  for (const { type, value } of FMT.get(tz).formatToParts(ms)) p[type] = +value;
  return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute);
}
const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

// Header text -> role of each column.
function columns(header) {
  const names = header.map(c => clean(c.text).toLowerCase());
  const find = re => names.findIndex(n => re.test(n));
  const raceDates = names.map((n, i) => (/^race \d/.test(n) ? i : -1)).filter(i => i >= 0);
  const event = find(/^event$|^race name$|^name$/);
  return {
    round: find(/^(rnd|round)\.?$/),
    race: event >= 0 ? event : find(/^race$/),
    circuit: find(/circuit|venue|track/),
    location: find(/^location/),
    date: raceDates.length ? -1 : find(/^dates?$|^date\b/),
    raceDates,
    length: find(/length|duration/),
    classes: find(/^classes?$/),
    series: find(/^series$/),
  };
}

// One season page -> events of that series.
export function buildSeries(cfg, wikitext, year) {
  const table = findCalendarTable(wikitext);
  if (!table) return { events: [], error: 'Keine Kalendertabelle gefunden' };
  const grid = parseTable(table);
  const hi = grid.findIndex(r => r.length && r.every(c => c.header));
  if (hi < 0) return { events: [], error: 'Keine Kopfzeile gefunden' };
  const col = columns(grid[hi]);
  if (col.circuit < 0 || (col.date < 0 && !col.raceDates.length)) return { events: [], error: 'Spalten Strecke/Datum fehlen' };
  const pins = mapCoordinates(wikitext);
  const yearFor = cfg.crossYear ? (m => (m >= 7 ? year - 1 : year)) : () => year;
  const cell = i => (i >= 0 ? (r => (r[i] ? r[i].text : '')) : () => '');

  // Rows -> one record per race (BTCC/Supercars rows repeat the weekend via rowspan).
  const rows = [];
  for (const r of grid.slice(hi + 1)) {
    if (r.length && new Set(r).size === 1) continue; // section or source row spanning the table
    const raw = { race: cell(col.race)(r), circuit: cell(col.circuit)(r), location: cell(col.location)(r), length: cell(col.length)(r), classes: cell(col.classes)(r), series: cell(col.series)(r), round: cell(col.round)(r) };
    let dates;
    if (col.raceDates.length) {
      const ds = col.raceDates.map(i => parseDateRange(r[i] ? r[i].text : '', yearFor)).filter(Boolean);
      if (!ds.length) continue;
      dates = { from: ds[0].from, to: ds[ds.length - 1].to };
    } else dates = parseDateRange(cell(col.date)(r), yearFor);
    if (!dates) continue;
    const raceName = clean(raw.race);
    if (!clean(raw.circuit)) continue;
    if (/prologue|test day|official test|\btest\b/i.test(raceName)) continue;
    if (col.series >= 0 && !/endurance/i.test(clean(raw.series))) continue;
    if (/^\d+$/.test(raceName) && col.race >= 0 && col.race !== col.circuit) raw.race = '';
    rows.push({ raw, dates, raceName: clean(raw.race), races: col.raceDates.length || 1 });
  }

  // Group rows of one weekend: same circuit cell and dates within 3 days.
  const groups = [];
  for (const row of rows) {
    const key = norm(row.raw.circuit);
    const g = groups.find(g => g.key === key && daysBetween(g.dates.to, row.dates.from) <= 3 && daysBetween(row.dates.to, g.dates.from) <= 3);
    if (g) {
      g.rows.push(row);
      if (row.dates.from < g.dates.from) g.dates.from = row.dates.from;
      if (row.dates.to > g.dates.to) g.dates.to = row.dates.to;
      g.races += row.races;
    } else groups.push({ key, rows: [row], dates: { ...row.dates }, races: row.races });
  }

  const events = groups.map(g => makeEvent(cfg, g, pins, year));
  return { events, error: null };
}

function makeEvent(cfg, g, pins, year) {
  const first = g.rows[0].raw;
  const circuitText = clean(first.circuit), link = firstLink(first.circuit), locText = clean(first.location);
  const known = findCircuit([circuitText, link, locText]);
  const flag = flagCode(first.circuit) || flagCode(first.race) || flagCode(first.location);
  const pin = (link && pins[link.toLowerCase()]) || pins[circuitText.toLowerCase()] || fuzzyPin(pins, [link, circuitText, locText]);
  const cc = known ? known.cc : (FLAG_CC[(flag || '').toLowerCase()] || cfg.defaultCc || 'xx');
  const lat = known ? known.lat : pin ? pin.lat : null, lon = known ? known.lon : pin ? pin.lon : null;
  const tz = known ? known.tz : zoneFor(cc, lon ?? 0, lat ?? 0);
  const circuitId = known ? known.id : slug(link || circuitText);

  const raceName = g.rows[0].raceName;
  const special = (cfg.special || []).find(s => s.name.test(raceName)) || {};
  const pageHours = parseHours(first.length) ?? parseHours(raceName);
  const touring = cfg.cat === 'tour' && !special.hours;
  const races = special.races ?? (touring ? Math.max(g.races, cfg.races || 1) : g.races);
  // hours: one race; raceHours: the whole weekend (for the per-month chart).
  const hours = special.hours ?? (touring ? +(cfg.raceMin / 60).toFixed(2) : (pageHours ?? cfg.hours));
  const raceHours = +(races * hours).toFixed(2);

  // Race day and local start time.
  const dayRule = special.day || cfg.day;
  const span = daysBetween(g.dates.from, g.dates.to);
  let raceDay = g.dates.to;
  if (dayRule === 'first') raceDay = g.dates.from;
  else if (dayRule === 'second') raceDay = span >= 1 ? addDays(g.dates.from, 1) : g.dates.from;
  if (!touring && hours >= 20 && span >= 1) raceDay = addDays(g.dates.to, -1);
  if (!touring && races > 1) raceDay = g.dates.from; // double header: one race a day
  const local = special.start || (cfg.starts && cfg.starts[circuitId]) || cfg.start;
  const start = zonedToUtc(raceDay, local, tz);
  let end;
  if (!touring) end = (races > 1 ? zonedToUtc(g.dates.to, local, tz) : start) + hours * 3600000;
  else if (raceDay !== g.dates.to) end = zonedToUtc(g.dates.to, cfg.lastRace || local, tz) + cfg.raceMin * 60000;
  else end = start + Math.max((cfg.span || 0) * 3600000, cfg.raceMin * 60000);

  const name = displayName(cfg, raceName, known, circuitText, hours, pageHours != null || !!special.hours);
  const raceLink = allLinks(first.race).find(l => !/^\d{4} /.test(l) && /race|hour|le mans|grand prix|km|500|1000|sprint|classic|challenge|battle|bricks|petit/i.test(l));
  const url = raceLink ? 'https://en.wikipedia.org/wiki/' + encodeURIComponent(raceLink.replace(/ /g, '_')) : null;
  const land = LANDS[cc] || [locText.split(',').pop().trim() || cc.toUpperCase(), ['#FFFFFF', '#8A8F98']];

  return {
    id: `${cfg.id}-${year}-${circuitId}-${raceDay.slice(5)}`.toLowerCase(),
    series: [cfg.id], seriesName: cfg.name, cat: cfg.cat,
    name, short: known ? known.short : shortName(circuitText),
    title: raceName || null,
    round: clean(first.round) || null,
    circuit: known ? known.name : circuitText.split(',')[0], circuitId, place: known ? known.place : (locText.split(',')[0] || ''),
    cc, land: land[0], colors: land[1], tz, lat, lon,
    len: known ? known.len : null, turns: known ? known.turns : null,
    from: g.dates.from, to: g.dates.to, firstDay: new Date(zonedToUtc(g.dates.from, '12:00', tz)).toISOString(),
    start: new Date(start).toISOString(), end: new Date(end).toISOString(),
    hours: +hours.toFixed(2), hoursKnown: pageHours != null || !!special.hours || touring, races, raceHours,
    touring, estimated: true,
    classes: clean(first.classes) && !/^(tb[ac]|all)$/i.test(clean(first.classes)) ? clean(first.classes).replace(/,\s*/g, ' · ') : cfg.classes,
    url: url || cfg.url,
  };
}

// Map pin whose label or link appears in the circuit's names (e.g. "Mugello" in "Mugello Circuit").
function fuzzyPin(pins, names) {
  const hay = names.filter(Boolean).map(n => n.toLowerCase());
  const key = Object.keys(pins).filter(k => k.length >= 4).sort((a, b) => b.length - a.length).find(k => hay.some(h => h.includes(k) || k.includes(h)));
  return key ? pins[key] : null;
}

// "Autodromo Nazionale Monza" -> "Monza", "Circuit Ricardo Tormo" -> "Ricardo Tormo".
export function shortName(s) {
  const t = s.split(',')[0].replace(/\(.*?\)/g, '').replace(/\b(circuit(o)?( de| of| di)?|autodromo|autódromo|international(e)?|internazionale|internacional|nazionale|motor ?racing|motorsport(s)? park|raceway|speedway|racing course|race ?track|world|grand prix|gp|park|ring\b(?=.)|de la|del|de)\b/gi, ' ').replace(/\s+/g, ' ').trim();
  return t || s.split(',')[0].trim();
}

const allLinks = s => [...stripRefs(s || '').matchAll(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]/g)].map(m => m[1].trim());

// German, compact names like the widget: "6h Spa", "24h Le Mans", "DTM Norisring".
function displayName(cfg, raceName, known, circuitText, hours, hoursKnown) {
  const place = known ? known.short : shortName(circuitText);
  const label = cfg.id === 'SC' ? 'Supercars' : cfg.name;
  if (/petit le mans/i.test(raceName)) return 'Petit Le Mans';
  if (/1812/.test(raceName)) return '1812 km Katar';
  if (/bathurst 1000/i.test(raceName)) return 'Bathurst 1000';
  if (/\b500\b/.test(raceName)) return `${place} 500`;
  if (cfg.cat === 'tour') return `${label} ${place}`;
  const km = raceName.match(/(\d{3,4})\s*km\b/i);
  if (km) return `${km[1]} km ${place}`;
  if (hoursKnown && Number.isInteger(hours) && hours >= 3) return `${hours}h ${place}`;
  return `${label} ${place}`;
}

// Same race in two series (Spa 24 Hours: IGTC and GTWC) -> one event listing both.
export function mergeAcross(events) {
  const out = [];
  for (const e of events.sort((a, b) => a.start.localeCompare(b.start))) {
    const twin = out.find(o => o.circuitId === e.circuitId && Math.abs(Date.parse(o.start) - Date.parse(e.start)) < 2 * DAY && Math.abs(o.hours - e.hours) < 1);
    if (twin) { for (const s of e.series) if (!twin.series.includes(s)) twin.series.push(s); twin.seriesName += ' · ' + e.seriesName; }
    else out.push({ ...e, series: [...e.series] });
  }
  return out;
}
