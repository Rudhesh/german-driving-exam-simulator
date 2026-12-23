export const touchKeys = ['Left', 'Right', 'Brake', 'Accelerate'] as const;
export type Pad = (typeof touchKeys)[number];
export function touchInput(held: Set<string>) {
  const active = new Map<number, Pad>();
  function release(id: number) {
    const key = active.get(id);
    active.delete(id);
    if (key && ![...active.values()].includes(key)) held.delete('Touch' + key);
  }
  return {
    press(id: number, key: Pad) {
      release(id);
      active.set(id, key);
      held.add('Touch' + key);
    },
    release,
    clear() {
      active.clear();
      for (const key of touchKeys) held.delete('Touch' + key);
    },
  };
}

const prompts: Record<string, [string, string]> = {
  'Stop, select R with G and back into the green space.': [
    'Stop, tap R and reverse into the green space.',
    'Anhalten, R antippen und rückwärts in die grüne Lücke fahren.',
  ],
  'Reverse slowly. Use A and D to steer.': [
    'Reverse slowly. Steer with the arrows.',
    'Langsam zurückfahren. Mit den Pfeilen lenken.',
  ],
  'Check the mirrors. Signal left with Q.': [
    'Check the mirrors. Tap the left indicator.',
    'Spiegel prüfen. Linken Blinker antippen.',
  ],
  'Steer gently left, then straighten with D.': [
    'Steer gently left, then straighten up.',
    'Sanft nach links lenken, dann gerade stellen.',
  ],
  'Safe merge. Cancel the indicator with Q.': [
    'Safe merge. Tap the indicator again.',
    'Sicher angefahren. Blinker erneut antippen.',
  ],
  'Press Q to signal left before the junction.': [
    'Tap the left indicator before the junction.',
    'Vor der Kreuzung den linken Blinker antippen.',
  ],
};
export function touchPrompt(source: string, translated: string, lang: 'en' | 'de') {
  const pair = prompts[source] ?? prompts[translated];
  if (pair) return pair[lang === 'en' ? 0 : 1];
  return translated
    .replace(/(?:Press )?[BKRFL4] to retry\./, 'Open Score to retry.')
    .replace(/Neuer Versuch mit [BKRFL4]\./, 'Über Punkte erneut üben.');
}
