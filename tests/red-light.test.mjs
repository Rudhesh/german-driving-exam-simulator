import { test } from 'node:test';
import assert from 'node:assert/strict';
import { redCrossings } from '../src/rules/redLight.ts';
import { readFileSync } from 'node:fs';
const gate = { junction: 'J', road: 'r', group: 'r', a: [-3, 0], b: [3, 0], outward: 0 };
const plans = {
  J: { groups: ['r', 'other'], redAmber: 1, green: 18, amber: 3, allRed: 3 },
};
const sample = (z, seconds, x = 0, yaw = 0, reset = 0) => ({ x, z, seconds, yaw, reset });
const cross = (t) => redCrossings(sample(3, t), sample(1, t + 0.1), [gate], plans).length;
test('red and red amber count, green and amber do not', () => {
  assert.equal(cross(26), 1);
  assert.equal(cross(0.2), 1);
  assert.equal(cross(5), 0);
  assert.equal(cross(20), 0);
});
test('stationary or already across line does not count', () => {
  assert.equal(redCrossings(sample(1, 26), sample(0, 26.1), [gate], plans).length, 0);
  assert.equal(redCrossings(sample(3, 26), sample(3, 26.1), [gate], plans).length, 0);
});
test('wrong direction and outside width excluded', () => {
  assert.equal(
    redCrossings(sample(-3, 26, 0, Math.PI), sample(-1, 26.1, 0, Math.PI), [gate], plans)
      .length,
    0,
  );
  assert.equal(
    redCrossings(sample(3, 26, 4), sample(1, 26.1, 4), [gate], plans).length,
    0,
  );
});
test('reset and long sample gaps excluded', () => {
  assert.equal(
    redCrossings(sample(3, 26), sample(1, 26.1, 0, 0, 1), [gate], plans).length,
    0,
  );
  assert.equal(redCrossings(sample(3, 26), sample(1, 27), [gate], plans).length, 0);
});
test('phase at crossing rather than endpoint', () => {
  assert.equal(redCrossings(sample(3, 0.94), sample(1, 1.04), [gate], plans).length, 1);
});
test('every generated signal head has a gate and a red crossing', () => {
  const d = JSON.parse(
    readFileSync(
      new URL('../public/maps/fahrstadt/infrastructure.json', import.meta.url),
    ),
  );
  assert.equal(d.gates.length, d.heads.length);
  for (const g of d.gates) {
    assert.ok(d.heads.some((h) => h.junction === g.junction && h.road === g.road));
    const x = (g.a[0] + g.b[0]) / 2,
      z = (g.a[1] + g.b[1]) / 2,
      ox = Math.sin(g.outward),
      oz = Math.cos(g.outward);
    const plan = d.plans[g.junction],
      t =
        plan.phases.findIndex((pair) => pair.includes(g.group)) *
          (plan.redAmber + plan.green + plan.amber + plan.allRed) +
        0.2;
    assert.equal(
      redCrossings(
        { x: x + 3 * ox, z: z + 3 * oz, yaw: g.outward, seconds: t, reset: 0 },
        { x: x + ox, z: z + oz, yaw: g.outward, seconds: t + 0.1, reset: 0 },
        [g],
        d.plans,
      ).length,
      1,
    );
  }
});
import { signalState } from '../src/maps/signalPlan.ts';
test('each 16 second training cycle releases only opposite pairs and has two clearance seconds', () => {
  const d = JSON.parse(
    readFileSync(
      new URL('../public/maps/fahrstadt/infrastructure.json', import.meta.url),
    ),
  );
  for (const [id, plan] of Object.entries(d.plans)) {
    const heads = d.heads.filter((h) => h.junction === id);
    for (const head of heads) {
      const states = Array.from({ length: 16 }, (_, i) =>
        signalState(plan, head.group, i),
      );
      assert.equal(states.filter((s) => s === 'red').length, 9);
      assert.equal(states.filter((s) => s === 'green').length, 4);
      assert.equal(states.filter((s) => s === 'amber').length, 2);
      assert.equal(states.filter((s) => s === 'redAmber').length, 1);
    }
    for (let t = 0; t < 16; t++) {
      const lit = heads.filter((h) => signalState(plan, h.group, t) !== 'red');
      if (t % 8 === 7) assert.equal(lit.length, 0);
      else {
        assert.equal(lit.length, 2);
        assert.ok(Math.cos(lit[0].yaw - lit[1].yaw) < -0.99);
      }
    }
  }
});
