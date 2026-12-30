import type { AtmosphereId } from './rules';

interface BiomeAudioProfile {
  scale: number[];
  pattern: number[];
  bass: [number, number];
  tempoMs: number;
  leadWave: OscillatorType;
  leadVol: number;
  ambientFreq: number;
  ambientQ: number;
  ambientVol: number;
  stepCutoff: number;
  stepToneFreq: number;
  jumpStart: number;
  jumpEnd: number;
  jumpWave: OscillatorType;
  slideCutoff: number;
  slideStart: number;
  slideEnd: number;
  coinBase: number;
  coinWave: OscillatorType;
}

const BIOME_AUDIO_PROFILES: Record<AtmosphereId, BiomeAudioProfile> = {
  jungle: {
    scale: [196, 220, 261.63, 293.66, 329.63, 392, 440, 523.25],
    pattern: [0, 3, 4, 5, 2, 4, 6, 4, 0, 2, 5, 7, 4, 3, 2, 1],
    bass: [98, 130.81],
    tempoMs: 235,
    leadWave: 'triangle',
    leadVol: 0.032,
    ambientFreq: 340,
    ambientQ: 0.7,
    ambientVol: 0.032,
    stepCutoff: 520,
    stepToneFreq: 95,
    jumpStart: 190,
    jumpEnd: 520,
    jumpWave: 'triangle',
    slideCutoff: 700,
    slideStart: 160,
    slideEnd: 95,
    coinBase: 760,
    coinWave: 'sine',
  },
  crimson: {
    // Phrygian dominant desert canyon motif
    scale: [185, 196, 246.94, 261.63, 293.66, 329.63, 369.99, 440],
    pattern: [0, 1, 3, 4, 5, 4, 3, 1, 0, 4, 6, 7, 5, 4, 2, 1],
    bass: [92.5, 123.47],
    tempoMs: 215,
    leadWave: 'sawtooth',
    leadVol: 0.018,
    ambientFreq: 560,
    ambientQ: 1.35,
    ambientVol: 0.036,
    stepCutoff: 820,
    stepToneFreq: 130,
    jumpStart: 220,
    jumpEnd: 610,
    jumpWave: 'sawtooth',
    slideCutoff: 1050,
    slideStart: 210,
    slideEnd: 110,
    coinBase: 820,
    coinWave: 'triangle',
  },
  sapphire: {
    // Bright alpine Lydian rapids motif
    scale: [220, 246.94, 277.18, 311.13, 329.63, 369.99, 415.3, 493.88],
    pattern: [0, 2, 4, 6, 7, 5, 4, 2, 0, 3, 4, 7, 6, 4, 3, 1],
    bass: [110, 164.81],
    tempoMs: 225,
    leadWave: 'sine',
    leadVol: 0.034,
    ambientFreq: 940,
    ambientQ: 0.55,
    ambientVol: 0.044,
    stepCutoff: 1220,
    stepToneFreq: 155,
    jumpStart: 250,
    jumpEnd: 680,
    jumpWave: 'sine',
    slideCutoff: 1350,
    slideStart: 240,
    slideEnd: 140,
    coinBase: 910,
    coinWave: 'sine',
  },
  moonlit: {
    // Nocturnal minor-9th temple bell motif
    scale: [174.61, 207.65, 233.08, 261.63, 311.13, 349.23, 392.0, 466.16],
    pattern: [0, 4, 3, 5, 2, 6, 4, 1, 0, 5, 7, 6, 4, 2, 3, 1],
    bass: [87.31, 130.81],
    tempoMs: 270,
    leadWave: 'sine',
    leadVol: 0.035,
    ambientFreq: 210,
    ambientQ: 1.1,
    ambientVol: 0.028,
    stepCutoff: 410,
    stepToneFreq: 80,
    jumpStart: 165,
    jumpEnd: 460,
    jumpWave: 'sine',
    slideCutoff: 540,
    slideStart: 140,
    slideEnd: 82,
    coinBase: 690,
    coinWave: 'triangle',
  },
  kingdom: {
    // Heroic golden citadel Dorian fanfare motif
    scale: [220, 246.94, 261.63, 293.66, 329.63, 369.99, 392, 440],
    pattern: [0, 4, 5, 7, 4, 3, 2, 4, 0, 2, 4, 6, 7, 5, 4, 2],
    bass: [110, 146.83],
    tempoMs: 230,
    leadWave: 'triangle',
    leadVol: 0.033,
    ambientFreq: 430,
    ambientQ: 0.85,
    ambientVol: 0.03,
    stepCutoff: 640,
    stepToneFreq: 112,
    jumpStart: 205,
    jumpEnd: 560,
    jumpWave: 'triangle',
    slideCutoff: 840,
    slideStart: 185,
    slideEnd: 105,
    coinBase: 850,
    coinWave: 'triangle',
  },
};

