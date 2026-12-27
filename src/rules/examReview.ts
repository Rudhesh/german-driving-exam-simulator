import type { ParkingCue } from './parkingPractice';
import type { Exam } from './mockExam';
import lot from '../maps/data/parking.json' with { type: 'json' };

export const places: Record<string, string[]> = {
  'C2-C2south': [
    'Lindenweg · Residential approach',
    'Lindenweg · Zufahrt zum Wohngebiet',
  ],
  'C2south-R0': [
    'Rosenhöhe · Priority from the right 1',
    'Rosenhöhe · Rechts vor links 1',
  ],
  'R0-R1': [
    'Rosenhöhe · Priority from the right 2 · Limited view',
    'Rosenhöhe · Rechts vor links 2 · Eingeschränkte Sicht',
  ],
  'R1-R2': ['Rosenhöhe · Priority from the right 3', 'Rosenhöhe · Rechts vor links 3'],
  'R2-R3': ['Rosenhöhe · Turning around', 'Rosenhöhe · Umkehren'],
  'return:R2-R3': [
    'Rosenhöhe · Leaving the turning bay',
    'Rosenhöhe · Aus der Wendebucht fahren',
  ],
  'return:R1-R2': [
    'Rosenhöhe · Northbound through the neighbourhood',
    'Rosenhöhe · Weiter nach Norden',
  ],
  'return:R0-R1': ['Rosenhöhe · Passing the gardens', 'Rosenhöhe · An den Gärten vorbei'],
  'return:C2south-R0': [
    'Rosenhöhe · Leaving the 30 zone',
    'Rosenhöhe · Ende der Tempo-30-Zone',
  ],
  'return:C2-C2south': [
    'Lindenweg · Turn towards school',
    'Lindenweg · Abbiegen zur Schule',
  ],
  'A-M': ['Marktforum · Left turn towards the market', 'Marktforum · Links zum Markt'],
  parking: [
    'Market car park · Reverse into the bay',
    'Marktparkplatz · Rückwärts einparken',
  ],
  'M-B': ['Rathausachse · First traffic light', 'Rathausachse · Erste Ampel'],
  'B-B2': ['Rathausachse · Second traffic light', 'Rathausachse · Zweite Ampel'],
  'B2-C': [
    'Approach to the first priority-from-the-right junction',
    'Zufahrt zur ersten Rechts-vor-links-Kreuzung',
  ],
  'C-C2': [
    'Lindenweg · Second priority-from-the-right junction',
    'Lindenweg · Zweite Rechts-vor-links-Kreuzung',
  ],
  'C2-D': ['School district · Cycle lanes', 'Schulviertel · Radfahrstreifen'],
  'D-E': ['Main road towards Mühlenbogen', 'Hauptstraße zum Mühlenbogen'],
  'E-F': ['Mini-roundabout approach', 'Zufahrt zum Minikreisverkehr'],
  'F-G': ['Bahnhofsring · Railway crossing', 'Bahnhofsring · Bahnübergang'],
  'G-H': ['Large roundabout at the edge of town', 'Großer Kreisverkehr am Ortsrand'],
  'H-I': ['Country road · Leaving town', 'Landstraße · Ortsausgang'],
  'I-J': ['Country road towards the motorway', 'Landstraße zur Autobahn'],
  'J-Jmerge': ['Motorway entrance and merge', 'Autobahnauffahrt und Einfädeln'],
  'Jmerge-Jexit': ['Motorway · Main carriageway', 'Autobahn · Hauptfahrbahn'],
  'Jexit-K': ['Motorway exit ramp', 'Autobahnausfahrt'],
  'K-L': [
    'Return to town after the motorway',
    'Rückfahrt in die Stadt nach der Autobahn',
  ],
  'L-A': ['Final approach to Marktforum', 'Rückkehr zum Marktforum'],
};
export const advice = {
  speed: [
    'Speed limit exceeded. Check your speed after each sign.',
    'Zu schnell gefahren. Prüfen Sie nach jedem Schild Ihr Tempo.',
  ],
  red: [
    'Red light crossed. Stop before the line when the light is red.',
    'Rotlicht überfahren. Halten Sie bei Rot vor der Haltlinie.',
  ],
  stop: [
    'Stop missed. Bring the car to a complete stop at the line.',
    'Stopp überrollt. Halten Sie an der Linie vollständig an.',
  ],
  pedestrian: [
    'Pedestrian crossing fault. Slow down early and watch both pavements.',
    'Fehler am Überweg. Bremsen Sie früh und beobachten Sie beide Gehwege.',
  ],
  cyclist: [
    'Cyclist safety fault. Check your blind spot and leave room when passing.',
    'Fehler beim Radverkehr. Prüfen Sie den toten Winkel und halten Sie Abstand.',
  ],
  priority: [
    'Priority from the right missed. Approach slowly and check the side street.',
    'Rechts vor links missachtet. Fahren Sie langsam heran und prüfen Sie die Seitenstraße.',
  ],
  circle: [
    'Roundabout entry fault. Wait for a safe gap in circulating traffic.',
    'Fehler bei der Einfahrt. Warten Sie auf eine sichere Lücke im Kreisverkehr.',
  ],
  rail: [
    'Railway crossing fault. Wait for the crossing to clear before moving.',
    'Fehler am Bahnübergang. Warten Sie auf die Freigabe.',
  ],
  direction: [
    'Direction restriction missed. Check the entry signs before turning.',
    'Fahrtrichtung missachtet. Prüfen Sie vor dem Abbiegen die Schilder.',
  ],
  collision: [
    'Vehicle contact. Allow more clearance before moving.',
    'Fahrzeug berührt. Prüfen Sie vor dem Anfahren den Abstand.',
  ],
  parking: [
    'Observation incomplete. Check all three mirrors and both blind spots before reversing.',
    'Rundumblick unvollständig. Prüfen Sie vor dem Rückwärtsfahren alle drei Spiegel und beide toten Winkel.',
  ],
};
export type Counts = Record<keyof typeof advice, number>;
export type Bay = 'pending' | 'inside' | 'passed' | 'review' | 'hit' | 'missed';
export const inDriveway = (x: number, z: number) =>
  x >= lot.entrance[0] - 2 &&
  x <= lot.entrance[2] + 2 &&
  z >= 186 &&
  z <= lot.entrance[3];
