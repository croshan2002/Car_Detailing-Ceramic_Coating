// A synthesised rev for each silencer. No audio files: oscillators for the firing pulses,
// filtered noise for the air, and a few crackles on overrun for the louder setups.
const VOICES = {
  none: { gain: 0.12, cutoff: 500, base: 38, pops: 0 },
  dual: { gain: 0.28, cutoff: 900, base: 42, pops: 0 },
  quad: { gain: 0.42, cutoff: 1400, base: 36, pops: 4 },
  titan: { gain: 0.45, cutoff: 2600, base: 52, pops: 9 },
}

let ctx = null

export function rev(kind = 'dual') {
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
  if (!AC) return 0
  ctx = ctx || new AC()
  if (ctx.state === 'suspended') ctx.resume()
  const v = VOICES[kind] || VOICES.dual
  const t = ctx.currentTime
  const up = 0.35
  const down = 1.6
  const end = t + up + down

  const out = ctx.createGain()
  out.gain.setValueAtTime(0.0001, t)
  out.gain.exponentialRampToValueAtTime(v.gain, t + 0.05)
  out.gain.setValueAtTime(v.gain, t + up)
  out.gain.exponentialRampToValueAtTime(0.0001, end)
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.Q.value = 6
  lp.frequency.setValueAtTime(v.cutoff * 0.5, t)
  lp.frequency.exponentialRampToValueAtTime(v.cutoff * 1.6, t + up)
  lp.frequency.exponentialRampToValueAtTime(v.cutoff * 0.4, end)
  const shaper = ctx.createWaveShaper()
  const curve = new Float32Array(1024)
  for (let i = 0; i < 1024; i++) {
    const x = (i / 1023) * 2 - 1
    curve[i] = Math.tanh(x * 3)
  }
  shaper.curve = curve
  shaper.connect(lp).connect(out).connect(ctx.destination)

  // firing frequency follows rpm: idle, flare to redline, fall back
  ;[1, 2, 0.5].forEach((mult, i) => {
    const o = ctx.createOscillator()
    o.type = i === 1 ? 'square' : 'sawtooth'
    const g = ctx.createGain()
    g.gain.value = [0.6, 0.18, 0.5][i]
    o.frequency.setValueAtTime(v.base * mult, t)
    o.frequency.exponentialRampToValueAtTime(v.base * 4.2 * mult, t + up)
    o.frequency.exponentialRampToValueAtTime(v.base * mult, end)
    o.connect(g).connect(shaper)
    o.start(t)
    o.stop(end + 0.05)
  })

  // noise for intake / exhaust rush
  const len = Math.ceil(ctx.sampleRate * (up + down))
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
  const n = ctx.createBufferSource()
  n.buffer = buf
  const ng = ctx.createGain()
  ng.gain.value = 0.08
  n.connect(ng).connect(lp)
  n.start(t)

  // overrun crackles
  for (let i = 0; i < v.pops; i++) {
    const at = t + up + 0.15 + Math.random() * (down * 0.7)
    const p = ctx.createBufferSource()
    const pb = ctx.createBuffer(1, 1600, ctx.sampleRate)
    const pd = pb.getChannelData(0)
    for (let k = 0; k < 1600; k++) pd[k] = (Math.random() * 2 - 1) * Math.exp(-k / 220)
    p.buffer = pb
    const pg = ctx.createGain()
    pg.gain.value = 0.5 + Math.random() * 0.5
    p.connect(pg).connect(ctx.destination)
    p.start(at)
  }
  return (up + down) * 1000
}
