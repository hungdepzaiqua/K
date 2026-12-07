export type PokeSfx =
  | 'click'
  | 'step'
  | 'hit'
  | 'super_hit'
  | 'heal'
  | 'revive'
  | 'ball_throw'
  | 'ball_wobble'
  | 'catch_win'
  | 'catch_fail'
  | 'gacha'
  | 'victory'
  | 'defeat'
  | 'coin'
  | 'alert_rare'
  | 'treasure'
  | 'emote'
  | 'level_up'
  | 'fx_electric'
  | 'fx_fire'
  | 'fx_water'
  | 'fx_psychic'
  | 'fx_dragon';

export type BgmMood = 'off' | 'title' | 'explore' | 'battle' | 'nurse';

const BGM_SCORES: Record<Exclude<BgmMood, 'off'>, { tempoMs: number; wave: OscillatorType; notes: number[] }> = {
  title: {
    tempoMs: 280,
    wave: 'triangle',
    notes: [523, 659, 784, 659, 880, 784, 659, 587, 523, 587, 659, 784, 659, 587, 523, 0],
  },
  explore: {
    tempoMs: 260,
    wave: 'triangle',
    notes: [392, 440, 494, 587, 659, 587, 494, 440, 392, 494, 587, 659, 784, 659, 587, 494],
  },
  battle: {
    tempoMs: 175,
    wave: 'square',
    notes: [330, 392, 440, 330, 494, 440, 392, 330, 523, 494, 440, 392, 440, 494, 587, 494],
  },
  nurse: {
    tempoMs: 320,
    wave: 'sine',
    notes: [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1046, 880, 784, 659, 0],
  },
};

class PokeAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmMood: BgmMood = 'off';
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    const ctx = this.ensureCtx();
    if (ctx && this.bgmMood !== 'off' && !this.muted && this.bgmTimer === null) {
      this.startBgmLoop();
    }
  }

  public isMuted() {
    return this.muted;
  }

  public setMuted(val: boolean) {
    this.muted = val;
    if (val) {
      this.stopBgmLoop();
    } else if (this.bgmMood !== 'off') {
      this.startBgmLoop();
    }
  }

  public setBgmMood(mood: BgmMood) {
    if (this.bgmMood === mood) return;
    this.bgmMood = mood;
    this.bgmStep = 0;
    this.stopBgmLoop();
    if (mood !== 'off' && !this.muted && typeof window !== 'undefined') {
      this.startBgmLoop();
    }
  }

  private stopBgmLoop() {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private startBgmLoop() {
    if (typeof window === 'undefined' || this.bgmMood === 'off') return;
    this.stopBgmLoop();
    const score = BGM_SCORES[this.bgmMood];
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || this.bgmMood === 'off') return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;
      const freq = score.notes[this.bgmStep % score.notes.length];
      this.bgmStep += 1;
      if (!freq) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = score.wave;
      osc.frequency.setValueAtTime(freq, now);
      const dur = (score.tempoMs / 1000) * 0.85;
      gain.gain.setValueAtTime(0.018, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur);

      // Gentle bass pulse every 4 beats
      if (this.bgmStep % 4 === 1) {
        const bass = ctx.createOscillator();
        const bGain = ctx.createGain();
        bass.type = 'triangle';
        bass.frequency.setValueAtTime(freq / 2, now);
        bGain.gain.setValueAtTime(0.016, now);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 1.6);
        bass.connect(bGain);
        bGain.connect(ctx.destination);
        bass.start(now);
        bass.stop(now + dur * 1.6);
      }
    }, score.tempoMs);
  }

  public play(kind: PokeSfx) {
    if (this.muted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const tone = (
      f1: number,
      f2: number,
      dur: number,
      wave: OscillatorType = 'square',
      vol = 0.06,
      delay = 0
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(f1, now + delay);
      if (f1 !== f2) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, f2), now + delay + dur);
      }
      gain.gain.setValueAtTime(vol, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur);
    };

    const j = 0.94 + Math.random() * 0.12;
    switch (kind) {
      case 'click':
        tone(660 * j, 880 * j, 0.045, 'triangle', 0.05);
        break;
      case 'step':
        tone(180 * j, 120, 0.03, 'triangle', 0.02);
        break;
      case 'hit':
        tone(240 * j, 95, 0.09, 'sawtooth', 0.065);
        break;
      case 'super_hit':
        tone(420, 140, 0.14, 'sawtooth', 0.085);
        tone(880, 1240, 0.1, 'square', 0.06, 0.03);
        break;
      case 'fx_electric':
        tone(1040, 420, 0.07, 'square', 0.055, 0);
        tone(1320, 620, 0.08, 'sawtooth', 0.05, 0.05);
        break;
      case 'fx_fire':
        tone(210, 520, 0.12, 'sawtooth', 0.065, 0);
        tone(340, 140, 0.12, 'triangle', 0.05, 0.06);
        break;
      case 'fx_water':
        tone(380, 740, 0.1, 'sine', 0.06, 0);
        tone(640, 320, 0.12, 'triangle', 0.05, 0.07);
        break;
      case 'fx_psychic':
        tone(760, 1180, 0.12, 'sine', 0.055, 0);
        tone(980, 660, 0.14, 'triangle', 0.05, 0.08);
        break;
      case 'fx_dragon':
        tone(190, 480, 0.16, 'sawtooth', 0.07, 0);
        tone(620, 930, 0.15, 'square', 0.055, 0.08);
        break;
      case 'heal':
        tone(987, 987, 0.09, 'sine', 0.08, 0.0);
        tone(987, 987, 0.09, 'sine', 0.08, 0.12);
        tone(987, 987, 0.09, 'sine', 0.08, 0.24);
        tone(784, 784, 0.11, 'sine', 0.08, 0.36);
        tone(1318, 1318, 0.24, 'sine', 0.09, 0.5);
        break;
      case 'revive':
        tone(440, 659, 0.12, 'triangle', 0.08, 0);
        tone(659, 987, 0.18, 'triangle', 0.08, 0.11);
        break;
      case 'ball_throw':
        tone(340, 720, 0.14, 'triangle', 0.06);
        break;
      case 'ball_wobble':
        tone(290, 360, 0.08, 'square', 0.04);
        break;
      case 'catch_win':
        tone(523, 523, 0.08, 'square', 0.06, 0);
        tone(659, 659, 0.08, 'square', 0.06, 0.09);
        tone(784, 784, 0.08, 'square', 0.06, 0.18);
        tone(1046, 1046, 0.28, 'square', 0.08, 0.27);
        break;
      case 'catch_fail':
        tone(320, 190, 0.16, 'sawtooth', 0.06);
        break;
      case 'gacha':
        tone(392, 523, 0.08, 'square', 0.06, 0);
        tone(523, 659, 0.08, 'square', 0.06, 0.08);
        tone(659, 1046, 0.22, 'square', 0.07, 0.16);
        break;
      case 'victory':
        tone(523, 523, 0.1, 'square', 0.065, 0);
        tone(659, 659, 0.1, 'square', 0.065, 0.1);
        tone(784, 784, 0.1, 'square', 0.065, 0.2);
        tone(1046, 1046, 0.3, 'square', 0.075, 0.3);
        break;
      case 'defeat':
        tone(330, 260, 0.16, 'sawtooth', 0.06, 0);
        tone(260, 175, 0.28, 'sawtooth', 0.06, 0.17);
        break;
      case 'coin':
        tone(987, 1318, 0.07, 'square', 0.05, 0);
        tone(1318, 1567, 0.11, 'square', 0.05, 0.06);
        break;
      case 'alert_rare':
        tone(784, 784, 0.08, 'triangle', 0.07, 0);
        tone(1046, 1046, 0.09, 'triangle', 0.07, 0.1);
        tone(1318, 1567, 0.2, 'triangle', 0.08, 0.21);
        break;
      case 'treasure':
        tone(659, 880, 0.08, 'square', 0.06, 0);
        tone(880, 1174, 0.08, 'square', 0.06, 0.08);
        tone(1174, 1567, 0.22, 'triangle', 0.07, 0.16);
        break;
      case 'emote':
        tone(620, 860, 0.07, 'sine', 0.05);
        break;
      case 'level_up':
        tone(523, 659, 0.08, 'triangle', 0.065, 0);
        tone(784, 1046, 0.18, 'triangle', 0.07, 0.09);
        break;
    }
  }
}

export const pokeAudio = new PokeAudioEngine();
