// Âm thanh tổng hợp bằng Web Audio, không cần file.
let ctx: AudioContext | null = null;
let on = localStorage.getItem("tieng") !== "tat";
const unlock = () => { ctx ??= new AudioContext(); void ctx.resume(); };
addEventListener("pointerdown", unlock);
addEventListener("keydown", unlock);

export const soundOn = () => on;
export function toggleSound() { on = !on; localStorage.setItem("tieng", on ? "bat" : "tat"); return on; }

function tone(type: OscillatorType, from: number, to: number, at: number, len: number, vol: number) {
  const t = ctx!.currentTime + at, o = ctx!.createOscillator(), g = ctx!.createGain();
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx!.destination); o.start(t); o.stop(t + len + 0.02);
}
function noise(at: number, len: number, freq: number, to: number, vol: number) {
  const t = ctx!.currentTime + at, n = Math.ceil(ctx!.sampleRate * len), b = ctx!.createBuffer(1, n, ctx!.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain();
  s.buffer = b; f.type = "lowpass"; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.value = vol;
  s.connect(f).connect(g).connect(ctx!.destination); s.start(t);
}
const FX: Record<string, () => void> = {
  right: () => { tone("square", 660, 660, 0, 0.08, 0.07); tone("square", 990, 990, 0.08, 0.16, 0.07); },
  wrong: () => tone("sawtooth", 210, 110, 0, 0.28, 0.07),
  buy: () => { tone("triangle", 880, 880, 0, 0.06, 0.12); tone("triangle", 1320, 1320, 0.05, 0.14, 0.12); },
  engine: () => { tone("sawtooth", 90, 260, 0, 0.4, 0.07); tone("square", 520, 780, 0.25, 0.18, 0.05); },
  rocket: () => { noise(0, 0.9, 400, 3200, 0.22); tone("sawtooth", 120, 480, 0, 0.7, 0.05); },
  mud: () => { noise(0, 0.12, 1800, 700, 0.18); noise(0.5, 0.3, 700, 120, 0.35); },
  boom: () => { noise(0, 0.7, 1600, 60, 0.45); tone("sine", 130, 34, 0, 0.6, 0.35); },
  block: () => { tone("triangle", 1200, 700, 0, 0.2, 0.14); tone("triangle", 1800, 1100, 0.02, 0.25, 0.08); },
  fork: () => [523, 659, 784].forEach((f, i) => tone("square", f, f, i * 0.12, 0.14, 0.06)),
  storm: () => [0, 0.45, 0.9].forEach((t) => tone("sawtooth", 330, 620, t, 0.4, 0.06)),
  start: () => { [0, 0.3, 0.6].forEach((t) => tone("square", 440, 440, t, 0.12, 0.06)); tone("square", 880, 880, 0.9, 0.4, 0.07); },
  splash: () => { noise(0, 0.25, 2600, 500, 0.2); tone("sine", 300, 700, 0, 0.12, 0.08); },
  legend: () => { noise(0, 0.3, 2600, 500, 0.2); [659, 784, 988, 1319].forEach((f, i) => tone("triangle", f, f, 0.1 + i * 0.1, i === 3 ? 0.5 : 0.12, 0.12)); },
  tangle: () => { tone("triangle", 500, 180, 0, 0.18, 0.12); tone("triangle", 620, 220, 0.14, 0.22, 0.12); },
  roll: () => { for (let i = 0; i < 9; i++) noise(i * 0.17 + i * i * 0.022, 0.06, 2400, 900, 0.22); },
  end: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone("square", f, f, i * 0.13, i === 5 ? 0.6 : 0.14, 0.07)),
};
FX.season = FX.fork; FX.gale = FX.boom; FX.safe = FX.block; FX.hungry = FX.wrong; FX.claim = FX.legend;
FX.treads = FX.engine; FX.stormshield = FX.block; FX.shield = FX.buy;
for (const k of ["rod", "bucket", "worm", "shrimp", "glow", "land", "citadel", "dock", "store", "wall"]) FX[k] = FX.buy;
export function sfx(name: string) { if (on && ctx?.state === "running") FX[name]?.(); }
