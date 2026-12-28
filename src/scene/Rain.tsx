import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { ShaderMaterial, LineSegments } from 'three';

export function Rain() {
  const streaks = useRef<LineSegments>(null);
  const shader = useRef<ShaderMaterial>(null);
  const positions = useMemo(() => {
    const p = new Float32Array(420 * 6);
    for (let i = 0; i < 420; i++) {
      const x = (((i * 0.618034) % 1) - 0.5) * 34,
        z = (((i * 0.414214) % 1) - 0.5) * 34,
        y = (i * 0.75488) % 1;
      p.set([x, y, z, x, y + 1, z], i * 6);
    }
    return p;
  }, []);
  useFrame(({ camera, clock }) => {
    if (streaks.current)
      streaks.current.position.set(camera.position.x, 0, camera.position.z);
    if (shader.current) shader.current.uniforms.seconds.value = clock.elapsedTime;
  });
  return (
    <lineSegments ref={streaks} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <shaderMaterial
        ref={shader}
        transparent
        depthWrite={false}
        uniforms={{ seconds: { value: 0 } }}
        vertexShader="uniform float seconds;
      varying float strength;
      void main(){
       float tip=floor(position.y);
       vec2 center=modelMatrix[3].xz;
       vec2 p=mod(position.xz-center+17.,34.)-17.;
       float y=fract(fract(position.y)-seconds*1.1)*9.;
       strength=smoothstep(1.7,3.,length(p))*(1.-smoothstep(12.,17.,length(p)))*smoothstep(0.,.4,y);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x-.032*tip,y+.21*tip,p.y,1.);
      }"
        fragmentShader="varying float strength;void main(){gl_FragColor=vec4(.8,.87,.94,.33*strength);}"
      />
    </lineSegments>
  );
}
