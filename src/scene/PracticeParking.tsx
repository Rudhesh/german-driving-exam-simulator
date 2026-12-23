import { RigidBody, CuboidCollider } from '@react-three/rapier';
import { Model, fleet } from './Models';
import data from '@/maps/data/parking.json';
import { parkingMode } from '@/maps/parking';
import { useWorld } from '@/maps/world';

export function PracticeParking() {
  const active = useWorld((s) => (s.mockExam ? 'reverseBay' : parkingMode(s.start)));
  const { x, z, w, d } = data.lot;
  const [left, , right] = data.entrance;
  const borders = [
    [x - w / 2, z, 0.2, d],
    [x + w / 2, z, 0.2, d],
    [x, z + d / 2, w, 0.2],
    [(x + w / 2 + right) / 2, z - d / 2, x + w / 2 - right, 0.2],
  ];
  return (
    <>
      {borders.map(([px, pz, width, depth], i) => (
        <mesh key={i} position={[px, 0.04, pz]}>
          <boxGeometry args={[width, 0.08, depth]} />
          <meshStandardMaterial color="#d3cbc0" />
        </mesh>
      ))}
      {[left, right].map((px) => (
        <mesh key={px} position={[px, 0.018, 195]}>
          <boxGeometry args={[0.1, 0.01, 24]} />
          <meshBasicMaterial color="#e2ded1" />
        </mesh>
      ))}
      {data.parked.map(([px, pz, yaw], i) => (
        <group position={[px, 0.04, pz]} rotation={[0, yaw, 0]} key={i}>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * 1.35, 0, 0]}>
              <boxGeometry args={[0.09, 0.01, 5]} />
              <meshBasicMaterial color="#e2ded1" />
            </mesh>
          ))}
        </group>
      ))}
      {(['parallel', 'reverseBay'] as const).map((mode) => {
        const goal = data[mode],
          selected = active === mode;
        return (
          <group key={mode} position={[goal.x, 0.04, goal.z]} rotation={[0, goal.yaw, 0]}>
            {selected && (
              <mesh>
                <boxGeometry args={[goal.width, 0.01, goal.length]} />
                <meshBasicMaterial color="#15c987" transparent opacity={0.35} />
              </mesh>
            )}
            {selected && (
              <group position={[0, 0.03, 0]}>
                <mesh>
                  <boxGeometry args={[0.11, 0.01, 1.65]} />
                  <meshBasicMaterial color="#acffcf" />
                </mesh>
                {[-1, 1].map((side) => (
                  <mesh
                    key={side}
                    position={[side * 0.29, 0, -0.52]}
                    rotation={[0, (side * Math.PI) / 4, 0]}
                  >
                    <boxGeometry args={[0.11, 0.01, 0.9]} />
                    <meshBasicMaterial color="#acffcf" />
                  </mesh>
                ))}
              </group>
            )}
            {[-1, 1].map((side) => (
              <group key={side}>
                <mesh position={[(side * goal.width) / 2, 0.01, 0]}>
                  <boxGeometry args={[0.12, 0.01, goal.length]} />
                  <meshBasicMaterial color={selected ? '#79ffac' : '#ffffff'} />
                </mesh>
                <mesh position={[0, 0.01, (side * goal.length) / 2]}>
                  <boxGeometry args={[goal.width, 0.01, 0.12]} />
                  <meshBasicMaterial color={selected ? '#79ffac' : '#ffffff'} />
                </mesh>
              </group>
            ))}
          </group>
        );
      })}
      {data.parked.map(([x, z, yaw], i) => (
        <RigidBody
          type="fixed"
          key={i}
          name="parked"
          position={[x, 0.62, z]}
          rotation={[0, yaw, 0]}
          colliders={false}
        >
          <CuboidCollider args={[0.94, 0.55, 2]} />
          <Model name={fleet[(i + 2) % fleet.length]} />
        </RigidBody>
      ))}
    </>
  );
}
