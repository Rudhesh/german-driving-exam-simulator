import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import type { PracticeMap } from '../maps/schema';
import { checkOneWay } from './oneWay';
const map: PracticeMap = JSON.parse(readFileSync('public/maps/vechta/map.json', 'utf8'));
const town = map.practice.town;
test('town circuit uses two different signed one-way streets and a side junction', () => {
  expect(new Set(town.streets.map((s) => s.name)).size).toBeGreaterThanOrEqual(2);
  expect(town.side.at(-1)).toBe(town.streets[0].nodes.at(-1));
  expect(town.loop[0]).toBe(town.loop.at(-1));
  for (const s of town.streets) {
    expect(s.signs.map((x) => [x.code, x.point])).toEqual([
      ['220', s.nodes[0]],
      ['267', s.nodes.at(-1)],
    ]);
    for (const [i, a] of s.nodes.slice(1).entries()) {
      const b = s.nodes[i];
      expect(
        map.roads.some(
          (w) =>
            w.tags.name === s.name &&
            w.tags.oneway === 'yes' &&
            w.nodes.some((p, j) => p === b && w.nodes[j + 1] === a),
        ),
      ).toBe(true);
      expect(
        checkOneWay(town.streets, { from: b, to: a, action: 'drive', entering: i === 0 }),
      ).toBeUndefined();
    }
  }
});
for (const s of town.streets) {
  test(s.name + ' distinguishes stopping, turning, backing and prohibited entry', () => {
    const [to, from] = s.nodes.slice(-2);
    const move = { from, to, entering: false };
    expect(checkOneWay([s], { ...move, action: 'stop' })).toBeUndefined();
    expect(checkOneWay([s], { ...move, action: 'turnAfterStop' })?.code).toBe('turn');
    expect(checkOneWay([s], { ...move, action: 'reverse' })?.code).toBe('reverse');
    expect(checkOneWay([s], { ...move, action: 'drive' })?.code).toBe('wrong');
    const fault = checkOneWay([s], { ...move, action: 'drive', entering: true });
    expect(fault?.severity).toBe('serious');
    expect(fault?.message.de).toContain('Verbot der Einfahrt');
    expect(fault?.message.en).toContain('no-entry');
  });
}
