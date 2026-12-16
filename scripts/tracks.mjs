#!/usr/bin/env node
// Fetch circuit outlines from OpenStreetMap (Overpass API) for circuits that have none yet.
// Writes data/tracks.json: { circuitId: { vb, d, src } }, drawn north up and scaled to 1000 units.
// An outline is kept only if its length fits the known lap length, so street circuits (not mapped
// as raceway) and odd results fall back to the chequered flag instead of a wrong drawing.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CIRCUITS } from './circuits.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');
const ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const UA = process.env.WIKI_UA || 'langstrecken-tracker/1.0 (GitHub Actions; race calendar for a static site)';
const RETRY_DAYS = 30;
const PER_RUN = 12;
const BUDGET_MS = 6 * 60 * 1000; // stop fetching after 6 minutes; the next run continues

const SKIP_TAG = { raceway: /pit|kart|drag|motocross|test/i, sport: /kart|motocross|dog|horse|cycl|bmx|speedway/i, service: /./, area: /yes/ };
const SKIP_NAME = /pit|boxen|box lane|kart|drift|skid|paddock|motocross|drag|rallycross|off.?road|test track|stock car|oval track|go.?cart|service/i;

const R = 6371000, rad = Math.PI / 180;
const dist = (a, b) => { const x = (b.lon - a.lon) * rad * Math.cos((a.lat + b.lat) / 2 * rad), y = (b.lat - a.lat) * rad; return Math.hypot(x, y) * R; };
const lengthOf = geom => geom.reduce((s, p, i) => (i ? s + dist(geom[i - 1], p) : 0), 0);

// Overpass JSON (out body geom) -> { vb, d } or null.
export function outlineFrom(json, lapKm) {
  const ways = (json.elements || []).filter(w => w.type === 'way' && w.geometry && w.nodes && w.tags && w.tags.highway === 'raceway')
    .filter(w => !Object.entries(SKIP_TAG).some(([k, re]) => w.tags[k] && re.test(w.tags[k])) && !SKIP_NAME.test(w.tags.name || ''));
  if (!ways.length) return null;
  // Connected components over shared nodes.
  const parent = ways.map((_, i) => i);
  const find = i => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const byNode = new Map();
  ways.forEach((w, i) => w.nodes.forEach(n => { if (byNode.has(n)) parent[find(i)] = find(byNode.get(n)); else byNode.set(n, i); }));
  const comps = new Map();
  ways.forEach((w, i) => { const r = find(i); if (!comps.has(r)) comps.set(r, []); comps.get(r).push(w); });
  const scored = [...comps.values()].map(ws => ({ ws, m: ws.reduce((s, w) => s + lengthOf(w.geometry), 0) }));
  const target = lapKm ? lapKm * 1000 : null;
  const ok = c => (target ? c.m >= target * 0.7 && c.m <= target * 2.4 : c.m >= 1200 && c.m <= 30000);
  const pick = scored.filter(ok).sort((a, b) => (target ? Math.abs(a.m - target) - Math.abs(b.m - target) : b.m - a.m))[0];
  if (!pick) return null;

  // Chain ways that meet end to end, so the ribbon has few seams.
  const lines = pick.ws.map(w => ({ nodes: [...w.nodes], geom: [...w.geometry] }));
  for (let merged = true; merged;) {
    merged = false;
    outer: for (let i = 0; i < lines.length; i++) for (let j = 0; j < lines.length; j++) {
      if (i === j) continue;
      const a = lines[i], b = lines[j], aEnd = a.nodes.at(-1), aStart = a.nodes[0];
      if (aStart === aEnd) continue;
      let nb = null;
      if (b.nodes[0] === aEnd) nb = b;
      else if (b.nodes.at(-1) === aEnd) nb = { nodes: [...b.nodes].reverse(), geom: [...b.geom].reverse() };
      if (!nb) continue;
      a.nodes.push(...nb.nodes.slice(1)); a.geom.push(...nb.geom.slice(1));
      lines.splice(j, 1); merged = true; break outer;
    }
  }

  // Project north up, scale the longer side to 1000, simplify.
  const all = lines.flatMap(l => l.geom);
  const lat0 = all.reduce((s, p) => s + p.lat, 0) / all.length, k = Math.cos(lat0 * rad);
  const xy = p => [p.lon * k, -p.lat];
  const pts = all.map(xy), minX = Math.min(...pts.map(p => p[0])), maxX = Math.max(...pts.map(p => p[0])), minY = Math.min(...pts.map(p => p[1])), maxY = Math.max(...pts.map(p => p[1]));
  const s = 1000 / Math.max(maxX - minX, maxY - minY);
  const W = Math.round((maxX - minX) * s), H = Math.round((maxY - minY) * s);
  const d = lines.map(l => {
    const p = simplify(l.geom.map(g => { const [x, y] = xy(g); return [(x - minX) * s, (y - minY) * s]; }), 2.5);
    const closed = l.nodes[0] === l.nodes.at(-1);
    return 'M' + p.map(q => q.map(v => Math.round(v)).join(',')).join(' L') + (closed ? ' Z' : '');
  }).join(' ');
  return { vb: `-70 -70 ${W + 140} ${H + 140}`, d, m: Math.round(pick.m) };
}

