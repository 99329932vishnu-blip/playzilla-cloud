export type SurfaceMaterialSound = 'mitti' | 'steel' | 'paani';

/**
 * Procedural 3D Spatial Audio Engine using Web Audio API (zero external audio files).
 * Supports master volume + mute, speed-modulated engine synth, ambient wind bed,
 * 3D PannerNode passing whooshes, and material-specific collision/surface SFX.
 */
export class SpatialAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private engineOscA: OscillatorNode | null = null;
  private engineOscB: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private volume = 0.72;
  private disposed = false;

  constructor(initialVolume = 0.72, initialMuted = false) {
    this.volume = Math.min(1, Math.max(0, initialVolume));
    this.muted = initialMuted;
  }

  private ensureContext(): AudioContext | null {
    if (this.disposed || typeof window === 'undefined') return null;
    if (!this.ctx) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : this.volume;
        this.masterGain.connect(this.ctx.destination);

        // Pre-bake reusable white noise buffer (1.5s)
        const sampleRate = this.ctx.sampleRate;
        const length = Math.floor(sampleRate * 1.5);
        this.noiseBuffer = this.ctx.createBuffer(1, length, sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        // Default listener orientation facing down -Z
        const listener = this.ctx.listener;
        if (listener.forwardX) {
          listener.forwardX.value = 0;
          listener.forwardY.value = 0;
          listener.forwardZ.value = -1;
          listener.upX.value = 0;
          listener.upY.value = 1;
          listener.upZ.value = 0;
        }

        this.initContinuousBeds();
      } catch {
        return null;
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private initContinuousBeds() {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;

    // Procedural engine drone (paired sawtooth + triangle filtered smoothly)
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 240;
    this.engineFilter.Q.value = 2.4;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;

    this.engineOscA = this.ctx.createOscillator();
    this.engineOscA.type = 'sawtooth';
    this.engineOscA.frequency.value = 54;

    this.engineOscB = this.ctx.createOscillator();
    this.engineOscB.type = 'triangle';
    this.engineOscB.frequency.value = 108;

    this.engineOscA.connect(this.engineFilter);
    this.engineOscB.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    this.engineOscA.start();
    this.engineOscB.start();

    // Atmospheric wind / speed rush bed
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 340;
    this.windFilter.Q.value = 0.7;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;

    windSrc.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    windSrc.start();
  }

  public unlock() {
    this.ensureContext();
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    this.syncMasterGain();
  }

  public setVolume(volume: number) {
    this.volume = Math.min(1, Math.max(0, volume));
    this.syncMasterGain();
  }

  private syncMasterGain() {
    if (!this.ctx || !this.masterGain) return;
    const target = this.muted ? 0 : this.volume;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
  }

  public updateListener(x: number, y: number, z: number) {
    if (!this.ctx) return;
    const listener = this.ctx.listener;
    if (listener.positionX) {
      listener.positionX.setTargetAtTime(x, this.ctx.currentTime, 0.04);
      listener.positionY.setTargetAtTime(y, this.ctx.currentTime, 0.04);
      listener.positionZ.setTargetAtTime(z, this.ctx.currentTime, 0.04);
    }
  }

  /**
   * Modulate continuous engine RPM + aerodynamic wind based on current gameplay state.
   */
  public updateEngine(speedRatio: number, boosting: boolean, active: boolean, surface?: SurfaceMaterialSound | null) {
    if (!this.ctx || !this.engineGain || !this.engineOscA || !this.engineOscB || !this.engineFilter || !this.windGain || !this.windFilter) {
      return;
    }
    const t = this.ctx.currentTime;
    const clamped = Math.min(1.5, Math.max(0, speedRatio));

    if (!active || this.muted) {
      this.engineGain.gain.setTargetAtTime(0, t, 0.08);
      this.windGain.gain.setTargetAtTime(0, t, 0.08);
      return;
    }

    const boostAdd = boosting ? 28 : 0;
    const baseFreq = 50 + clamped * 68 + boostAdd;
    this.engineOscA.frequency.setTargetAtTime(baseFreq, t, 0.06);
    this.engineOscB.frequency.setTargetAtTime(baseFreq * (boosting ? 2.02 : 1.5), t, 0.06);
    this.engineFilter.frequency.setTargetAtTime(220 + clamped * 520 + (boosting ? 420 : 0), t, 0.06);
    this.engineGain.gain.setTargetAtTime(0.055 + clamped * 0.03 + (boosting ? 0.03 : 0), t, 0.08);

    const surfaceWindBoost = surface === 'paani' ? 280 : surface === 'mitti' ? -80 : 0;
    this.windFilter.frequency.setTargetAtTime(280 + clamped * 640 + surfaceWindBoost, t, 0.08);
    this.windGain.gain.setTargetAtTime(0.018 + clamped * 0.038 + (boosting ? 0.025 : 0), t, 0.08);
  }

  private createSpatialPanner(x: number, y: number, z: number): PannerNode | null {
    if (!this.ctx || !this.masterGain) return null;
    try {
      const panner = this.ctx.createPanner();
      panner.panningModel = 'HRTF';
      panner.distanceModel = 'inverse';
      panner.refDistance = 3.5;
      panner.maxDistance = 42;
      panner.rolloffFactor = 1.25;
      if (panner.positionX) {
        panner.positionX.value = x;
        panner.positionY.value = y;
        panner.positionZ.value = z;
      } else {
        panner.setPosition(x, y, z);
      }
      panner.connect(this.masterGain);
      return panner;
    } catch {
      return null;
    }
  }

  /**
   * 3D positional Doppler-style whoosh when an obstacle or rival vehicle rushes past.
   */
  public playPassBy(relX: number, speedFactor = 1) {
    if (this.muted || this.volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || !this.masterGain) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const startFreq = Math.min(1800, 620 + speedFactor * 420);
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(190, now + 0.28);
    filter.Q.value = 1.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    const panner = this.createSpatialPanner(relX * 1.4, 0.5, -2.5);
    src.connect(filter);
    filter.connect(gain);
    if (panner) {
      gain.connect(panner);
      if (panner.positionZ) {
        panner.positionZ.setValueAtTime(-6, now);
        panner.positionZ.linearRampToValueAtTime(7, now + 0.3);
      }
    } else {
      gain.connect(this.masterGain);
    }

    src.start(now);
    src.stop(now + 0.32);
    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
      panner?.disconnect();
    };
  }

  /**
   * Material-specific procedural surface & impact sounds: MITTI (dirt), STEEL, PAANI (water).
   */
  public playMaterial(surface: SurfaceMaterialSound, intensity = 0.7, relX = 0) {
    if (this.muted || this.volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || !this.masterGain) return;

    const now = ctx.currentTime;
    const level = Math.min(1, Math.max(0.1, intensity));
    const dest = this.createSpatialPanner(relX, 0.2, 0) ?? this.masterGain;

    if (surface === 'mitti') {
      // Gritty compacted-soil rumble / dust spray
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(260, now);
      filter.frequency.linearRampToValueAtTime(140, now + 0.16);
      filter.Q.value = 1.2;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11 * level, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      src.start(now);
      src.stop(now + 0.19);
      src.onended = () => {
        src.disconnect();
        filter.disconnect();
        gain.disconnect();
        if (dest !== this.masterGain) dest.disconnect();
      };
    } else if (surface === 'steel') {
      // Metallic ring / scrape harmonic overtone + crisp transient
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      oscA.type = 'triangle';
      oscB.type = 'square';
      oscA.frequency.setValueAtTime(420, now);
      oscA.frequency.exponentialRampToValueAtTime(195, now + 0.24);
      oscB.frequency.setValueAtTime(671, now);
      oscB.frequency.exponentialRampToValueAtTime(280, now + 0.2);

      const gMetal = ctx.createGain();
      gMetal.gain.setValueAtTime(0.1 * level, now);
      gMetal.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 340;

      oscA.connect(hp);
      oscB.connect(hp);
      hp.connect(gMetal);
      gMetal.connect(dest);

      oscA.start(now);
      oscB.start(now);
      oscA.stop(now + 0.27);
      oscB.stop(now + 0.27);
      oscA.onended = () => {
        oscA.disconnect();
        oscB.disconnect();
        hp.disconnect();
        gMetal.disconnect();
        if (dest !== this.masterGain) dest.disconnect();
      };
    } else {
      // PAANI (water) splash: bright swept noise + quick liquid droplet blip
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150, now);
      bp.frequency.exponentialRampToValueAtTime(420, now + 0.22);
      bp.Q.value = 1.4;

      const gWater = ctx.createGain();
      gWater.gain.setValueAtTime(0.001, now);
      gWater.gain.linearRampToValueAtTime(0.12 * level, now + 0.02);
      gWater.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

      const drop = ctx.createOscillator();
      drop.type = 'sine';
      drop.frequency.setValueAtTime(520 + Math.random() * 140, now);
      drop.frequency.exponentialRampToValueAtTime(980, now + 0.06);

      const gDrop = ctx.createGain();
      gDrop.gain.setValueAtTime(0.045 * level, now);
      gDrop.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

      src.connect(bp);
      bp.connect(gWater);
      gWater.connect(dest);
      drop.connect(gDrop);
      gDrop.connect(dest);

      src.start(now);
      src.stop(now + 0.25);
      drop.start(now);
      drop.stop(now + 0.08);
      src.onended = () => {
        src.disconnect();
        bp.disconnect();
        gWater.disconnect();
        drop.disconnect();
        gDrop.disconnect();
        if (dest !== this.masterGain) dest.disconnect();
      };
    }
  }

  public switchLane(relX = 0) {
    if (this.muted || this.volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.075);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.075, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    const panner = this.createSpatialPanner(relX * 0.5, 0, 0);
    osc.connect(g);
    g.connect(panner ?? this.masterGain);
    osc.start(now);
    osc.stop(now + 0.095);
    osc.onended = () => {
      osc.disconnect();
      g.disconnect();
      panner?.disconnect();
    };
  }

  public jump() {
    if (this.muted || this.volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public slide() {
    if (this.muted || this.volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.18);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 600;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.075, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public pickup(step = 0, relX = 0) {
    if (this.muted || this.volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const freq = 523.25 * Math.pow(1.06, Math.min(12, step));
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.48, now + 0.11);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    const panner = this.createSpatialPanner(relX, 0.5, 0);
    osc.connect(g);
    g.connect(panner ?? this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
    osc.onended = () => {
      osc.disconnect();
      g.disconnect();
      panner?.disconnect();
    };
  }

  public shield() {
    if (this.muted || this.volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [330, 440, 660].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.04);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.085, now + idx * 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.24);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + idx * 0.04);
      osc.stop(now + idx * 0.04 + 0.25);
    });
  }

  public crash(steelImpact = true) {
    if (this.muted || this.volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || !this.masterGain) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1100, now);
    lp.frequency.exponentialRampToValueAtTime(130, now + 0.36);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    src.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.39);

    if (steelImpact) {
      this.playMaterial('steel', 1.0, 0);
    }
  }

  public click() {
    if (this.muted || this.volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.05);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.075, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public dispose() {
    if (this.disposed) return;
    this.disposed = true;
    try {
      this.engineOscA?.stop();
      this.engineOscB?.stop();
      this.engineOscA?.disconnect();
      this.engineOscB?.disconnect();
      this.engineFilter?.disconnect();
      this.engineGain?.disconnect();
      this.windFilter?.disconnect();
      this.windGain?.disconnect();
      this.masterGain?.disconnect();
      if (this.ctx && this.ctx.state !== 'closed') {
        this.ctx.close().catch(() => {});
      }
    } catch {
      // Safe shutdown
    }
    this.ctx = null;
  }
}
