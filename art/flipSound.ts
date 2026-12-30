// Short, locally synthesized foley. Disconnecting the bus also cancels queued accents.
let context: AudioContext | undefined;
let paper: AudioBuffer | undefined;
let bus: GainNode | undefined;
export function unlockSound() {
  try {
    if (typeof AudioContext === "undefined") return;
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume().catch(() => {});
    if (!bus) {
      bus = context.createGain();
      bus.connect(context.destination);
    }
  } catch {
    /* Audio is optional on devices without an output. */
  }
}
export function silence() {
  bus?.disconnect();
  bus = undefined;
}
function effect() {
  const ctx = context,
    output = bus;
  if (!ctx || !output) return;
  const start = ctx.currentTime;
  if (!paper) {
    paper = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * 1.5),
      ctx.sampleRate,
    );
    const samples = paper.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  const noise = paper;
  return (
    offset: number,
    length: number,
    from: number,
    to: number,
    volume: number,
    attack = 0.08,
    tone = false,
  ) => {
    const at = start + offset;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + length * attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    gain.connect(output);
    const filter = tone ? ctx.createOscillator() : ctx.createBiquadFilter();
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + length);
    filter.connect(gain);
    if ("start" in filter) {
      filter.start(at);
      filter.stop(at + length);
    } else {
      filter.type = "bandpass";
      const source = ctx.createBufferSource();
      source.buffer = noise;
      source.connect(filter);
      source.start(at, Math.random() * 0.25, length);
    }
  };
}
export function tear() {
  const play = effect();
  if (!play) return;
  play(0, 0.14, 910, 380, 0.24);
  play(0.07, 0.38, 1650, 6800, 0.14, 0.41);
  for (let i = 0; i < 19; i++) {
    const pitch = 2300 + Math.random() * 5100;
    play(
      0.075 + i * 0.015 + Math.random() * 0.009,
      0.02 + Math.random() * 0.04,
      pitch,
      pitch * 0.45,
      0.09 + Math.random() * 0.12,
    );
  }
  play(0.355, 0.18, 350, 95, 0.09, 0.04, true);
  play(0.41, 0.47, 2100, 310, 0.19, 0.39);
}
export function shimmer(wait: number) {
  effect()?.(0, wait / 1000 + 0.15, 280, 3400, 0.115, 0.85);
}
export function flipSound(finish = 0) {
  const play = effect();
  if (!play) return;
  play(0, 0.215, 650, 4200, 0.14, 0.47);
  play(0.17, 0.085, 1800, 390, 0.22);
  play(0.188, 0.09, 260, 100, 0.045, 0.02, true);
  if (finish < 3) return;
  // Inharmonic glass reflections, aligned with the front becoming visible.
  const base = finish === 4 ? 1040 : 1490;
  for (const [i, ratio] of [1, 1.53, 2.38, 3.11].entries()) {
    const freq = base * ratio;
    play(
      0.17 + i * 0.012,
      (finish === 4 ? 1.12 : 0.8) / (1 + i * 0.24),
      freq,
      freq * 1.004,
      0.045 / (i + 1),
      0.012,
      true,
    );
    play(
      0.22 + i * 0.035,
      0.54,
      freq + 6,
      freq + 3,
      0.017 / (i + 1),
      0.06,
      true,
    );
  }
}
