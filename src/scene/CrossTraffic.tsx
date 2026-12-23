import { Model } from './Models';
import { newParking, type ParkingFeedback } from '@/vehicle/parking';
import type { PullPhase } from '@/vehicle/pullOut';
import type { TurnPhase } from '@/vehicle/leftTurn';
import type { RailPhase } from '@/vehicle/rail';
import type { Attempt } from '@/vehicle/directions';
import type { Stage } from '@/vehicle/circle';
import type { RefObject } from 'react';
import type { Group } from 'three';
import { create } from 'zustand';
import { crossX, type Phase } from '@/vehicle/priority';

export const useLesson = create(() => ({
  parking: newParking() as ParkingFeedback,
  pull: 'idle' as PullPhase,
  turn: 'idle' as TurnPhase,
  lead: null as number | null,
  rail: 'idle' as RailPhase,
  direction: null as Attempt | null,
  stage: 'idle' as Stage,
  blueX: crossX,
  phase: 'idle' as Phase,
  marker: null as number | null,
}));

export function CrossTraffic({
  vehicle,
  orange = false,
  parked = false,
}: {
  vehicle: RefObject<Group | null>;
  orange?: boolean;
  parked?: boolean;
}) {
  return (
    <group
      ref={vehicle}
      visible={parked}
      position={parked ? [0, 0, 0] : [crossX, 0, -87]}
    >
      <group position={[0, 0.61, 0]}>
        <Model name={orange ? 'SportsCar' : 'NormalCar2'} />
      </group>
    </group>
  );
}
