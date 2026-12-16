import { test } from 'node:test';
import assert from 'node:assert/strict';
import { outlineFrom, simplify } from '../scripts/tracks.mjs';

// A 1 km x 0.5 km loop in two ways, a pit lane and a separate kart track.
const lat0 = 50, lon0 = 6, dLat = 0.5 / 111.2, dLon = 1 / (111.2 * Math.cos(lat0 * Math.PI / 180));
const P = (x, y) => ({ lat: lat0 + y * dLat, lon: lon0 + x * dLon });
const way = (id, nodes, geometry, tags) => ({ type: 'way', id, nodes, geometry, tags: { highway: 'raceway', ...tags } });
const json = { elements: [
  way(1, [1, 2, 3], [P(0, 0), P(1, 0), P(1, 1)], { name: 'Circuit' }),
  way(2, [3, 4, 1], [P(1, 1), P(0, 1), P(0, 0)], {}),
  way(3, [1, 9], [P(0, 0), P(0.5, 0.1)], { name: 'Pit Lane' }),
  way(4, [20, 21, 22, 20], [P(3, 0), P(3.1, 0), P(3.1, 0.1), P(3, 0)], { sport: 'karting' }),
] };

test('outline: joins the loop, drops pit lane and karting, keeps north up', () => {
  const o = outlineFrom(json, 3);
  assert.ok(o);
  assert.equal((o.d.match(/M/g) || []).length, 1, 'one closed line');
  assert.match(o.d, /Z$/);
  assert.equal(o.vb, '-70 -70 1140 640');
  assert.ok(Math.abs(o.m - 3000) < 30);
});

test('outline: rejected when the length does not fit the lap', () => {
  assert.equal(outlineFrom(json, 13.6), null);
  assert.equal(outlineFrom({ elements: [] }, 4), null);
});

test('simplify keeps corners and drops collinear points', () => {
  assert.deepEqual(simplify([[0, 0], [5, 0], [10, 0], [10, 10]], 1), [[0, 0], [10, 0], [10, 10]]);
});
