import { newParking, updateBay, type ParkingMode } from '../vehicle/parking.ts';
import { checks, status, type History } from '../vehicle/observation.ts';
import data from '../maps/data/parking.json' with { type: 'json' };

export const parkingText = {
  start: {
    en: 'Check all mirrors and both shoulders. Select R to reverse.',
    de: 'Prüfe alle Spiegel und beide Schulterblicke. Lege R ein.',
  },
  parallel: {
    en: 'Reverse slowly. Steer right, then countersteer left to straighten.',
    de: 'Fahre langsam rückwärts. Lenke rechts ein, dann links gegen.',
  },
  reverseBay: {
    en: 'Back left into the green bay. Straighten as you line up.',
    de: 'Fahre links rückwärts in die grüne Lücke. Stelle die Räder gerade.',
  },
  backIn: {
    en: 'Reverse into the space before stopping.',
    de: 'Fahre rückwärts in die Lücke, bevor du anhältst.',
  },
  adjust: {
    en: 'Move fully inside the green lines.',
    de: 'Fahre ganz zwischen die grünen Linien.',
  },
  align: {
    en: 'Straighten the car inside the bay.',
    de: 'Richte das Auto in der Lücke gerade aus.',
  },
  brake: { en: 'Brake and hold still.', de: 'Bremse und bleib stehen.' },
  passed: {
    en: 'Parked successfully. Position and observation checks complete.',
    de: 'Erfolgreich eingeparkt. Position und Rundumblick stimmen.',
  },
  review: {
    en: 'Position correct. Repeat with all observation checks before reversing.',
    de: 'Position stimmt. Wiederhole die Übung mit Rundumblick vor dem Rückwärtsfahren.',
  },
  look: {
    en: 'Check all three mirrors and both blind spots before reversing.',
    de: 'Prüfe vor dem Rückwärtsfahren alle drei Spiegel und beide toten Winkel.',
  },
  hit: {
    en: 'Contact with a parked car. Reset and try again.',
    de: 'Geparktes Auto berührt. Setze die Übung zurück.',
  },
};
export type ParkingCue = keyof typeof parkingText;
export function beginParking(mode: ParkingMode) {
  return { bay: newParking(mode), mode, checked: false, missed: false, done: false };
}
export function parkingStep(
  s: ReturnType<typeof beginParking>,
  pose: { x: number; z: number; yaw: number; vx: number; vz: number; reverse: boolean },
  dt: number,
  history: History,
  now: number,
) {
  const { x, z, yaw, vx, vz, reverse } = pose;
  const backing = reverse && vx * Math.sin(yaw) + vz * Math.cos(yaw) > 0.1;
  let fault = false;
  if (!s.checked && backing) {
    s.checked = true;
    s.missed = checks.reverse.some((k) => status(k, history, now) !== 'recent');
    fault = s.missed;
  }
  if (!s.done && s.bay.phase !== 'hit') {
    updateBay(s.bay, data[s.mode], x, z, yaw, Math.hypot(vx, vz), backing, dt);
    s.done = s.bay.phase === 'passed';
  }
  const cue: ParkingCue =
    s.bay.phase === 'hit'
      ? 'hit'
      : s.done && s.missed
        ? 'review'
        : s.bay.phase === 'guide'
          ? s.mode
          : s.bay.phase;
  return { fault, cue, distance: s.bay.distance, angle: s.bay.angle };
}
