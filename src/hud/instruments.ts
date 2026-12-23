import { create } from 'zustand';

import { limitAt } from '@/vehicle/zones';

type Velocity = { x: number; z: number };

export function speedKmh({ x, z }: Velocity) {
  // Ground speed stays positive in reverse and ignores vertical suspension travel.
  return Math.round(Math.hypot(x, z) * 3.6);
}

export const useInstruments = create(() => ({ speed: 0, limit: limitAt(0) as number | null }));

export function publishSpeed(velocity: Velocity, z: number) {
  const speed = speedKmh(velocity);
  const limit = limitAt(-z);
  const current = useInstruments.getState();
  if (speed !== current.speed || limit !== current.limit)
    useInstruments.setState({ speed, limit });
}
