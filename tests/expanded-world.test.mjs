import { test } from 'node:test';
import assert from 'node:assert/strict';
import n from '../public/maps/fahrstadt/network.json' with { type: 'json' };
import district from '../src/maps/data/residential.json' with { type: 'json' };
import m from '../src/maps/data/motorway.json' with { type: 'json' };
import infra from '../public/maps/fahrstadt/infrastructure.json' with { type: 'json' };
import limits from '../src/maps/data/practice-speed-limits.json' with { type: 'json' };
import { speedLocator } from '../src/rules/fahrstadtSpeed.ts';
import { approach, attempts } from '../src/rules/residential.ts';
import { newTurn, turning } from '../src/rules/turning.ts';
import { newMotor, motorway, motorwayPoint } from '../src/rules/motorway.ts';
import { fullRoute, orientMatch } from '../src/rules/advancedRoute.ts';
import { point, locate, stepExam, newExam, finishExam } from '../src/rules/mockExam.ts';
import cues from '../src/maps/data/exam-route.json' with { type: 'json' };
const find = (id) => n.roads.find((r) => r.id === id);
test('Every boundary has two traffic directions and correctly facing signs', () => {
  const inside = (id) => /^[WRV]\d$/.test(id);
  const gates = n.roads.filter((r) => inside(r.from) !== inside(r.to));
  assert.deepEqual(gates.map((r) => r.id).sort(), [...district.gates].sort());
  assert.equal(gates.length, 3);
  for (const r of gates) {
    assert.equal(r.oneWay, false);
    for (const code of ['274.1', '274.2']) {
      const signs = infra.signs.filter((s) => s.road === r.id && s.code === code);
      assert.equal(signs.length, 1);
      const { yaw } = signs[0],
        a = point(r, 0.5),
        b = point(r, 0.51);
      assert.equal(
        Math.sign(Math.sin(yaw) * (b[0] - a[0]) + Math.cos(yaw) * (b[1] - a[1])),
        code === '274.1' ? -1 : 1,
      );
    }
  }
});
test('continuous 30 through all intersections, restores each connecting road', () => {
  const speed = speedLocator(n, limits);
  for (const j of n.junctions.filter((j) => /^[WRV]\d$/.test(j.id)))
    assert.equal(speed(...j.position).limit, 30);
  for (const [x, z, v] of [
    [780, 470, 30],
    [577, 747, 50],
    [779, 930, 50],
    [780, 489, 30],
    [591, 744, 30],
    [779, 911, 30],
  ])
    assert.equal(speed(x, z)?.limit, v);
});
test('each decision survives later attempts and clear junctions do not require stopping', () => {
  const a = attempts(0);
  for (const [i, s] of a.entries()) {
    approach(s, 779, s.z - 25, 5, 0);
    for (let tick = 0; tick < (i ? 500 : 160); tick++)
      approach(s, 779, s.z - 15, 4, 1 / 60);
    approach(s, 779, s.z - 4, 3, 0.02);
  }
  assert.deepEqual(
    a.map((s) => s.result),
    ['yield', 'pass', 'pass'],
  );
  assert.equal(new Set([0, 1, 2, 3].map((i) => JSON.stringify(attempts(i)[2]))).size, 4);
});
test('turn needs stopping, reversing, new observations and opposite heading', () => {
  const s = newTurn(),
    p = {
      x: 778.6,
      z: 800,
      speed: 0,
      reverse: false,
      checked: true,
      signal: true,
      rechecked: true,
      time: 1000,
      danger: false,
      yaw: Math.PI,
    };
  turning(s, p, 0.1);
  turning(s, { ...p, z: 793, x: 772 }, 0.1);
  assert.equal(s.phase, 'stopped');
  for (let i = 0; i < 60; i++)
    turning(s, { ...p, z: 793, x: 778 - i / 10, speed: 1, reverse: true }, 0.1);
  assert.equal(s.phase, 'forward');
  turning(s, { ...p, z: 780, x: 781, speed: 1 }, 0.1);
  assert.equal(s.phase, 'forward');
  turning(s, { ...p, z: 780, x: 781, speed: 1, yaw: 0 }, 0.1);
  assert.equal(s.phase, 'pass');
  assert.equal(s.error, null);
});
test('no gap permits waiting, unsafe entry is penalised and exit requires a lane change', () => {
  const s = newMotor();
  const drive = (d, t, side, speed = 20, back = 50) =>
    motorway(
      s,
      { ...motorwayPoint(d, t), speed, back, front: 60, left: true, right: true, side },
      0.1,
    );
  for (let i = 0; i < 60; i++) drive(185, 0, null, 0, 8);
  assert.deepEqual(s.issues, []);
  drive(192, 3.5, 'left', 20, 8);
  assert.deepEqual(s.issues, ['gap']);
  drive(m.length - 150, 3.5, null);
  assert.equal(s.phase, 'exit');
  drive(m.length - 110, 0, 'right');
  assert.equal(s.phase, 'done');
});
test('directed mock route can be driven through every checkpoint and back to the original spawn', () => {
  const roads = fullRoute(
    n,
    cues.map((c) => find(c.road)),
  );
  let exam = newExam();
  for (const [i, r] of [...roads, roads[0]].entries()) {
    const [x, z] = point(r, 0.5),
      [a, b] = point(r, 0.51);
    const match = orientMatch(locate(n, { x, z, yaw: Math.atan2(x - a, z - b) }), roads);
    assert.equal(match?.leg.road.id, r.id);
    exam = finishExam(stepExam(exam, roads, match, 0), roads, match, 0);
    if (i < roads.length) assert.equal(exam.index, i);
  }
  assert.ok(exam.finished);
  assert.ok(exam.results.every((r) => r.status === 'completed'));
});
