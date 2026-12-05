import { BiomeTheme } from './data';

export type MusicTheme = BiomeTheme | 'title' | 'camp' | 'raid';

interface StepBar {
  lead: number; // Hz (0 = rest)
  bass: number; // Hz (0 = rest)
  chord?: number[]; // Arpeggio triad frequencies
  kick?: boolean;
  snare?: boolean;
  hat?: boolean;
}

interface TrackArrangement {
  stepMs: number;
  leadWave: OscillatorType;
  leadGain: number;
  steps: StepBar[];
}

// Note frequency helpers
const N: Record<string, number> = {
  C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.0, A2: 110.0, Bb2: 116.54, B2: 123.47,
  C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.0, G3: 196.0, Ab3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, Ab4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.0, Bb5: 932.33, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51,
};

const C_MAJ = [N.C4, N.E4, N.G4];
const G_MAJ = [N.G3, N.B3, N.D4];
const A_MIN = [N.A3, N.C4, N.E4];
const F_MAJ = [N.F3, N.A3, N.C4];
const D_MIN = [N.D4, N.F4, N.A4];
const E_MIN = [N.E4, N.G4, N.B4];
const C_MIN = [N.C4, N.Eb4, N.G4];
const Ab_MAJ = [N.Ab3, N.C4, N.Eb4];
const Bb_MAJ = [N.Bb3, N.D4, N.F4];

