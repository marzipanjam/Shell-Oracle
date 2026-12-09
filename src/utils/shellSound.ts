// Acoustic physical-modeling Web Audio synthesizer for realistic ceramic/seashell-on-glass
// impacts, jar-swirl rattles, and soft ocean wave crashing ambience.
let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext})
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioContext) {
    sharedAudioContext = new AudioCtx();
  }
  if (sharedAudioContext.state === 'suspended') {
    sharedAudioContext.resume().catch(() => {});
  }
  return sharedAudioContext;
}

let sharedMasterOutput: AudioNode | null = null;

function getMasterOutput(ctx: AudioContext): AudioNode {
  if (sharedMasterOutput) return sharedMasterOutput;

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -10;
  compressor.knee.value = 10;
  compressor.ratio.value = 12;
  compressor.attack.value = 0.002;
  compressor.release.value = 0.14;

  const trim = ctx.createGain();
  trim.gain.value = 0.88;

  compressor.connect(trim);
  trim.connect(ctx.destination);

  sharedMasterOutput = compressor;
  return sharedMasterOutput;
}

function createGlassReflectionBus(
  ctx: AudioContext,
  startTime: number,
): AudioNode {
  const masterOut = getMasterOutput(ctx);
  // Subtle early-reflection network mimicking sound bouncing inside a clear glass jar
  const input = ctx.createGain();
  const dry = ctx.createGain();
  dry.gain.setValueAtTime(0.95, startTime);
  input.connect(dry);
  dry.connect(masterOut);

  const wetFilter = ctx.createBiquadFilter();
  wetFilter.type = 'bandpass';
  wetFilter.frequency.setValueAtTime(2950, startTime);
  wetFilter.Q.setValueAtTime(1.1, startTime);

  const tap1 = ctx.createDelay(0.2);
  tap1.delayTime.setValueAtTime(0.024, startTime);
  const tap1Gain = ctx.createGain();
  tap1Gain.gain.setValueAtTime(0.16, startTime);

  const tap2 = ctx.createDelay(0.2);
  tap2.delayTime.setValueAtTime(0.047, startTime);
  const tap2Gain = ctx.createGain();
  tap2Gain.gain.setValueAtTime(0.09, startTime);

  const tap3 = ctx.createDelay(0.2);
  tap3.delayTime.setValueAtTime(0.078, startTime);
  const tap3Gain = ctx.createGain();
  tap3Gain.gain.setValueAtTime(0.045, startTime);

  input.connect(wetFilter);
  wetFilter.connect(tap1);
  wetFilter.connect(tap2);
  wetFilter.connect(tap3);

  tap1.connect(tap1Gain);
  tap2.connect(tap2Gain);
  tap3.connect(tap3Gain);

  tap1Gain.connect(masterOut);
  tap2Gain.connect(masterOut);
  tap3Gain.connect(masterOut);

  return input;
}

function getDescendingShellPitch(shellIndex: number): number {
  const clamped = Math.min(10, Math.max(1, shellIndex));
  return 1.14 - (clamped - 1) * 0.024;
}

function getAscendingShellPitch(shellIndex: number): number {
  const clamped = Math.min(10, Math.max(1, shellIndex));
  return 0.93 + clamped * 0.022;
}

