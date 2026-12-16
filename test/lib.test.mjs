import { test } from 'node:test';
import assert from 'node:assert/strict';
import { state, big, shortLeft, clock, daysUntil, daylight, layers, esc, zoneName, offsetH } from '../assets/lib.js';

const race = { start: '2027-06-12T14:00:00Z', end: '2027-06-13T14:00:00Z', hours: 24, lat: 47.94, lon: 0.23 };
const T = s => Date.parse(s);

test('countdown like the widget: days, then a timer, then time to the flag', () => {
  assert.equal(big(race, T('2027-06-01T10:00:00Z'), 'Europe/Vienna'), '11 Tage');
  assert.equal(big(race, T('2027-06-11T14:00:00Z'), 'Europe/Vienna'), '1 Tag');
  assert.equal(big(race, T('2027-06-12T12:30:00Z'), 'Europe/Vienna'), '01:30:00');
  assert.equal(state(race, T('2027-06-12T20:00:00Z')), 'live');
  assert.equal(big(race, T('2027-06-12T20:00:00Z'), 'Europe/Vienna'), '18:00:00');
  assert.equal(shortLeft(race, T('2027-06-12T20:00:00Z'), 'Europe/Vienna'), 'Live');
  assert.equal(big(race, T('2027-06-14T00:00:00Z'), 'Europe/Vienna'), 'Vorbei');
});

test('days count calendar days in the viewer zone', () => {
  // 21:30Z is 23:30 in Vienna on the 11th (one day left), 22:30Z is already the 12th there.
  assert.equal(daysUntil(T('2027-06-12T14:00:00Z'), T('2027-06-11T21:30:00Z'), 'Europe/Vienna'), 1);
  assert.equal(daysUntil(T('2027-06-12T14:00:00Z'), T('2027-06-11T22:30:00Z'), 'Europe/Vienna'), 0);
  assert.equal(clock(90061000), '25:01:01');
});

test('Le Mans in June: some darkness, most of it daylight', () => {
  const d = daylight(race);
  assert.equal(d.segs.length, 24);
  assert.ok(d.pct > 20 && d.pct < 45, 'about a third dark: ' + d.pct);
  assert.equal(d.segs[0].kind, 'day');
});

test('ribbon layers: first flag color drawn last, offsets centred', () => {
  const l = layers(['#a', '#b', '#c'], 10);
  assert.deepEqual(l.map(x => x.c), ['#c', '#b', '#a']);
  assert.deepEqual(l.map(x => x.off), [10, 0, -10]);
});

test('helpers', () => {
  assert.equal(esc('<a href="x">'), '&lt;a href=&quot;x&quot;&gt;');
  assert.deepEqual(zoneName('Europe/Vienna'), { city: 'Wien', adj: 'Wiener Zeit' });
  assert.equal(zoneName('America/New_York').city, 'New York');
  assert.equal(offsetH(T('2027-01-15T12:00:00Z'), 'Europe/Vienna'), 1);
  assert.equal(offsetH(T('2027-07-15T12:00:00Z'), 'Europe/Vienna'), 2);
});

test('the night the clocks go back never shows 0 days', () => {
  const r = { start: '2027-10-31T22:30:00Z', end: '2027-11-01T04:30:00Z', hours: 6 };
  assert.equal(big(r, T('2027-10-30T22:00:00Z'), 'Europe/Vienna'), '1 Tag');
});