const TRACKS: Record<MusicTheme, TrackArrangement> = {
  title: {
    stepMs: 175,
    leadWave: 'triangle',
    leadGain: 0.045,
    steps: [
      { lead: N.E5, bass: N.C3, chord: C_MAJ, kick: true },
      { lead: N.G5, bass: N.C3, hat: true },
      { lead: N.C6, bass: N.G3, chord: C_MAJ, snare: true },
      { lead: N.G5, bass: N.E3, hat: true },
      { lead: N.A5, bass: N.A2, chord: A_MIN, kick: true },
      { lead: N.G5, bass: N.A2, hat: true },
      { lead: N.E5, bass: N.E3, chord: A_MIN, snare: true },
      { lead: N.D5, bass: N.E3, hat: true },
      { lead: N.F5, bass: N.F2, chord: F_MAJ, kick: true },
      { lead: N.E5, bass: N.F2, hat: true },
      { lead: N.D5, bass: N.C3, chord: F_MAJ, snare: true },
      { lead: N.C5, bass: N.A2, hat: true },
      { lead: N.D5, bass: N.G2, chord: G_MAJ, kick: true },
      { lead: N.E5, bass: N.G2, hat: true },
      { lead: N.G5, bass: N.D3, chord: G_MAJ, snare: true },
      { lead: N.B4, bass: N.G2, hat: true },
    ],
  },
  camp: {
    stepMs: 205,
    leadWave: 'sine',
    leadGain: 0.05,
    steps: [
      { lead: N.G4, bass: N.C3, chord: C_MAJ, kick: true },
      { lead: N.C5, bass: N.G3, hat: true },
      { lead: N.E5, bass: N.C3, chord: C_MAJ },
      { lead: N.G5, bass: N.E3, hat: true, snare: true },
      { lead: N.F5, bass: N.F2, chord: F_MAJ, kick: true },
      { lead: N.E5, bass: N.C3, hat: true },
      { lead: N.D5, bass: N.F2, chord: F_MAJ },
      { lead: N.C5, bass: N.C3, hat: true, snare: true },
      { lead: N.A4, bass: N.A2, chord: A_MIN, kick: true },
      { lead: N.C5, bass: N.E3, hat: true },
      { lead: N.E5, bass: N.A2, chord: A_MIN },
      { lead: N.D5, bass: N.G2, chord: G_MAJ, snare: true },
      { lead: N.B4, bass: N.G2, chord: G_MAJ, kick: true },
      { lead: N.D5, bass: N.D3, hat: true },
      { lead: N.C5, bass: N.C3, chord: C_MAJ },
      { lead: 0, bass: N.G2, hat: true },
    ],
  },
  meadow: {
    stepMs: 150,
    leadWave: 'square',
    leadGain: 0.028,
    steps: [
      { lead: N.C5, bass: N.C3, chord: C_MAJ, kick: true },
      { lead: N.E5, bass: N.C3, hat: true },
      { lead: N.G5, bass: N.G3, chord: C_MAJ, snare: true },
      { lead: N.E5, bass: N.C3, hat: true },
      { lead: N.A5, bass: N.F2, chord: F_MAJ, kick: true },
      { lead: N.G5, bass: N.F2, hat: true },
      { lead: N.F5, bass: N.C3, chord: F_MAJ, snare: true },
      { lead: N.E5, bass: N.F2, hat: true },
      { lead: N.D5, bass: N.G2, chord: G_MAJ, kick: true },
      { lead: N.F5, bass: N.G2, hat: true },
      { lead: N.E5, bass: N.D3, chord: G_MAJ, snare: true },
      { lead: N.D5, bass: N.G2, hat: true },
      { lead: N.C5, bass: N.A2, chord: A_MIN, kick: true },
      { lead: N.D5, bass: N.E3, hat: true },
      { lead: N.E5, bass: N.G2, chord: G_MAJ, snare: true },
      { lead: N.G5, bass: N.G2, hat: true },
    ],
  },
  forest: {
    stepMs: 175,
    leadWave: 'triangle',
    leadGain: 0.048,
    steps: [
      { lead: N.A4, bass: N.A2, chord: A_MIN, kick: true },
      { lead: N.C5, bass: N.E3, hat: true },
      { lead: N.E5, bass: N.A2, chord: A_MIN, snare: true },
      { lead: N.G5, bass: N.E3, hat: true },
      { lead: N.F5, bass: N.D2, chord: D_MIN, kick: true },
      { lead: N.E5, bass: N.A2, hat: true },
      { lead: N.D5, bass: N.D2, chord: D_MIN, snare: true },
      { lead: N.C5, bass: N.A2, hat: true },
      { lead: N.B4, bass: N.E2, chord: E_MIN, kick: true },
      { lead: N.D5, bass: N.B2, hat: true },
      { lead: N.E5, bass: N.E2, chord: E_MIN, snare: true },
      { lead: N.C5, bass: N.G2, hat: true },
      { lead: N.A4, bass: N.A2, chord: A_MIN, kick: true },
      { lead: N.E5, bass: N.E3, hat: true },
      { lead: N.D5, bass: N.G2, chord: G_MAJ, snare: true },
      { lead: N.B4, bass: N.E2, hat: true },
    ],
  },
  snow: {
    stepMs: 165,
    leadWave: 'sine',
    leadGain: 0.052,
    steps: [
      { lead: N.E5, bass: N.C3, chord: C_MAJ, kick: true },
      { lead: N.B5, bass: N.G3, hat: true },
      { lead: N.A5, bass: N.A2, chord: A_MIN, snare: true },
      { lead: N.E5, bass: N.E3, hat: true },
      { lead: N.F5, bass: N.F2, chord: F_MAJ, kick: true },
      { lead: N.A5, bass: N.C3, hat: true },
      { lead: N.G5, bass: N.G2, chord: G_MAJ, snare: true },
      { lead: N.D5, bass: N.D3, hat: true },
      { lead: N.E5, bass: N.C3, chord: C_MAJ, kick: true },
      { lead: N.G5, bass: N.E3, hat: true },
      { lead: N.C6, bass: N.A2, chord: A_MIN, snare: true },
      { lead: N.B5, bass: N.E3, hat: true },
      { lead: N.A5, bass: N.D2, chord: D_MIN, kick: true },
      { lead: N.G5, bass: N.G2, hat: true },
      { lead: N.E5, bass: N.C3, chord: C_MAJ, snare: true },
      { lead: 0, bass: N.G2, hat: true },
    ],
  },
  ocean: {
    stepMs: 155,
    leadWave: 'triangle',
    leadGain: 0.048,
    steps: [
      { lead: N.G5, bass: N.C3, chord: C_MAJ, kick: true },
      { lead: N.E5, bass: N.G3, hat: true },
      { lead: N.C5, bass: N.C3, chord: C_MAJ, snare: true },
      { lead: N.D5, bass: N.E3, hat: true },
      { lead: N.E5, bass: N.F2, chord: F_MAJ, kick: true },
      { lead: N.G5, bass: N.C3, hat: true },
      { lead: N.A5, bass: N.F2, chord: F_MAJ, snare: true },
      { lead: N.G5, bass: N.C3, hat: true },
      { lead: N.F5, bass: N.D2, chord: D_MIN, kick: true },
      { lead: N.E5, bass: N.A2, hat: true },
      { lead: N.D5, bass: N.G2, chord: G_MAJ, snare: true },
      { lead: N.C5, bass: N.D3, hat: true },
      { lead: N.D5, bass: N.G2, chord: G_MAJ, kick: true },
      { lead: N.E5, bass: N.B2, hat: true },
      { lead: N.G5, bass: N.C3, chord: C_MAJ, snare: true },
      { lead: N.E5, bass: N.G2, hat: true },
    ],
  },
  volcano: {
    stepMs: 135,
    leadWave: 'sawtooth',
    leadGain: 0.025,
    steps: [
      { lead: N.C5, bass: N.C2, chord: C_MIN, kick: true, hat: true },
      { lead: N.Eb5, bass: N.C3, hat: true },
      { lead: N.G5, bass: N.C2, chord: C_MIN, snare: true },
      { lead: N.F5, bass: N.G2, hat: true },
      { lead: N.Eb5, bass: N.Ab2, chord: Ab_MAJ, kick: true },
      { lead: N.D5, bass: N.Ab2, hat: true },
      { lead: N.C5, bass: N.Bb2, chord: Bb_MAJ, snare: true },
      { lead: N.D5, bass: N.Bb2, hat: true },
      { lead: N.Eb5, bass: N.C2, chord: C_MIN, kick: true },
      { lead: N.G5, bass: N.C3, hat: true },
      { lead: N.Bb5, bass: N.G2, chord: G_MAJ, snare: true },
      { lead: N.G5, bass: N.G2, hat: true },
      { lead: N.Ab5, bass: N.Ab2, chord: Ab_MAJ, kick: true },
      { lead: N.G5, bass: N.Bb2, chord: Bb_MAJ, hat: true },
      { lead: N.F5, bass: N.G2, chord: G_MAJ, snare: true },
      { lead: N.D5, bass: N.G2, hat: true },
    ],
  },
  citadel: {
    stepMs: 130,
    leadWave: 'square',
    leadGain: 0.028,
    steps: [
      { lead: N.A4, bass: N.A2, chord: A_MIN, kick: true },
      { lead: N.A4, bass: N.A2, hat: true },
      { lead: N.C5, bass: N.A2, chord: A_MIN, snare: true },
      { lead: N.E5, bass: N.E3, hat: true },
      { lead: N.F5, bass: N.F2, chord: F_MAJ, kick: true },
      { lead: N.E5, bass: N.F2, hat: true },
      { lead: N.D5, bass: N.D2, chord: D_MIN, snare: true },
      { lead: N.C5, bass: N.D2, hat: true },
      { lead: N.B4, bass: N.E2, chord: E_MIN, kick: true },
      { lead: N.E5, bass: N.E2, hat: true },
      { lead: N.G5, bass: N.G2, chord: G_MAJ, snare: true },
      { lead: N.F5, bass: N.G2, hat: true },
      { lead: N.E5, bass: N.A2, chord: A_MIN, kick: true },
      { lead: N.A5, bass: N.E3, hat: true },
      { lead: N.G5, bass: N.G2, chord: G_MAJ, snare: true },
      { lead: N.E5, bass: N.E2, hat: true },
    ],
  },
  raid: {
    stepMs: 122,
    leadWave: 'square',
    leadGain: 0.03,
    steps: [
      { lead: N.E5, bass: N.E2, chord: E_MIN, kick: true },
      { lead: N.G5, bass: N.E2, hat: true },
      { lead: N.B5, bass: N.E3, chord: E_MIN, snare: true },
      { lead: N.A5, bass: N.D3, hat: true },
      { lead: N.G5, bass: N.C2, chord: C_MAJ, kick: true },
      { lead: N.A5, bass: N.C3, hat: true },
      { lead: N.B5, bass: N.D2, chord: D_MIN, snare: true },
      { lead: N.G5, bass: N.D3, hat: true },
      { lead: N.E5, bass: N.A2, chord: A_MIN, kick: true },
      { lead: N.F5, bass: N.A2, hat: true },
      { lead: N.G5, bass: N.G2, chord: G_MAJ, snare: true },
      { lead: N.B5, bass: N.G2, hat: true },
      { lead: N.C6, bass: N.C3, chord: C_MAJ, kick: true },
      { lead: N.B5, bass: N.B2, hat: true },
      { lead: N.A5, bass: N.D3, chord: D_MIN, snare: true },
      { lead: N.G5, bass: N.B2, hat: true },
    ],
  },
  sky: {
    stepMs: 160,
    leadWave: 'triangle',
    leadGain: 0.048,
    steps: [
      { lead: N.E5, bass: N.C3, chord: C_MAJ, kick: true },
      { lead: N.G5, bass: N.E3, hat: true },
      { lead: N.B5, bass: N.G3, chord: G_MAJ, snare: true },
      { lead: N.C6, bass: N.C3, hat: true },
      { lead: N.A5, bass: N.F2, chord: F_MAJ, kick: true },
      { lead: N.G5, bass: N.C3, hat: true },
      { lead: N.E5, bass: N.G2, chord: G_MAJ, snare: true },
      { lead: N.D5, bass: N.D3, hat: true },
      { lead: N.E5, bass: N.A2, chord: A_MIN, kick: true },
      { lead: N.G5, bass: N.E3, hat: true },
      { lead: N.A5, bass: N.F2, chord: F_MAJ, snare: true },
      { lead: N.G5, bass: N.C3, hat: true },
      { lead: N.F5, bass: N.D2, chord: D_MIN, kick: true },
      { lead: N.E5, bass: N.G2, hat: true },
      { lead: N.D5, bass: N.G2, chord: G_MAJ, snare: true },
      { lead: N.C5, bass: N.C3, hat: true },
    ],
  },
  abyss: {
    stepMs: 126,
    leadWave: 'sawtooth',
    leadGain: 0.028,
    steps: [
      { lead: N.C5, bass: N.C2, chord: C_MIN, kick: true, hat: true },
      { lead: N.G5, bass: N.C3, hat: true },
      { lead: N.Eb5, bass: N.C2, chord: C_MIN, snare: true },
      { lead: N.D5, bass: N.G2, hat: true },
      { lead: N.C5, bass: N.Ab2, chord: Ab_MAJ, kick: true },
      { lead: N.Eb5, bass: N.Ab2, hat: true },
      { lead: N.G5, bass: N.Bb2, chord: Bb_MAJ, snare: true },
      { lead: N.Bb5, bass: N.Bb2, hat: true },
      { lead: N.Ab5, bass: N.Ab2, chord: Ab_MAJ, kick: true },
      { lead: N.G5, bass: N.G2, hat: true },
      { lead: N.Eb5, bass: N.C2, chord: C_MIN, snare: true },
      { lead: N.D5, bass: N.G2, hat: true },
      { lead: N.C5, bass: N.C2, chord: C_MIN, kick: true },
      { lead: N.Eb5, bass: N.G2, hat: true },
      { lead: N.D5, bass: N.G2, chord: G_MAJ, snare: true },
      { lead: N.B4, bass: N.G2, hat: true },
    ],
  },
};