function triggerShellOnGlassWall(
  ctx: AudioContext,
  destination: AudioNode,
  startTime: number,
  pitchFactor: number,
  amplitude: number,
  isPrimaryImpact: boolean,
) {
  const master = ctx.createGain();
  master.gain.setValueAtTime(amplitude, startTime);
  master.connect(destination);

  // 1. Crisp physical calcite-on-glass contact click
  const clickLen = Math.max(64, Math.floor(ctx.sampleRate * 0.008));
  const clickBuf = ctx.createBuffer(1, clickLen, ctx.sampleRate);
  const clickData = clickBuf.getChannelData(0);
  for (let i = 0; i < clickLen; i++) {
    clickData[i] =
      (Math.random() * 2 - 1) * Math.exp(-i / (clickLen * 0.15));
  }

  const clickSrc = ctx.createBufferSource();
  clickSrc.buffer = clickBuf;

  const clickFilter = ctx.createBiquadFilter();
  clickFilter.type = 'bandpass';
  clickFilter.frequency.setValueAtTime(4650 * pitchFactor, startTime);
  clickFilter.Q.setValueAtTime(1.5, startTime);

  const clickGain = ctx.createGain();
  clickGain.gain.setValueAtTime(isPrimaryImpact ? 0.5 : 0.36, startTime);
  clickGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.008);

  clickSrc.connect(clickFilter);
  clickFilter.connect(clickGain);
  clickGain.connect(master);
  clickSrc.start(startTime);

  // 2. Ceramic body clack + luminous borosilicate glass-wall ring
  const modes = isPrimaryImpact
    ? [
        {freq: 430 * pitchFactor, gain: 0.08, decay: 0.018},
        {freq: 1980 * pitchFactor, gain: 0.09, decay: 0.155},
        {freq: 3280 * pitchFactor, gain: 0.072, decay: 0.12},
        {freq: 4680 * pitchFactor, gain: 0.075, decay: 0.045},
        {freq: 6150 * pitchFactor, gain: 0.042, decay: 0.024},
      ]
    : [
        {freq: 2140 * pitchFactor, gain: 0.065, decay: 0.11},
        {freq: 3560 * pitchFactor, gain: 0.058, decay: 0.075},
        {freq: 5250 * pitchFactor, gain: 0.04, decay: 0.022},
      ];

  for (const m of modes) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(m.freq, startTime);

    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(m.gain, startTime + 0.0009);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + m.decay);

    osc.connect(g);
    g.connect(master);
    osc.start(startTime);
    osc.stop(startTime + m.decay + 0.015);
  }
}

function triggerShellOnShell(
  ctx: AudioContext,
  destination: AudioNode,
  startTime: number,
  pitchFactor: number,
  amplitude: number,
) {
  const master = ctx.createGain();
  master.gain.setValueAtTime(amplitude, startTime);
  master.connect(destination);

  // 1. Drier, tighter stony calcite-on-calcite contact snap
  const clickLen = Math.max(48, Math.floor(ctx.sampleRate * 0.0065));
  const clickBuf = ctx.createBuffer(1, clickLen, ctx.sampleRate);
  const clickData = clickBuf.getChannelData(0);
  for (let i = 0; i < clickLen; i++) {
    clickData[i] =
      (Math.random() * 2 - 1) * Math.exp(-i / (clickLen * 0.13));
  }

  const clickSrc = ctx.createBufferSource();
  clickSrc.buffer = clickBuf;

  const clickFilter = ctx.createBiquadFilter();
  clickFilter.type = 'bandpass';
  clickFilter.frequency.setValueAtTime(5450 * pitchFactor, startTime);
  clickFilter.Q.setValueAtTime(1.9, startTime);

  const clickGain = ctx.createGain();
  clickGain.gain.setValueAtTime(0.46, startTime);
  clickGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.0065);

  clickSrc.connect(clickFilter);
  clickFilter.connect(clickGain);
  clickGain.connect(master);
  clickSrc.start(startTime);

  // 2. Short, dry porcelain/calcite shell modes (minimal glass-wall sustain)
  const modes = [
    {freq: 1320 * pitchFactor, gain: 0.065, decay: 0.018},
    {freq: 2950 * pitchFactor, gain: 0.088, decay: 0.036},
    {freq: 4350 * pitchFactor, gain: 0.075, decay: 0.025},
    {freq: 5850 * pitchFactor, gain: 0.048, decay: 0.016},
  ];

  for (const m of modes) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(m.freq, startTime);

    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(m.gain, startTime + 0.0007);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + m.decay);

    osc.connect(g);
    g.connect(master);
    osc.start(startTime);
    osc.stop(startTime + m.decay + 0.012);
  }
}

