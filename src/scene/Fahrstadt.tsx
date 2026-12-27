import { ThroughTraffic } from './ThroughTraffic';
import { PracticeTraffic } from './PracticeTraffic';
import { PracticeParking } from './PracticeParking';
import { TownRailway } from './Railway';
import { useWorld } from '@/maps/world';
import { FahrstadtPedestrians } from './FahrstadtPedestrians';
import { FahrstadtCyclists } from './FahrstadtCyclists';
import { FahrstadtTraffic } from './FahrstadtTraffic';
import { FahrstadtEnvironment } from './FahrstadtEnvironment';
import { useMemo } from 'react';
import { RigidBody, TrimeshCollider } from '@react-three/rapier';
import { FahrstadtSurfaces, type RoadGeometry } from './FahrstadtSurfaces';

function RaisedSurface({ points, height }: { points: number[]; height: number }) {
  const [vertices, indices] = useMemo(() => {
    const vertices = new Float32Array((points.length / 2) * 3);
    for (let i = 0; i < points.length / 2; i++) {
      vertices[i * 3] = points[i * 2];
      vertices[i * 3 + 1] = height;
      vertices[i * 3 + 2] = points[i * 2 + 1];
    }
    return [
      vertices,
      Uint32Array.from({ length: points.length / 2 }, (_, i) => i),
    ] as const;
  }, [points, height]);
  return points.length ? <TrimeshCollider args={[vertices, indices]} /> : null;
}
export function Fahrstadt({ data }: { data: RoadGeometry }) {
  const epoch = useWorld((s) => s.signalSample?.reset ?? 0);
  return (
    <>
      <PracticeParking />
      <TownRailway />
      <FahrstadtEnvironment roads={data} physics />
      <group key={epoch}>
        <FahrstadtTraffic />
        <PracticeTraffic />
        <ThroughTraffic />
        <FahrstadtCyclists />
        <FahrstadtPedestrians />
      </group>
      <FahrstadtSurfaces data={data} />
      <RigidBody type="fixed" colliders={false}>
        <RaisedSurface points={data.pavement} height={0.12} />
        <RaisedSurface points={data.refugeIslands} height={0.12} />
        <RaisedSurface points={data.splitterIslands} height={0.12} />
        <RaisedSurface points={data.roundaboutCenters} height={0.13} />
        <RaisedSurface points={data.aprons} height={0.025} />
      </RigidBody>
    </>
  );
}
