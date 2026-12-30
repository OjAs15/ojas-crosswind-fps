let ctx, master, sample, raw;
export async function preload() {
  raw = await (await fetch("./shot.wav")).arrayBuffer();
  if(ctx)sample=await ctx.decodeAudioData(raw.slice(0));
}
export function enable(volume) {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.connect(ctx.destination);
    if(raw) ctx
      .decodeAudioData(raw)
      .then((b) => (sample = b))
      .catch(() => {});
  }
  ctx.resume();
  master.gain.value = volume / 100;
}
export function sound(type, pan = 0, gain = 1) {
  if (!ctx) return;
  const s = ctx.createBufferSource(),
    p = ctx.createStereoPanner(),
    g = ctx.createGain(),
    f = ctx.createBiquadFilter();
  const shot = type === "fire",
    step = type === "step",
    duration = shot ? 0.26 : step ? 0.105 : 0.055;
  if (shot && sample) s.buffer = sample;
  else {
    const b = ctx.createBuffer(
        1,
        Math.floor(ctx.sampleRate * duration),
        ctx.sampleRate,
      ),
      a = b.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    s.buffer = b;
  }
  s.playbackRate.value = 0.96 + Math.random() * 0.09;
  p.pan.value = pan;
  f.frequency.value = shot ? 14500 : step ? 410 : type === "clip" ? 3400 : 6100;
  g.gain.value = gain * (shot ? 1 : step ? 0.41 : 0.19);
  g.gain.setTargetAtTime(
    0.0001,
    ctx.currentTime + (shot ? 0.09 : 0.009),
    duration * 0.24,
  );
  s.connect(f).connect(g).connect(p).connect(master);
  s.start();
}