/**
 * Plays a realistic ceramic/seashell-on-glass drop sound with subtle jar reflections,
 * descending in pitch as more shells accumulate inside the jar.
 */
export function playShellDropSound(shellCountAfterDrop: number): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const count = Math.min(10, Math.max(1, shellCountAfterDrop));
    const microJitter = 0.992 + Math.random() * 0.016;
    const pitchBase = getDescendingShellPitch(count) * microJitter;

    const jarBus = createGlassReflectionBus(ctx, now);

    triggerShellOnGlassWall(ctx, jarBus, now + 0.085, pitchBase, 0.92, true);
    if (count >= 2) {
      triggerShellOnShell(
        ctx,
        jarBus,
        now + 0.133,
        pitchBase * 0.965,
        0.38,
      );
      triggerShellOnGlassWall(
        ctx,
        jarBus,
        now + 0.164,
        pitchBase * 0.93,
        0.16,
        false,
      );
    } else {
      triggerShellOnGlassWall(
        ctx,
        jarBus,
        now + 0.133,
        pitchBase * 0.965,
        0.35,
        false,
      );
      triggerShellOnGlassWall(
        ctx,
        jarBus,
        now + 0.164,
        pitchBase * 0.93,
        0.16,
        false,
      );
    }
  } catch {
    // Ignore audio errors on restricted environments
  }
}

const IMPACT_WINDOW_MS = 320;
const MAX_IMPACTS_PER_WINDOW = 4;
const MIN_ANY_IMPACT_GAP_MS = 45;
const recentImpactTimestamps: number[] = [];
let lastShakeBurstAt = 0;

function acquireImpactHeadroom(nowMs: number): number | null {
  while (
    recentImpactTimestamps.length > 0 &&
    nowMs - recentImpactTimestamps[0] > IMPACT_WINDOW_MS
  ) {
    recentImpactTimestamps.shift();
  }

  const lastImpact =
    recentImpactTimestamps.length > 0
      ? recentImpactTimestamps[recentImpactTimestamps.length - 1]
      : 0;

  if (nowMs - lastImpact < MIN_ANY_IMPACT_GAP_MS) {
    return null;
  }

  if (recentImpactTimestamps.length >= MAX_IMPACTS_PER_WINDOW) {
    return null;
  }

  const activeCount = recentImpactTimestamps.length;
  recentImpactTimestamps.push(nowMs);

  // Attenuate slightly as simultaneous voices stack in the glass jar
  if (activeCount === 0) return 1.0;
  if (activeCount === 1) return 0.82;
  if (activeCount === 2) return 0.66;
  return 0.52;
}

/**
 * Plays a physical rattle of shells colliding with the glass jar wall and (when 2+ shells
 * are present) with each other when the jar is shaken.
 */