// Douglas–Peucker.
export function simplify(p, tol) {
  if (p.length < 3) return p;
  const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1;
  const stack = [[0, p.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let best = 0, idx = -1;
    const [ax, ay] = p[a], [bx, by] = p[b], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
    for (let i = a + 1; i < b; i++) {
      const dd = L ? Math.abs(dy * p[i][0] - dx * p[i][1] + bx * ay - by * ax) / L : Math.hypot(p[i][0] - ax, p[i][1] - ay);
      if (dd > best) { best = dd; idx = i; }
    }
    if (best > tol) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return p.filter((_, i) => keep[i]);
}

// Overpass asks for few parallel requests; it answers overload with XML/HTML or 429, so wait and retry.
async function overpass(lat, lon, radius) {
  const q = `[out:json][timeout:60];way["highway"="raceway"](around:${radius},${lat},${lon});out body geom;`;
  let last;
  for (const [i, url] of [ENDPOINTS[0], ENDPOINTS[0], ...ENDPOINTS.slice(1)].entries()) {
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q), signal: AbortSignal.timeout(70000) });
      const text = await res.text();
      if (!res.ok || !text.trimStart().startsWith('{')) throw new Error(res.ok ? 'Overpass ausgelastet' : 'HTTP ' + res.status);
      return JSON.parse(text);
    } catch (e) { last = e; await new Promise(r => setTimeout(r, i === 0 ? 15000 : 3000)); }
  }
  throw last;
}

async function main() {
  const races = JSON.parse(fs.readFileSync(path.join(DATA, 'races.json'), 'utf8'));
  const tracksFile = path.join(DATA, 'tracks.json'), missFile = path.join(DATA, 'tracks-missing.json');
  const tracks = JSON.parse(fs.readFileSync(tracksFile, 'utf8'));
  const missing = fs.existsSync(missFile) ? JSON.parse(fs.readFileSync(missFile, 'utf8')) : {};
  const now = Date.now();
  // Circuits of coming races first; finished ones are not needed any more.
  const wanted = [...new Map(races.events.filter(e => e.lat != null && !tracks[e.circuitId] && Date.parse(e.end) > now).sort((a, b) => a.start.localeCompare(b.start)).map(e => [e.circuitId, e])).values()]
    .filter(e => !missing[e.circuitId] || now - Date.parse(missing[e.circuitId].tried) > RETRY_DAYS * 864e5)
    .slice(0, PER_RUN);
  let added = 0;
  const t0 = Date.now();
  for (const e of wanted) {
    if (Date.now() - t0 > BUDGET_MS) { console.log('Zeitbudget erreicht, Rest beim nächsten Lauf.'); break; }
    const known = CIRCUITS.find(c => c.id === e.circuitId);
    const lap = e.len || null;
    const radius = Math.round(Math.max(1500, (lap || 4) * 1000 * 0.42));
    try {
      const json = await overpass(known ? known.lat : e.lat, known ? known.lon : e.lon, radius);
      const o = outlineFrom(json, lap);
      if (o) { tracks[e.circuitId] = { vb: o.vb, d: o.d, src: 'OpenStreetMap (ODbL)' }; delete missing[e.circuitId]; added++; console.log(`+ ${e.circuitId} (${(o.m / 1000).toFixed(2)} km)`); }
      else { missing[e.circuitId] = { tried: new Date(now).toISOString(), why: 'kein passender Streckenverlauf' }; console.log(`- ${e.circuitId}: kein passender Streckenverlauf`); }
    } catch (err) {
      console.log(`! ${e.circuitId}: ${err.message}`);
    }
    await new Promise(r => setTimeout(r, 5000));
  }
  if (added) fs.writeFileSync(tracksFile, JSON.stringify(tracks, null, 1) + '\n');
  fs.writeFileSync(missFile, JSON.stringify(missing, null, 1) + '\n');
  console.log(`Strecken: ${Object.keys(tracks).length} vorhanden, ${added} neu, ${Object.keys(missing).length} ohne Umriss`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main().catch(e => { console.error(e.message); process.exit(1); });
