// Lightweight procedural Web Audio API sound effects (zero external assets)

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freqStart: number,
  freqEnd: number,
  duration: number,
  type: OscillatorType = 'triangle',
  volume = 0.08,
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;

    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  } catch {
    // Audio playback blocked or unavailable
  }
}

export const gameAudio = {
  unlock(): void {
    getAudioContext();
  },
  switchLane(muted: boolean): void {
    if (muted) return;
    playTone(220, 320, 0.06, 'sine', 0.045);
  },
  jump(muted: boolean): void {
    if (muted) return;
    playTone(200, 520, 0.14, 'triangle', 0.075);
  },
  slide(muted: boolean): void {
    if (muted) return;
    playTone(260, 110, 0.12, 'sawtooth', 0.035);
  },
  pickup(muted: boolean, combo = 1): void {
    if (muted) return;
    const base = 520 + Math.min(combo, 10) * 38;
    playTone(base, base * 1.45, 0.09, 'sine', 0.07);
  },
  shield(muted: boolean): void {
    if (muted) return;
    playTone(360, 740, 0.18, 'triangle', 0.08);
  },
  crash(muted: boolean): void {
    if (muted) return;
    playTone(170, 42, 0.28, 'sawtooth', 0.11);
  },
  win(muted: boolean): void {
    if (muted) return;
    playTone(440, 660, 0.11, 'triangle', 0.07);
    window.setTimeout(() => playTone(660, 880, 0.18, 'triangle', 0.08), 95);
  },
  click(muted: boolean): void {
    if (muted) return;
    playTone(380, 420, 0.04, 'sine', 0.04);
  },
};
