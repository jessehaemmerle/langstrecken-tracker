import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseDateRange, parseHours, clean, parseTable, findCalendarTable, mapCoordinates, splitCell } from '../scripts/wikitext.mjs';
import { buildSeries, mergeAcross, zonedToUtc } from '../scripts/build.mjs';
import { SERIES } from '../scripts/series.mjs';

const fx = title => fs.readFileSync(new URL('./fixtures/' + title.replace(/[^A-Za-z0-9]+/g, '_') + '.wikitext', import.meta.url), 'utf8');
const series = id => SERIES.find(s => s.id === id);
const build = (id, y = 2027) => buildSeries(series(id), fx(series(id).page(y)), y);

test('dates in every format the season pages use', () => {
  const y = 2027;
  assert.deepEqual(parseDateRange('27 March', y), { from: '2027-03-27', to: '2027-03-27' });
  assert.deepEqual(parseDateRange('12–13 June', y), { from: '2027-06-12', to: '2027-06-13' });
  assert.deepEqual(parseDateRange('January 30/31', y), { from: '2027-01-30', to: '2027-01-31' });
  assert.deepEqual(parseDateRange('March 20', y), { from: '2027-03-20', to: '2027-03-20' });
  assert.deepEqual(parseDateRange('8/9 March', y), { from: '2027-03-08', to: '2027-03-09' });
  assert.deepEqual(parseDateRange('30 July – 1 August', y), { from: '2027-07-30', to: '2027-08-01' });
  assert.deepEqual(parseDateRange('26-28 February', y), { from: '2027-02-26', to: '2027-02-28' });
  assert.deepEqual(parseDateRange('14 November 2026', y), { from: '2026-11-14', to: '2026-11-14' });
  assert.deepEqual(parseDateRange('July 30 – August 1', y), { from: '2027-07-30', to: '2027-08-01' });
  assert.deepEqual(parseDateRange('30 December – 2 January', y), { from: '2026-12-30', to: '2027-01-02' });
  assert.equal(parseDateRange('TBA', y), null);
  assert.equal(parseDateRange('', y), null);
  // Cross-year seasons take the year from the month.
  assert.deepEqual(parseDateRange('5 December', m => (m >= 7 ? 2026 : 2027)), { from: '2026-12-05', to: '2026-12-05' });
});

test('race length from names and length columns', () => {
  assert.equal(parseHours('6 Hours of Spa-Francorchamps'), 6);
  assert.equal(parseHours('24 hours'), 24);
  assert.ok(Math.abs(parseHours('1 hour, 40 minutes') - 5 / 3) < 1e-9);
  assert.equal(parseHours("[[Meguiar's]] [[Bathurst 12 Hour]]"), 12);
  assert.equal(parseHours('[[Qatar 1812 km]]'), 10);
  assert.equal(parseHours('Motul Petit Le Mans'), 10);
  assert.equal(parseHours('TBC'), null);
});

test('cleaning wikitext keeps the visible words', () => {
  assert.equal(clean('{{flagicon|AUT}} [[Red Bull Ring]]'), 'Red Bull Ring');
  assert.equal(clean('{{nowrap|[[Eastern Creek, New South Wales|Eastern Creek]], [[New South Wales]]}}'), 'Eastern Creek, New South Wales');
  assert.equal(clean("[[Donington Park]]\n<small>(National Circuit, [[Leicestershire]])</small>"), 'Donington Park (National Circuit, Leicestershire)');
  assert.equal(clean('6 Hours<ref name="x">{{cite web|url=a}}</ref>'), '6 Hours');
  assert.equal(clean("'''[[Circuit Paul Ricard|Le<br />Castellet]]'''"), 'Le Castellet');
});

test('cell attributes are split off, links with pipes are not', () => {
  assert.deepEqual(splitCell(' rowspan="3" |[[Donington Park]]'), { rowspan: 3, colspan: 1, text: '[[Donington Park]]' });
  assert.equal(splitCell(' [[Laguna Seca|WeatherTech Raceway Laguna Seca]]').text, ' [[Laguna Seca|WeatherTech Raceway Laguna Seca]]');
  assert.equal(splitCell('align=center| 24 hours').text, ' 24 hours');
});

test('rowspans expand: BTCC lists three races per weekend', () => {
  const grid = parseTable(findCalendarTable(fx('2027 British Touring Car Championship')));
  assert.equal(grid.length, 31);
  assert.equal(clean(grid[3][2].text), 'Donington Park (National Circuit, Leicestershire)');
  assert.equal(clean(grid[3][3].text), '10–11 April');
});

test('map pins give coordinates by link target', () => {
  const pins = mapCoordinates(fx('2027 FIA World Endurance Championship'));
  assert.deepEqual(pins['circuit de la sarthe'], { lat: 47.937694, lon: 0.225611 });
});

