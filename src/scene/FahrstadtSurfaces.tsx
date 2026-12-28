import { usePreferences } from '@/hud/preferences';
import { useTownTexture } from './townTexture';
import { DoubleSide, MeshStandardMaterial, type Texture } from 'three';
import { useEffect, useMemo } from 'react';
import { BufferAttribute, BufferGeometry, Float32BufferAttribute } from 'three';
import Infrastructure from '@/app/road-preview/Infrastructure';
const markingKeys = [
  'solidLines',
  'dashedLines',
  'stopLines',
  'yieldLines',
  'turnArrows',
  'zebraCrossings',
  'crossingGuides',
  'bikeMarkings',
  'bikeRed',
] as const;
export type RoadGeometry = Record<(typeof markingKeys)[number], number[]> & {
  kerbs: number[];
  asphalt: number[];
  pavement: number[];
  roundaboutCenters: number[];
  aprons: number[];
  refugeIslands: number[];
  splitterIslands: number[];
  exclusionStripes: number[];
};

// Partition complete triangles, including long diagonals. Three computes bounds
// from actual vertices and tests each tile against each camera independently.
function tiles(points: number[]) {
  if (points.length < 12000) return [points];
  const cells = new Map<string, number[]>();
  for (let i = 0; i < points.length; i += 6) {
    const key = Math.floor(points[i] / 360) + ',' + Math.floor(points[i + 1] / 360);
    let cell = cells.get(key);
    if (!cell) cells.set(key, (cell = []));
    for (let j = 0; j < 6; j++) cell.push(points[i + j]);
  }
  return [...cells.values()];
}

type SurfaceProps = { map?: Texture; points: number[]; color: string; height: number };
function Surface(props: SurfaceProps) {
  const parts = useMemo(() => tiles(props.points), [props.points]);
  const { map, height, color } = props;
  const wet = usePreferences((s) => s.wet) && height === 0;
  const material = useMemo(() => {
    const finish =
      height === 0 ? 'road' : height === 0.009 ? 'paint' : map ? 'stone' : 'plain';
    const result = new MeshStandardMaterial({
      roughness: wet ? 0.24 : finish === 'stone' ? 0.85 : 0.94,
      map: map ?? null,
      emissive: height === 0.009 ? '#c3c0b9' : '#000000',
      color: wet ? '#b0b7bc' : color,
    });
    result.customProgramCacheKey = () => (wet ? 'wet' : finish);
    result.onBeforeCompile = (shader) => {
      if (finish !== 'plain') {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
          #include <map_fragment>
          // Reuse existing grain without a second anisotropic lookup.
          float variation=clamp((sampledDiffuseColor.g-.15)*.64,-.085,.11);
          diffuseColor.rgb *= 1.+variation;
          `,
        );
      }
      if (wet)
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
 float fresnel=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),5.);
 outgoingLight=mix(outgoingLight,vec3(.62,.74,.85),fresnel*(.32-variation));
 #include <opaque_fragment>`,
        );
    };
    return result;
  }, [map, height, color, wet]);
  useEffect(() => () => material.dispose(), [material]);
  return parts.map((points, i) => (
    <Tile key={i} points={points} height={height} material={material} />
  ));
}
function Tile({
  points,
  height,
  material,
}: {
  points: number[];
  height: number;
  material: MeshStandardMaterial;
}) {
  const textured = !!material.map;
  const geometry = useMemo(() => {
    const positions = new Float32Array((points.length / 2) * 3);
    for (let i = 0; i < points.length / 2; i++) {
      positions[3 * i] = points[2 * i];
      positions[3 * i + 1] = height;
      positions[3 * i + 2] = points[2 * i + 1];
    }
    const mesh = new BufferGeometry();
    mesh.setAttribute('position', new BufferAttribute(positions, 3));
    if (textured)
      mesh.setAttribute(
        'uv',
        new BufferAttribute(
          Float32Array.from(points, (v) => v / 3.2),
          2,
        ),
      );
    mesh.computeVertexNormals();
    return mesh;
  }, [points, height, textured]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} material={material} receiveShadow />;
}

function Kerbs({ edges }: { edges: number[] }) {
  const geo = useMemo(() => {
    const values: number[] = [];
    for (let i = 0; i < edges.length; i += 4) {
      const [x, z, u, v] = edges.slice(i, i + 4);
      values.push(
        x,
        -0.05,
        z,
        u,
        -0.05,
        v,
        x,
        0.12,
        z,
        x,
        0.12,
        z,
        u,
        -0.05,
        v,
        u,
        0.12,
        v,
      );
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(values, 3));
    g.computeVertexNormals();
    return g;
  }, [edges]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial color="#a19c94" side={DoubleSide} />
    </mesh>
  );
}
export function FahrstadtSurfaces({ data }: { data: RoadGeometry }) {
  const asphalt = useTownTexture('asphalt'),
    pavers = useTownTexture('pavers'),
    grass = useTownTexture('grass', 760);
  return (
    <>
      <Kerbs edges={data.kerbs} />
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[1350, -0.08, 850]}>
        <planeGeometry args={[5000, 4000, 1, 1]} />
        <meshStandardMaterial
          map={grass}
          onBeforeCompile={(shader) => {
            shader.fragmentShader = shader.fragmentShader.replace(
              '#include <map_fragment>',
              `
 #include <map_fragment>
 vec2 p=vMapUv;
 float field=sin(p.x*.9+sin(p.y))*cos(p.y*1.6)+.4*sin(p.x*3.+p.y);
 diffuseColor.rgb*=vec3(.84,.84,.71)+field*vec3(.14,.085,.03);
 float meadow=smoothstep(.15,.83,sin(p.x*.22+p.y*.19)*cos(p.y*.34));
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.34,1.03,.82),meadow);
 `,
            );
          }}
        />
      </mesh>
      <Surface points={data.asphalt} map={asphalt} color="#ffffff" height={0} />
      <Surface points={data.pavement} map={pavers} color="#ffffff" height={0.12} />
      <Surface points={data.roundaboutCenters} color="#9caa78" height={0.13} />
      <Surface points={data.aprons} map={pavers} color="#cec3b1" height={0.025} />
      <Surface points={data.refugeIslands} color="#d2c9b8" height={0.12} />
      <Surface points={data.splitterIslands} color="#d2c9b8" height={0.12} />
      <Surface points={data.exclusionStripes} color="#ffffff" height={0.006} />
      {markingKeys.map((key) => (
        <Surface
          key={key}
          points={data[key]}
          map={asphalt}
          color={key === 'bikeRed' ? '#a84439' : '#ffffff'}
          height={key === 'bikeRed' ? 0.007 : 0.009}
        />
      ))}
      <Infrastructure />
    </>
  );
}