export function playShellShakeSound(
  shellCount: number,
  intensity = 1,
): void {
  if (shellCount <= 0) return;
  try {
    const nowMs = performance.now();
    if (nowMs - lastShakeBurstAt < 180) return;
    lastShakeBurstAt = nowMs;

    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const jarBus = createGlassReflectionBus(ctx, now);
    const count = Math.min(10, Math.max(1, shellCount));
    const normIntensity = Math.max(0.4, Math.min(1.3, intensity));

    if (count === 1) {
      // Single shell inside: only glass-wall collisions are physically possible
      const basePitch = getDescendingShellPitch(1);
      const hits = normIntensity > 1.05 ? [0, 0.058, 0.12] : [0, 0.064];
      hits.forEach((offset, i) => {
        const amp = (0.58 - i * 0.16) * Math.min(1.05, normIntensity);
        const jitter = 0.97 + Math.random() * 0.06;
        triggerShellOnGlassWall(
          ctx,
          jarBus,
          now + offset,
          basePitch * jitter,
          Math.max(0.14, amp),
          i === 0,
        );
      });
      recentImpactTimestamps.push(nowMs);
      return;
    }

    // Multiple shells: interleave dry shell-on-shell clacks with resonant glass-wall knocks
    const collisionCount = Math.min(
      5,
      2 + Math.ceil(count * 0.35) + (normIntensity > 1.1 ? 1 : 0),
    );
    let offset = 0;

    for (let i = 0; i < collisionCount; i++) {
      const progress = i / Math.max(1, collisionCount - 1);
      const decay = 1 - progress * 0.55;
      const amp =
        (0.42 + (i === 0 ? 0.12 : 0)) * decay * Math.min(1.05, normIntensity);

      const shellIdx = 1 + Math.floor(Math.random() * count);
      const pitch =
        getDescendingShellPitch(shellIdx) * (0.965 + Math.random() * 0.07);

      // Outer rebound hits strike glass wall; interior jostles strike another shell
      const hitsGlassWall =
        i === 0 ||
        (i === collisionCount - 1 ? Math.random() < 0.45 : Math.random() < 0.34);

      if (hitsGlassWall) {
        triggerShellOnGlassWall(
          ctx,
          jarBus,
          now + offset,
          pitch,
          Math.max(0.12, amp),
          i === 0,
        );
      } else {
        triggerShellOnShell(
          ctx,
          jarBus,
          now + offset,
          pitch,
          Math.max(0.12, amp * 1.02),
        );
      }

      offset += (34 + progress * 24 + Math.random() * 18) / 1000;
    }

    recentImpactTimestamps.push(nowMs, nowMs + 80);
  } catch {
    // Ignore audio errors on restricted environments
  }
}

let lastWallSoundAt = 0;
let lastShellSoundAt = 0;

/**
 * Plays a single physical collision impulse (shell-on-glass-wall vs shell-on-shell)
 * driven directly by live jar mixing collisions, ignoring excess bursts to prevent peaking.
 */
export function playShellCollisionSound(
  kind: 'wall' | 'shell',
  shellIndex: number,
  intensity = 0.7,
): void {
  try {
    const nowMs = performance.now();
    if (kind === 'wall') {
      if (nowMs - lastWallSoundAt < 65) return;
    } else {
      if (nowMs - lastShellSoundAt < 55) return;
    }

    const headroomScale = acquireImpactHeadroom(nowMs);
    if (headroomScale === null) return;

    if (kind === 'wall') {
      lastWallSoundAt = nowMs;
    } else {
      lastShellSoundAt = nowMs;
    }

    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const jarBus = createGlassReflectionBus(ctx, now);
    const amp =
      Math.max(0.12, Math.min(0.68, intensity * 0.85)) * headroomScale;
    const jitter = 0.97 + Math.random() * 0.06;
    const pitch = getDescendingShellPitch(shellIndex) * jitter;

    if (kind === 'wall') {
      triggerShellOnGlassWall(ctx, jarBus, now, pitch, amp, amp > 0.42);
    } else {
      triggerShellOnShell(ctx, jarBus, now, pitch, amp * 1.02);
    }
  } catch {
    // Ignore audio errors on restricted environments
  }
}

/**
 * Plays a gentle, soft single tap on the glass jar when beginning the check-in.
 */
