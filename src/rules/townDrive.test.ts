import { readFileSync } from 'node:fs';
import { test, expect } from 'vitest';
import type { PracticeMap } from '../maps/schema';
import { monitor } from './townDrive';
const m: PracticeMap = JSON.parse(readFileSync('public/maps/vechta/map.json', 'utf8'));
test('one trimmed map connects both routes', () => {
  const full = JSON.parse(readFileSync('data/full/vechta.json', 'utf8'));
  for (const k of [
    'points',
    'roads',
    'railways',
    'signals',
    'signs',
    'crossings',
    'parking',
    'buildings',
  ] as const)
    expect(m[k].length).toBeLessThan(full[k].length);
  const { loop, connection, town } = m.practice;
  expect(loop).toContain(connection[0]);
  expect(town.loop).toContain(connection.at(-1));
});
test('wrong-way approach at either exit is scored once per incident', () => {
  for (const street of m.practice.town.streets) {
    const check = monitor(m);
    const [, x, z] = m.points[street.nodes.at(-1)!],
      [, a, b] = m.points[street.nodes.at(-2)!];
    const pass = () => check((a + x) / 2, (b + z) / 2, a - x, b - z, false);
    expect(pass()?.code).toBe('entry');
    expect(pass()).toBeUndefined();
  }
});
