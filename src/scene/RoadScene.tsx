import { warmInfrastructure } from '@/app/road-preview/Infrastructure';
import { Daylight } from './Daylight';
import { usePreferences } from '@/hud/preferences';
import { useText } from '@/i18n/language';
import { useReview } from '@/hud/reviewClock';
import { Canvas, useLoader, useThree } from '@react-three/fiber';
import { ACESFilmicToneMapping, SRGBColorSpace, TextureLoader } from 'three';
import { PerspectiveCamera, useGLTF } from '@react-three/drei';
import { CuboidCollider, Physics, RigidBody } from '@react-three/rapier';
import { Suspense } from 'react';
import { Car, type VehicleProps } from '@/vehicle/Car';
import { step } from '@/vehicle/dynamics';
import type { View } from './cameras';
import { Fahrstadt } from './Fahrstadt';
import type { RoadGeometry } from './FahrstadtSurfaces';

// One scene unit is one metre. The driving surface is at y=0, forward is -Z.
function Camera({ view }: { view: View }) {
  const portrait = useThree((state) => state.size.width < state.size.height);
  return (
    <PerspectiveCamera
      makeDefault
      position={[1.75, 2.56, 7.1]}
      rotation={[-0.166, 0, 0]}
      fov={view === 'Driver' ? (portrait ? 82 : 59) : portrait ? 72 : 54}
      near={0.15}
      far={245}
    />
  );
}

export default function RoadScene({
  geometry,
  ...props
}: VehicleProps & { geometry: RoadGeometry }) {
  const t = useText();
  const { eco, evening, quality } = usePreferences();
  const paused = useReview((s) => s.open || s.portrait);
  return (
    <Canvas
      aria-label={t('Keyboard driving practice in Fahrstadt')}
      shadows="percentage"
      frameloop={paused ? 'demand' : 'always'}
      dpr={eco ? 0.8 : quality === 'high' ? [1, 1.5] : 1}
      gl={{ antialias: true, alpha: true }}
      onCreated={({ gl }) => {
        // Scene-only exposure. Instrument textures and sign artwork bypass tone mapping.
        gl.outputColorSpace = SRGBColorSpace;
        gl.toneMapping = ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.065;
      }}
    >
      <Suspense fallback={null}>
        <Physics paused={paused} timeStep={step} updatePriority={-2}>
          <Camera view={props.view} />
          <hemisphereLight
            args={evening ? ['#c9d5ff', '#e89d79', 1.22] : ['#d5e8ff', '#ded1b9', 1.68]}
          />
          <Car {...props} />
          <Daylight />
          <Fahrstadt data={geometry} />
          <RigidBody type="fixed" colliders={false}>
            <CuboidCollider args={[5800, 0.1, 5800]} position={[0, -0.1, 0]} />
          </RigidBody>
        </Physics>
      </Suspense>
    </Canvas>
  );
}

// Populate the same loader caches used by the scene during route selection.
export function warmScene() {
  for (const path of [
    'town/trees',
    'models/peugeot206',
    'models/fleet',
    'models/train',
    'models/cyclists/woman',
    'models/cyclists/dressed',
    'models/cyclists/child',
    'town/walker-casual',
    'town/walker-longsleeve',
    'town/walker-suit',
    'town/walker-shirt',
  ]) {
    useGLTF.preload('/' + path + '.glb');
  }
  for (const name of [
    'asphalt',
    'pavers',
    'grass',
    'market',
    'roof',
    'slate',
    'front0',
    'front1',
    'front2',
    'front3',
    'front4',
    'front5',
  ]) {
    useLoader.preload(TextureLoader, '/town/' + name + '.png');
  }
  return warmInfrastructure();
}
