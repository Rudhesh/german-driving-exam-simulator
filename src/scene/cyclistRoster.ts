export const riders = ['dressed', 'woman', 'child'] as const;
export type Rider = (typeof riders)[number];

// Deal a shuffled set of all three before repeating. Avoid twins across set boundaries.
export function cyclistRoster(count: number, random = Math.random) {
  const result: Rider[] = [];
  while (result.length < count) {
    const bag = [...riders];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    if (result.at(-1) === bag[0]) [bag[0], bag[1]] = [bag[1], bag[0]];
    result.push(...bag);
  }
  return result.slice(0, count);
}
