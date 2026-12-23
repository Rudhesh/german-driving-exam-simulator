export type Pose = { x: number; z: number; yaw: number };
export type Frame = Pose & {
  time: number;
  kmh: number;
  gear: string;
  signal: string;
  look: string;
  brake: boolean;
  traffic: Pose[];
  rail: string;
};
export function recorder() {
  const samples: Frame[] = [];
  let latest: Frame | undefined;
  return {
    record(frame: Frame) {
      latest = frame;
      if (samples.length && frame.time - samples[samples.length - 1].time < 0.09999)
        return;
      samples.push(frame);
      if (samples.length > 81) samples.shift();
    },
    clip() {
      if (!latest) return [];
      const end = latest;
      return [...samples.filter((f) => f.time >= end.time - 8 - 1e-8 && f !== end), end];
    },
  };
}
export function frameAt(clip: Frame[], time: number) {
  const i = clip.findIndex((f) => f.time > time);
  return i < 0 ? clip.length - 1 : Math.max(0, i - 1);
}