export function bayStep(
  old: Bay,
  index: number,
  x: number,
  z: number,
  cue?: ParkingCue,
): Bay {
  if (old !== 'pending' && old !== 'inside') return old;
  if (index > 1 || (index === 1 && x > lot.lot.x + lot.lot.w / 2)) return 'missed';
  if (old === 'inside') {
    if (cue === 'passed' || cue === 'review' || cue === 'hit') return cue;
    if (z < 185) return 'missed';
  }
  return inDriveway(x, z) ||
    (Math.abs(x - lot.lot.x) <= lot.lot.w / 2 && Math.abs(z - lot.lot.z) <= lot.lot.d / 2)
    ? 'inside'
    : old;
}
export function reviewRows(exam: Exam, bay: Bay, log: Record<string, Partial<Counts>>) {
  const rows = exam.results.map((r) => ({ road: r.road, missed: r.status === 'missed' }));
  if (bay !== 'pending' && bay !== 'inside')
    rows.splice(1, 0, { road: 'parking', missed: bay === 'missed' });
  return rows.map(({ road, missed }) => {
    const issues = log[road] ?? {};
    const count = Object.values(issues).reduce((a, b) => a + b, 0);
    const failed = road === 'parking' && (bay === 'review' || bay === 'hit');
    const points = 5 * ((missed ? 1 : 0) + Math.max(count, failed ? 1 : 0));
    return {
      road,
      issues,
      points,
      status: missed ? 'missed' : points ? 'failed' : 'completed',
    } as const;
  });
}

// Attribute junction faults to the approach even if the car has already crossed the centre.
export function faultPlace(
  key: keyof Counts,
  x: number,
  z: number,
  roads: import('../maps/junctionSchema').Road[],
  fallback: string,
) {
  const candidates = (
    {
      circle: ['E-F', 'G-H'],
      priority: ['B2-C', 'C-C2'],
      red: ['M-B', 'B-B2'],
      rail: ['F-G'],
    } as Partial<Record<keyof Counts, string[]>>
  )[key];
  const distance = (road: (typeof roads)[number]) =>
    Math.hypot(x - road.spline[3][0], z - road.spline[3][1]);
  return (
    roads
      .filter((r) => candidates?.includes(r.id))
      .sort((a, b) => distance(a) - distance(b))[0]?.id ?? fallback
  );
}
