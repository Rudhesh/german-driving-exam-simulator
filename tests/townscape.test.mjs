import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const town = read('public/maps/fahrstadt/environment.json');
const { market, park } = read('src/maps/data/townscape.json');
const overlap = (a, b) =>
  Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.z - b.z) * 2 < a.d + b.d;

test('supermarket faces Marktforum across a clear pedestrian strip', () => {
  const lot = town.parking.find((p) => p.place === 'M');
  const stores = town.buildings.filter((b) => b.style === 'market');
  assert.deepEqual(stores, [{ ...market, style: 'market', place: 'M' }]);
  assert.equal(lot.z, market.z);
  assert.ok(market.x - market.w / 2 - (lot.x + lot.w / 2) >= 3);
  assert.ok(town.buildings.every((b) => !overlap(b, lot)));
});
test('dense town preserves park footprint', () => {
  assert.ok(town.buildings.length >= 500);
  assert.ok(town.trees.length >= 1000);
  assert.ok(town.buildings.every((b) => !overlap(b, park)));
});
test('footpaths include complete finite kerb segments', () => {
  const { kerbs } = read('public/maps/fahrstadt/geometry.json');
  assert.ok(kerbs.length > 0 && kerbs.every(Number.isFinite));
  assert.equal(kerbs.length % 4, 0);
});
