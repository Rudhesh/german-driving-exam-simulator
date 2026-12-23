'use client';

import { Canvas } from '@react-three/fiber';
import { FahrstadtSurfaces, type RoadGeometry } from '@/scene/FahrstadtSurfaces';
import { OrbitControls } from '@react-three/drei';
import { FahrstadtEnvironment } from "@/scene/FahrstadtEnvironment";
import { useEffect, useState } from 'react';

export default function RoadPreview() {
  const [data, setData] = useState<RoadGeometry>();
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/maps/fahrstadt/geometry.json', { signal: controller.signal })
      .then((r) => { if (!r.ok) throw Error('Geometry unavailable'); return r.json(); })
      .then(setData).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, []);
  return <main className="h-screen w-screen bg-slate-900 text-white">
    <header className="absolute z-10 p-4 pointer-events-none">Fahrstadt — road geometry inspection</header>
    {error ? <p>Geometry could not load.</p> : !data ? <p>Loading geometry…</p> :
      <Canvas camera={{ position: [1350, 2500, 850], near: 1, far: 10000, fov: 55 }}>
        <ambientLight intensity={2} />
        <directionalLight position={[500, 1000, 500]} intensity={1.5} />
        <FahrstadtSurfaces data={data} />
        <FahrstadtEnvironment roads={data} />
        <OrbitControls target={[1350, 0, 850]} />
      </Canvas>}
  </main>;
}
