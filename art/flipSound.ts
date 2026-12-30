// Short filtered noise bursts approximate cardstock sliding and landing.
let context: AudioContext | undefined;
let paper: AudioBuffer | undefined;
export function unlockSound() {
  try {
    if (typeof AudioContext === "undefined") return;
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume().catch(() => {});
  } catch {
    /* Audio is optional on devices without an output. */
  }
}
export function flipSound() {
  const ctx = context;
  if (!ctx || ctx.state !== "running") return;
  if (!paper) {
    paper = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * 0.2),
      ctx.sampleRate,
    );
    const samples = paper.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  const start = ctx.currentTime;
  for (const [offset, length, from, to, volume] of [
    [0, 0.17, 850, 3900, 0.115],
    [0.135, 0.053, 2200, 450, 0.19],
  ]) {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    const at = start + offset;
    source.buffer = paper;
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + length * 0.28);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(at);
    source.stop(at + length);
  }
}
