import { useLoader } from '@react-three/fiber';
import { RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three';
import { useEffect, useMemo } from 'react';
export function useTownTexture(name: string, repeat = 1) {
  const source = useLoader(TextureLoader, '/town/' + name + '.png');
  const map = useMemo(() => {
    const copy = source.clone();
    copy.colorSpace = SRGBColorSpace;
    copy.anisotropy = 8;
    copy.wrapS = copy.wrapT = RepeatWrapping;
    copy.repeat.set(repeat, repeat);
    copy.needsUpdate = true;
    return copy;
  }, [source, repeat]);
  useEffect(() => () => map.dispose(), [map]);
  return map;
}
