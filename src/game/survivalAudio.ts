export type BgmMood = 'safe' | 'tense';

class SurvivalAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmFilter: BiquadFilterNode | null = null;
  private droneOscA: OscillatorNode | null = null;
  private droneOscB: OscillatorNode | null = null;
  private droneSubGain: GainNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private chordTimer: ReturnType<typeof setInterval> | null = null;

  private muted = false;
  private bgmVolume = 0.25;
  private sfxVolume = 0.45;
  private mood: BgmMood = 'safe';
  private bgmActive = false;
  private unlocked = false;
  private chordStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.bgmGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();

        this.masterGain.gain.value = this.muted ? 0 : 1;
        this.bgmGain.gain.value = this.bgmVolume;
        this.sfxGain.gain.value = this.sfxVolume;

        this.bgmGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
      }

      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => undefined);
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  unlock() {
    this.unlocked = true;
    const ctx = this.ensureContext();
    if (ctx && this.bgmActive && !this.droneOscA) {
      this.startBgmNodes();
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      try {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(muted ? 0 : 1, now, 0.04);
      } catch {
        // ignore
      }
    }
  }

  setBgmVolume(vol: number) {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    if (this.ctx && this.bgmGain) {
      try {
        const now = this.ctx.currentTime;
        this.bgmGain.gain.cancelScheduledValues(now);
        this.bgmGain.gain.setTargetAtTime(this.bgmVolume, now, 0.05);
      } catch {
        // ignore
      }
    }
  }

  setSfxVolume(vol: number) {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    if (this.ctx && this.sfxGain) {
      try {
        const now = this.ctx.currentTime;
        this.sfxGain.gain.cancelScheduledValues(now);
        this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.05);
      } catch {
        // ignore
      }
    }
  }

  startBgm(initialMood: BgmMood = 'safe') {
    this.bgmActive = true;
    this.setBgmMood(initialMood);
    if (this.unlocked && !this.droneOscA) {
      this.ensureContext();
      this.startBgmNodes();
    }
  }

  stopBgm() {
    this.bgmActive = false;
    if (this.chordTimer) {
      clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    try {
      this.droneOscA?.stop();
      this.droneOscB?.stop();
      this.lfoOsc?.stop();
    } catch {
      // ignore
    }
    this.droneOscA = null;
    this.droneOscB = null;
    this.lfoOsc = null;
    this.bgmFilter = null;
    this.droneSubGain = null;
    this.lfoGain = null;
    this.windGain = null;
  }

  setBgmMood(nextMood: BgmMood) {
    const changed = this.mood !== nextMood;
    this.mood = nextMood;
    if (!this.ctx || !this.bgmFilter || !this.droneOscA || !this.droneOscB || !this.lfoGain) {
      return;
    }
    if (!changed) return;

    try {
      const now = this.ctx.currentTime;
      const rampEnd = now + 1.6;
      const isTense = nextMood === 'tense';

      this.bgmFilter.frequency.cancelScheduledValues(now);
      this.bgmFilter.frequency.setValueAtTime(this.bgmFilter.frequency.value, now);
      this.bgmFilter.frequency.linearRampToValueAtTime(isTense ? 260 : 720, rampEnd);

      this.droneOscA.frequency.cancelScheduledValues(now);
      this.droneOscA.frequency.setValueAtTime(this.droneOscA.frequency.value, now);
      this.droneOscA.frequency.linearRampToValueAtTime(isTense ? 51.91 : 55.0, rampEnd);

      this.droneOscB.frequency.cancelScheduledValues(now);
      this.droneOscB.frequency.setValueAtTime(this.droneOscB.frequency.value, now);
      this.droneOscB.frequency.linearRampToValueAtTime(isTense ? 77.78 : 82.41, rampEnd);

      this.lfoGain.gain.cancelScheduledValues(now);
      this.lfoGain.gain.setValueAtTime(this.lfoGain.gain.value, now);
      this.lfoGain.gain.linearRampToValueAtTime(isTense ? 0.08 : 0.015, rampEnd);

      if (this.windGain) {
        this.windGain.gain.cancelScheduledValues(now);
        this.windGain.gain.setValueAtTime(this.windGain.gain.value, now);
        this.windGain.gain.linearRampToValueAtTime(isTense ? 0.09 : 0.04, rampEnd);
      }
    } catch {
      // ignore
    }
  }

  private startBgmNodes() {
    const ctx = this.ctx;
    if (!ctx || !this.bgmGain || this.droneOscA) return;

    try {
      const isTense = this.mood === 'tense';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = isTense ? 260 : 720;
      filter.Q.value = 0.8;
      filter.connect(this.bgmGain);
      this.bgmFilter = filter;

      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.22;
      droneGain.connect(filter);
      this.droneSubGain = droneGain;

      const oscA = ctx.createOscillator();
      oscA.type = 'sine';
      oscA.frequency.value = isTense ? 51.91 : 55.0; // G#1 vs A1
      oscA.connect(droneGain);
      oscA.start();
      this.droneOscA = oscA;

      const oscB = ctx.createOscillator();
      oscB.type = 'triangle';
      oscB.frequency.value = isTense ? 77.78 : 82.41; // D#2 vs E2
      const oscBGain = ctx.createGain();
      oscBGain.gain.value = 0.11;
      oscB.connect(oscBGain);
      oscBGain.connect(filter);
      oscB.start();
      this.droneOscB = oscB;

      // Subtle slow LFO pulse for tension breathing
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.85;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = isTense ? 0.08 : 0.015;
      lfo.connect(lfoGain);
      lfoGain.connect(droneGain.gain);
      lfo.start();
      this.lfoOsc = lfo;
      this.lfoGain = lfoGain;

      // Soft filtered wind noise loop
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 2.5;
      }
      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;
      noiseSource.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 320;
      windFilter.Q.value = 0.6;

      const windGain = ctx.createGain();
      windGain.gain.value = isTense ? 0.09 : 0.04;
      noiseSource.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(this.bgmGain);
      noiseSource.start();
      this.windGain = windGain;

      // Sparse slow ambient chord/note scheduler
      this.chordTimer = setInterval(() => {
        this.scheduleAmbientNote();
      }, 2800);
    } catch {
      // ignore audio graph errors
    }
  }

  private scheduleAmbientNote() {
    const ctx = this.ctx;
    if (!ctx || !this.bgmFilter || this.muted || this.bgmVolume <= 0.01 || !this.bgmActive) {
      return;
    }
    try {
      const safeScale = [220, 261.63, 329.63, 392.0, 440.0];
      const tenseScale = [207.65, 233.08, 293.66, 311.13, 415.3];
      const notes = this.mood === 'tense' ? tenseScale : safeScale;
      const freq = notes[this.chordStep % notes.length];
      this.chordStep = (this.chordStep + 2) % notes.length;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.65);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

      osc.connect(gain);
      gain.connect(this.bgmFilter);
      osc.start(now);
      osc.stop(now + 2.5);
    } catch {
      // ignore
    }
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0,
    endFreq?: number
  ) {
    if (this.muted || !this.unlocked || this.sfxVolume <= 0.005) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // ignore
    }
  }

  playClick() {
    this.playTone(340, 0.08, 'triangle', 0.14, 0, 210);
  }

  playTurnPending() {
    this.playTone(520, 0.08, 'sine', 0.06, 0, 480);
  }

  playPositive() {
    this.playTone(330, 0.15, 'sine', 0.14, 0);
    this.playTone(440, 0.24, 'triangle', 0.13, 0.1);
  }

  playNegative() {
    this.playTone(185, 0.16, 'triangle', 0.16, 0, 125);
    this.playTone(135, 0.24, 'sine', 0.14, 0.08, 95);
  }

  playCriticalWarning() {
    this.playTone(196, 0.14, 'sawtooth', 0.09, 0, 165);
    this.playTone(196, 0.18, 'sawtooth', 0.09, 0.18, 150);
  }

  playTurnOutcome(opts: { positive: boolean; negative: boolean; critical: boolean }) {
    if (opts.critical) {
      this.playCriticalWarning();
    } else if (opts.negative && !opts.positive) {
      this.playNegative();
    } else {
      this.playPositive();
    }
  }

  playVictory() {
    this.playTone(329.63, 0.15, 'triangle', 0.14, 0);
    this.playTone(440.0, 0.16, 'triangle', 0.14, 0.11);
    this.playTone(523.25, 0.22, 'sine', 0.15, 0.22);
    this.playTone(659.25, 0.38, 'sine', 0.16, 0.31);
  }

  playDefeat() {
    this.playTone(220, 0.2, 'triangle', 0.14, 0, 175);
    this.playTone(164.81, 0.32, 'sine', 0.15, 0.16, 110);
  }
}

export const survivalAudio = new SurvivalAudioEngine();
