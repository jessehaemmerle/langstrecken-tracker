#!/usr/bin/env node
// Refresh data/races.json and data/kalender.ics from the Wikipedia season pages.
//   node scripts/update.mjs                      fetch live (GitHub Action)
//   node scripts/update.mjs --fixtures DIR       read DIR/<title>.wikitext instead (tests, offline)
//   node scripts/update.mjs --now 2026-12-16     pretend another date
// A series whose page fails or parses to far fewer races than before keeps its previous races.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SERIES, CURATED } from './series.mjs';
import { buildSeries, mergeAcross } from './build.mjs';
import { CIRCUITS, LANDS } from './circuits.mjs';
import { toIcs } from './ics.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const FIXTURES = opt('--fixtures');
const NOW = opt('--now') ? Date.parse(opt('--now')) : Date.now();
const OUT = opt('--out') || path.join(ROOT, 'data');
const UA = process.env.WIKI_UA || 'langstrecken-tracker/1.0 (GitHub Actions; race calendar for a static site)';

const fileOf = title => title.replace(/[^A-Za-z0-9]+/g, '_') + '.wikitext';

// Fetch up to 50 pages in one request; returns { title: { text, revised } }, missing pages left out.
async function fetchPages(titles) {
  if (FIXTURES) {
    const out = {};
    for (const t of titles) {
      const f = path.join(FIXTURES, fileOf(t));
      if (fs.existsSync(f)) out[t] = { text: fs.readFileSync(f, 'utf8'), revised: null };
    }
    return out;
  }
  try {
    return await viaApi(titles);
  } catch (e) {
    console.log(`API: ${e.message} – lese die Seiten einzeln (action=raw, aus dem Cache).`);
    return await viaRaw(titles);
  }
}

export class NetworkError extends Error {}
const sleep = ms => new Promise(r => setTimeout(r, ms));

// GET with retries; honours Retry-After on 429/503. 404 returns null.
async function get(url, as) {
  let last;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA }, signal: AbortSignal.timeout(30000) });
      if (res.status === 404) return null;
      if (res.ok) return as === 'json' ? await res.json() : await res.text();
      last = new Error('HTTP ' + res.status);
      const ra = +res.headers.get('retry-after');
      await sleep(Math.min(60, ra > 0 ? ra : 5 * 2 ** attempt) * 1000);
    } catch (e) { last = e; await sleep(3000 * 2 ** attempt); }
  }
  throw new NetworkError('Wikipedia nicht erreichbar: ' + last.message);
}

// All pages in one API request (at most 50 titles each).
async function viaApi(titles) {
  const out = {};
  for (let i = 0; i < titles.length; i += 50) {
    const batch = titles.slice(i, i + 50);
    const json = await get('https://en.wikipedia.org/w/api.php?' + new URLSearchParams({
      action: 'query', prop: 'revisions', rvprop: 'content|timestamp', rvslots: 'main',
      format: 'json', formatversion: '2', redirects: '1', maxlag: '5', titles: batch.join('|'),
    }), 'json');
    if (!json || !json.query) throw new NetworkError('Antwort ohne Seiten' + (json && json.error ? ': ' + json.error.code : ''));
    const back = {};
    for (const n of json.query.normalized || []) back[n.to] = n.from;
    for (const r of json.query.redirects || []) back[r.to] = back[r.from] || r.from;
    for (const p of json.query.pages || []) {
      if (p.missing || !p.revisions) continue;
      const rev = p.revisions[0];
      out[back[p.title] || p.title] = { text: rev.slots.main.content, revised: rev.timestamp };
    }
  }
  return out;
}

// One page at a time from the cached raw view, slower but rarely throttled.
async function viaRaw(titles) {
  const out = {};
  for (const t of titles) {
    const text = await get('https://en.wikipedia.org/w/index.php?' + new URLSearchParams({ title: t.replace(/ /g, '_'), action: 'raw' }), 'text');
    if (text && !/^#REDIRECT/i.test(text)) out[t] = { text, revised: null };
    await sleep(700);
  }
  return out;
}

function readJson(f, fallback) {
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return fallback; }
}

