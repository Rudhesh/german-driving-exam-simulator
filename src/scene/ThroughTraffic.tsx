import { useMemo, useRef, useEffect } from 'react';
import {
  RigidBody,
  CuboidCollider,
  useBeforePhysicsStep,
  type RapierRigidBody,
} from '@react-three/rapier';
import { Vector3, Quaternion, CurvePath, CubicBezierCurve3 } from 'three';
import { useWorld } from '@/maps/world';
import { carPositions } from './cyclistPositions';
import { step } from '@/vehicle/dynamics';
import { Model, fleet } from './Models';
import { point } from '@/rules/mockExam';
import { motorwayPoint } from '@/rules/motorway';
import m from '@/maps/data/motorway.json';
const count = 16;
export function ThroughTraffic() {
  const network = useWorld((s) => s.network)!;
  const refs = useRef<(RapierRigidBody | null)[]>([]);
  const paths = useMemo(
    () =>
      [3.5, 7].map((offset) => {
        const loop = new CurvePath<Vector3>();
        const pos = (d: number, t: number) => {
          const a = motorwayPoint(d, t);
          return new Vector3(a.x, 0.6, a.z);
        };
        const lane = (d: number) => pos(d, offset);
        loop.add(
          new CubicBezierCurve3(
            lane(0),
            lane(m.length / 3),
            lane((m.length * 2) / 3),
            lane(m.length),
          ),
        );
        for (const id of ['Jexit-West', 'P-Jexit', 'Jmerge-P', 'Ost-Jmerge']) {
          const road = network.roads.find((r) => r.id === id)!;
          const points = [0, 1, 2, 3].map((i) => {
            const [x, z] = road.spline[i],
              a = point(road, Math.max(0, i / 3 - 0.01)),
              b = point(road, Math.min(1, i / 3 + 0.01));
            const dx = b[0] - a[0],
              dz = b[1] - a[1],
              l = Math.hypot(dx, dz),
              o = offset - m.main;
            return new Vector3(x + (dz * o) / l, 0.6, z - (dx * o) / l);
          });
          if (id === 'Jexit-West') points[0] = lane(m.length);
          if (id === 'Ost-Jmerge') points[3] = lane(0);
          loop.add(new CubicBezierCurve3(points[0], points[1], points[2], points[3]));
        }
        const samples = loop.getSpacedPoints(Math.round(loop.getLength()));
        return samples.slice(0, -1).map((p, i) => {
          const q = samples[i + 1],
            yaw = Math.atan2(p.x - q.x, p.z - q.z);
          return {
            p,
            yaw,
            rotation: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw),
          };
        });
      }),
    [network],
  );
  const cars = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        path: paths[i % 2],
        speed: i % 2 ? 32 : 25,
        distance:
          ((Math.floor(i / 2) + 0.18 + (i % 2) * 0.42) * paths[i % 2].length) /
          (count / 2),
      })),
    [paths],
  );
  useEffect(
    () => () => {
      cars.forEach((_, i) => carPositions.delete(-1 - i));
    },
    [cars],
  );
  useBeforePhysicsStep(() => {
    const player = useWorld.getState();
    if (player.z < 620 || player.x < 650) return;
    const users = [player, ...carPositions.values()];
    cars.forEach((c, i) => {
      const { path } = c,
        n = Math.floor(c.distance),
        a = path[n],
        b = path[(n + 1) % path.length];
      let target = i % 2 ? 32 : 25;
      for (const o of users) {
        const x = o.x - a.p.x,
          z = o.z - a.p.z;
        if (Math.abs(x) > 70 || Math.abs(z) > 70) continue;
        const front = -x * Math.sin(a.yaw) - z * Math.cos(a.yaw);
        if (front > 1 && Math.abs(x * Math.cos(a.yaw) - z * Math.sin(a.yaw)) < 1.85)
          target = Math.min(target, Math.max(0, (front - 6) * 0.65));
      }
      c.speed += Math.max(-8 * step, Math.min(2 * step, target - c.speed));
      const p = a.p.clone().lerp(b.p, c.distance - n);
      refs.current[i]?.setNextKinematicTranslation(p);
      refs.current[i]?.setNextKinematicRotation(a.rotation);
      carPositions.set(-1 - i, {
        x: p.x,
        z: p.z,
        yaw: a.yaw,
        speedMps: c.speed,
        road: 'Autobahn',
      });
      c.distance = (c.distance + c.speed * step) % path.length;
    });
  });
  return (
    <>
      {cars.map((c, i) => (
        <RigidBody
          key={i}
          position={c.path[Math.floor(c.distance)].p}
          type="kinematicPosition"
          colliders={false}
          ref={(b) => {
            refs.current[i] = b;
          }}
        >
          <CuboidCollider args={[0.86, 0.55, 2]} />
          <Model name={fleet[i % fleet.length]} />
        </RigidBody>
      ))}
    </>
  );
}
