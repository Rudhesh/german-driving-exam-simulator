import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initialPriority, priorityStep } from '../src/rules/rightPriority.ts';
const read = (name) =>
  JSON.parse(
    readFileSync(new URL('../public/maps/fahrstadt/' + name + '.json', import.meta.url)),
  );
const sites = read('priority-traffic'),
  network = read('network');
test('only unsignalled right-before-left sites get priority events', () => {
  assert.deepEqual(sites.map((s) => s.junction).sort(), ['C', 'C2']);
  for (const site of sites) {
    const node = network.junctions.find((j) => j.id === site.junction);
    assert.ok(
      node.approaches.every(
        (a) => a.priorityRule === 'Rechts vor links' && !a.hasTrafficSignals,
      ),
    );
    assert.ok((site.points[0][1] - site.z) * site.direction > 15);
    assert.ok((site.points.at(-1)[0] - site.x) * site.direction > 100);
  }
});
for (const site of sites) {
  function encounter() {
    const s = initialPriority(),
      d = site.direction;
    return (gap, side = 10, exit = 1.375, speed = 5, direction = d) =>
      priorityStep(
        s,
        site,
        { x: site.x + d * exit, z: site.z + d * side, speed },
        { x: site.x - gap * d, z: site.z + d * 1.375, yaw: (-direction * Math.PI) / 2 },
      );
  }
  test(site.junction + ' one fault for cutting off the approaching car', () => {
    const step = encounter();
    step(42);
    step(32);
    assert.equal(step(6).cue, 'wait');
    assert.equal(step(4.5).fault, true);
    assert.equal(step(5).fault, false);
    assert.equal(step(4).fault, false);
  });
  test(site.junction + ' slowing and yielding clears without a forced stop', () => {
    const step = encounter();
    step(42);
    step(30);
    step(10);
    assert.equal(step(7, 1.375, 8).cue, 'clear');
    assert.equal(step(4, 1.375, 14).fault, false);
  });
  test(
    site.junction + ' no fault for distant, stationary or opposite-side traffic',
    () => {
      for (const args of [
        [22, 1.375, 1],
        [15, 1.375, 0],
        [-10, 1, 6],
        [9, 1, 5, -site.direction],
      ]) {
        const step = encounter();
        step(42);
        step(32);
        step(7, ...args);
        assert.equal(step(4, ...args).fault, false);
      }
    },
  );
}
