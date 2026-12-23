import { describe, it, expect } from 'vitest';
import { parseOsm, project, origin } from './osm.mts';
const sample = `<osm version="0.6">
<way id="10"><nd ref="1"/><nd ref="2"/><tag k="highway" v="residential"/><tag k="name" v="A &amp; B"/><tag k="maxspeed" v="30"/><tag k="oneway" v="-1"/></way>
<node id="1" lat="52.728" lon="8.287"><tag k="highway" v="traffic_signals"/></node>
<node id="2" lat="52.728" lon="8.288"><tag k="traffic_sign" v="DE:205"/></node>
<node id="3" lat="52.729" lon="8.288"><tag k="railway" v="level_crossing"/></node>
<way id="11"><nd ref="2"/><nd ref="3"/><tag k="railway" v="rail"/></way>
<way id="12"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="1"/><tag k="building" v="yes"/><tag k="amenity" v="parking"/></way>
</osm>`;
describe('OSM import', () => {
  it('places the origin at zero and maps north to negative Z', () => {
    expect(project(origin.lat, origin.lon)).toEqual([0, 0]);
    const [east, south] = project(origin.lat + 0.001, origin.lon + 0.001);
    expect(east).toBeCloseTo(67.56, 0);
    expect(south).toBeCloseTo(-111.28, 0);
  });
  it('shares nodes across features even when ways come first', () => {
    const m = parseOsm(sample);
    expect(m.roads[0].nodes).toEqual([0, 1]);
    expect(m.railways[0].nodes[0]).toBe(m.signs[0].point);
    expect(m.signals[0].point).toBe(0);
    expect(m.crossings[0].point).toBe(2);
    expect(m.buildings[0].nodes).toEqual([0, 1, 2, 0]);
    expect(m.parking[0].id).toBe(12);
    expect(m.issues).toEqual([]);
  });
  it('preserves raw tags for later rules', () => {
    expect(parseOsm(sample).roads[0].tags).toMatchObject({
      name: 'A & B',
      maxspeed: '30',
      oneway: '-1',
    });
  });
  it('reports missing geometry instead of bridging gaps', () => {
    const m = parseOsm(sample.replace('ref="1"', 'ref="999"'));
    expect(m.roads).toHaveLength(0);
    expect(m.issues).toEqual(['Incomplete way 10']);
  });
  it('rejects malformed or partial exports', () => {
    expect(() => parseOsm(sample.slice(0, -6))).toThrow();
    expect(() =>
      parseOsm(sample.replace('</osm>', '<remark>timeout</remark></osm>')),
    ).toThrow();
  });
});
