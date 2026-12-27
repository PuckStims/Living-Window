import type { ResidentState } from '../engine/types';

export interface AmbientAudioParams {
  skinId: string;
  isRaining: boolean;
  nightFactor: number;
  residentState: ResidentState;
}

/**
 * Lightweight zero-asset procedural Web Audio soundscape engine.
 * Lazily initializes AudioContext strictly on user interaction.
 */
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  private corfuGain: GainNode | null = null;
  private cricketGain: GainNode | null = null;
  private hekateGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private kettleGain: GainNode | null = null;
  private simmerGain: GainNode | null = null;

  private crackleTimer: number | null = null;
  private cricketTimer: number | null = null;
  private enabled = false;
  private volume = 0.45;
  private lastParams: AmbientAudioParams = {
    skinId: 'corfu-villa',
    isRaining: false,
    nightFactor: 0,
    residentState: 'READ',
  };

  private createPinkNoiseBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private ensureContext(): void {
    if (this.ctx) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    this.masterGain = master;

    const noiseBuffer = this.createPinkNoiseBuffer(ctx, 5);

    const makeLoop = () => {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      src.loop = true;
      src.start();
      return src;
    };

    // 1. Corfu Villa: Soft ocean surf swells (slow LFO lowpass)
    const surfSrc = makeLoop();
    const surfFilter = ctx.createBiquadFilter();
    surfFilter.type = 'lowpass';
    surfFilter.frequency.value = 280;
    surfFilter.Q.value = 0.7;

    const surfLfo = ctx.createOscillator();
    surfLfo.frequency.value = 0.11; // ~9s gentle wave swell
    const surfLfoDepth = ctx.createGain();
    surfLfoDepth.gain.value = 150;
    surfLfo.connect(surfLfoDepth);
    surfLfoDepth.connect(surfFilter.frequency);
    surfLfo.start();

    const corfuGain = ctx.createGain();
    corfuGain.gain.value = 0;
    surfSrc.connect(surfFilter);
    surfFilter.connect(corfuGain);
    corfuGain.connect(master);
    this.corfuGain = corfuGain;

    // Corfu evening cricket bus
    const cricketGain = ctx.createGain();
    cricketGain.gain.value = 0;
    cricketGain.connect(master);
    this.cricketGain = cricketGain;

    // 2. Hekate Cabin: Gentle pine wind + hearth rumble
    const windSrc = makeLoop();
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 1.1;

    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.08;
    const windLfoDepth = ctx.createGain();
    windLfoDepth.gain.value = 110;
    windLfo.connect(windLfoDepth);
    windLfoDepth.connect(windFilter.frequency);
    windLfo.start();

    const hearthRumbleSrc = makeLoop();
    const rumbleFilter = ctx.createBiquadFilter();
    rumbleFilter.type = 'lowpass';
    rumbleFilter.frequency.value = 150;

    const rumbleGain = ctx.createGain();
    rumbleGain.gain.value = 0.55;

    const hekateGain = ctx.createGain();
    hekateGain.gain.value = 0;
    windSrc.connect(windFilter);
    windFilter.connect(hekateGain);
    hearthRumbleSrc.connect(rumbleFilter);
    rumbleFilter.connect(rumbleGain);
    rumbleGain.connect(hekateGain);
    hekateGain.connect(master);
    this.hekateGain = hekateGain;

    // 3. Rain-on-window layer
    const rainSrc = makeLoop();
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1550;
    rainFilter.Q.value = 0.8;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(master);
    this.rainGain = rainGain;

    // 4. Activity Foley: Kettle warmth (BREW_DRINK) & Simmer (COOK)
    const kettleSrc = makeLoop();
    const kettleFilter = ctx.createBiquadFilter();
    kettleFilter.type = 'bandpass';
    kettleFilter.frequency.value = 1850;
    kettleFilter.Q.value = 2.4;
    const kettleGain = ctx.createGain();
    kettleGain.gain.value = 0;
    kettleSrc.connect(kettleFilter);
    kettleFilter.connect(kettleGain);
    kettleGain.connect(master);
    this.kettleGain = kettleGain;

    const simmerSrc = makeLoop();
    const simmerFilter = ctx.createBiquadFilter();
    simmerFilter.type = 'bandpass';
    simmerFilter.frequency.value = 620;
    simmerFilter.Q.value = 1.4;
    const simmerGain = ctx.createGain();
    simmerGain.gain.value = 0;
    simmerSrc.connect(simmerFilter);
    simmerFilter.connect(simmerGain);
    simmerGain.connect(master);
    this.simmerGain = simmerGain;

    this.startMicroEvents();
  }

  private startMicroEvents(): void {
    if (this.crackleTimer !== null || this.cricketTimer !== null) return;

    // Soft hearth ember crackle pops for hekate-cabin
    this.crackleTimer = window.setInterval(() => {
      if (
        !this.enabled ||
        !this.ctx ||
        !this.hekateGain ||
        this.lastParams.skinId !== 'hekate-cabin'
      ) {
        return;
      }
      if (Math.random() > 0.52) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(900 + Math.random() * 1400, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.035);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.025 + Math.random() * 0.025, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      osc.connect(g);
      g.connect(this.hekateGain);
      osc.start(now);
      osc.stop(now + 0.05);
    }, 380);

    // Faint warm evening crickets for corfu-villa at dusk/night
    this.cricketTimer = window.setInterval(() => {
      if (
        !this.enabled ||
        !this.ctx ||
        !this.cricketGain ||
        this.lastParams.skinId !== 'corfu-villa' ||
        this.lastParams.nightFactor <= 0.45
      ) {
        return;
      }
      if (Math.random() > 0.48) return;
      const now = this.ctx.currentTime;
      for (let pulse = 0; pulse < 3; pulse++) {
        const start = now + pulse * 0.065;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 4150 + (Math.random() - 0.5) * 90;
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(0.014, start + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.045);
        osc.connect(g);
        g.connect(this.cricketGain);
        osc.start(start);
        osc.stop(start + 0.05);
      }
    }, 1150);
  }

  private ramp(node: GainNode | null, target: number, tau = 0.6): void {
    if (!node || !this.ctx) return;
    node.gain.setTargetAtTime(target, this.ctx.currentTime, tau);
  }

  public async setEnabled(enabled: boolean): Promise<void> {
    this.enabled = enabled;
    if (enabled) {
      this.ensureContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      this.applyMix();
    } else if (this.ctx && this.masterGain) {
      this.ramp(this.masterGain, 0, 0.2);
    }
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.applyMix();
  }

  public update(params: AmbientAudioParams): void {
    this.lastParams = params;
    if (!this.enabled || !this.ctx) return;
    this.applyMix();
  }

  private applyMix(): void {
    if (!this.ctx) return;
    const p = this.lastParams;
    const masterTarget = this.enabled ? this.volume * 0.48 : 0;
    this.ramp(this.masterGain, masterTarget, 0.25);

    const isCorfu = p.skinId === 'corfu-villa';
    const isHekate = p.skinId === 'hekate-cabin';

    this.ramp(this.corfuGain, isCorfu ? 0.55 : 0, 0.7);
    this.ramp(
      this.cricketGain,
      isCorfu && p.nightFactor > 0.45 ? 0.5 : 0,
      0.7,
    );
    this.ramp(this.hekateGain, isHekate ? 0.55 : 0, 0.7);
    this.ramp(this.rainGain, p.isRaining ? 0.36 : 0, 0.8);
    this.ramp(
      this.kettleGain,
      p.residentState === 'BREW_DRINK' ? 0.08 : 0,
      0.5,
    );
    this.ramp(this.simmerGain, p.residentState === 'COOK' ? 0.14 : 0, 0.5);
  }
}

export const ambientAudio = new AmbientAudioEngine();
