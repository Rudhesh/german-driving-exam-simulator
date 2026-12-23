import { board, shortcuts, type Direction } from '@/vehicle/directions';
import { arms, centre } from '@/vehicle/circle';
import { useEffect, useMemo } from 'react';
import { BackSide, CanvasTexture, SRGBColorSpace } from 'three';
import { approaches, signPose, type Kind } from './junctions';

function face(kind: Kind | 'circle' | Direction) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(256, 256);
  function polygon(n: number, r: number, angle: number, fill: string) {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = angle + (i * 2 * Math.PI) / n;
      ctx.lineTo(r * Math.cos(a), r * Math.sin(a));
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  const red = '#ce1126';
  if (kind === 'closed') {
    polygon(80, 254, 0, 'white');
    polygon(80, 244, 0, red);
    ctx.fillStyle = 'white';
    ctx.fillRect(-180, -42, 360, 84);
  } else if (kind === 'straight' || kind === 'right' || kind === 'left') {
    polygon(80, 254, 0, 'white');
    polygon(80, 244, 0, '#0755ac');
    ctx.fillStyle = 'white';
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 65;
    ctx.beginPath();
    if (kind === 'straight') {
      ctx.fillRect(-33, -70, 66, 247);
      ctx.moveTo(0, -195);
      ctx.lineTo(-115, -45);
      ctx.lineTo(115, -45);
    } else {
      if (kind === 'left') ctx.scale(-1, 1);
      ctx.moveTo(-74, 174);
      ctx.lineTo(-74, 0);
      ctx.quadraticCurveTo(-74, -66, -8, -66);
      ctx.lineTo(73, -66);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(190, -66);
      ctx.lineTo(45, -170);
      ctx.lineTo(45, 38);
    }
    ctx.fill();
  } else if (kind === 'circle') {
    polygon(80, 254, 0, 'white');
    polygon(80, 242, 0, '#0755ac');
    for (let i = 0; i < 3; i++) {
      ctx.rotate((-2 * Math.PI) / 3);
      ctx.beginPath();
      ctx.arc(0, 0, 144, 1.67, 0.29, true);
      ctx.lineWidth = 44;
      ctx.strokeStyle = 'white';
      ctx.stroke();
      ctx.fillStyle = 'white';
      ctx.beginPath();
      ctx.moveTo(144, -32);
      ctx.lineTo(72, 59);
      ctx.lineTo(205, 59);
      ctx.fill();
    }
  } else if (kind === 'stop') {
    polygon(8, 254, Math.PI / 8, 'white');
    polygon(8, 238, Math.PI / 8, red);
    ctx.font = '900 147px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'white';
    ctx.fillText('STOP', 0, 53, 404);
  } else if (kind === 'yield') {
    ctx.translate(0, -70);
    ctx.scale(1, 1.04);
    polygon(3, 288, Math.PI / 2, red);
    polygon(3, 184, Math.PI / 2, 'white');
  } else {
    polygon(4, 255, 0, '#1c2026');
    polygon(4, 246, 0, 'white');
    polygon(4, 187, 0, '#202326');
    polygon(4, 178, 0, '#ffcc00');
  }
  function texture() {
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }
  const front = texture();
  // Retain the silhouette on the unlettered metal reverse.
  const backCanvas = document.createElement('canvas');
  backCanvas.width = backCanvas.height = 512;
  const backCtx = backCanvas.getContext('2d')!;
  backCtx.drawImage(canvas, 0, 0);
  backCtx.globalCompositeOperation = 'source-in';
  backCtx.fillStyle = '#88959e';
  backCtx.fillRect(0, 0, 512, 512);
  const back = new CanvasTexture(backCanvas);
  back.colorSpace = SRGBColorSpace;
  return { front, back };
}

export function JunctionSigns() {
  const maps = useMemo(
    () => ({
      stop: face('stop'),
      yield: face('yield'),
      priority: face('priority'),
      circle: face('circle'),
      straight: face('straight'),
      left: face('left'),
      right: face('right'),
      closed: face('closed'),
    }),
    [],
  );
  useEffect(
    () => () => {
      for (const { front, back } of Object.values(maps)) {
        front.dispose();
        back.dispose();
      }
    },
    [maps],
  );
  return (
    <>
      {arms.map((yaw) => (
        <group key={yaw} position={[0, 0, centre]} rotation={[0, yaw, 0]}>
          <group position={[4.25, 0, 15.7]}>
            <mesh position={[0, 1.35, 0]}>
              <cylinderGeometry args={[0.045, 0.045, 2.7, 10]} />
              <meshStandardMaterial color="#aeb6bc" />
            </mesh>
            {(['yield', 'circle'] as const).map((kind, i) => (
              <group key={kind} position={[0, 2.74 - i * 1.03, 0.07]}>
                <mesh>
                  <planeGeometry args={[1.07, 1.07]} />
                  <meshBasicMaterial
                    alphaTest={0.45}
                    map={maps[kind].front}
                    toneMapped={false}
                  />
                </mesh>
                <mesh>
                  <planeGeometry args={[1.07, 1.07]} />
                  <meshLambertMaterial
                    alphaTest={0.45}
                    map={maps[kind].back}
                    side={BackSide}
                  />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      ))}
      {[
        ...approaches.map((a) => ({ ...signPose(a), kind: a.kind })),
        ...shortcuts.map((kind) => ({ ...board(kind), kind })),
        {
          kind: 'closed' as const,
          x: board('closed').x,
          z: board('closed').z - 8.5,
          yaw: -Math.PI - board('closed').yaw,
        },
      ].map((a) => {
        const { x, z, yaw } = a;
        const { front, back } = maps[a.kind];
        return (
          <group
            key={x + ':' + z + ':' + yaw}
            position={[x, 0, z]}
            rotation={[0, yaw, 0]}
          >
            <mesh position={[0, 1.06, 0]}>
              <cylinderGeometry args={[0.045, 0.045, 2.12, 10]} />
              <meshStandardMaterial color="#aeb6bc" />
            </mesh>
            <mesh position={[0, 2.12, 0.065]}>
              <planeGeometry args={[1.14, 1.14]} />
              <meshBasicMaterial alphaTest={0.45} map={front} toneMapped={false} />
            </mesh>
            <mesh position={[0, 2.12, 0.055]}>
              <planeGeometry args={[1.14, 1.14]} />
              <meshLambertMaterial alphaTest={0.45} map={back} side={BackSide} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}
