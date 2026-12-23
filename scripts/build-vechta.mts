import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { parseOsm } from './osm.mts';
const map = parseOsm(readFileSync('data/vechta.osm', 'utf8'));
if (
  !map.roads.some((r) =>
    r.nodes.some((i) => Math.hypot(map.points[i][1], map.points[i][2]) < 1000),
  )
)
  throw Error('No roads near Vechta Rathaus. Check the export.');
const out = 'data/full';
mkdirSync(out, { recursive: true });
const json = JSON.stringify(map);
writeFileSync(out + '/vechta.json', json);
console.log(
  Object.fromEntries(
    Object.entries(map).flatMap(([key, v]) =>
      Array.isArray(v) ? [[key, v.length]] : [],
    ),
  ),
);
console.log(
  'Bytes',
  Buffer.byteLength(json),
  'Motorway and link ways',
  map.roads.filter((w) => ['motorway', 'motorway_link'].includes(w.tags.highway)).length,
);
