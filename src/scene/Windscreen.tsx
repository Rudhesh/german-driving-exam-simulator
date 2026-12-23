import { useMemo } from 'react';
import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Vector3,
} from 'three';
import { RoundedBox } from '@react-three/drei';

// Sweep the glass seal and upholstered trim continuously from the scuttle to the roof.
function surround(width: number) {
  const points = [
    [1.035, -360, 48],
    [0.974, -236, 30],
    [0.911, -40, 1],
    [0.829, 197, -23],
    [0.764, 347, -30],
    [0.706, 396, -28],
    [0.586, 419, -22],
    [0.31, 436, -14],
    [0, 440, -12],
  ];
  const curve = new CatmullRomCurve3(
    points.map(([x, y, z]) => new Vector3(x * width, y, z)),
  );
  const profile: [number, number, string][] = [
    [0, -5, '#12171c'],
    [4, 0, '#1c2226'],
    [10, 2, '#24292c'],
    [12, 3, '#454749'],
    [15, 8, '#777978'],
    [22, 13, '#999a97'],
    [40, 18, '#adaeaa'],
    [57, 14, '#939491'],
    [64, 10, '#747573'],
    [66, 7, '#474949'],
    [70, 4, '#242627'],
    [80, -6, '#13181c'],
  ];
  const verts: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const n = profile.length;
  for (let i = 0; i <= 72; i++) {
    const t = i / 72,
      p = curve.getPoint(t),
      d = curve.getTangent(t);
    const normal = new Vector3(d.y, -d.x, 0).normalize();
    if (i === 72) normal.set(0, 1, 0);
    const roof = Math.min(1, Math.max(0, (normal.y - 0.45) * 2));
    for (let j = 0; j < n; j++) {
      const [offset, z, shade] = profile[j];
      const v = p.clone().addScaledVector(normal, offset * (1 + roof * 0.65));
      verts.push(v.x, v.y, v.z + z);
      const c = new Color(shade).multiplyScalar(0.62 + 0.23 * t + 0.12 * normal.y);
      colors.push(c.r, c.g, c.b);
      const k = i * n + j;
      if (i && j) indices.push(k - n - 1, k - n, k, k - n - 1, k, k - 1);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(verts, 3));
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  return geo;
}
export function Windscreen({ width }: { width: number }) {
  const geometry = useMemo(() => surround(width), [width]);
  return (
    <>
      <RoundedBox
        args={[width * 2.35, 170, 52]}
        position={[0, 536, -80]}
        radius={24}
        smoothness={2}
      >
        <meshBasicMaterial color="#747675" toneMapped={false} />
      </RoundedBox>
      {[-1, 1].map((s) => (
        <group key={s} scale={[s, 1, 1]}>
          <mesh geometry={geometry}>
            <meshBasicMaterial vertexColors side={DoubleSide} toneMapped={false} />
          </mesh>
          <group position={[width * 0.47, 495, 16]} rotation={[0, 0, -0.055]}>
            <RoundedBox args={[width * 0.52, 98, 22]} radius={10} smoothness={2}>
              <meshBasicMaterial color="#565957" toneMapped={false} />
            </RoundedBox>
            <RoundedBox
              position={[0, 4, 4]}
              args={[width * 0.515, 98, 22]}
              radius={10}
              smoothness={2}
            >
              <meshStandardMaterial color="#a6a6a0" roughness={1} />
            </RoundedBox>
            <RoundedBox position={[-width * 0.19, -24, 18]} args={[31, 9, 7]} radius={3}>
              <meshStandardMaterial color="#686966" />
            </RoundedBox>
          </group>
        </group>
      ))}
      <RoundedBox args={[29, 90, 25]} position={[0, 425, 24]} radius={10}>
        <meshStandardMaterial color="#191d20" />
      </RoundedBox>
    </>
  );
}
