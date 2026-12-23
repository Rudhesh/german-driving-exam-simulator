export const looks = {
  left: { key: 'U', name: 'Left mirror', short: 'Left' },
  rear: { key: 'I', name: 'Rear-view mirror', short: 'Rear' },
  right: { key: 'O', name: 'Right mirror', short: 'Right' },
  shoulderLeft: { key: 'N', name: 'Left shoulder', short: 'Left' },
  shoulderRight: { key: 'M', name: 'Right shoulder', short: 'Right' },
};
export type Look = keyof typeof looks;
export const lookKeys = Object.keys(looks) as Look[];
export const holdMs = 250;
export const lifetime = (look: Look) =>
  look === 'shoulderLeft' || look === 'shoulderRight' ? 4000 : 8000;
export type History = Partial<Record<Look, number>>;
export const checks = {
  left: ['rear', 'left', 'shoulderLeft'],
  right: ['rear', 'right', 'shoulderRight'],
  reverse: ['rear', 'left', 'right', 'shoulderLeft', 'shoulderRight'],
} satisfies Record<string, Look[]>;
export function status(look: Look, history: History, now: number) {
  const at = history[look];
  return at === undefined ? 'missing' : now - at > lifetime(look) ? 'expired' : 'recent';
}
export function assess(side: keyof typeof checks, history: History, now: number) {
  const required: Look[] = checks[side];
  const missing = required.filter((k) => status(k, history, now) === 'missing');
  const expired = required.filter((k) => status(k, history, now) === 'expired');
  const names = (list: Look[]) => list.map((k) => looks[k].key).join(' ');
  return (
    [
      missing.length ? 'Missed ' + names(missing) : '',
      expired.length ? 'Recheck ' + names(expired) : '',
    ]
      .filter(Boolean)
      .join(' · ') || 'Checks complete'
  );
}
