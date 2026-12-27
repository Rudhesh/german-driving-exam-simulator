import { useInstruments } from '@/hud/instruments';
import { paused, useReview } from '@/hud/reviewClock';
import { usePreferences } from '@/hud/preferences';
import { useWorld } from '@/maps/world';
import { carPositions, cyclistPositions } from '@/scene/cyclistPositions';
import { driveMix, passMix } from './mix';

const clips = [
  'ignition',
  'engine',
  'horn',
  'tick',
  'tock',
  'rail',
  'town',
  'radio',
] as const;
type Clip = (typeof clips)[number];
function createMotor(ctx: AudioContext) {
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -9;
  limiter.ratio.value = 8;
  limiter.connect(ctx.destination);
  function bus(output: AudioNode, volume = 0) {
    const g = ctx.createGain();
    g.gain.value = volume;
    g.connect(output);
    return g;
  }
  const master = bus(limiter),
    cabin = bus(master, 1),
    outside = bus(cabin),
    music = bus(cabin);
  const target = (param: AudioParam, value: number, time = 0.06) => {
    param.setTargetAtTime(value, ctx.currentTime, time);
  };
  const engine = bus(cabin),
    town = bus(outside),
    horn = bus(master);
  const buffers = new Map<Clip, AudioBuffer>();
  const loops = new Map<Clip, AudioBufferSourceNode>();
  const abort = new AbortController();
  let disposed = false,
    started = false,
    held = false,
    drive = false,
    gear = false,
    brake = false,
    lastShift = 0;
  let lastCrash = -10,
    railTime = 0,
    nextBird = 0,
    lastBell = 0,
    train: AudioBufferSourceNode | undefined;
  function play(
    name: Clip,
    output: AudioNode,
    level = 1,
    rate = 1,
    loop = false,
    delay = 0,
  ) {
    const data = buffers.get(name);
    if (!data || disposed) return;
    const source = ctx.createBufferSource();
    source.buffer = data;
    source.playbackRate.value = rate;
    source.loop = loop;
    source.connect(bus(output, level));
    source.start(ctx.currentTime + delay);
    if (loop) loops.set(name, source);
    return source;
  }
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  function wash(
    output: AudioNode,
    frequency: number,
    type: BiquadFilterType = 'lowpass',
  ) {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = bus(output);
    source.buffer = noise;
    source.loop = true;
    filter.type = type;
    filter.frequency.value = frequency;
    source.connect(filter).connect(gain);
    source.start(0, Math.random() * 2);
    return gain.gain;
  }
  const breeze = wash(outside, 520),
    distant = wash(outside, 175);
  const road = wash(cabin, 890),
    wind = wash(cabin, 310),
    brakes = wash(cabin, 2200, 'bandpass');
  const traffic = [-1, 1].map((pan) => {
    const p = ctx.createStereoPanner();
    p.pan.value = pan * 0.81;
    p.connect(outside);
    return wash(p, 1250);
  });
  const reverse = ctx.createOscillator(),
    whine = bus(cabin);
  reverse.connect(whine);
  reverse.start();
  function pulse(
    frequency: number,
    level: number,
    duration: number,
    end: number,
    output: AudioNode = cabin,
  ) {
    const tone = ctx.createOscillator(),
      g = bus(output),
      t = ctx.currentTime;
    tone.frequency.value = frequency;
    tone.frequency.exponentialRampToValueAtTime(end, t + duration);
    g.gain.linearRampToValueAtTime(level, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    tone.connect(g);
    tone.start();
    tone.stop(t + duration);
  }
  function pressed(on: boolean) {
    held = on;
    if (on && !loops.has('horn')) play('horn', horn, 1, 1, true);
    target(horn.gain, on ? 0.63 : 0, on ? 0.006 : 0.026);
  }
  function silent() {
    return (
      !drive ||
      paused(useReview.getState()) ||
      document.hidden ||
      (!useReview.getState().touch && !document.hasFocus())
    );
  }
  function volume() {
    const prefs = usePreferences.getState();
    const off = silent() || !prefs.volume;
    if (off) pressed(false);
    target(master.gain, off ? 0 : prefs.volume / 100, 0.022);
    target(outside.gain, prefs.ambience / 100);
    target(music.gain, useWorld.getState().mockExam ? 0 : prefs.music / 100, 0.18);
  }
  function start() {
    if (!started || !drive || !buffers.has('ignition')) return;
    started = false;
    play('ignition', cabin, 0.94);
    target(engine.gain, 0, 0.03);
    lastShift = ctx.currentTime + 1.05;
  }
  for (const name of clips) {
    void fetch('/audio/' + name + '.mp3', { signal: abort.signal })
      .then((r) => {
        if (!r.ok) throw Error('Missing audio ' + name);
        return r.arrayBuffer();
      })
      .then((data) => ctx.decodeAudioData(data))
      .then((data) => {
        if (disposed) return;
        buffers.set(name, data);
        if (name === 'engine') play(name, engine, 1, 0.5, true);
        if (name === 'radio') play(name, music, 1, 1, true);
        if (name === 'town') play(name, town, 1, 1, true);
        if (name === 'horn' && held) pressed(true);
        if (name === 'ignition') start();
      })
      .catch(() => {
        if (!disposed) usePreferences.setState({ unavailable: true });
      });
  }
  let next = 0;
  function update(kmh: number, back: boolean, braking: boolean, throttle: boolean) {
    if (!drive) return;
    const now = ctx.currentTime;
    const world = useWorld.getState();
    if (back !== gear) {
      gear = back;
      play('tock', cabin, 0.85, 0.58);
      play('tick', cabin, 0.5, 0.75, false, 0.085);
    }
    if (braking && !brake && kmh > 5) play('tock', cabin, 0.24, 0.68);
    brake = braking;
    if (now < next) return;
    next = now + 0.05;
    const mix = driveMix(kmh, back, throttle, braking);
    const motor = loops.get('engine');
    if (motor) target(motor.playbackRate, mix.pitch, 0.1);
    target(
      engine.gain,
      now < lastShift ? 0 : mix.load ? 0.82 : braking ? 0.32 : 0.48,
      0.14,
    );
    target(road, mix.tyres * 0.45, 0.18);
    target(wind, mix.wind * 0.64, 0.22);
    target(brakes, braking && kmh > 2 ? 0.041 * Math.min(1, kmh / 20) : 0, 0.07);
    target(reverse.frequency, 240 + kmh * 25);
    target(whine.gain, back ? Math.min(0.03, kmh * 0.003) : 0);
    target(cabin.gain, window.speechSynthesis?.speaking ? 0.38 : 1, 0.09);
    const rural = (useInstruments.getState().limit ?? 50) > 50;
    if (rural && ctx.currentTime > nextBird && kmh < 85) {
      pulse(2400 + Math.random() * 580, 0.017, 0.24, 3800, outside);
      nextBird = ctx.currentTime + 4 + Math.random() * 7;
    }
    target(breeze, 0.016 + 0.004 * Math.sin(ctx.currentTime * 0.48), 0.7);
    target(distant, rural ? 0.009 : 0.029, 0.8);
    target(town.gain, (rural ? 0.32 : 0.14) / (1 + kmh / 65), 0.9);
    const yaw = world.signalSample?.yaw ?? 0;
    let left = 0,
      right = 0;
    for (const users of [carPositions, cyclistPositions]) {
      for (const o of users.values()) {
        const x = o.x - world.x,
          z = o.z - world.z;
        if (x * x + z * z > 1296) continue;
        const { level, pan } = passMix(x, z, yaw, o.speedMps);
        const gain = level * (users === carPositions ? 0.55 : 0.15);
        left = Math.max(left, gain * (1 - pan));
        right = Math.max(right, gain * (1 + pan));
      }
    }
    target(traffic[0], left, 0.09);
    target(traffic[1], right, 0.09);
    const t = world.railTime;
    if (t < railTime) {
      lastBell = 0;
      train?.stop();
      train = undefined;
    }
    if (t > 0 && t < 5 && t >= lastBell) {
      pulse(860, 0.12, 0.43, 848);
      lastBell = t + 0.72;
    }
    if (t >= 4.2 && railTime < 4.2) train = play('rail', outside, 1.3);
    railTime = t;
  }
  const release = [
    useReview.subscribe(volume),
    usePreferences.subscribe(volume),
    useWorld.subscribe((s, old) => {
      if (s.mockExam !== old.mockExam) volume();
      if (
        !drive ||
        s.incident === old.incident ||
        s.incident?.kind !== 'collision' ||
        ctx.currentTime - lastCrash < 0.85
      )
        return;
      lastCrash = ctx.currentTime;
      pulse(140, 0.33, 0.23, 37);
      play('tock', cabin, 1.4, 0.28);
    }),
  ];
  function recover() {
    if (disposed || silent() || !usePreferences.getState().volume) return;
    if (ctx.state !== 'running' && ctx.state !== 'closed') {
      void ctx
        .resume()
        .then(volume)
        .catch(() => usePreferences.setState({ unavailable: true }));
    }
  }
  window.addEventListener('pointerup', recover, true);
  window.addEventListener('touchend', recover, true);
  window.addEventListener('pageshow', recover);
  document.addEventListener('visibilitychange', recover);
  window.addEventListener('blur', volume);
  window.addEventListener('focus', volume);
  document.addEventListener('visibilitychange', volume);
  return {
    ctx,
    pressed,
    begin(fresh: boolean) {
      drive = true;
      recover();
      volume();
      if (fresh) {
        pressed(false);
        gear = false;
        railTime = lastBell = 0;
        train?.stop();
        train = undefined;
        started = true;
        start();
      }
    },
    tick(lit: boolean) {
      if (!silent()) play(lit ? 'tick' : 'tock', master, 1.15);
    },
    update,
    dispose() {
      disposed = true;
      abort.abort();
      release.forEach((fn) => fn());
      window.removeEventListener('pointerup', recover, true);
      window.removeEventListener('touchend', recover, true);
      window.removeEventListener('pageshow', recover);
      document.removeEventListener('visibilitychange', recover);
      window.removeEventListener('blur', volume);
      window.removeEventListener('focus', volume);
      document.removeEventListener('visibilitychange', volume);
      void ctx.close();
    },
  };
}
let sound: ReturnType<typeof createMotor> | undefined;
export function enableSound() {
  if (!usePreferences.getState().volume) return;
  if (!sound && useReview.getState().touch) {
    try {
      const session = (navigator as Navigator & { audioSession?: { type: string } })
        .audioSession;
      if (session) session.type = 'playback';
    } catch {
      // Some mobile browsers expose a read-only audio session.
    }
  }
  try {
    sound ??= createMotor(new AudioContext());
    if (sound.ctx.state === 'suspended')
      void sound.ctx.resume().catch(() => usePreferences.setState({ unavailable: true }));
  } catch {
    usePreferences.setState({ unavailable: true });
  }
}
export function startDrive(fresh: boolean) {
  enableSound();
  sound?.begin(fresh);
}
export function silence() {
  sound?.dispose();
  sound = undefined;
}
export function horn(pressed: boolean) {
  if (pressed && (paused(useReview.getState()) || useWorld.getState().open)) return;
  sound?.pressed(pressed);
}
export function updateMotor(
  kmh: number,
  back: boolean,
  braking: boolean,
  throttle = false,
) {
  sound?.update(kmh, back, braking, throttle);
}
export function tick(lit: boolean) {
  sound?.tick(lit);
}
