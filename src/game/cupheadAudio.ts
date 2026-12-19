import type { WeaponId } from './cupheadData';

class CupheadAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicTheme: 'default' | 'mermaid' = 'default';
  private musicPhase: 1 | 2 | 3 = 1;
  private unlocked = false;

  constructor() {
    if (typeof window !== 'undefined') {
      const unlock = () => {
        this.unlocked = true;
        if (!this.muted && this.musicTimer !== null) {
          this.ensureCtx();
        }
      };
      window.addEventListener('pointerdown', unlock, { passive: true, once: true });
      window.addEventListener('keydown', unlock, { passive: true, once: true });
    }
  }

  private ensureCtx(): AudioContext | null {
    if (this.muted || !this.unlocked || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopMusic();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playShoot(weapon: WeaponId) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const jitter = 0.94 + Math.random() * 0.12;
    if (weapon === 'peashooter') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.06);
      gain.gain.setValueAtTime(0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    } else if (weapon === 'spread') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(125, now + 0.075);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    } else if (weapon === 'chaser') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(920 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(460, now + 0.055);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    } else {
      osc.type = 'square';
      osc.frequency.setValueAtTime(510 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(250, now + 0.075);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playJump() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.11);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playDash() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.14);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playParry() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [880, 1318.5, 1760].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.032);
      gain.gain.setValueAtTime(0.11, now + idx * 0.032);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.032 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.032);
      osc.stop(now + idx * 0.032 + 0.19);
    });
  }

  public playExSuper(bigBeam = false) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = bigBeam ? [220, 440, 660, 880] : [293.66, 440, 587.33];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now + idx * 0.02);
      osc.frequency.exponentialRampToValueAtTime(f * 1.25, now + (bigBeam ? 0.36 : 0.18));
      gain.gain.setValueAtTime(0.08, now + idx * 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (bigBeam ? 0.38 : 0.2));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.02);
      osc.stop(now + (bigBeam ? 0.4 : 0.22));
    });
  }

  public playHitEnemy() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(160 + Math.random() * 40, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.04);
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playHurt() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.linearRampToValueAtTime(92, now + 0.24);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  public playWallop() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [261.63, 329.63, 392.0, 523.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.075, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.28);
    });
  }

  public playKnockout() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392.0, 523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.11, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.44);
    });
  }

  public playPetrify() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [330, 233.08, 164.81].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + idx * 0.045 + 0.18);
      gain.gain.setValueAtTime(0.085, now + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.21);
    });
  }

  public playBreakFree() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.03);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.35, now + idx * 0.03 + 0.11);
      gain.gain.setValueAtTime(0.08, now + idx * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.03 + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.03);
      osc.stop(now + idx * 0.03 + 0.13);
    });
  }

  public setMusicPhase(phase: 1 | 2 | 3) {
    this.musicPhase = phase;
  }

  public startMusic(theme: 'default' | 'mermaid' = 'default', phase: 1 | 2 | 3 = 1) {
    this.musicTheme = theme;
    this.musicPhase = phase;
    if (this.muted || this.musicTimer !== null || typeof window === 'undefined') return;
    this.ensureCtx();

    // "High Seas Hi-Jinx!" inspired ~170 BPM C-Major nautical big-band swing (eighth notes ~176ms)
    const intervalMs = theme === 'mermaid' ? 176 : 200;
    const defaultBass = [130.81, 164.81, 196.0, 220.0, 196.0, 164.81, 146.83, 174.61];
    // C major nautical walking bass & gorgon minor chromatic shift
    const mermaidBassMajor = [
      130.81, 164.81, 196.0, 220.0, 196.0, 164.81, 146.83, 196.0,
      174.61, 220.0, 261.63, 246.94, 196.0, 164.81, 146.83, 196.0,
    ];
    const mermaidBrassLead = [
      523.25, 0, 659.25, 783.99, 739.99, 783.99, 880.0, 0,
      783.99, 659.25, 587.33, 0, 659.25, 587.33, 523.25, 392.0,
    ];
    const mermaidGorgonLead = [
      523.25, 0, 622.25, 739.99, 783.99, 0, 622.25, 587.33,
      523.25, 493.88, 466.16, 0, 523.25, 622.25, 739.99, 783.99,
    ];

    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const step = this.musicStep++;

      if (this.musicTheme === 'mermaid') {
        const bassFreq = mermaidBassMajor[step % mermaidBassMajor.length];
        const bOsc = ctx.createOscillator();
        const bGain = ctx.createGain();
        bOsc.type = 'triangle';
        bOsc.frequency.setValueAtTime(bassFreq, now);
        bGain.gain.setValueAtTime(0.044, now);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        bOsc.connect(bGain);
        bGain.connect(ctx.destination);
        bOsc.start(now);
        bOsc.stop(now + 0.16);

        const leadArr = this.musicPhase >= 2 ? mermaidGorgonLead : mermaidBrassLead;
        const leadFreq = leadArr[step % leadArr.length];
        if (leadFreq > 0) {
          const horn = ctx.createOscillator();
          const hGain = ctx.createGain();
          horn.type = this.musicPhase === 3 ? 'sawtooth' : 'square';
          horn.frequency.setValueAtTime(leadFreq, now);
          hGain.gain.setValueAtTime(0.015, now);
          hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          horn.connect(hGain);
          hGain.connect(ctx.destination);
          horn.start(now);
          horn.stop(now + 0.13);
        }
        return;
      }

      const freq = defaultBass[step % defaultBass.length];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.042, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);

      // Swing trumpet/ragtime offbeat stab every 4 steps
      if (step % 4 === 2) {
        const horn = ctx.createOscillator();
        const hGain = ctx.createGain();
        horn.type = 'square';
        horn.frequency.setValueAtTime(freq * 3, now);
        hGain.gain.setValueAtTime(0.014, now);
        hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        horn.connect(hGain);
        hGain.connect(ctx.destination);
        horn.start(now);
        horn.stop(now + 0.1);
      }
    }, intervalMs);
  }

  public stopMusic() {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend().catch(() => undefined);
    }
  }
}

export const cupheadAudio = new CupheadAudioEngine();