test('time zones: local wall time to UTC across DST', () => {
  assert.equal(new Date(zonedToUtc('2027-06-12', '16:00', 'Europe/Paris')).toISOString(), '2027-06-12T14:00:00.000Z');
  assert.equal(new Date(zonedToUtc('2027-01-30', '13:40', 'America/New_York')).toISOString(), '2027-01-30T18:40:00.000Z');
  assert.equal(new Date(zonedToUtc('2027-03-28', '12:00', 'Europe/Vienna')).toISOString(), '2027-03-28T10:00:00.000Z'); // DST starts that night
  assert.equal(new Date(zonedToUtc('2027-02-14', '05:45', 'Australia/Sydney')).toISOString(), '2027-02-13T18:45:00.000Z');
});

test('WEC 2027: nine rounds, no prologue, Le Mans as a 24 h race', () => {
  const { events, error } = build('WEC');
  assert.equal(error, null);
  assert.equal(events.length, 9);
  assert.ok(!events.some(e => /prologue/i.test(e.title)));
  const lm = events.find(e => e.circuitId === 'lemans');
  assert.equal(lm.name, '24h Le Mans');
  assert.equal(lm.start, '2027-06-12T14:00:00.000Z');
  assert.equal(lm.end, '2027-06-13T14:00:00.000Z');
  assert.equal(events.find(e => e.circuitId === 'lusail').name, '1812 km Katar');
  assert.equal(events.find(e => e.circuitId === 'sakhir').hours, 8);
});

test('IMSA 2027: Daytona at 13:40 local, sprint rounds named by place', () => {
  const { events } = build('IMSA');
  assert.equal(events.length, 11);
  const d = events.find(e => e.circuitId === 'daytona');
  assert.equal(d.start, '2027-01-30T18:40:00.000Z');
  assert.equal(d.name, '24h Daytona');
  assert.equal(events.find(e => e.circuitId === 'longbeach').name, 'IMSA Long Beach');
  assert.equal(events.find(e => e.circuitId === 'lagunaseca').classes, 'GTP · GTD Pro · GTD');
});

test('touring cars: one event per weekend with its races', () => {
  const btcc = build('BTCC').events;
  assert.equal(btcc.length, 10);
  assert.ok(btcc.every(e => e.races === 3 && e.cat === 'tour'));
  assert.deepEqual([btcc[0].circuitId, btcc[1].circuitId, btcc[9].circuitId], ['doningtonnat', 'brandsindy', 'brandsgp']);
  const dtm = build('DTM').events;
  assert.equal(dtm.length, 8);
  const rbr = dtm[0];
  assert.equal(rbr.cc, 'at');
  assert.equal(rbr.races, 2);
  assert.equal(rbr.start, '2027-04-24T11:30:00.000Z');
  const sc = build('SC').events;
  assert.equal(sc.length, 14);
  assert.equal(sc.find(e => e.name === 'Bathurst 1000').hours, 6.5);
  assert.ok(sc.every(e => e.cc === 'au' || e.cc === 'nz'));
});

test('Asian LMS double header spans both days and the season crosses the year', () => {
  const { events } = build('ALMS');
  assert.equal(events.length, 3);
  assert.equal(events[0].from, '2026-11-14');
  assert.equal(events[0].races, 2);
  assert.equal(events[1].start.slice(0, 10), '2027-01-16');
  assert.equal(events[1].end.slice(0, 10), '2027-01-17');
});

test('GTWC Endurance and IGTC share the Spa 24 Hours', () => {
  const merged = mergeAcross([...build('GTWC').events, ...build('IGTC').events]);
  const spa = merged.filter(e => e.circuitId === 'spa');
  assert.equal(spa.length, 1);
  assert.deepEqual(spa[0].series.sort(), ['GTWC', 'IGTC']);
  assert.equal(spa[0].start, '2027-06-26T14:30:00.000Z');
  assert.equal(merged.find(e => e.circuitId === 'nordschleife').name, '24h Nürburgring');
});

test('a page without a calendar reports an error instead of guessing', () => {
  const r = buildSeries(series('WEC'), 'The season will be announced later.', 2027);
  assert.equal(r.events.length, 0);
  assert.ok(r.error);
});

test('a short row still uses up rowspans to its right', () => {
  const g = parseTable('{|\n! A !! B !! C\n|-\n| a1 || b1 || rowspan="2" | c12\n|-\n| a2\n|-\n| a3 || b3 || c3\n|}');
  assert.deepEqual(g.map(r => r.map(c => c.text.trim())), [['A', 'B', 'C'], ['a1', 'b1', 'c12'], ['a2', '', 'c12'], ['a3', 'b3', 'c3']]);
});

test('bare nowrap attribute and short names for circuits we do not know', async () => {
  assert.equal(splitCell(' rowspan=3 nowrap|[[Zhejiang International Circuit]]').text, '[[Zhejiang International Circuit]]');
  assert.equal(splitCell(' rowspan=3 nowrap|x').rowspan, 3);
  const { shortName } = await import('../scripts/build.mjs');
  assert.equal(shortName('Autodromo Nazionale Monza'), 'Monza');
  assert.equal(shortName('Circuito Internacional de Vila Real'), 'Vila Real');
});
