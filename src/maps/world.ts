import type { TurnKey } from '../rules/turning';
import district from './data/residential.json';
import { parkingMode, parkingSpawn } from './parking';
import type { Sample } from '../rules/redLight';
import type { RoadNetwork } from './junctionSchema';
import { roadSpawn, trainingStarts } from './drivingNetwork';
import { create } from 'zustand';
import type { PracticeMap } from './schema';
export const useWorld = create(() => ({
  footprints: [] as { x: number; z: number; w: number; d: number }[],
  network: null as RoadNetwork | null,
  incident: null as null | {
    kind: 'circle' | 'parking' | 'priority' | 'direction' | 'collision' | 'rail';
    message: { en: string; de: string };
  },
  parking: null as ReturnType<
    typeof import('../rules/parkingPractice').parkingStep
  > | null,
  circleCue: null as import('../rules/circulation').CircleCue | null,
  priorityCue: null as import('../rules/rightPriority').PriorityCue | null,
  railTime: 0,
  railCue: null as 'wait' | 'clear' | null,
  hasDriven: false,
  mockExam: false,
  map: null as PracticeMap | null,
  open: true,
  start: 0,
  signalSample: null as Sample | null,
  x: 0,
  z: 0,
  decisions: {} as Record<number, import('../rules/residential').Decision>,
  turn: 'find' as TurnKey,
  turnError: null as TurnKey | null,
  motor: 'join' as import('../rules/motorway').MotorKey,
  motorIssues: [] as import('../rules/motorway').MotorKey[],
  retry: 0,
  faults: 0,
  voice: true,
}));
export function starts(m: PracticeMap) {
  const { loop, town, connection } = m.practice;
  return [
    ['Railway', loop],
    ['Große Straße', town.side],
    ['Kronenstraße', town.loop],
    ['Neuer Markt', town.streets[1].nodes],
    ['Connector', connection],
  ] as const;
}
export function restart() {
  const { map, network, start } = useWorld.getState();
  const mode = parkingMode(start);
  if (mode) return parkingSpawn(mode);
  if (network && (start === 11 || start === 12))
    return {
      position: {
        x: start === 11 ? 1751 : 1361,
        y: 0.62,
        z: 181.5,
      },
      rotation: { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    };
  if (network && start === 5)
    return roadSpawn(network.roads.find((r) => r.id === 'J-Jmerge')!);
  if (network && start === 14)
    return {
      position: { x: district.axis - 1.4, y: 0.62, z: district.bay[1] - 34 },
      rotation: { x: 0, y: 1, z: 0, w: 0 },
    };
  if (network && (start === 7 || start === 15))
    return {
      position: {
        x: district.axis - 1.4,
        y: 0.62,
        z:
          start === 7
            ? district.bounds[1] - 35
            : district.rows[useWorld.getState().retry] - 48,
      },
      rotation: { x: 0, y: 1, z: 0, w: 0 },
    };
  if (network && start === 10)
    return {
      position: { x: 238.625, y: 0.62, z: 161.5 },
      rotation: { x: 0, y: 1, z: 0, w: 0 },
    };
  if (network)
    return {
      ...roadSpawn(trainingStarts(network)[start]),
      manoeuvre: useWorld.getState().mockExam,
    };
  if (!map) throw Error('Missing town');
  const [, ids] = starts(map)[start];
  const [, x, z] = map.points[ids[0]],
    [, u, v] = map.points[ids[1]];
  const yaw = Math.atan2(x - u, z - v);
  return {
    position: { x, y: 0.62, z },
    rotation: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) },
  };
}
