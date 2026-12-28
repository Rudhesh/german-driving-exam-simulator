import { Rain } from './Rain';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useEffect } from 'react';
import {
  BackSide,
  Color,
  ShaderMaterial,
  DataTexture,
  RedFormat,
  RepeatWrapping,
  LinearFilter,
} from 'three';
import { usePreferences } from '@/hud/preferences';

export function Daylight() {
  const { evening, eco, weather, economyStep } = usePreferences();
  const noise = useMemo(() => {
    let seed = 534;
    const values = new Uint8Array(4096);
    for (let i = 0; i < values.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      values[i] = seed >>> 24;
    }
    const map = new DataTexture(values, 64, 64, RedFormat);
    map.wrapS = map.wrapT = RepeatWrapping;
    map.magFilter = map.minFilter = LinearFilter;
    map.needsUpdate = true;
    return map;
  }, []);
  useEffect(() => () => noise.dispose(), [noise]);
  const grey = weather === 'overcast' || weather === 'rain';
  const horizon = grey ? '#bbc7cf' : evening ? '#ffc294' : '#e2ebef';
  const uniforms = useMemo(
    () => ({
      coverBias: { value: grey ? 0.28 : weather === 'cloudy' ? 0.11 : 0 },
      noiseMap: { value: noise },
      time: { value: 0 },
      haze: { value: new Color(horizon) },
      blue: { value: new Color(grey ? '#83939f' : evening ? '#766ba4' : '#397cb7') },
      clouds: { value: !eco && economyStep < 2 },
    }),
    [eco, horizon, evening, noise, grey, weather, economyStep],
  );
  const sky = useRef<ShaderMaterial>(null);
  useFrame(({ clock }) => {
    if (sky.current) sky.current.uniforms.time.value = clock.elapsedTime;
  });
  return (
    <>
      {weather === 'rain' && !eco && economyStep === 0 && <Rain />}
      <color attach="background" args={[horizon]} />
      <fog attach="fog" args={[horizon, 45, eco ? 125 : 175]} />
      <mesh frustumCulled={false} renderOrder={-1000}>
        <sphereGeometry args={[1, 24, 16]} />
        <shaderMaterial
          ref={sky}
          uniforms={uniforms}
          side={BackSide}
          depthWrite={false}
          toneMapped={false}
          vertexShader={`varying vec3 dir;
 void main(){dir=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}`}
          fragmentShader={`varying vec3 dir;
 uniform float coverBias;uniform sampler2D noiseMap; uniform float time;
 uniform vec3 haze,blue;
 uniform bool clouds;
 void main(){
 vec3 d=normalize(dir);
 float h=max(d.y,0.);
 vec3 sky=mix(haze,blue,1.-exp(-3.9*h));
 float r=distance(d,normalize(vec3(-.41,.32,1.)));
 sky+=(1.-coverBias*3.4)*vec3(1.,.79,.45)*(.24*exp(-7.*r)+.52*exp(-32.*r)+1.-smoothstep(.021,.025,r));
 if(clouds && h>.055){

 vec2 p=d.xz/(h+.09)*.036+vec2(time*.00039,0.);
 float density=texture2D(noiseMap,p).r*.56+texture2D(noiseMap,p*2.15).r*.29+texture2D(noiseMap,p*5.2).r*.15;
 float cover=smoothstep(.47,.77,density+coverBias)*smoothstep(.055,.24,h);
 vec3 cloud=mix(vec3(.68,.76,.84),vec3(1.,.98,.93),smoothstep(.53,.76,density));
 sky=mix(sky,cloud*(1.-coverBias),cover*.88);
 }
 gl_FragColor=vec4(sky,1.);
 #include <colorspace_fragment>
 }`}
        />
      </mesh>
    </>
  );
}
