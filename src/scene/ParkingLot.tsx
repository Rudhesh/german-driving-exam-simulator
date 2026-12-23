import { useRef } from 'react';
import { Group } from 'three';
import { parkedCars, spaces } from '@/vehicle/parking';
import { CrossTraffic, useLesson } from './CrossTraffic';

function Parked({ index }: { index: number }) {
  const ref = useRef<Group>(null);
  const { x, z, yaw } = parkedCars[index];
  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
      <CrossTraffic vehicle={ref} orange={index % 2 === 1} parked />
    </group>
  );
}
export function ParkingLot() {
  const active = useLesson((s) => s.parking.mode);
  return (
    <>
      {parkedCars.map((_, i) => (
        <Parked key={i} index={i} />
      ))}
      {Object.entries(spaces).map(([name, space]) => (
        <group
          key={name}
          position={[space.x, 0.016, space.z]}
          rotation={[0, space.yaw, 0]}
        >
          {[-1, 0, 1].map((i) => (
            <group
              key={i}
              position={
                name === 'parallel' ? [0, 0, i * space.length] : [i * space.width, 0, 0]
              }
            >
              <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[space.width, space.length]} />
                <meshLambertMaterial
                  color={active === name && !i ? '#369974' : '#535d69'}
                />
              </mesh>
              {[-1, 1].map((side) => (
                <group key={side}>
                  <mesh position={[(side * space.width) / 2, 0.008, 0]}>
                    <boxGeometry args={[0.1, 0.01, space.length]} />
                    <meshBasicMaterial color="#fffced" />
                  </mesh>
                  <mesh position={[0, 0.009, (side * space.length) / 2]}>
                    <boxGeometry args={[space.width, 0.01, 0.1]} />
                    <meshBasicMaterial color="#fffced" />
                  </mesh>
                </group>
              ))}
            </group>
          ))}
        </group>
      ))}
    </>
  );
}
