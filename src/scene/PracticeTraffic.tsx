import {
  useBeforePhysicsStep,
  RigidBody,
  CuboidCollider,
  type RapierRigidBody,
} from '@react-three/rapier';
import { useRef } from 'react';
import { Model } from './Models';
import { useWorld } from '@/maps/world';
import { approach, attempts } from '@/rules/residential';
import { step } from '@/vehicle/dynamics';
import district from '@/maps/data/residential.json';
export function PracticeTraffic() {
  const cars = useRef<(RapierRigidBody | null)[]>([]);
  const run = useRef<ReturnType<typeof attempts> | null>(null);
  useBeforePhysicsStep(() => {
    const { signalSample: p, start, mockExam } = useWorld.getState();
    if (!p || (!mockExam && start !== 7 && start !== 15)) return;
    const scenes = (run.current ??= attempts(Math.floor(Math.random() * 4)));
    scenes.forEach((a, i) => {
      if (start === 15 && i !== useWorld.getState().retry) return;
      const previous = a.result;
      approach(a, p.x, p.z, p.speedMps ?? 0, step);
      if (previous !== a.result)
        useWorld.setState((s) => ({ decisions: { ...s.decisions, [i]: a.result! } }));
      for (const side of [0, 1]) {
        const body = cars.current[2 * i + side];
        if (!body || !(side ? a.left : a.right) || a.travel < 0) continue;
        const t = side ? a.leftTravel : a.travel;
        if (body.translation().y < 0)
          body.setTranslation(
            {
              x: district.axis + (side ? -1 : 1) * (t - 39),
              y: 0.6,
              z: a.z + (side ? -1 : 1) * 1.4,
            },
            true,
          );
        body.setNextKinematicTranslation({
          x: district.axis + (side ? -1 : 1) * (Math.min(100, t) - 39),
          y: 0.6,
          z: a.z + (side ? -1 : 1) * 1.4,
        });
      }
    });
  });
  return (
    <>
      {Array.from({ length: 6 }, (_, i) => (
        <RigidBody
          key={i}
          ref={(b) => {
            cars.current[i] = b;
          }}
          colliders={false}
          type="kinematicPosition"
          position={[0, -100 - i * 4, 0]}
          rotation={[0, i % 2 ? Math.PI / 2 : -Math.PI / 2, 0]}
        >
          <CuboidCollider args={[0.87, 0.55, 2]} />
          <Model name={i % 2 ? 'SUV' : 'NormalCar1'} />
        </RigidBody>
      ))}
    </>
  );
}