export function playSoftGlassTap(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const jarBus = createGlassReflectionBus(ctx, now);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.65, now);
    master.connect(jarBus);

    // Soft muted fingertip/glass contact transient
    const tapLen = Math.max(48, Math.floor(ctx.sampleRate * 0.006));
    const tapBuf = ctx.createBuffer(1, tapLen, ctx.sampleRate);
    const tapData = tapBuf.getChannelData(0);
    for (let i = 0; i < tapLen; i++) {
      tapData[i] =
        (Math.random() * 2 - 1) * Math.exp(-i / (tapLen * 0.18));
    }

    const tapSrc = ctx.createBufferSource();
    tapSrc.buffer = tapBuf;

    const tapFilter = ctx.createBiquadFilter();
    tapFilter.type = 'bandpass';
    tapFilter.frequency.setValueAtTime(2200, now);
    tapFilter.Q.setValueAtTime(1.2, now);

    const tapGain = ctx.createGain();
    tapGain.gain.setValueAtTime(0.16, now);
    tapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.006);

    tapSrc.connect(tapFilter);
    tapFilter.connect(tapGain);
    tapGain.connect(master);
    tapSrc.start(now);

    // Gentle pure glass resonance modes
    const modes = [
      {freq: 460, gain: 0.055, decay: 0.016},
      {freq: 1860, gain: 0.065, decay: 0.105},
      {freq: 2940, gain: 0.04, decay: 0.075},
    ];

    for (const m of modes) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(m.freq, now);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(m.gain, now + 0.0015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + m.decay);

      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + m.decay + 0.015);
    }
  } catch {
    // Ignore audio errors on restricted environments
  }
}

/**
 * Plays a rapid rising supercut of the individual shell pips (1 through shellCount)
 * rising in pitch at the final tally.
 */
export function playShellSupercutSound(
  shellCount: number,
  delaySeconds = 0.12,
): void {
  if (shellCount <= 0) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const baseStart = ctx.currentTime + delaySeconds;
    const jarBus = createGlassReflectionBus(ctx, baseStart);
    const count = Math.min(10, Math.max(1, shellCount));

    // Step through each shell from 1..count using the rising pitch curve
    const stepSeconds = 0.095;
    for (let i = 1; i <= count; i++) {
      const pitch = getAscendingShellPitch(i);
      const startTime = baseStart + (i - 1) * stepSeconds;
      triggerShellOnGlassWall(ctx, jarBus, startTime, pitch, 0.78, true);

      // Gentle final settle tick on the last shell so the supercut resolves cleanly
      if (i === count) {
        triggerShellOnGlassWall(
          ctx,
          jarBus,
          startTime + 0.055,
          pitch * 1.07,
          0.22,
          false,
        );
      }
    }
  } catch {
    // Ignore audio errors on restricted environments
  }
}

/**
 * Plays a cascading seashell pour-out sound when the jar is emptied.
 */
export function playShellPourOutSound(
  shellCount: number,
  delaySeconds = 0.02,
): void {
  if (shellCount <= 0) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySeconds;
    const jarBus = createGlassReflectionBus(ctx, now);
    const count = Math.min(10, Math.max(1, shellCount));

    // Cascading pour count (4 clinks for 1 shell, up to 11 for 10 shells)
    const tapCount = Math.min(11, 3 + count);
    let offset = 0;

    for (let i = 0; i < tapCount; i++) {
      const progress = i / Math.max(1, tapCount - 1);
      const swell = Math.sin(progress * Math.PI);
      const amplitude =
        0.16 + swell * 0.42 - progress * progress * 0.08;
      const pitch =
        getDescendingShellPitch(Math.max(1, count - Math.floor(i / 2))) *
        (0.95 + Math.random() * 0.1);
      const isGlassWallHit =
        i === 0 || i === 1 || i === Math.floor(tapCount * 0.55);

      if (isGlassWallHit) {
        triggerShellOnGlassWall(
          ctx,
          jarBus,
          now + offset,
          pitch,
          Math.max(0.08, amplitude),
          i === 1,
        );
      } else {
        triggerShellOnShell(
          ctx,
          jarBus,
          now + offset,
          pitch,
          Math.max(0.08, amplitude),
        );
      }

      const stepMs =
        78 + Math.pow(progress, 1.7) * 135 + Math.random() * 34;
      offset += stepMs / 1000;
    }
  } catch {
    // Ignore audio errors on restricted environments
  }
}

// --- Soft Ocean Wave Crashing Ambience Engine ---

interface WaveNodes {
  sourceA: AudioBufferSourceNode;
  sourceB: AudioBufferSourceNode;
  lfoPrimary: OscillatorNode;
  lfoSecondary: OscillatorNode;
  lfoFoam: OscillatorNode;
  masterGain: GainNode;
}

