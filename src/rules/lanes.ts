export type Direction = 1 | -1; // +1 travels north, toward decreasing world Z
export type Junction = { z: number; left: Direction[]; right: Direction[] };
export type Corridor = {
  laneWidth: number;
  through: number;
  sideWidth: number;
  ends: [number, number];
  taper: number;
  turnLength: number;
  junctions: Junction[];
};
export const mainRoad: Corridor = {
  laneWidth: 3,
  through: 2,
  sideWidth: 7,
  ends: [-171, -45],
  taper: 15,
  turnLength: 13,
  junctions: [
    { z: -136, left: [1, -1], right: [1, -1] },
    { z: -108, left: [-1], right: [1] },
    { z: -80, left: [1, -1], right: [1, -1] },
  ],
};
export function approachLanes(road: Corridor, j: Junction, dir: Direction) {
  const w = road.laneWidth;
  const lanes: { use: 'left' | 'through' | 'right'; x: number }[] = [];
  if (j.left.includes(dir)) lanes.push({ use: 'left', x: w / 2 });
  for (let i = 1; i <= road.through; i++)
    lanes.push({ use: 'through', x: w / 2 + dir * i * w });
  if (j.right.includes(dir))
    lanes.push({ use: 'right', x: w / 2 + dir * (road.through + 1) * w });
  return lanes;
}
// Opposing approaches share one central strip, with exclusive turn pockets
// separated by a neutral section. Through lanes align across every junction.
export function section(z: number, road = mainRoad) {
  const [a, b] = road.ends,
    w = road.laneWidth;
  const blend = Math.max(0, Math.min(1, (z - a) / road.taper, (b - z) / road.taper));
  const edge = (dir: Direction) => {
    const extra = Math.max(
      0,
      ...road.junctions.map((j) => {
        if (!j.right.includes(dir)) return 0;
        const d = (z - j.z) * dir;
        return Math.min(
          1,
          (d + road.sideWidth / 2) / road.sideWidth + 0.5,
          (road.turnLength + 8 - d) / 8,
        );
      }),
    );
    const full = w / 2 + dir * w * (road.through + extra + 0.5);
    return ((dir * road.sideWidth) / 2) * (1 - blend) + blend * full;
  };
  return { west: edge(-1), east: edge(1), blend };
}
export function pocketAt(z: number, road = mainRoad) {
  for (const j of road.junctions)
    for (const dir of j.left) {
      const distance = (z - j.z) * dir;
      if (distance > road.sideWidth / 2 && distance <= road.turnLength)
        return { dir, distance };
    }
}
export function roadside(z: number, side: number, offset = 0.75) {
  const s = section(z);
  return side > 0 ? s.east + offset : s.west - offset;
}
export function inJunction(z: number) {
  return mainRoad.junctions.some((j) => Math.abs(j.z - z) <= mainRoad.sideWidth / 2);
}
export const profile = Array.from(
  { length: mainRoad.ends[1] - mainRoad.ends[0] + 1 },
  (_, i) => {
    const z = mainRoad.ends[0] + i;
    return { z, ...section(z) };
  },
);
export function outline(margin = 0) {
  return [
    ...profile.map((p) => [p.east + margin, p.z]),
    ...profile
      .slice()
      .reverse()
      .map((p) => [p.west - margin, p.z]),
  ];
}
