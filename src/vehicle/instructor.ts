import type { ParkingFeedback } from './parking';
import type { PullPhase } from './pullOut';
import type { TurnPhase } from './leftTurn';
import type { RailPhase } from './rail';
import type { Attempt } from './directions';
import type { Stage } from './circle';
import type { Phase } from './priority';

type Situation = {
  parking: Pick<ParkingFeedback, 'mode' | 'phase'>;
  pull: PullPhase;
  turn: TurnPhase;
  rail: RailPhase;
  direction: Attempt | null;
  stage: Stage;
  phase: Phase;
};
const park = {
  start: 'Rundumblick. Dann rückwärts einparken.',
  guide: 'Langsam zurück. Beide Seiten prüfen.',
  backIn: 'Noch etwas zurück in die Lücke.',
  adjust: 'Abstand zu den Linien prüfen.',
  align: 'Räder gerade stellen und ausrichten.',
  brake: 'Bremsen und stehen bleiben.',
  passed: 'Gut eingeparkt.',
  hit: 'Kontakt. Beim nächsten Mal mehr Abstand halten.',
};
const pullOut = {
  idle: '',
  parked: 'Spiegel prüfen und links blinken.',
  wait: 'Warten. Von hinten kommt ein Auto.',
  alongside: 'Noch warten. Das Auto ist neben Ihnen.',
  ready: 'Spiegel und linker Schulterblick vor dem Anfahren.',
  merging: 'Sanft nach links einordnen.',
  aligned: 'Geradeaus weiterfahren.',
  passed: 'Gut eingefädelt. Blinker aus.',
  unsafe: 'Zu früh. Erst das Auto vorbeilassen.',
  missing: 'Vor dem Anfahren links blinken.',
  lane: 'Rechts der Mittellinie bleiben.',
  kerb: 'Früher in die Fahrspur lenken.',
  reverse: 'Zum Anfahren den Vorwärtsgang wählen.',
};
const leftTurn = {
  idle: '',
  signal: 'Wir biegen links ab. Frühzeitig blinken.',
  approach: 'Zur Mitte hin einordnen.',
  giveWay: 'Gegenverkehr durchlassen.',
  second: 'Auch das orange Auto abwarten.',
  clear: 'Spiegel und Schulterblick. Gegenverkehr prüfen.',
  turning: 'In die rechte Fahrspur einbiegen.',
  passed: 'Gut abgebogen. Blinker aus.',
  missing: 'Früher links blinken.',
  wide: 'Näher an der Mitte einordnen.',
  encroach: 'Auf der eigenen Fahrbahn bleiben.',
  early: 'Erst den Gegenverkehr durchlassen.',
  cut: 'Später einlenken.',
  wrongExit: 'An der Kreuzung links abbiegen.',
  wrongLane: 'Nach dem Abbiegen rechts einordnen.',
};
const crossing = {
  idle: '',
  approach: 'Bahnübergang. Tempo reduzieren.',
  amber: 'Vor der Haltlinie bremsen.',
  red: 'An der Haltlinie halten.',
  waiting: 'Warten. Die Schranken schließen.',
  train: 'Warten. Der Zug fährt durch.',
  opening: 'Warten, bis die Schranken offen sind.',
  clear: 'Beide Seiten prüfen.',
  crossing: 'Die Gleise zügig räumen.',
  stopped: 'Gleise räumen!',
  early: 'Zu früh. Vor der Haltlinie warten.',
  passed: 'Bahnübergang geschafft.',
  review: 'Auf den Gleisen nicht stehen bleiben.',
};
const circle = {
  idle: '',
  approach: 'Kreisverkehr. Langsamer fahren.',
  yield: 'Den Verkehr im Kreis durchlassen.',
  ready: 'Links prüfen. Ohne Blinker einfahren.',
  inside: 'Vor der Ausfahrt rechts blinken und Schulterblick.',
  early: 'Zu früh eingefahren.',
  entrySignal: 'Beim Einfahren nicht blinken.',
  wrong: 'Fahrtrichtung im Kreis beachten.',
  missed: 'Rechtzeitig vor der Ausfahrt rechts blinken.',
  passed: 'Gut ausgefahren. Blinker aus.',
};
const priority = {
  idle: '',
  approach: 'Rechts vor links. Langsam heranfahren.',
  yield: 'Das blaue Auto von rechts durchlassen.',
  clear: 'Noch einmal in beide Richtungen schauen.',
  early: 'Zu früh. Verkehr von rechts beachten.',
  passed: 'Gut gewartet.',
};
const route = {
  left: 'Bitte links abbiegen.',
  right: 'Bitte rechts abbiegen.',
  straight: 'Bitte geradeaus fahren.',
  closed: 'Rechts ist die Einfahrt verboten.',
};
export function instruction(s: Situation, over: boolean) {
  const { parking, pull, turn, rail, direction, stage, phase } = s;
  if (parking.phase === 'hit') return park.hit;
  if (rail !== 'idle' && rail !== 'passed' && rail !== 'review') return crossing[rail];
  if (phase === 'yield' || phase === 'early') return priority[phase];
  if (stage === 'yield' || stage === 'early') return circle[stage];
  if (turn === 'giveWay' || turn === 'second' || turn === 'early') return leftTurn[turn];
  if (pull === 'wait' || pull === 'alongside' || pull === 'unsafe') return pullOut[pull];
  if (over) return 'Sie fahren zu schnell. Tempo reduzieren.';
  if (parking.mode) return park[parking.phase];
  if (pull !== 'idle') return pullOut[pull];
  if (turn !== 'idle') return leftTurn[turn];
  if (stage !== 'idle') return circle[stage];
  if (phase !== 'idle') return priority[phase];
  if (direction) {
    if (direction.result === 'passed') return 'Richtige Strecke. Gut gemacht.';
    if (direction.result === 'blocked')
      return 'Einfahrt verboten. Auf das Schild achten.';
    return (
      (direction.result === 'wrong' ? 'Falsche Richtung. ' : '') + route[direction.key]
    );
  }
  return crossing[rail];
}
