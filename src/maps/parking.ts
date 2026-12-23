import data from './data/parking.json' with { type: 'json' };
import type { ParkingMode } from '../vehicle/parking';
export const parkingStarts = [8, 9] as const;
export function parkingMode(start: number): ParkingMode | null {
  return start === parkingStarts[0]
    ? 'parallel'
    : start === parkingStarts[1]
      ? 'reverseBay'
      : null;
}
export function parkingSpawn(mode: ParkingMode) {
  const [x, z] = data[mode].start;
  return {
    position: { x, y: 0.62, z },
    rotation: { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    manoeuvre: true,
  };
}
export function inLot(x: number, z: number) {
  return (
    Math.abs(x - data.lot.x) <= data.lot.w / 2 &&
    Math.abs(z - data.lot.z) <= data.lot.d / 2
  );
}
