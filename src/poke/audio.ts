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
  | 'coin';

class PokeAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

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
    this.ensureCtx();
  }

  public isMuted() {
    return this.muted;
  }

  public setMuted(val: boolean) {
    this.muted = val;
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
      case 'heal':
        // Classic Pokemon Center 5-note healing jingle!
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
    }
  }
}

export const pokeAudio = new PokeAudioEngine();
