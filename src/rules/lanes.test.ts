import { describe, it, expect } from 'vitest';
import { mainRoad, section, approachLanes, roadside } from './lanes';
import { onStreet } from '../scene/streets';
describe('town corridor', () => {
  it('keeps two aligned through lanes on each side', () => {
    for (const junction of mainRoad.junctions)
      for (const dir of [1, -1] as const) {
        const lanes = approachLanes(mainRoad, junction, dir);
        expect(lanes.filter((l) => l.use === 'through')).toHaveLength(2);
        for (const lane of lanes)
          expect(onStreet(lane.x, junction.z + dir * 9)).toBe(true);
        for (let i = 1; i < lanes.length; i++)
          expect((lanes[i].x - lanes[i - 1].x) * dir).toBe(3);
      }
  });
  it('omits turns into the missing west arm', () => {
    const j = mainRoad.junctions[1];
    expect(approachLanes(mainRoad, j, 1).map((l) => l.use)).toEqual([
      'through',
      'through',
      'right',
    ]);
    expect(approachLanes(mainRoad, j, -1).map((l) => l.use)).toEqual([
      'left',
      'through',
      'through',
    ]);
  });
  it('tapers to existing roads and keeps side streets narrow', () => {
    for (const z of mainRoad.ends)
      expect(section(z)).toEqual({ west: -3.5, east: 3.5, blend: 0 });
    expect(onStreet(10.5, -70)).toBe(true);
    expect(onStreet(14, -70)).toBe(false);
    expect(onStreet(30, -86)).toBe(false);
  });
  it('places roadside objects outside the asphalt', () => {
    for (const z of [-65, -70, -150]) {
      expect(roadside(z, 1)).toBeGreaterThan(section(z).east);
      expect(roadside(z, -1)).toBeLessThan(section(z).west);
    }
  });
  it('supports a different width and count without changing the engine', () => {
    const road = { ...mainRoad, laneWidth: 3.25, through: 3 };
    expect(approachLanes(road, road.junctions[0], 1)).toHaveLength(5);
    expect(section(-125, road).east).toBe(16.25);
  });
});
import { pocketAt } from './lanes';
import { leftSpawn, newTurn, updateTurn } from '../vehicle/leftTurn';
it('starts the existing left-turn lesson fully inside its pocket before traffic moves', () => {
  for (const z of [leftSpawn.z - 2, leftSpawn.z + 2]) expect(pocketAt(z)?.dir).toBe(1);
  const turn = newTurn(true);
  updateTurn(turn, leftSpawn.x, leftSpawn.z, 0, false, 3);
  expect(turn.time).toBe(0);
  expect(turn.phase).toBe('signal');
});
import { circleSpawn } from '../vehicle/circle';
it('starts the roundabout exercise in a through lane', () => {
  expect(
    approachLanes(mainRoad, mainRoad.junctions[0], 1).some(
      (l) => l.use === 'through' && l.x === circleSpawn.x,
    ),
  ).toBe(true);
  expect(onStreet(circleSpawn.x, circleSpawn.z)).toBe(true);
});
