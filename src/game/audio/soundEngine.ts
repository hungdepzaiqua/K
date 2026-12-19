export type SfxId =
  | 'till_soil'
  | 'water_crops'
  | 'harvest_pop'
  | 'cooking_sizzle'
  | 'serve_bell'
  | 'wash_dishes'
  | 'chicken_cluck'
  | 'cow_moo'
  | 'footstep'
  | 'ui_click'
  | 'coin_pickup'
  | 'quest_chime';

const SFX_FILES: Record<SfxId, string> = {
  till_soil: '/assets/aistudio/till_soil_3534f87a.wav',
  water_crops: '/assets/aistudio/water_crops_a9cf6ef7.wav',
  harvest_pop: '/assets/aistudio/harvest_pop_58f965ce.wav',
  cooking_sizzle: '/assets/aistudio/cooking_sizzle_11756e54.wav',
  serve_bell: '/assets/aistudio/serve_bell_111c5be2.wav',
  wash_dishes: '/assets/aistudio/wash_dishes_1e98608d.wav',
  chicken_cluck: '/assets/aistudio/chicken_cluck_d3eec7f3.wav',
  cow_moo: '/assets/aistudio/cow_moo_a06201b2.wav',
  footstep: '/assets/audio/footstep.wav',
  ui_click: '/assets/audio/ui_click.wav',
  coin_pickup: '/assets/audio/coin_pickup.wav',
  quest_chime: '/assets/audio/quest_chime.wav',
};

class TycoonAudioEngine {
  private ctx: AudioContext | null = null;
  private buffers = new Map<SfxId, AudioBuffer>();
  private loadingBuffers = false;
  private bgmAudio: HTMLAudioElement | null = null;
  private bgmGain = 0.36;
  private masterGain = 0.78;
  private muted = false;
  private rainOscGain: GainNode | null = null;
  private rainActive = false;

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.loadingBuffers) {
      this.loadingBuffers = true;
      void this.preloadSfxBuffers();
    }
  }

  private async preloadSfxBuffers(): Promise<void> {
    if (!this.ctx) return;
    const entries = Object.entries(SFX_FILES) as Array<[SfxId, string]>;
    await Promise.all(
      entries.map(async ([id, url]) => {
        if (!this.ctx) return;
        try {
          const res = await fetch(url);
          if (!res.ok) return;
          const arr = await res.arrayBuffer();
          const decoded = await this.ctx.decodeAudioData(arr);
          this.buffers.set(id, decoded);
        } catch {
          // Graceful fallback if audio decode fails in restricted environments
        }
      })
    );
  }

  startBgm(): void {
    if (typeof window === 'undefined') return;
    if (!this.bgmAudio) {
      const audio = new Audio('/assets/audio/bgm_village.mp3');
      audio.loop = true;
      audio.preload = 'auto';
      this.bgmAudio = audio;
    }
    this.syncBgmVolume();
    if (this.bgmAudio.paused && !this.muted) {
      void this.bgmAudio.play().catch(() => {
        // Browser autoplay guard until next user interaction
      });
    }
  }

  stopBgm(): void {
    if (this.bgmAudio && !this.bgmAudio.paused) {
      this.bgmAudio.pause();
    }
    this.setRainAmbience(false);
  }

  duckBgm(ducked: boolean): void {
    this.bgmGain = ducked ? 0.18 : 0.36;
    this.syncBgmVolume();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncBgmVolume();
    if (this.muted) {
      this.bgmAudio?.pause();
      this.setRainAmbience(false);
    } else if (this.bgmAudio) {
      void this.bgmAudio.play().catch(() => {});
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setVolume(vol: number): void {
    this.masterGain = Math.max(0, Math.min(1, vol));
    this.syncBgmVolume();
  }

  getVolume(): number {
    return this.masterGain;
  }

  private syncBgmVolume(): void {
    if (!this.bgmAudio) return;
    this.bgmAudio.volume = this.muted ? 0 : Math.max(0, Math.min(1, this.masterGain * this.bgmGain));
  }

  setRainAmbience(active: boolean): void {
    if (this.rainActive === active) return;
    this.rainActive = active;
    if (!this.ctx) return;

    if (!active || this.muted) {
      if (this.rainOscGain) {
        this.rainOscGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
      }
      return;
    }

    if (!this.rainOscGain) {
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuf = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let b0 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.94 * b0 + white * 0.06;
        data[i] = b0 * 1.4;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1100;
      filter.Q.value = 0.6;

      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start();
      this.rainOscGain = gain;
    }

    this.rainOscGain.gain.setTargetAtTime(0.07 * this.masterGain, this.ctx.currentTime, 0.35);
  }

  playSfx(id: SfxId, pitchJitter = 0, gainScale = 1): void {
    if (this.muted) return;
    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;

    const buf = this.buffers.get(id);
    if (buf) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const rateOffset = pitchJitter > 0 ? (Math.random() * 2 - 1) * pitchJitter : 0;
      src.playbackRate.value = Math.max(0.75, 1 + rateOffset);

      const gain = ctx.createGain();
      gain.gain.value = Math.max(0, Math.min(1, this.masterGain * gainScale));
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      return;
    }

    // Instant synth fallback while WAV buffers decode
    if (id === 'ui_click') this.playSynthTone(760, 620, 0.05, 'sine', 0.2);
    else if (id === 'coin_pickup') this.playSynthTone(988, 1318, 0.14, 'sine', 0.22);
    else if (id === 'serve_bell') this.playSynthTone(1046, 1568, 0.2, 'triangle', 0.2);
    else if (id === 'harvest_pop') this.playSynthTone(420, 740, 0.1, 'sine', 0.2);
  }

  private playSynthTone(
    f0: number,
    f1: number,
    dur: number,
    type: OscillatorType,
    vol: number
  ): void {
    const ctx = this.ctx;
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), now + dur);
    gain.gain.setValueAtTime(vol * this.masterGain, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }
}

export const soundEngine = new TycoonAudioEngine();