export class TempleAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicEnabled = true;
  private sfxEnabled = true;
  private gameplayActive = false;
  private atmosphere: AtmosphereId = 'jungle';
  private musicTimer: number | null = null;
  private ambientNode: {
    src: AudioBufferSourceNode;
    filter: BiquadFilterNode;
    gain: GainNode;
  } | null = null;
  private stepIdx = 0;
  private coinStreak = 0;
  private lastCoinTime = 0;

  setAtmosphere(atm: AtmosphereId) {
    if (this.atmosphere === atm) return;
    this.atmosphere = atm;
    const profile = BIOME_AUDIO_PROFILES[atm];
    if (this.ambientNode && this.ctx) {
      const now = this.ctx.currentTime;
      this.ambientNode.filter.frequency.setTargetAtTime(profile.ambientFreq, now, 0.25);
      this.ambientNode.filter.Q.setTargetAtTime(profile.ambientQ, now, 0.25);
      this.ambientNode.gain.gain.setTargetAtTime(profile.ambientVol, now, 0.25);
    }
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
      this.syncMusicState();
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    this.syncMusicState();
  }

  setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    this.syncMusicState();
  }

  setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
  }

  setGameplayActive(active: boolean) {
    this.gameplayActive = active;
    this.syncMusicState();
  }

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => this.syncMusicState())
        .catch(() => {});
    } else {
      this.syncMusicState();
    }
  }

  private canPlaySfx(): boolean {
    return !this.muted && this.sfxEnabled && !!this.ctx && this.ctx.state === 'running';
  }

  private canPlayMusic(): boolean {
    return !this.muted && this.musicEnabled && this.gameplayActive && !!this.ctx && this.ctx.state === 'running';
  }

  private syncMusicState() {
    if (!this.canPlayMusic()) {
      if (this.musicTimer !== null) {
        window.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      if (this.ambientNode) {
        try {
          this.ambientNode.src.stop();
        } catch {
          // ignore
        }
        this.ambientNode = null;
      }
      return;
    }

    const profile = BIOME_AUDIO_PROFILES[this.atmosphere];

    if (!this.ambientNode && this.ctx) {
      const dur = 2.5;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.03 * white) / 1.03;
        data[i] = last * 1.4;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = profile.ambientFreq;
      filter.Q.value = profile.ambientQ;
      const gain = this.ctx.createGain();
      gain.gain.value = profile.ambientVol;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start();
      this.ambientNode = { src, filter, gain };
    }

    if (this.musicTimer === null) {
      this.musicTimer = window.setInterval(() => {
        if (!this.canPlayMusic() || !this.ctx) return;
        const p = BIOME_AUDIO_PROFILES[this.atmosphere];
        const step = this.stepIdx % p.pattern.length;
        const note = p.scale[p.pattern[step]];
        this.musicTone(note, 0.2, p.leadWave, p.leadVol);
        if (step % 4 === 0) {
          this.musicTone(p.bass[0], 0.14, 'sine', 0.048);
        } else if (step % 4 === 2) {
          this.musicTone(p.bass[1], 0.1, 'sine', 0.03);
        }
        this.stepIdx++;
      }, profile.tempoMs);
    }
  }

  private musicTone(freq: number, dur: number, type: OscillatorType, vol: number) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private tone(freq: number, endFreq: number, dur: number, type: OscillatorType, vol: number) {
    if (!this.canPlaySfx() || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private noise(dur: number, cutoff: number, vol: number) {
    if (!this.canPlaySfx() || !this.ctx) return;
    const now = this.ctx.currentTime;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  playFootstep() {
    const p = BIOME_AUDIO_PROFILES[this.atmosphere];
    const jitter = 0.92 + Math.random() * 0.16;
    this.noise(0.045, p.stepCutoff * jitter, 0.048);
    if (this.atmosphere === 'sapphire' || this.atmosphere === 'moonlit') {
      this.tone(p.stepToneFreq * jitter, p.stepToneFreq * 0.7, 0.04, 'sine', 0.022);
    }
  }

  playLaneSwitch() {
    const p = BIOME_AUDIO_PROFILES[this.atmosphere];
    this.tone(p.jumpStart * 1.15, p.jumpStart * 1.8, 0.075, p.leadWave === 'sawtooth' ? 'triangle' : p.leadWave, 0.06);
  }

  playTurn() {
    const p = BIOME_AUDIO_PROFILES[this.atmosphere];
    this.noise(0.18, p.stepCutoff * 1.5, 0.11);
    this.tone(p.jumpStart, p.jumpEnd * 0.65, 0.16, 'sine', 0.09);
  }

  playJump() {
    const p = BIOME_AUDIO_PROFILES[this.atmosphere];
    this.tone(p.jumpStart, p.jumpEnd, 0.16, p.jumpWave, 0.085);
    this.noise(0.12, p.stepCutoff * 2.1, 0.04);
  }

  playSlide() {
    const p = BIOME_AUDIO_PROFILES[this.atmosphere];
    this.noise(0.28, p.slideCutoff, 0.1);
    this.tone(p.slideStart, p.slideEnd, 0.22, 'sawtooth', 0.032);
  }

  playLand() {
    const p = BIOME_AUDIO_PROFILES[this.atmosphere];
    this.tone(p.stepToneFreq * 1.15, 52, 0.11, 'sine', 0.1);
    this.noise(0.08, p.stepCutoff * 0.75, 0.08);
  }

  playCoin() {
    const p = BIOME_AUDIO_PROFILES[this.atmosphere];
    const now = performance.now();
    if (now - this.lastCoinTime < 650) {
      this.coinStreak = Math.min(8, this.coinStreak + 1);
    } else {
      this.coinStreak = 0;
    }
    this.lastCoinTime = now;
    const base = p.coinBase + this.coinStreak * 62;
    this.tone(base, base * 1.45, 0.09, p.coinWave, 0.088);
  }

  playDiamond() {
    this.tone(880, 1318.5, 0.14, 'triangle', 0.11);
    setTimeout(() => this.tone(1318.5, 1760, 0.18, 'sine', 0.1), 65);
  }

  playBalloonLaunch() {
    this.noise(0.45, 420, 0.14);
    this.tone(196, 392, 0.35, 'triangle', 0.11);
    setTimeout(() => this.tone(392, 587.33, 0.32, 'sine', 0.1), 130);
  }

  playSkyRing() {
    this.tone(659.25, 987.77, 0.12, 'triangle', 0.11);
    setTimeout(() => this.tone(987.77, 1318.5, 0.16, 'sine', 0.09), 55);
  }

  playBalloonLand() {
    this.noise(0.24, 520, 0.1);
    this.tone(329.63, 196, 0.25, 'triangle', 0.1);
  }

  playPowerUp() {
    this.tone(392, 587, 0.14, 'triangle', 0.12);
    setTimeout(() => this.tone(587, 880, 0.2, 'triangle', 0.1), 80);
  }

  playShieldBreak() {
    this.tone(520, 140, 0.28, 'sawtooth', 0.12);
    this.noise(0.2, 2200, 0.12);
  }

  playStumble() {
    this.tone(140, 48, 0.3, 'sawtooth', 0.15);
    this.noise(0.24, 480, 0.16);
    setTimeout(() => this.tone(110, 62, 0.36, 'sawtooth', 0.11), 90);
  }

  playDeath() {
    this.tone(190, 42, 0.55, 'sawtooth', 0.16);
    this.noise(0.45, 420, 0.18);
  }

  playRevive() {
    this.tone(293.66, 587.33, 0.24, 'triangle', 0.13);
    setTimeout(() => this.tone(440, 880, 0.28, 'sine', 0.11), 110);
  }

  playUnlock() {
    this.tone(440, 659.25, 0.15, 'triangle', 0.1);
    setTimeout(() => this.tone(659.25, 987.77, 0.22, 'triangle', 0.1), 90);
  }

  playMissionClaim() {
    this.tone(523.25, 783.99, 0.14, 'sine', 0.1);
    setTimeout(() => this.tone(783.99, 1046.5, 0.2, 'sine', 0.1), 80);
  }

  playUiClick() {
    this.tone(520, 660, 0.055, 'triangle', 0.05);
  }

  dispose() {
    this.gameplayActive = false;
    this.syncMusicState();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
