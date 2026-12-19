import type { WorldEventType } from './wordWorldTypes';

class WordAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private vinylSource: AudioBufferSourceNode | null = null;
  private vinylGain: GainNode | null = null;

  private muted = false;
  private volume = 0.65;
  private bgmRunning = false;
  private stepTimer: number | null = null;
  private barStep = 0;
  private unlocked = false;

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.bgmGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.bgmGain.gain.value = 0.42;
      this.sfxGain.gain.value = 0.72;

      this.bgmGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.buildReverb();
      this.buildNoiseBuffer();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.unlocked = true;
  }

  private buildReverb(): void {
    if (!this.ctx || !this.bgmGain) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 1.9);
    const impulse = this.ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const decay = Math.pow(1 - i / length, 2.4);
        data[i] = (Math.random() * 2 - 1) * decay;
      }
    }
    const convolver = this.ctx.createConvolver();
    convolver.buffer = impulse;
    const wet = this.ctx.createGain();
    wet.gain.value = 0.28;
    convolver.connect(wet);
    wet.connect(this.bgmGain);
    this.reverbSend = this.ctx.createGain();
    this.reverbSend.gain.value = 0.65;
    this.reverbSend.connect(convolver);
  }

  private buildNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const crackle = Math.random() > 0.996 ? (Math.random() * 2 - 1) * 0.45 : 0;
      const hiss = (Math.random() * 2 - 1) * 0.04;
      data[i] = hiss + crackle;
    }
    this.noiseBuffer = buf;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncGain();
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    this.syncGain();
  }

  private syncGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const target = this.muted ? 0 : this.volume;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
  }

  startBgm(): void {
    if (!this.unlocked || !this.ctx || !this.bgmGain || this.bgmRunning) return;
    this.bgmRunning = true;

    // Gentle low-pass vinyl warmth layer
    if (this.noiseBuffer && !this.vinylSource) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const lpf = this.ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.value = 1150;
      const g = this.ctx.createGain();
      g.gain.value = 0.16;
      src.connect(lpf);
      lpf.connect(g);
      g.connect(this.bgmGain);
      src.start();
      this.vinylSource = src;
      this.vinylGain = g;
    }

    // Slow 70 BPM dreamcore progression (~428ms per 8th-note beat)
    const chords: number[][] = [
      [261.63, 311.13, 392.0, 466.16], // Cm7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 233.08, 293.66, 349.23], // Gm7 (dreamy ambiguous resolve)
    ];
    const bassNotes = [130.81, 110.0, 87.31, 98.0];
    const arpNotes = [523.25, 466.16, 392.0, 349.23, 523.25, 587.33, 466.16, 392.0];

    const stepMs = 428;
    const tick = () => {
      if (!this.bgmRunning || !this.ctx || !this.bgmGain) return;
      if (this.ctx.state !== 'running') return;

      const stepInBar = this.barStep % 8;
      const barIdx = Math.floor(this.barStep / 8) % chords.length;
      const now = this.ctx.currentTime;

      // Chord pad + Rhodes electric piano at beat 0 & soft echo at beat 4
      if (stepInBar === 0) {
        const chord = chords[barIdx];
        chord.forEach((freq, idx) => {
          this.playRhodesVoice(freq, now + idx * 0.032, 2.8, 0.075);
        });
        this.playWarmBass(bassNotes[barIdx], now, 2.9, 0.13);
      }

      // Soft dreamy bell arp sprinkles
      if (stepInBar === 2 || stepInBar === 5 || stepInBar === 7) {
        const note = arpNotes[(barIdx * 3 + stepInBar) % arpNotes.length];
        this.playRhodesVoice(note, now, 1.3, 0.038);
      }

      // Lo-fi drums: warm muted kick on 0 and 3, soft brush snare on 4, whisper hat on off-beats
      if (stepInBar === 0 || stepInBar === 3) {
        this.playLofiKick(now);
      }
      if (stepInBar === 4) {
        this.playLofiSnare(now);
      }
      if (stepInBar % 2 === 1) {
        this.playLofiHat(now);
      }

      this.barStep += 1;
    };

    tick();
    this.stepTimer = window.setInterval(tick, stepMs);
  }

  stopBgm(): void {
    this.bgmRunning = false;
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.vinylSource) {
      try {
        this.vinylSource.stop();
      } catch {
        // ignore already stopped
      }
      this.vinylSource.disconnect();
      this.vinylSource = null;
    }
    if (this.vinylGain) {
      this.vinylGain.disconnect();
      this.vinylGain = null;
    }
  }

  private playRhodesVoice(freq: number, time: number, dur: number, amp: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const osc = this.ctx.createOscillator();
    const bell = this.ctx.createOscillator();
    const lpf = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    // Subtle dreamcore detune
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    osc.detune.setValueAtTime((Math.random() - 0.5) * 9, time);

    bell.type = 'sine';
    bell.frequency.setValueAtTime(freq * 2, time);

    const bellGain = this.ctx.createGain();
    bellGain.gain.setValueAtTime(0.18, time);
    bellGain.gain.exponentialRampToValueAtTime(0.001, time + 0.35);

    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(1150, time);
    lpf.frequency.exponentialRampToValueAtTime(420, time + dur);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(amp, time + 0.045);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(lpf);
    bell.connect(bellGain);
    bellGain.connect(lpf);
    lpf.connect(env);
    env.connect(this.bgmGain);
    if (this.reverbSend) env.connect(this.reverbSend);

    osc.start(time);
    bell.start(time);
    osc.stop(time + dur + 0.05);
    bell.stop(time + 0.45);
  }

  private playWarmBass(freq: number, time: number, dur: number, amp: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const osc = this.ctx.createOscillator();
    const lpf = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(240, time);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(amp, time + 0.06);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(lpf);
    lpf.connect(env);
    env.connect(this.bgmGain);
    osc.start(time);
    osc.stop(time + dur + 0.05);
  }

  private playLofiKick(time: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(98, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
    env.gain.setValueAtTime(0.18, time);
    env.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
    osc.connect(env);
    env.connect(this.bgmGain);
    osc.start(time);
    osc.stop(time + 0.24);
  }

  private playLofiSnare(time: number): void {
    if (!this.ctx || !this.bgmGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bpf = this.ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.value = 900;
    bpf.Q.value = 1.2;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.09, time);
    env.gain.exponentialRampToValueAtTime(0.001, time + 0.13);
    src.connect(bpf);
    bpf.connect(env);
    env.connect(this.bgmGain);
    src.start(time);
    src.stop(time + 0.15);
  }

  private playLofiHat(time: number): void {
    if (!this.ctx || !this.bgmGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hpf = this.ctx.createBiquadFilter();
    hpf.type = 'highpass';
    hpf.frequency.value = 3400;
    const lpf = this.ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 5400;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.032, time);
    env.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
    src.connect(hpf);
    hpf.connect(lpf);
    lpf.connect(env);
    env.connect(this.bgmGain);
    src.start(time);
    src.stop(time + 0.06);
  }

  playEvent(type: WorldEventType, intensity = 1): void {
    if (!this.unlocked || !this.ctx || !this.sfxGain || this.muted) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const pitchJitter = 0.94 + Math.random() * 0.12;

    switch (type) {
      case 'word_spawn': {
        this.tone(440 * pitchJitter, 660 * pitchJitter, 'triangle', 0.16, 0.14, now);
        break;
      }
      case 'anvil_slam': {
        this.tone(110 * pitchJitter, 38, 'triangle', 0.24, 0.34 * Math.max(0.5, intensity), now);
        this.noiseBurst(600, 'lowpass', 0.14, 0.22, now);
        break;
      }
      case 'soil_dent': {
        this.noiseBurst(420, 'lowpass', 0.18, 0.2, now);
        this.tone(78, 42, 'sine', 0.16, 0.18, now);
        break;
      }
      case 'spring_bounce': {
        this.tone(190 * pitchJitter, 560 * pitchJitter, 'sine', 0.22, 0.2, now);
        break;
      }
      case 'fire_ignite': {
        this.noiseBurst(1600, 'bandpass', 0.22, 0.16, now);
        this.tone(320, 480, 'sawtooth', 0.09, 0.04, now);
        break;
      }
      case 'wood_shatter': {
        this.noiseBurst(950, 'bandpass', 0.2, 0.24, now);
        this.tone(160, 72, 'square', 0.11, 0.12, now);
        break;
      }
      case 'switch_press': {
        this.tone(310, 465, 'square', 0.08, 0.1, now);
        break;
      }
      case 'gate_open': {
        this.tone(220, 330, 'triangle', 0.26, 0.14, now);
        this.tone(330, 495, 'triangle', 0.26, 0.1, now + 0.08);
        break;
      }
      case 'player_jump': {
        this.tone(240 * pitchJitter, 420 * pitchJitter, 'triangle', 0.1, 0.1, now);
        break;
      }
      case 'player_land': {
        this.tone(130, 62, 'sine', 0.07, 0.09 * Math.max(0.4, intensity), now);
        break;
      }
      case 'player_fall': {
        this.tone(300, 95, 'triangle', 0.35, 0.18, now);
        break;
      }
      case 'portal_clear': {
        const notes = [392, 493.88, 587.33, 783.99];
        notes.forEach((n, idx) => {
          this.tone(n, n * 1.01, 'triangle', 0.35, 0.11, now + idx * 0.065);
        });
        break;
      }
    }
  }

  private tone(
    f0: number,
    f1: number,
    wave: OscillatorType,
    dur: number,
    amp: number,
    startTime: number
  ): void {
    if (!this.ctx || !this.sfxGain) return;
    const osc = this.ctx.createOscillator();
    const lpf = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(f0, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), startTime + dur);

    lpf.type = 'lowpass';
    lpf.frequency.value = 2400;

    env.gain.setValueAtTime(amp, startTime);
    env.gain.exponentialRampToValueAtTime(0.001, startTime + dur);

    osc.connect(lpf);
    lpf.connect(env);
    env.connect(this.sfxGain);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);
  }

  private noiseBurst(
    freq: number,
    filterType: BiquadFilterType,
    dur: number,
    amp: number,
    startTime: number
  ): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(amp, startTime);
    env.gain.exponentialRampToValueAtTime(0.001, startTime + dur);
    src.connect(filter);
    filter.connect(env);
    env.connect(this.sfxGain);
    src.start(startTime);
    src.stop(startTime + dur + 0.02);
  }
}

export const wordAudio = new WordAudioEngine();
