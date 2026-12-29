// Use a short window to catch sustained drops and a longer one to restore
// resolution. A single shader compilation or a background tab isn't a sample.
export function mobileBudget(initial = 1) {
  let elapsed = 0,
    frames = 0,
    headroom = 0,
    cooldown = 1;
  let scale = initial;
  return (dt: number) => {
    if (dt <= 0 || dt > 0.25) {
      elapsed = frames = headroom = 0;
      return scale;
    }
    if (cooldown > 0) {
      cooldown -= dt;
      return scale;
    }
    elapsed += dt;
    frames++;
    if (elapsed < 1.5) return scale;
    const fps = frames / elapsed;
    headroom = fps > 57 ? headroom + elapsed : 0;
    elapsed = frames = 0;
    const next =
      fps < 38
        ? 0.78
        : fps < 50
          ? Math.min(scale, 0.89)
          : headroom >= 12
            ? scale === 0.78
              ? 0.89
              : 1
            : scale;
    if (next !== scale) {
      scale = next;
      cooldown = 2;
      headroom = 0;
    }
    return scale;
  };
}
