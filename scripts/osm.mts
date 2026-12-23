import { SaxesParser } from 'saxes';
import type { TownMapData, Relation, Tags, Way } from '../src/maps/schema.ts';

// Bounding-box centre of Vechta Rathaus, OSM way 109244776. Keep it stable across extracts.
export const origin = { lat: 52.72795035, lon: 8.2875592 };
const rad = Math.PI / 180;
const a = 6378137,
  e2 = 0.0066943799901413165;
// Project WGS84 positions onto the east and south axes of the local tangent plane.
export function project(lat: number, lon: number): [number, number] {
  const p = lat * rad,
    p0 = origin.lat * rad,
    dl = (lon - origin.lon) * rad;
  const n = (angle: number) => a / Math.sqrt(1 - e2 * Math.sin(angle) ** 2);
  const r = n(p),
    r0 = n(p0);
  const east = r * Math.cos(p) * Math.sin(dl);
  const south =
    Math.sin(p0) * (r * Math.cos(p) * Math.cos(dl) - r0 * Math.cos(p0)) -
    Math.cos(p0) * (1 - e2) * (r * Math.sin(p) - r0 * Math.sin(p0));
  return [Math.round(east * 100) / 100 || 0, Math.round(south * 100) / 100 || 0];
}
function id(value: string) {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number === 0)
    throw Error('Invalid OSM identifier');
  return number;
}
export function parseOsm(xml: string): TownMapData {
  const map: TownMapData = {
    version: 1,
    source: {
      credit: '© OpenStreetMap contributors',
      license: 'https://www.openstreetmap.org/copyright',
      timestamp: '',
    },
    origin,
    axes: 'metres east/south',
    points: [],
    roads: [],
    buildings: [],
    railways: [],
    parking: [],
    land: [],
    signals: [],
    signs: [],
    crossings: [],
    parkingNodes: [],
    trees: [],
    restrictions: [],
    issues: [],
  };
  const indices = new Map<number, number>();
  const ways: Way[] = [];
  let current:
    { id: number; tags: Tags; nodes: number[]; members: Relation['members'] } | undefined;
  const parser = new SaxesParser();
  let osm = false;
  parser.on('doctype', () => {
    throw Error('Unexpected XML doctype');
  });
  parser.on('opentag', ({ name, attributes: v }) => {
    if (name === 'osm') osm = true;
    if (name === 'remark')
      throw Error('Overpass returned a remark. Check for an incomplete export.');
    if (name === 'meta') map.source.timestamp = v.osm_base ?? '';
    if (['node', 'way', 'relation'].includes(name)) {
      current = { id: id(v.id), tags: Object.create(null), nodes: [], members: [] };
      if (name === 'node') {
        const lat = Number(v.lat),
          lon = Number(v.lon);
        if (
          !v.lat ||
          !v.lon ||
          !(Math.abs(lat) <= 90 && Math.abs(lon) <= 180) ||
          indices.has(current.id)
        )
          throw Error('Invalid or duplicate node ' + current.id);
        indices.set(current.id, map.points.length);
        map.points.push([current.id, ...project(lat, lon)]);
      }
    } else if (current) {
      if (name === 'tag') current.tags[v.k] = v.v;
      if (name === 'nd') current.nodes.push(id(v.ref));
      if (name === 'member')
        current.members.push({ ref: id(v.ref), type: v.type, role: v.role ?? '' });
    }
  });
  parser.on('closetag', ({ name }) => {
    if (!current || !['node', 'way', 'relation'].includes(name)) return;
    const { id, tags: t, nodes, members } = current;
    current = undefined;
    if (name === 'node') {
      const marker = { point: indices.get(id)!, tags: t };
      if (
        t.highway === 'traffic_signals' ||
        t.crossing === 'traffic_signals' ||
        t['crossing:signals'] === 'yes'
      )
        map.signals.push(marker);
      if (
        t.highway === 'stop' ||
        t.highway === 'give_way' ||
        Object.keys(t).some((k) => k === 'traffic_sign' || k.startsWith('traffic_sign:'))
      )
        map.signs.push(marker);
      if (
        t.highway === 'crossing' ||
        t.railway === 'level_crossing' ||
        t.railway === 'crossing'
      )
        map.crossings.push(marker);
      if (t.amenity === 'parking' || t.amenity === 'parking_entrance')
        map.parkingNodes.push(marker);
      if (t.natural === 'tree') map.trees.push(marker);
    } else if (name === 'way') ways.push({ id, tags: t, nodes });
    else if (t.type === 'restriction') map.restrictions.push({ id, tags: t, members });
    else if (t.type === 'multipolygon') map.issues.push('Unassembled multipolygon ' + id);
  });
  parser.write(xml).close();
  if (!osm || !map.points.length) throw Error('Expected non-empty OSM XML');
  for (const way of ways) {
    const t = way.tags;
    if (way.nodes.length < 2 || way.nodes.some((ref) => !indices.has(ref))) {
      map.issues.push('Incomplete way ' + way.id);
      continue;
    }
    way.nodes = way.nodes.map((ref) => indices.get(ref)!);
    const closed = way.nodes.length >= 4 && way.nodes[0] === way.nodes.at(-1);
    if (t.highway) map.roads.push(way);
    if (['rail', 'light_rail', 'tram', 'narrow_gauge'].includes(t.railway))
      map.railways.push(way);
    if (t.building && t.building !== 'no') {
      if (closed) map.buildings.push(way);
      else map.issues.push('Open building ' + way.id);
    }
    if (t.amenity === 'parking') {
      if (closed) map.parking.push(way);
      else map.issues.push('Open parking ' + way.id);
    }
    if (t.landuse || t.natural || t.waterway || t.leisure) map.land.push(way);
  }
  return map;
}
