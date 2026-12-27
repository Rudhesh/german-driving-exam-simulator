import { use } from 'react';

export const sceneMaps = [
  'geometry',
  'traffic',
  'infrastructure',
  'cross-town',
  'priority-traffic',
  'district-traffic',
  'pedestrians',
  'cyclists',
  'vegetation',
  'environment',
] as const;
type MapName = 'network' | (typeof sceneMaps)[number];

// One request and one parsed copy per document, including exam resets.
const pending = new Map<MapName, Promise<unknown>>();
export function mapData<T>(name: MapName): Promise<T> {
  let request = pending.get(name);
  if (!request) {
    request = fetch('/maps/fahrstadt/' + name + '.json').then((response) => {
      if (!response.ok) throw Error('Could not load ' + name);
      return response.json();
    });
    pending.set(name, request);
  }
  return request as Promise<T>;
}
export function useMapData<T>(name: MapName) {
  return use(mapData<T>(name));
}
