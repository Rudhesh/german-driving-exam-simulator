import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { BackSide, Color, ShaderMaterial } from 'three';
import { usePreferences } from '@/hud/preferences';

export function Daylight() {
  const { evening, eco } = usePreferences();
  const horizon = evening ? '#ffc294' : '#dce8ea';
  const uniforms = useMemo(
    () => ({
      time: { value: 0 },
      haze: { value: new Color(horizon) },
      blue: { value: new Color(evening ? '#766ba4' : '#408ed2') },
      clouds: { value: !eco },
    }),
    [eco, horizon, evening],
  );
  const sky = useRef<ShaderMaterial>(null);
  useFrame(({ clock }) => {
    if (sky.current) sky.current.uniforms.time.value = clock.elapsedTime;
  });
  return (
    <>
      <color attach="background" args={[horizon]} />
      <fog attach="fog" args={[horizon, 32, eco ? 125 : 175]} />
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
 uniform float time;
 uniform vec3 haze,blue;
 uniform bool clouds;
 void main(){
 vec3 d=normalize(dir);
 float h=max(d.y,0.);
 vec3 sky=mix(haze,blue,1.-exp(-3.9*h));
 float r=distance(d,normalize(vec3(-.41,.32,1.)));
 sky+=vec3(1.,.79,.45)*(.24*exp(-7.*r)+.52*exp(-32.*r)+1.-smoothstep(.021,.025,r));
 if(clouds && h>.055){
 vec2 p=d.xz/h*vec2(.65,1.2)+vec2(time*.009,0.);
 vec2 cell=floor(p);
 vec2 q=fract(p)-.5;
 float seed=fract(sin(dot(cell,vec2(34.1,79.7)))*437.13);
 q.y+=.24*(seed-.5);
 float edge=max(abs(q.x)*.46,abs(q.y)+abs(q.x)*.24);
 float cap=max(abs(q.x+.08)*.84,abs(q.y-.075)+abs(q.x+.08)*.47);
 float cover=1.-smoothstep(.125,.14,min(edge,cap));
 sky=mix(sky,vec3(.98,.97,.94),cover*smoothstep(.15,.55,seed)*smoothstep(.055,.32,h)*(.66+q.y));
 }
 gl_FragColor=vec4(sky,1.);
 #include <colorspace_fragment>
 }`}
        />
      </mesh>
    </>
  );
}
