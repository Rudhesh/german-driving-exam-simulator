'use client';
import { mapData, useMapData } from '@/maps/startup';
import { usePreferences } from '@/hud/preferences';
import { AdditiveBlending } from 'three';
import { useWorld } from '@/maps/world';
import { useFrame, useLoader } from '@react-three/fiber';
import { memo, useEffect, useState } from 'react';
import { signalState, type SignalPlan } from '../../maps/signalPlan';
type Placement = {
  position: [number, number];
  yaw: number;
  junction: string;
  road: string;
};
type Data = {
  signs: (Placement & { code: string; limit?: number })[];
  heads: (Placement & { group: string })[];
  plans: Record<string, SignalPlan>;
};
const shapes: Record<string, string> = {
  '267':
    '<circle cx="50" cy="50" r="48" fill="#c51f30" stroke="white" stroke-width="2"/><rect x="14" y="41" width="72" height="18" fill="white"/>',
  '220':
    '<rect x="1" y="1" width="398" height="98" rx="6" fill="#1154a4" stroke="white" stroke-width="4"/><path d="M17 23H326V9L383 50L326 91V77H17Z" fill="white"/><text x="29" y="64" font-size="40" font-weight="bold" textLength="293" lengthAdjust="spacingAndGlyphs" font-family="DejaVu Sans,Arial,sans-serif">Einbahnstraße</text>',
  '205':
    '<path d="M8 12H92L50 88Z" fill="white" stroke="#c51f30" stroke-width="10" stroke-linejoin="round"/>',
  '206':
    '<path d="M32 5H68L95 32V68L68 95H32L5 68V32Z" fill="#c51f30" stroke="white" stroke-width="3"/><text x="50" y="60" text-anchor="middle" fill="white" font-size="26" textLength="72" lengthAdjust="spacingAndGlyphs" font-family="DejaVu Sans,Arial,sans-serif" font-weight="bold">STOP</text>',
  '306':
    '<path d="M50 4L96 50L50 96L4 50Z" fill="white" stroke="black"/><path d="M50 17L83 50L50 83L17 50Z" fill="#f4c529" stroke="black"/>',
  '222':
    '<circle cx="50" cy="50" r="47" fill="#1655a4" stroke="white" stroke-width="3"/><path d="M25 25L72 72M45 72H72V45" fill="none" stroke="white" stroke-width="12"/>',
  '215':
    '<circle cx="50" cy="50" r="47" fill="#1655a4" stroke="white" stroke-width="3"/><g fill="white">' +
    [0, 120, 240]
      .map(
        (a) =>
          `<path transform="rotate(${a} 50 50)" d="M77 45Q77 19 48 19V10L28 27L48 44V35Q61 35 61 45Z"/>`,
      )
      .join('') +
    '</g>',
};
import {
  BufferGeometry,
  Float32BufferAttribute,
  TextureLoader,
  SRGBColorSpace,
  LinearMipmapLinearFilter,
} from 'three';
import { useMemo } from 'react';
function signSource(code: string, limit?: number) {
  const shape =
    code === '274'
      ? `<circle cx="50" cy="50" r="44" stroke="#c51f30" stroke-width="10" fill="white"/><text x="50" y="65" text-anchor="middle" font-family="DejaVu Sans,Arial,sans-serif" textLength="${(limit ?? 0) > 99 ? 66 : 57}" lengthAdjust="spacingAndGlyphs" font-weight="bold" font-size="46">${limit}</text>`
      : shapes[code];
  if (['330.1', '330.2', '448'].includes(code))
    return (
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 100 100"><rect width="100" height="100" rx="6" fill="#07539c" stroke="white" stroke-width="5"/>' +
          (code === '448'
            ? '<text x="50" y="75" fill="white" text-anchor="middle" font-family="Arial" font-size="18">Fahrstadt</text><path d="M30 50L66 18H42M66 18V44" fill="none" stroke="white" stroke-width="6"/>'
            : '<path fill="white" d="M20 88L41 12H47L38 88M80 88L59 12H53L62 88M9 35H91V44H9Z"/>') +
          (code === '330.2'
            ? '<path d="M4 96L96 4" stroke="red" stroke-width="7"/>'
            : '') +
          '</svg>',
      )
    );
  if (code.startsWith('274.')) {
    const end = code === '274.2';
    const bars = end
      ? Array.from(
          { length: 5 },
          (_, i) =>
            '<path d="M' +
            (4 + i * 5) +
            ' 112l76 -104" stroke="#333" stroke-width="2.4"/>',
        ).join('')
      : '';
    return (
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="640" viewBox="0 0 100 120"><rect x="1" y="1" width="98" height="118" rx="6" fill="white" stroke="black" stroke-width="2"/><circle cx="50" cy="45" r="36" fill="white" stroke="' +
          (end ? '#aaa' : '#cd1328') +
          '" stroke-width="8"/><g text-anchor="middle" font-family="Arial" font-weight="bold" fill="' +
          (end ? '#888' : 'black') +
          '"><text x="50" y="61" font-size="46">30</text><text x="50" y="110" font-size="25">ZONE</text></g>' +
          bars +
          '</svg>',
      )
    );
  }
  const wide = code === '220';
  const src =
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${wide ? 1024 : 512}" height="${wide ? 256 : 512}" viewBox="0 0 ${wide ? 400 : 100} 100">${shape}</svg>`,
    );
  return src;
}

