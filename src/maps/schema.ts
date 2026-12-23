export type Tags = Record<string, string>;
export type Point = [osmNode: number, east: number, south: number];
export type Way = { id: number; nodes: number[]; tags: Tags };
export type Marker = { point: number; tags: Tags };
export type Relation = {
  id: number;
  members: { type: string; ref: number; role: string }[];
  tags: Tags;
};
export type TownMapData = {
  version: 1;
  source: { credit: string; license: string; timestamp: string };
  origin: { lat: number; lon: number };
  axes: 'metres east/south';
  // All way nodes and marker points index this shared coordinate table.
  points: Point[];
  roads: Way[];
  buildings: Way[];
  railways: Way[];
  parking: Way[];
  land: Way[];
  signals: Marker[];
  signs: Marker[];
  crossings: Marker[];
  parkingNodes: Marker[];
  trees: Marker[];
  restrictions: Relation[];
  issues: string[];
};

export type OneWayStreet = {
  name: string;
  nodes: number[];
  signs: { code: '220' | '267'; point: number; vector: [number, number] }[];
};
export type TownCircuit = {
  loop: number[];
  side: number[];
  streets: OneWayStreet[];
  metres: number;
};
export type PracticeMap = TownMapData & {
  practice: {
    town: TownCircuit;
    connection: number[];
    edges: [number, number][];
    tiles: string[];
    loop: number[];
    counts: Record<string, number>;
    targets: Record<string, number | [number, number]>;
  };
};
