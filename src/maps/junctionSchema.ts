export type Point2 = [number, number];
export type PriorityRule = 'Vorfahrtstraße' | 'Vorfahrt gewähren' | 'Stop' | 'Mini-Kreisverkehr' | 'Rechts vor links' | 'Kreisverkehr';
export type Approach = {
  road: string;
  lanesPerDirection: 1 | 2;
  leftTurnPocketLength: number;
  rightTurnFlareLength: number;
  medianIsland: { enabled: boolean; width: number; type: 'none' | 'refuge' | 'splitter' };
  hasTrafficSignals: boolean;
  priorityRule: PriorityRule;
  bikeLaneType: 'none' | 'Schutzstreifen' | 'Radfahrstreifen';
  hasCrosswalk: boolean;
};
export type Road = { id: string; from: string; to: string; spline: Point2[]; lanesPerDirection: 1 | 2; laneWidth: number; bikeLaneWidth?: number; kind: 'local' | 'arterial' | 'country' | 'motorway' | 'ramp'; oneWay: boolean };
export type Junction = { id: string; place: string; position: Point2; kind: 'ordinary' | 'mini-roundabout' | 'roundabout' | 'merge' | 'exit'; approaches: Approach[] };
export type RoadNetwork = { junctions: Junction[]; roads: Road[]; mainLoop: string[]; branches: string[][] };