export async function warmInfrastructure() {
  for (const texture of ['BaseColor', 'Normal', 'Roughness', 'Metallic'])
    useLoader.preload(TextureLoader, '/town/traffic-light/' + texture + '.webp');
  const data = await mapData<Data>('infrastructure');
  for (const src of new Set(data.signs.map((s) => signSource(s.code, s.limit))))
    useLoader.preload(TextureLoader, src);
}

function Sign({ code, height, limit }: { code: string; height: number; limit?: number }) {
  const wide = code === '220';
  const texture = useLoader(TextureLoader, signSource(code, limit));
  const surface = useMemo(() => {
    const copy = texture.clone();
    copy.colorSpace = SRGBColorSpace;
    copy.anisotropy = 8;
    copy.minFilter = LinearMipmapLinearFilter;
    copy.needsUpdate = true;
    return copy;
  }, [texture]);
  useEffect(() => () => surface.dispose(), [surface]);
  const triangle = code === '205',
    diamond = code === '306';
  const scale = wide ? 2.16 : code === '215' ? 0.72 : 0.98;
  return (
    <group position={[0, height, 0.065]}>
      <mesh position={[0, 0, 0.022]}>
        <planeGeometry
          args={[scale, wide ? 0.54 : code.startsWith('274.') ? 1.2 : scale]}
        />
        <meshBasicMaterial
          map={surface}
          alphaTest={0.45}
          alphaToCoverage
          toneMapped={false}
        />
      </mesh>
      <mesh
        rotation={
          wide || code.startsWith('274.')
            ? [0, 0, 0]
            : [Math.PI / 2, code === '206' ? Math.PI / 8 : 0, 0]
        }
        position={[0, triangle ? 0.115 : 0, 0]}
      >
        {code.startsWith('274.') ? (
          <boxGeometry args={[0.98, 1.2, 0.035]} />
        ) : wide ? (
          <boxGeometry args={[2.15, 0.53, 0.035]} />
        ) : (
          <cylinderGeometry
            args={[
              scale * (triangle ? 0.51 : diamond ? 0.455 : 0.465),
              scale * (triangle ? 0.51 : diamond ? 0.455 : 0.465),
              0.032,
              triangle ? 3 : diamond ? 4 : code === '206' ? 8 : 48,
            ]}
          />
        )}
        <meshStandardMaterial color="#818a90" roughness={0.5} />
      </mesh>
    </group>
  );
}
import lightModel from './traffic-light-model.json';
function TrafficLightModel({ state }: { state: string }) {
  const eco = usePreferences((s) => s.eco);
  const source = useLoader(TextureLoader, '/town/traffic-light/BaseColor.webp');
  const normal = useLoader(TextureLoader, '/town/traffic-light/Normal.webp');
  const rough = useLoader(TextureLoader, '/town/traffic-light/Roughness.webp');
  const metal = useLoader(TextureLoader, '/town/traffic-light/Metallic.webp');
  const geometry = useMemo(
    () =>
      lightModel.map((part) => {
        const g = new BufferGeometry();
        g.setAttribute('position', new Float32BufferAttribute(part.position, 3));
        g.setAttribute('normal', new Float32BufferAttribute(part.normal, 3));
        g.setAttribute('uv', new Float32BufferAttribute(part.uv, 2));
        return g;
      }),
    [],
  );
  const base = useMemo(() => {
    const copy = source.clone();
    copy.colorSpace = SRGBColorSpace;
    copy.needsUpdate = true;
    return copy;
  }, [source]);
  useEffect(() => () => base.dispose(), [base]);
  useEffect(() => () => geometry.forEach((g) => g.dispose()), [geometry]);
  return (
    <group>
      {!eco &&
        (['red', 'amber', 'green'] as const).map(
          (c, k) =>
            (state === c || (state === 'redAmber' && k < 2)) && (
              <mesh key={'halo' + c} position={[0, 3.275 - k * 0.2235, 0.034]}>
                <planeGeometry args={[0.53, 0.53]} />
                <shaderMaterial
                  transparent
                  depthWrite={false}
                  blending={AdditiveBlending}
                  vertexShader="varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}"
                  fragmentShader={`varying vec2 p;void main(){gl_FragColor=vec4(vec3(${['1.,.07,.02', '1.,.57,.01', '.02,1.,.24'][k]}),.46*pow(max(0.,1.-2.*length(p)),2.));}`}
                />
              </mesh>
            ),
        )}
      <mesh geometry={geometry[0]}>
        <meshStandardMaterial
          map={base}
          normalMap={normal}
          roughnessMap={rough}
          metalnessMap={metal}
          metalness={1}
          roughness={1}
        />
      </mesh>
      {(['red', 'amber', 'green'] as const).map((c, k) => (
        <mesh key={c} geometry={geometry[k + 1]}>
          <meshBasicMaterial
            toneMapped={false}
            color={
              state === c || (state === 'redAmber' && c !== 'green')
                ? { red: '#ff2020', amber: '#ffb500', green: '#00df48' }[c]
                : { red: '#391010', amber: '#392a0c', green: '#10351a' }[c]
            }
          />
        </mesh>
      ))}
    </group>
  );
}
function Signals({ data }: { data: Data }) {
  const [seconds, setSeconds] = useState(0);
  useFrame(({ clock }) => {
    const t = Math.floor(useWorld.getState().signalSample?.seconds ?? clock.elapsedTime);
    if (t !== seconds) setSeconds(t);
  });
  return (
    <group>
      {data.heads.map((h, i) => {
        const state = signalState(data.plans[h.junction], h.group, seconds);
        return (
          <group
            key={i}
            position={[h.position[0], 0, h.position[1]]}
            rotation={[0, h.yaw, 0]}
          >
            <TrafficLightModel state={state} />
          </group>
        );
      })}
    </group>
  );
}

export default function Infrastructure() {
  const data = useMapData<Data>('infrastructure');
  return (
    <>
      {' '}
      <Signs data={data} /> <Signals data={data} />{' '}
    </>
  );
}
const Signs = memo(function Signs({ data }: { data: Data }) {
  return (
    <group>
      {' '}
      {data.signs.map((s, i) => (
        <group
          key={i}
          position={[s.position[0], 0, s.position[1]]}
          rotation={[0, s.yaw, 0]}
        >
          {s.code !== '215' && (
            <mesh position={[0, 1.1, 0]}>
              <cylinderGeometry args={[0.045, 0.045, 2.2, 8]} />
              <meshStandardMaterial color="#777" />
            </mesh>
          )}
          <Sign limit={s.limit} code={s.code} height={s.code === '215' ? 1.5 : 2.2} />
        </group>
      ))}
    </group>
  );
});