let waveNodes: WaveNodes | null = null;
let waveActive = false;
let currentWaveVolume = 0.35;

function createSeamlessSurfBuffer(
  ctx: AudioContext,
  durationSec: number,
  seedOffset: number,
): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * durationSec);
  const fadeSamples = Math.floor(ctx.sampleRate * 2.0);
  const warmupSamples = Math.floor(ctx.sampleRate * 1.0);
  const totalSamples = warmupSamples + length + fadeSamples;

  const raw = new Float32Array(length + fadeSamples);

  // Soft pink-brown noise blend shaped for calm coastal surf (zero harsh hiss)
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  let brown = 0;
  let dcPrevIn = 0;
  let dcPrevOut = 0;

  // Deterministic PRNG seeded differently per buffer so dual layers never phase-lock
  let state = (0x9e3779b9 ^ seedOffset) >>> 0;
  const nextRand = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return (state / 0xffffffff) * 2 - 1;
  };

  for (let i = 0; i < totalSamples; i++) {
    const white = nextRand();
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
    b6 = white * 0.115926;

    brown = (brown + 0.025 * white) / 1.025;
    const blended = pink * 0.72 + brown * 1.15;

    // Gentle sub-sonic DC blocker (~5 Hz) prevents brown-noise drift from clipping
    const dcBlocked = blended - dcPrevIn + 0.9993 * dcPrevOut;
    dcPrevIn = blended;
    dcPrevOut = dcBlocked;

    if (i >= warmupSamples) {
      raw[i - warmupSamples] = dcBlocked;
    }
  }

  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const out = buffer.getChannelData(0);
  out.set(raw.subarray(0, length));

  // Equal-power circular overlap-add splice: sin^2 + cos^2 = 1 -> zero dip, zero seam
  for (let i = 0; i < fadeSamples; i++) {
    const theta = (i / fadeSamples) * (Math.PI / 2);
    out[i] =
      raw[i] * Math.sin(theta) + raw[length + i] * Math.cos(theta);
  }

  // Smooth soft ceiling across the buffer (transparent at normal levels, zero hard clipping)
  for (let i = 0; i < length; i++) {
    out[i] = Math.tanh(out[i] / 0.85) * 0.85;
  }

  return buffer;
}

function createPhaseShiftedLfo(
  ctx: AudioContext,
  freqHz: number,
  cosWeight: number,
  sinWeight: number,
): OscillatorNode {
  const osc = ctx.createOscillator();
  osc.frequency.value = freqHz;
  const wave = ctx.createPeriodicWave(
    new Float32Array([0, cosWeight]),
    new Float32Array([0, sinWeight]),
    {disableNormalization: true},
  );
  osc.setPeriodicWave(wave);
  return osc;
}

