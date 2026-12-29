import { usePreferences } from '@/hud/preferences';
import { mirrorSides } from '@/vehicle/mix';
import { renderedLook, useObservation } from '@/hud/Observations';
import { Hud, OrthographicCamera, useFBO } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef, type RefObject } from 'react';
import { Color, Group, PerspectiveCamera, Shape, Texture, UnsignedByteType } from 'three';
import { heading } from './cameras';

// ShapeGeometry uses local coordinates as UVs. Reversing the X scale gives a
// horizontal mirror image, with the driver's left still on the left.
function glassShape(aspect: number) {
  const shape = new Shape();
  const h = 0.17;
  const w = h / aspect;
  shape.moveTo(w, 0);
  shape.lineTo(1 - w, 0);
  shape.quadraticCurveTo(1, 0, 1, h);
  shape.lineTo(1, 1 - h);
  shape.quadraticCurveTo(1, 1, 1 - w, 1);
  shape.lineTo(w, 1);
  shape.quadraticCurveTo(0, 1, 0, 1 - h);
  shape.lineTo(0, h);
  shape.quadraticCurveTo(0, 0, w, 0);
  return shape;
}

type FrameProps = {
  texture: Texture;
  width: number;
  x: number;
  y: number;
  aspect: number;
};

function Frame({ texture, width, x, y, aspect }: FrameProps) {
  const height = width / aspect;
  const trim = Math.max(3, height * 0.075);
  const shape = useMemo(() => glassShape(aspect), [aspect]);
  return (
    <group position={[x, y, 0]}>
      <mesh position={[-trim, -trim, 0]} scale={[width + 2 * trim, height + 2 * trim, 1]}>
        <shapeGeometry args={[shape]} />
        <meshBasicMaterial color="#111b27" toneMapped={false} />
      </mesh>
      <mesh position={[width, 0, 1]} scale={[-width, height, 1]}>
        <shapeGeometry args={[shape]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

export function Mirrors({
  model,
  compact = false,
}: {
  model: RefObject<Group | null>;
  compact?: boolean;
}) {
  const eco = usePreferences((s) => s.eco);
  const evening = usePreferences((s) => s.evening);
  const look = useObservation((s) => s.active);
  const { width, height } = useThree((state) => state.size);
  const narrow = width < 720;
  const sideWidth = compact
    ? Math.min(width * 0.105, height * 0.25)
    : Math.min(width * (narrow ? 0.235 : 0.154), height * 0.275);
  const rearWidth = compact
    ? Math.min(width * 0.207, height * 0.54)
    : Math.min(width * (narrow ? 0.44 : 0.26), height * 0.44);
  const sideY = -(compact ? 0.145 : 0.105) * height - sideWidth / 3.6;
  const rearY =
    height / 2 -
    (compact ? 12 : width < 640 ? 64 : Math.max(26, height * 0.058)) -
    rearWidth / 3.5;
  const rear = useFBO(448, 128, { type: UnsignedByteType });
  const left = useFBO(252, 140, { type: UnsignedByteType });
  const right = useFBO(252, 140, { type: UnsignedByteType });
  const camera = useMemo(
    () => new PerspectiveCamera(20, 1, 0.06, eco ? 130 : 180),
    [eco],
  );
  const cycle = useRef(0);
  const lastFrame = useRef(-Infinity);
  const lastLook = useRef(look);

  useFrame(
    ({ gl, scene, camera: main }) => {
      // On touch devices render the road once after all simulation callbacks,
      // then share its world matrices with the mirror passes before the HUD.
      if (compact) gl.render(scene, main);
      // The render clock restarts when switching between demand and continuous rendering.
      const now = performance.now();
      const car = model.current;
      const chassis = car?.parent;
      if (
        !car ||
        !chassis ||
        (look === lastLook.current &&
          now - lastFrame.current < 1000 / (look ? 24 : eco || compact ? 36 : 65))
      )
        return;
      const sides = mirrorSides(look);
      const refresh = lastFrame.current === -Infinity || lastLook.current !== look;
      lastFrame.current = now;
      lastLook.current = look;
      const yaw = heading(chassis);
      const previous = gl.getRenderTarget();
      const updateShadows = gl.shadowMap.autoUpdate;
      const visible = car.visible;
      const background = scene.background;
      if (!background) scene.background = new Color(evening ? '#ffc294' : '#d7efff');
      const cockpit = scene.getObjectByName('digital-cockpit');
      if (cockpit) cockpit.visible = false;
      // Reuse the main view's shadows and avoid rendering the mirror surfaces
      // recursively. Only the side views should see the exterior of our car.
      const updateWorld = scene.matrixWorldAutoUpdate;
      if (compact) scene.matrixWorldAutoUpdate = false;
      gl.shadowMap.autoUpdate = false;
      try {
        for (const side of refresh ? sides : [sides[cycle.current++ % sides.length]]) {
          const target = side === 0 ? rear : side < 0 ? left : right;
          car.visible = side !== 0;
          camera.position
            .set(side * 1.065, side === 0 ? 0.73 : 0.52, side === 0 ? -0.6 : -0.72)
            .applyQuaternion(chassis.quaternion)
            .add(chassis.position);
          camera.rotation.set(
            side === 0 ? -0.05 : -0.115,
            yaw + Math.PI + side * 0.36,
            0,
            'YXZ',
          );
          camera.fov = side === 0 ? 17 : 35;
          camera.aspect = target.width / target.height;
          camera.updateProjectionMatrix();
          gl.setRenderTarget(target);
          gl.render(scene, camera);
          if (look === (side === 0 ? 'rear' : side < 0 ? 'left' : 'right'))
            renderedLook(look);
        }
      } finally {
        scene.matrixWorldAutoUpdate = updateWorld;
        car.visible = visible;
        scene.background = background;
        if (cockpit) cockpit.visible = true;
        gl.setRenderTarget(previous);
        gl.shadowMap.autoUpdate = updateShadows;
      }
    },
    compact ? 1 : 0,
  );

  const aspect = look === 'rear' ? 3.5 : 1.8;
  const zoom = Math.min(width * 0.68, height * aspect * 0.39);
  return (
    <Hud renderPriority={compact ? 2 : 1}>
      <OrthographicCamera makeDefault position={[0, 0, 10]} near={0.1} far={20} />
      {look ? (
        <Frame
          texture={
            look === 'rear'
              ? rear.texture
              : look === 'left'
                ? left.texture
                : right.texture
          }
          width={zoom}
          x={-zoom / 2}
          y={-zoom / (2 * aspect) + height * 0.05}
          aspect={aspect}
        />
      ) : (
        <>
          <Frame
            texture={rear.texture}
            width={rearWidth}
            x={-rearWidth / 2}
            y={rearY}
            aspect={3.5}
          />
          <Frame
            texture={left.texture}
            width={sideWidth}
            x={-(compact ? 0.44 : 0.48) * width}
            y={sideY}
            aspect={1.8}
          />
          <Frame
            texture={right.texture}
            width={sideWidth}
            x={0.48 * width - sideWidth}
            y={sideY}
            aspect={1.8}
          />
        </>
      )}
    </Hud>
  );
}