export type SfxKind =
  | 'click'
  | 'hit'
  | 'crit'
  | 'skill'
  | 'heal'
  | 'buff'
  | 'debuff'
  | 'coin'
  | 'gacha_roll'
  | 'gacha_win'
  | 'level_up'
  | 'card_pick'
  | 'victory'
  | 'defeat'
  | 'emote'
  | 'wheel_tick'
  | 'quest_claim';

class PixelAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private currentTheme: MusicTheme | null = null;
  private loopTimer: number | null = null;
  private stepIdx = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer && this.ctx) {
      const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.25, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean) {
    this.muted = val;
    if (val) {
      this.stopMusicLoop();
    } else if (this.currentTheme) {
      const t = this.currentTheme;
      this.currentTheme = null;
      this.playTheme(t);
    }
  }

  public stopMusic() {
    this.currentTheme = null;
    this.stopMusicLoop();
  }

  private stopMusicLoop() {
    if (this.loopTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
  }

  private triggerKick(ctx: AudioContext, time: number) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, time);
    osc.frequency.exponentialRampToValueAtTime(38, time + 0.09);
    gain.gain.setValueAtTime(0.09, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.11);
  }

  private triggerNoiseDrum(ctx: AudioContext, time: number, isSnare: boolean) {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = isSnare ? 'bandpass' : 'highpass';
    filter.frequency.setValueAtTime(isSnare ? 1800 : 6200, time);

    const gain = ctx.createGain();
    const dur = isSnare ? 0.09 : 0.035;
    gain.gain.setValueAtTime(isSnare ? 0.045 : 0.022, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(time);
    src.stop(time + dur + 0.01);
  }

  public playTheme(theme: MusicTheme) {
    if (this.currentTheme === theme && this.loopTimer !== null) return;
    this.currentTheme = theme;
    this.stepIdx = 0;
    this.stopMusicLoop();
    if (this.muted || typeof window === 'undefined') return;

    const tick = () => {
      if (this.muted || this.currentTheme !== theme) return;
      const track = TRACKS[theme];
      const step = track.steps[this.stepIdx % track.steps.length];
      const arpTick = this.stepIdx;
      this.stepIdx++;

      const ctx = this.ctx;
      if (ctx && ctx.state === 'running') {
        const now = ctx.currentTime;
        const durSec = track.stepMs / 1000;

        // 1. Lead melody voice
        if (step.lead > 0) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = track.leadWave;
          osc.frequency.setValueAtTime(step.lead, now);
          gain.gain.setValueAtTime(0.002, now);
          gain.gain.linearRampToValueAtTime(track.leadGain, now + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.001, now + durSec * 0.92);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + durSec);
        }

        // 2. Sparkling chiptune arpeggio chord voice
        if (step.chord && step.chord.length > 0) {
          const subDur = durSec / 2;
          for (let k = 0; k < 2; k++) {
            const freq = step.chord[(arpTick + k) % step.chord.length];
            const arpOsc = ctx.createOscillator();
            const arpGain = ctx.createGain();
            arpOsc.type = 'triangle';
            arpOsc.frequency.setValueAtTime(freq, now + k * subDur);
            arpGain.gain.setValueAtTime(0.016, now + k * subDur);
            arpGain.gain.exponentialRampToValueAtTime(0.001, now + (k + 1) * subDur * 0.9);
            arpOsc.connect(arpGain);
            arpGain.connect(ctx.destination);
            arpOsc.start(now + k * subDur);
            arpOsc.stop(now + (k + 1) * subDur);
          }
        }

        // 3. Warm bassline voice
        if (step.bass > 0) {
          const bOsc = ctx.createOscillator();
          const bGain = ctx.createGain();
          bOsc.type = 'triangle';
          bOsc.frequency.setValueAtTime(step.bass, now);
          bGain.gain.setValueAtTime(0.044, now);
          bGain.gain.exponentialRampToValueAtTime(0.001, now + durSec * 0.88);
          bOsc.connect(bGain);
          bGain.connect(ctx.destination);
          bOsc.start(now);
          bOsc.stop(now + durSec);
        }

        // 4. 8-bit Percussion kit
        if (step.kick) this.triggerKick(ctx, now);
        if (step.snare) this.triggerNoiseDrum(ctx, now, true);
        if (step.hat) this.triggerNoiseDrum(ctx, now, false);
      }

      this.loopTimer = window.setTimeout(tick, track.stepMs);
    };

    this.loopTimer = window.setTimeout(tick, 90);
  }

  public playSfx(kind: SfxKind) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const tone = (
      freqStart: number,
      freqEnd: number,
      dur: number,
      type: OscillatorType = 'square',
      vol = 0.08,
      delay = 0
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now + delay);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + delay + dur);
      }
      gain.gain.setValueAtTime(vol, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur);
    };

    const jitter = 0.94 + Math.random() * 0.12;

    switch (kind) {
      case 'click':
        tone(640 * jitter, 820 * jitter, 0.05, 'triangle', 0.055);
        break;
      case 'hit':
        tone(220 * jitter, 90, 0.075, 'sawtooth', 0.055);
        break;
      case 'crit':
        tone(420 * jitter, 140, 0.12, 'sawtooth', 0.085);
        tone(880, 1280, 0.08, 'square', 0.055, 0.02);
        break;
      case 'skill':
        tone(340, 680, 0.12, 'square', 0.075);
        tone(520, 1040, 0.16, 'triangle', 0.085, 0.06);
        break;
      case 'heal':
        tone(523, 659, 0.12, 'sine', 0.08);
        tone(659, 880, 0.16, 'sine', 0.08, 0.08);
        break;
      case 'buff':
        tone(440, 660, 0.1, 'triangle', 0.07);
        tone(660, 880, 0.14, 'triangle', 0.07, 0.07);
        break;
      case 'debuff':
        tone(360, 180, 0.16, 'sawtooth', 0.065);
        break;
      case 'coin':
        tone(987, 1318, 0.075, 'square', 0.05);
        tone(1318, 1567, 0.1, 'square', 0.05, 0.05);
        break;
      case 'gacha_roll':
        tone(330, 440, 0.07, 'square', 0.055, 0);
        tone(440, 587, 0.07, 'square', 0.055, 0.07);
        tone(587, 784, 0.09, 'square', 0.065, 0.14);
        break;
      case 'gacha_win':
        tone(523, 523, 0.09, 'square', 0.065, 0);
        tone(659, 659, 0.09, 'square', 0.065, 0.09);
        tone(784, 784, 0.09, 'square', 0.065, 0.18);
        tone(1046, 1046, 0.25, 'square', 0.085, 0.27);
        break;
      case 'level_up':
        tone(440, 554, 0.08, 'triangle', 0.08, 0);
        tone(554, 659, 0.08, 'triangle', 0.08, 0.08);
        tone(659, 880, 0.18, 'triangle', 0.09, 0.16);
        break;
      case 'card_pick':
        tone(587, 880, 0.12, 'triangle', 0.08);
        break;
      case 'victory':
        tone(523, 523, 0.1, 'square', 0.075, 0);
        tone(659, 659, 0.1, 'square', 0.075, 0.1);
        tone(784, 784, 0.1, 'square', 0.075, 0.2);
        tone(1046, 1046, 0.35, 'square', 0.085, 0.3);
        break;
      case 'defeat':
        tone(392, 349, 0.15, 'sawtooth', 0.065, 0);
        tone(349, 293, 0.18, 'sawtooth', 0.065, 0.16);
        tone(293, 196, 0.3, 'sawtooth', 0.075, 0.34);
        break;
      case 'emote':
        tone(740, 1120, 0.08, 'sine', 0.07);
        break;
      case 'wheel_tick':
        tone(880, 620, 0.03, 'triangle', 0.045);
        break;
      case 'quest_claim':
        tone(659, 880, 0.09, 'triangle', 0.07, 0);
        tone(880, 1174, 0.15, 'triangle', 0.08, 0.08);
        break;
    }
  }
}

export const audioEngine = new PixelAudioEngine();