function ensureWaveEngine(ctx: AudioContext): WaveNodes {
  if (waveNodes) return waveNodes;

  // Two non-multiple loop lengths (19s and 23s) prevent any audible cyclic pattern
  const sourceA = ctx.createBufferSource();
  sourceA.buffer = createSeamlessSurfBuffer(ctx, 19, 101);
  sourceA.loop = true;

  const sourceB = ctx.createBufferSource();
  sourceB.buffer = createSeamlessSurfBuffer(ctx, 23, 709);
  sourceB.loop = true;

  const mixBus = ctx.createGain();
  mixBus.gain.value = 1.05;

  // Warm high-frequency ceiling so surf stays plush and never hissy
  const airCeiling = ctx.createBiquadFilter();
  airCeiling.type = 'lowpass';
  airCeiling.frequency.value = 2200;
  airCeiling.Q.value = 0.5;

  sourceA.connect(mixBus);
  sourceB.connect(mixBus);
  mixBus.connect(airCeiling);

  // Layer 1: Deep rolling ocean swell
  const swellFilter = ctx.createBiquadFilter();
  swellFilter.type = 'lowpass';
  swellFilter.frequency.value = 310;
  swellFilter.Q.value = 0.55;

  const swellGain = ctx.createGain();
  swellGain.gain.value = 0.42;

  // Layer 2: Soft breaking foam & receding shore wash
  const foamFilter = ctx.createBiquadFilter();
  foamFilter.type = 'bandpass';
  foamFilter.frequency.value = 920;
  foamFilter.Q.value = 0.45;

  const foamGain = ctx.createGain();
  foamGain.gain.value = 0.14;

  // Irrational-ratio dual LFOs with staggered initial phases so crests never align at t=0
  const lfoPrimary = createPhaseShiftedLfo(ctx, 0.083, -0.8, 0.6);
  const lfoSecondary = createPhaseShiftedLfo(ctx, 0.127, 0.5, 0.866);

  const lfoSwellFreq1 = ctx.createGain();
  lfoSwellFreq1.gain.value = 140;
  lfoPrimary.connect(lfoSwellFreq1);
  lfoSwellFreq1.connect(swellFilter.frequency);

  const lfoSwellFreq2 = ctx.createGain();
  lfoSwellFreq2.gain.value = 85;
  lfoSecondary.connect(lfoSwellFreq2);
  lfoSwellFreq2.connect(swellFilter.frequency);

  const lfoSwellAmp1 = ctx.createGain();
  lfoSwellAmp1.gain.value = 0.14;
  lfoPrimary.connect(lfoSwellAmp1);
  lfoSwellAmp1.connect(swellGain.gain);

  const lfoSwellAmp2 = ctx.createGain();
  lfoSwellAmp2.gain.value = 0.09;
  lfoSecondary.connect(lfoSwellAmp2);
  lfoSwellAmp2.connect(swellGain.gain);

  // Foam wash LFO offset in phase & rhythm
  const lfoFoam = createPhaseShiftedLfo(ctx, 0.109, -0.5, -0.866);

  const lfoFoamFreq = ctx.createGain();
  lfoFoamFreq.gain.value = 280;
  lfoFoam.connect(lfoFoamFreq);
  lfoFoamFreq.connect(foamFilter.frequency);

  const lfoFoamAmp = ctx.createGain();
  lfoFoamAmp.gain.value = 0.085;
  lfoFoam.connect(lfoFoamAmp);
  lfoFoamAmp.connect(foamGain.gain);

  const masterGain = ctx.createGain();
  masterGain.gain.value = 0;

  airCeiling.connect(swellFilter);
  swellFilter.connect(swellGain);
  swellGain.connect(masterGain);

  airCeiling.connect(foamFilter);
  foamFilter.connect(foamGain);
  foamGain.connect(masterGain);

  masterGain.connect(getMasterOutput(ctx));

  // Start sourceB mid-buffer so neither layer enters its loop splice at the same time
  sourceA.start(0, 0);
  sourceB.start(0, 7.3);
  lfoPrimary.start();
  lfoSecondary.start();
  lfoFoam.start();

  waveNodes = {
    sourceA,
    sourceB,
    lfoPrimary,
    lfoSecondary,
    lfoFoam,
    masterGain,
  };
  return waveNodes;
}

export function setWaveAmbience(enabled: boolean, volume: number): void {
  currentWaveVolume = Math.max(0, Math.min(1, volume));
  waveActive = enabled;

  try {
    if (!enabled && !waveNodes) {
      return;
    }
    const ctx = getAudioContext();
    if (!ctx) return;

    const nodes = ensureWaveEngine(ctx);
    const now = ctx.currentTime;
    const targetGain = waveActive ? currentWaveVolume * 0.92 : 0;

    nodes.masterGain.gain.cancelScheduledValues(now);
    nodes.masterGain.gain.setTargetAtTime(
      targetGain,
      now,
      waveActive ? 0.45 : 0.3,
    );
  } catch {
    // Ignore audio errors on restricted environments
  }
}
