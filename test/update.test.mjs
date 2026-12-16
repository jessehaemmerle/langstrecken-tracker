import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { toIcs } from '../scripts/ics.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const run = (fixtures, out) => execFileSync('node', [path.join(ROOT, 'scripts/update.mjs'), '--fixtures', fixtures, '--now', '2026-12-16', '--out', out], { encoding: 'utf8' });
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'lt-'));

test('update writes races.json and the calendar, and is idempotent', () => {
  const out = tmp();
  run(path.join(ROOT, 'test/fixtures'), out);
  const data = JSON.parse(fs.readFileSync(path.join(out, 'races.json'), 'utf8'));
  assert.ok(data.events.length >= 70, 'about 78 races expected');
  assert.ok(data.events.some(e => e.cat === 'tour') && data.events.some(e => e.cat === 'lang'));
  const ids = data.events.map(e => e.id);
  assert.equal(new Set(ids).size, ids.length, 'ids are unique');
  for (let i = 1; i < data.events.length; i++) assert.ok(data.events[i - 1].start <= data.events[i].start, 'sorted by start');
  assert.match(fs.readFileSync(path.join(out, 'kalender.ics'), 'utf8'), /BEGIN:VEVENT[\s\S]*24h Le Mans/);
  const again = run(path.join(ROOT, 'test/fixtures'), out);
  assert.match(again, /unverändert/);
});

test('a broken page keeps the races from the last good run', () => {
  const out = tmp();
  run(path.join(ROOT, 'test/fixtures'), out);
  const broken = tmp();
  for (const f of fs.readdirSync(path.join(ROOT, 'test/fixtures'))) fs.copyFileSync(path.join(ROOT, 'test/fixtures', f), path.join(broken, f));
  fs.writeFileSync(path.join(broken, '2027_FIA_World_Endurance_Championship.wikitext'), 'Vandalised page without a table');
  const log = run(broken, out);
  assert.match(log, /WEC\s+2027\s+9\s+Fehler/);
  const data = JSON.parse(fs.readFileSync(path.join(out, 'races.json'), 'utf8'));
  assert.equal(data.events.filter(e => e.series.includes('WEC')).length, 9);
});

test('the curated Kyalami race stays until a 24H Series page lists it', () => {
  const out = tmp();
  run(path.join(ROOT, 'test/fixtures'), out);
  const data = JSON.parse(fs.readFileSync(path.join(out, 'races.json'), 'utf8'));
  const k = data.events.find(e => e.circuitId === 'kyalami');
  assert.equal(k.source, 'kuratiert');
  assert.equal(k.start, '2027-01-09T11:00:00.000Z');
});

test('calendar lines are folded at 75 octets and escaped', () => {
  const ics = toIcs([{ id: 'x', start: '2027-01-01T10:00:00Z', end: '2027-01-01T12:00:00Z', name: 'Ä'.repeat(60), seriesName: 'WEC', circuit: 'A, B', land: 'C', round: '1', estimated: true, url: 'https://e.x', cat: 'lang' }]);
  for (const line of ics.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, line);
  assert.match(ics, /LOCATION:A\\, B\\, C/);
});

test('a broken page does not grow the shared race name run after run', () => {
  const out = tmp();
  run(path.join(ROOT, 'test/fixtures'), out);
  const broken = tmp();
  for (const f of fs.readdirSync(path.join(ROOT, 'test/fixtures'))) fs.copyFileSync(path.join(ROOT, 'test/fixtures', f), path.join(broken, f));
  fs.writeFileSync(path.join(broken, '2027_GT_World_Challenge_Europe_Endurance_Cup.wikitext'), 'broken');
  run(broken, out); run(broken, out);
  assert.match(run(broken, out), /unverändert/);
  const spa = JSON.parse(fs.readFileSync(path.join(out, 'races.json'), 'utf8')).events.find(e => e.circuitId === 'spa' && e.hours === 24);
  assert.equal(spa.seriesName, 'GTWC Endurance · IGTC');
});

test('New Year: last season dropping out does not count as a collapse', () => {
  const out = tmp();
  run(path.join(ROOT, 'test/fixtures'), out);
  const f = path.join(out, 'races.json'), d = JSON.parse(fs.readFileSync(f, 'utf8'));
  const old = Array.from({ length: 200 }, (_, i) => ({ ...d.events[0], id: 'old-' + i, start: '2026-05-01T10:00:00.000Z', end: '2026-05-01T14:00:00.000Z', year: 2026 }));
  fs.writeFileSync(f, JSON.stringify({ ...d, events: [...old, ...d.events] }));
  const log = execFileSync('node', [path.join(ROOT, 'scripts/update.mjs'), '--fixtures', path.join(ROOT, 'test/fixtures'), '--now', '2027-01-02', '--out', out], { encoding: 'utf8' });
  assert.match(log, /Rennen geschrieben/);
});