export async function update() {
  const year = new Date(NOW).getUTCFullYear();
  // From August on, next season's pages too (calendars come out in summer and autumn).
  const years = new Date(NOW).getUTCMonth() >= 7 ? [year, year + 1] : [year];
  const jobs = SERIES.flatMap(cfg => years.map(y => ({ cfg, y, title: cfg.page(y) })));
  const pages = await fetchPages(jobs.map(j => j.title));
  const prev = readJson(path.join(OUT, 'races.json'), { events: [], sources: [] });

  const events = [], sources = [];
  for (const { cfg, y, title } of jobs) {
    const page = pages[title];
    const before = prev.events.filter(e => e.series.includes(cfg.id) && e.year === y && e.source !== 'kuratiert');
    const src = { series: cfg.id, name: cfg.name, cat: cfg.cat, year: y, title, url: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(title.replace(/ /g, '_')), revised: page ? page.revised : null };
    if (!page) {
      src.status = before.length ? 'alt' : 'keine Seite';
      src.events = before.length;
      events.push(...before.map(e => ({ ...e, series: [cfg.id], seriesName: cfg.name })));
      if (before.length || !cfg.optional) sources.push(src);
      continue;
    }
    const { events: got, error } = buildSeries(cfg, page.text, y);
    if (error || got.length < Math.ceil(before.length * 0.5)) {
      src.status = 'Fehler: ' + (error || `nur ${got.length} statt ${before.length} Rennen erkannt`);
      src.events = before.length;
      events.push(...before.map(e => ({ ...e, series: [cfg.id], seriesName: cfg.name })));
    } else {
      src.status = 'ok';
      src.events = got.length;
      events.push(...got.map(e => ({ ...e, year: y, source: title })));
    }
    sources.push(src);
  }

  // Curated races only until a season page lists the same circuit for that series.
  for (const c of CURATED) {
    const covered = events.some(e => e.series.includes(c.series) && e.circuitId === c.circuit && Math.abs(Date.parse(e.start) - Date.parse(c.start)) < 10 * 864e5);
    if (covered) continue;
    const cfg = SERIES.find(s => s.id === c.series), k = CIRCUITS.find(x => x.id === c.circuit), land = LANDS[k.cc];
    const start = Date.parse(c.start);
    events.push({
      id: `${c.series}-${new Date(start).getUTCFullYear()}-${c.circuit}`.toLowerCase(), series: [c.series], seriesName: cfg.name, cat: cfg.cat,
      name: c.name, short: k.short, title: c.name, round: null, circuit: k.name, circuitId: k.id, place: k.place,
      cc: k.cc, land: land[0], colors: land[1], tz: k.tz, lat: k.lat, lon: k.lon, len: k.len, turns: k.turns,
      firstDay: c.start, from: c.start.slice(0, 10), to: new Date(start + c.hours * 36e5).toISOString().slice(0, 10),
      start: new Date(start).toISOString(), end: new Date(start + c.hours * 36e5).toISOString(),
      hours: c.hours, hoursKnown: true, races: 1, raceHours: c.hours, touring: false, estimated: true, classes: cfg.classes,
      url: c.url, year: new Date(start).getUTCFullYear(), source: 'kuratiert', note: c.note,
    });
  }

  // Keep this year's races and everything later; one event per race even when two series share it.
  const from = Date.UTC(year, 0, 1);
  const merged = mergeAcross(events.filter(e => Date.parse(e.end) >= from));
  const ids = new Set();
  for (const e of merged) { let id = e.id, n = 2; while (ids.has(id)) id = e.id + '-' + n++; ids.add(id); e.id = id; }

  const total = merged.length, prevTotal = prev.events.filter(e => Date.parse(e.end) >= from).length;
  if (prevTotal && total < prevTotal * 0.5) throw new Error(`Nur ${total} Rennen statt bisher ${prevTotal} – nichts geschrieben.`);
  for (const e of merged) validate(e);

  const out = { generated: new Date(NOW).toISOString(), sources, events: merged };
  const before = JSON.stringify({ ...prev, generated: null });
  const after = JSON.stringify({ ...out, generated: null });
  fs.mkdirSync(OUT, { recursive: true });
  if (before !== after || !fs.existsSync(path.join(OUT, 'races.json'))) {
    fs.writeFileSync(path.join(OUT, 'races.json'), JSON.stringify(out, null, 1) + '\n');
    fs.writeFileSync(path.join(OUT, 'kalender.ics'), toIcs(merged, new Date(NOW)));
    console.log(`races.json: ${total} Rennen geschrieben`);
  } else console.log(`races.json: unverändert (${total} Rennen)`);
  for (const s of sources) console.log(`  ${s.series.padEnd(5)} ${s.year} ${String(s.events).padStart(3)}  ${s.status}`);
  return out;
}

function validate(e) {
  const s = Date.parse(e.start), en = Date.parse(e.end);
  if (!(s > 0 && en > s)) throw new Error('Ungültige Zeiten: ' + e.id);
  if (en - s > 4 * 864e5) throw new Error('Rennen länger als 4 Tage: ' + e.id);
  if (!e.name || !e.tz || !e.colors || !e.colors.length) throw new Error('Unvollständig: ' + e.id);
  try { new Intl.DateTimeFormat('en', { timeZone: e.tz }); } catch { throw new Error('Unbekannte Zeitzone ' + e.tz + ' bei ' + e.id); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  update().catch(e => {
    // No network: keep the last data and let the site deploy; anything else is a real error.
    if (e instanceof NetworkError) { console.log('::warning::' + e.message + ' – letzter Stand bleibt.'); process.exit(0); }
    console.error(e.message); process.exit(1);
  });
}
