import { useGLTF } from '@react-three/drei';
import { Mesh } from 'three';

export const fleet = [
  'NormalCar1',
  'Taxi',
  'SUV',
  'SportsCar',
  'NormalCar2',
  'SportsCar2',
  'Cop',
] as const;
type ModelName =
  (typeof fleet)[number] | 'DrivingBody' | 'DrivingWheel' | 'Cottage' | 'Townhouse';
export function useModel(name: ModelName) {
  const town = name === 'Cottage' || name === 'Townhouse';
  const { nodes } = useGLTF(town ? '/models/town.glb' : '/models/fleet.glb');
  const mesh = nodes[name];
  if (!(mesh instanceof Mesh)) throw new Error('Missing mesh ' + name);
  return mesh.geometry;
}
export function Model({ name }: { name: ModelName }) {
  const geometry = useModel(name);
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial
        vertexColors
        roughness={name === 'DrivingWheel' ? 0.89 : 0.43}
      />
    </mesh>
  );
}
