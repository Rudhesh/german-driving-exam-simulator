import { useTownTexture } from './townTexture';
import { market, park } from '@/maps/data/townscape.json';

export function MarketPark() {
  const store = useTownTexture('market'),
    paving = useTownTexture('pavers', 6);
  return (
    <>
      <group
        position={[market.x - market.w / 2, 0, market.z]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        <mesh position={[0, 3.1, 0.03]}>
          <planeGeometry args={[market.d, market.h]} />
          <meshBasicMaterial map={store} toneMapped={false} />
        </mesh>
        <mesh position={[0, 6.27, -10]}>
          <boxGeometry args={[32.5, 0.24, 20.5]} />
          <meshStandardMaterial color="#30453f" />
        </mesh>
        <mesh position={[0, 4, 0.93]} castShadow>
          <boxGeometry args={[32, 0.17, 2]} />
          <meshStandardMaterial color="#e5aa3e" />
        </mesh>
        <mesh position={[0, 0.03, 2.45]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[32, 5]} />
          <meshStandardMaterial map={paving} />
        </mesh>
        {[-14, -8, -3, 3, 8, 14].map((x) => (
          <group key={x}>
            <mesh position={[x, 2, 1.65]}>
              <boxGeometry args={[0.13, 4, 0.13]} />
              <meshStandardMaterial color="#244336" />
            </mesh>
            <mesh position={[x, 0.45, 3.2]}>
              <cylinderGeometry args={[0.11, 0.11, 0.9, 10]} />
              <meshStandardMaterial color="#5b6263" />
            </mesh>
            <mesh position={[x, 0.77, 3.2]}>
              <cylinderGeometry args={[0.115, 0.115, 0.1, 10]} />
              <meshBasicMaterial color="#ffcc5e" />
            </mesh>
          </group>
        ))}
        {[-11, 11].map((x) => (
          <group key={x}>
            <mesh position={[x, 0.3, 3.25]}>
              <boxGeometry args={[4, 0.6, 0.95]} />
              <meshStandardMaterial color="#926041" />
            </mesh>
            <mesh position={[x, 0.86, 3.25]}>
              <boxGeometry args={[4.1, 0.6, 1]} />
              <meshStandardMaterial color="#4d7e39" />
            </mesh>
          </group>
        ))}
      </group>
      <group position={[park.x, 0, park.z]}>
        <mesh position={[0, -0.025, 0]}>
          <boxGeometry args={[68, 0.025, 43]} />
          <meshStandardMaterial color="#83ad62" />
        </mesh>
        <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[12, 14, 48]} />
          <meshStandardMaterial color="#dec69d" />
        </mesh>
        <mesh position={[0, 0, 17.5]}>
          <boxGeometry args={[3, 0.015, 15]} />
          <meshStandardMaterial color="#dec69d" />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.5, 1, 1]}>
          <circleGeometry args={[5, 32]} />
          <meshStandardMaterial color="#478e96" />
        </mesh>
        {[-1, 1].flatMap((s) =>
          [-1, 1].map((t) => (
            <group
              key={s + ',' + t}
              position={[s * 9, 0, t * 12]}
              rotation={[0, t > 0 ? Math.PI : 0, 0]}
            >
              <mesh position={[0, 0.48, 0]}>
                <boxGeometry args={[2.5, 0.12, 0.58]} />
                <meshStandardMaterial color="#9b5b32" />
              </mesh>
              <mesh position={[0, 0.83, -0.27]}>
                <boxGeometry args={[2.5, 0.5, 0.1]} />
                <meshStandardMaterial color="#9b5b32" />
              </mesh>
              {[-0.85, 0.85].map((x) => (
                <mesh key={x} position={[x, 0.23, 0]}>
                  <boxGeometry args={[0.1, 0.46, 0.5]} />
                  <meshStandardMaterial color="#38423e" />
                </mesh>
              ))}
            </group>
          )),
        )}
      </group>
    </>
  );
}
