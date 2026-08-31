// Procedural Web Audio Synthesizer Node Generators

export class NoiseBuffers {
  private static whiteBuffer: AudioBuffer | null = null;
  private static pinkBuffer: AudioBuffer | null = null;
  private static brownBuffer: AudioBuffer | null = null;

  static getWhiteNoise(ctx: AudioContext): AudioBuffer {
    if (this.whiteBuffer && this.whiteBuffer.sampleRate === ctx.sampleRate) {
      return this.whiteBuffer;
    }
    const bufferSize = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    this.whiteBuffer = buffer;
    return buffer;
  }

  static getPinkNoise(ctx: AudioContext): AudioBuffer {
    if (this.pinkBuffer && this.pinkBuffer.sampleRate === ctx.sampleRate) {
      return this.pinkBuffer;
    }
    const bufferSize = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      }
    }
    this.pinkBuffer = buffer;
    return buffer;
  }

  static getBrownNoise(ctx: AudioContext): AudioBuffer {
    if (this.brownBuffer && this.brownBuffer.sampleRate === ctx.sampleRate) {
      return this.brownBuffer;
    }
    const bufferSize = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 3.5;
      }
    }
    this.brownBuffer = buffer;
    return buffer;
  }
}

export interface SoundGenerator {
  gainNode: GainNode;
  pannerNode: StereoPannerNode;
  start(): void;
  stop(): void;
  setVolume(vol: number): void;
  setPan(pan: number): void;
}

// 1. Binaural Beats Generator (Stereo separated carrier + delta frequency)
export class BinauralGenerator implements SoundGenerator {
  gainNode: GainNode;
  pannerNode: StereoPannerNode;
  private ctx: AudioContext;
  private oscLeft: OscillatorNode | null = null;
  private oscRight: OscillatorNode | null = null;
  private merger: ChannelMergerNode | null = null;
  private carrierFreq = 216;
  private beatFreq = 10; // Alpha default

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
    this.gainNode = ctx.createGain();
    this.gainNode.gain.setValueAtTime(0, ctx.currentTime);
    this.pannerNode = ctx.createStereoPanner();
    this.pannerNode.connect(this.gainNode);
  }

  setFrequencies(carrier: number, beat: number) {
    this.carrierFreq = carrier;
    this.beatFreq = beat;
    const now = this.ctx.currentTime;
    if (this.oscLeft) {
      this.oscLeft.frequency.setTargetAtTime(carrier, now, 0.1);
    }
    if (this.oscRight) {
      this.oscRight.frequency.setTargetAtTime(carrier + beat, now, 0.1);
    }
  }

  start() {
    this.stop();
    const now = this.ctx.currentTime;
    this.oscLeft = this.ctx.createOscillator();
    this.oscRight = this.ctx.createOscillator();
    this.merger = this.ctx.createChannelMerger(2);

    this.oscLeft.type = 'sine';
    this.oscRight.type = 'sine';

    this.oscLeft.frequency.setValueAtTime(this.carrierFreq, now);
    this.oscRight.frequency.setValueAtTime(this.carrierFreq + this.beatFreq, now);

    // Left oscillator to channel 0, Right oscillator to channel 1
    this.oscLeft.connect(this.merger, 0, 0);
    this.oscRight.connect(this.merger, 0, 1);

    this.merger.connect(this.pannerNode);

    this.oscLeft.start(now);
    this.oscRight.start(now);
  }

  stop() {
    if (this.oscLeft) {
      try { this.oscLeft.stop(); this.oscLeft.disconnect(); } catch (_) {}
      this.oscLeft = null;
    }
    if (this.oscRight) {
      try { this.oscRight.stop(); this.oscRight.disconnect(); } catch (_) {}
      this.oscRight = null;
    }
  }

  setVolume(vol: number) {
    this.gainNode.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.05);
  }

  setPan(pan: number) {
    this.pannerNode.pan.setTargetAtTime(pan, this.ctx.currentTime, 0.05);
  }
}

// 2. Continuous Loop Noise Generator (Brown / Pink / White)
export class LoopingNoiseGenerator implements SoundGenerator {
  gainNode: GainNode;
  pannerNode: StereoPannerNode;
  private ctx: AudioContext;
  private source: AudioBufferSourceNode | null = null;
  private filter: BiquadFilterNode;
  private noiseType: 'pink' | 'brown' | 'white';

  constructor(ctx: AudioContext, type: 'pink' | 'brown' | 'white', filterFreq = 1200) {
    this.ctx = ctx;
    this.noiseType = type;
    this.gainNode = ctx.createGain();
    this.gainNode.gain.setValueAtTime(0, ctx.currentTime);
    this.pannerNode = ctx.createStereoPanner();

    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.setValueAtTime(filterFreq, ctx.currentTime);

    this.filter.connect(this.pannerNode);
    this.pannerNode.connect(this.gainNode);
  }

  start() {
    this.stop();
    const now = this.ctx.currentTime;
    let buf: AudioBuffer;
    if (this.noiseType === 'pink') buf = NoiseBuffers.getPinkNoise(this.ctx);
    else if (this.noiseType === 'brown') buf = NoiseBuffers.getBrownNoise(this.ctx);
    else buf = NoiseBuffers.getWhiteNoise(this.ctx);

    this.source = this.ctx.createBufferSource();
    this.source.buffer = buf;
    this.source.loop = true;
    this.source.connect(this.filter);
    this.source.start(now);
  }

  stop() {
    if (this.source) {
      try { this.source.stop(); this.source.disconnect(); } catch (_) {}
      this.source = null;
    }
  }

  setVolume(vol: number) {
    this.gainNode.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.05);
  }

  setPan(pan: number) {
    this.pannerNode.pan.setTargetAtTime(pan, this.ctx.currentTime, 0.05);
  }
}

// 3. Rain & Droplets Simulator (Filtered pink noise + stochastic droplets)
export class RainGenerator implements SoundGenerator {
  gainNode: GainNode;
  pannerNode: StereoPannerNode;
  private ctx: AudioContext;
  private backgroundSource: AudioBufferSourceNode | null = null;
  private filter: BiquadFilterNode;
  private dropletTimer: number | null = null;
  private isRunning = false;

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
    this.gainNode = ctx.createGain();
    this.gainNode.gain.setValueAtTime(0, ctx.currentTime);
    this.pannerNode = ctx.createStereoPanner();

    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'bandpass';
    this.filter.frequency.setValueAtTime(1200, ctx.currentTime);
    this.filter.Q.setValueAtTime(0.8, ctx.currentTime);

    this.filter.connect(this.pannerNode);
    this.pannerNode.connect(this.gainNode);
  }

  private triggerDroplet() {
    if (!this.isRunning || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    const panner = this.ctx.createStereoPanner();

    const freq = 1200 + Math.random() * 2400;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.4, now + 0.08);

    const dropletVol = (0.015 + Math.random() * 0.035) * this.gainNode.gain.value;
    env.gain.setValueAtTime(dropletVol, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);

    panner.pan.setValueAtTime((Math.random() - 0.5) * 1.6, now);

    osc.connect(env);
    env.connect(panner);
    panner.connect(this.gainNode);

    osc.start(now);
    osc.stop(now + 0.09);

    const nextDelay = 40 + Math.random() * 120;
    this.dropletTimer = window.setTimeout(() => this.triggerDroplet(), nextDelay);
  }

  start() {
    this.stop();
    this.isRunning = true;
    const now = this.ctx.currentTime;
    const buf = NoiseBuffers.getPinkNoise(this.ctx);

    this.backgroundSource = this.ctx.createBufferSource();
    this.backgroundSource.buffer = buf;
    this.backgroundSource.loop = true;
    this.backgroundSource.connect(this.filter);
    this.backgroundSource.start(now);

    this.triggerDroplet();
  }

  stop() {
    this.isRunning = false;
    if (this.dropletTimer) {
      clearTimeout(this.dropletTimer);
      this.dropletTimer = null;
    }
    if (this.backgroundSource) {
      try { this.backgroundSource.stop(); this.backgroundSource.disconnect(); } catch (_) {}
      this.backgroundSource = null;
    }
  }

  setVolume(vol: number) {
    this.gainNode.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.05);
  }

  setPan(pan: number) {
    this.pannerNode.pan.setTargetAtTime(pan, this.ctx.currentTime, 0.05);
  }
}

// 4. Ocean Waves Generator (Modulated filter sweep & stereo swell)
export class OceanGenerator implements SoundGenerator {
  gainNode: GainNode;
  pannerNode: StereoPannerNode;
  private ctx: AudioContext;
  private source: AudioBufferSourceNode | null = null;
  private filter: BiquadFilterNode;
  private lfo: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;
  private panLfo: OscillatorNode | null = null;
  private panLfoGain: GainNode | null = null;

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
    this.gainNode = ctx.createGain();
    this.gainNode.gain.setValueAtTime(0, ctx.currentTime);
    this.pannerNode = ctx.createStereoPanner();

    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.setValueAtTime(400, ctx.currentTime);
    this.filter.Q.setValueAtTime(2.0, ctx.currentTime);

    this.filter.connect(this.pannerNode);
    this.pannerNode.connect(this.gainNode);
  }

  start() {
    this.stop();
    const now = this.ctx.currentTime;
    const buf = NoiseBuffers.getPinkNoise(this.ctx);

    this.source = this.ctx.createBufferSource();
    this.source.buffer = buf;
    this.source.loop = true;

    // LFO for filter cutoff wave swell (8.5s cycle)
    this.lfo = this.ctx.createOscillator();
    this.lfo.type = 'sine';
    this.lfo.frequency.setValueAtTime(0.11, now);

    this.lfoGain = this.ctx.createGain();
    this.lfoGain.gain.setValueAtTime(320, now);

    this.lfo.connect(this.lfoGain);
    this.lfoGain.connect(this.filter.frequency);

    // Pan LFO for tidal spatial drift
    this.panLfo = this.ctx.createOscillator();
    this.panLfo.type = 'sine';
    this.panLfo.frequency.setValueAtTime(0.07, now);

    this.panLfoGain = this.ctx.createGain();
    this.panLfoGain.gain.setValueAtTime(0.4, now);

    this.panLfo.connect(this.panLfoGain);
    this.panLfoGain.connect(this.pannerNode.pan);

    this.source.connect(this.filter);

    this.source.start(now);
    this.lfo.start(now);
    this.panLfo.start(now);
  }

  stop() {
    if (this.source) {
      try { this.source.stop(); this.source.disconnect(); } catch (_) {}
      this.source = null;
    }
    if (this.lfo) {
      try { this.lfo.stop(); this.lfo.disconnect(); } catch (_) {}
      this.lfo = null;
    }
    if (this.panLfo) {
      try { this.panLfo.stop(); this.panLfo.disconnect(); } catch (_) {}
      this.panLfo = null;
    }
  }

  setVolume(vol: number) {
    this.gainNode.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.05);
  }

  setPan(pan: number) {
    this.pannerNode.pan.setTargetAtTime(pan, this.ctx.currentTime, 0.05);
  }
}

// 5. Campfire Crackle Generator (Warm low rumble + random burst pops)
export class CampfireGenerator implements SoundGenerator {
  gainNode: GainNode;
  pannerNode: StereoPannerNode;
  private ctx: AudioContext;
  private rumbleSource: AudioBufferSourceNode | null = null;
  private filter: BiquadFilterNode;
  private crackleTimer: number | null = null;
  private isRunning = false;

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
    this.gainNode = ctx.createGain();
    this.gainNode.gain.setValueAtTime(0, ctx.currentTime);
    this.pannerNode = ctx.createStereoPanner();

    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.setValueAtTime(350, ctx.currentTime);

    this.filter.connect(this.pannerNode);
    this.pannerNode.connect(this.gainNode);
  }

  private triggerCrackle() {
    if (!this.isRunning || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const count = 1 + Math.floor(Math.random() * 3);

    for (let c = 0; c < count; c++) {
      const burstTime = now + c * (0.01 + Math.random() * 0.04);
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      const panner = this.ctx.createStereoPanner();

      osc.type = Math.random() > 0.5 ? 'triangle' : 'square';
      osc.frequency.setValueAtTime(200 + Math.random() * 800, burstTime);

      const popVol = (0.04 + Math.random() * 0.08) * this.gainNode.gain.value;
      env.gain.setValueAtTime(popVol, burstTime);
      env.gain.exponentialRampToValueAtTime(0.0001, burstTime + 0.03);

      panner.pan.setValueAtTime((Math.random() - 0.5) * 1.2, burstTime);

      osc.connect(env);
      env.connect(panner);
      panner.connect(this.gainNode);

      osc.start(burstTime);
      osc.stop(burstTime + 0.04);
    }

    const nextDelay = 80 + Math.random() * 320;
    this.crackleTimer = window.setTimeout(() => this.triggerCrackle(), nextDelay);
  }

  start() {
    this.stop();
    this.isRunning = true;
    const now = this.ctx.currentTime;
    const buf = NoiseBuffers.getBrownNoise(this.ctx);

    this.rumbleSource = this.ctx.createBufferSource();
    this.rumbleSource.buffer = buf;
    this.rumbleSource.loop = true;
    this.rumbleSource.connect(this.filter);
    this.rumbleSource.start(now);

    this.triggerCrackle();
  }

  stop() {
    this.isRunning = false;
    if (this.crackleTimer) {
      clearTimeout(this.crackleTimer);
      this.crackleTimer = null;
    }
    if (this.rumbleSource) {
      try { this.rumbleSource.stop(); this.rumbleSource.disconnect(); } catch (_) {}
      this.rumbleSource = null;
    }
  }

  setVolume(vol: number) {
    this.gainNode.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.05);
  }

  setPan(pan: number) {
    this.pannerNode.pan.setTargetAtTime(pan, this.ctx.currentTime, 0.05);
  }
}

// 6. Tibetan Singing Bowl (Modal harmonic synthesis with long singing sustain)
export class SingingBowlGenerator implements SoundGenerator {
  gainNode: GainNode;
  pannerNode: StereoPannerNode;
  private ctx: AudioContext;
  private intervalTimer: number | null = null;
  private isRunning = false;

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
    this.gainNode = ctx.createGain();
    this.gainNode.gain.setValueAtTime(0, ctx.currentTime);
    this.pannerNode = ctx.createStereoPanner();
    this.pannerNode.connect(this.gainNode);
  }

  strikeBowl(baseFreq = 264) {
    if (!this.isRunning || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const masterBowlGain = this.ctx.createGain();
    masterBowlGain.connect(this.pannerNode);

    // Harmonic ratios of a singing bowl: 1.0, 2.76, 5.4, 8.93
    const partials = [
      { ratio: 1.0, gain: 0.7, decay: 9.0 },
      { ratio: 2.76, gain: 0.35, decay: 6.5 },
      { ratio: 5.40, gain: 0.18, decay: 4.5 },
      { ratio: 8.93, gain: 0.08, decay: 2.5 }
    ];

    partials.forEach(({ ratio, gain, decay }) => {
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();

      osc.type = 'sine';
      // Slight detuning shimmer
      osc.frequency.setValueAtTime(baseFreq * ratio + (Math.random() * 0.4 - 0.2), now);

      oscGain.gain.setValueAtTime(0.0001, now);
      oscGain.gain.linearRampToValueAtTime(gain * 0.4, now + 0.04);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, now + decay);

      osc.connect(oscGain);
      oscGain.connect(masterBowlGain);

      osc.start(now);
      osc.stop(now + decay + 0.1);
    });
  }

  private scheduleNextStrike() {
    if (!this.isRunning) return;
    const bowls = [216, 264, 320, 396, 432];
    const freq = bowls[Math.floor(Math.random() * bowls.length)];
    this.strikeBowl(freq);

    const delay = 8000 + Math.random() * 7000;
    this.intervalTimer = window.setTimeout(() => this.scheduleNextStrike(), delay);
  }

  start() {
    this.stop();
    this.isRunning = true;
    this.scheduleNextStrike();
  }

  stop() {
    this.isRunning = false;
    if (this.intervalTimer) {
      clearTimeout(this.intervalTimer);
      this.intervalTimer = null;
    }
  }

  setVolume(vol: number) {
    this.gainNode.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.05);
  }

  setPan(pan: number) {
    this.pannerNode.pan.setTargetAtTime(pan, this.ctx.currentTime, 0.05);
  }
}

// 7. Celestial Pad / Ambient Synth (Evolving lush chord progression)
export class CelestialPadGenerator implements SoundGenerator {
  gainNode: GainNode;
  pannerNode: StereoPannerNode;
  private ctx: AudioContext;
  private isRunning = false;
  private chordTimer: number | null = null;
  private currentChordIndex = 0;

  // Lydian / Aeolian peaceful ambient chords (Frequencies in Hz)
  private chords = [
    [130.81, 196.00, 246.94, 293.66], // Cmaj9
    [110.00, 164.81, 220.00, 277.18], // Am7
    [146.83, 220.00, 261.63, 329.63], // Dm9
    [174.61, 261.63, 329.63, 392.00]  // Fmaj7#11
  ];

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
    this.gainNode = ctx.createGain();
    this.gainNode.gain.setValueAtTime(0, ctx.currentTime);
    this.pannerNode = ctx.createStereoPanner();
    this.pannerNode.connect(this.gainNode);
  }

  private playChord() {
    if (!this.isRunning || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const freqs = this.chords[this.currentChordIndex];
    this.currentChordIndex = (this.currentChordIndex + 1) % this.chords.length;

    const chordDuration = 8.0;
    const chordGain = this.ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, now);
    chordGain.gain.linearRampToValueAtTime(0.2, now + 3.0);
    chordGain.gain.exponentialRampToValueAtTime(0.0001, now + chordDuration);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, now);
    filter.frequency.linearRampToValueAtTime(1400, now + 3.5);
    filter.frequency.linearRampToValueAtTime(500, now + chordDuration);

    freqs.forEach((f) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f + (Math.random() * 0.8 - 0.4), now);

      // Add gentle harmonic overtone
      const subOsc = this.ctx.createOscillator();
      subOsc.type = 'triangle';
      subOsc.frequency.setValueAtTime(f * 0.5, now);

      osc.connect(filter);
      subOsc.connect(filter);

      osc.start(now);
      subOsc.start(now);

      osc.stop(now + chordDuration);
      subOsc.stop(now + chordDuration);
    });

    filter.connect(chordGain);
    chordGain.connect(this.pannerNode);

    this.chordTimer = window.setTimeout(() => this.playChord(), 6000);
  }

  start() {
    this.stop();
    this.isRunning = true;
    this.playChord();
  }

  stop() {
    this.isRunning = false;
    if (this.chordTimer) {
      clearTimeout(this.chordTimer);
      this.chordTimer = null;
    }
  }

  setVolume(vol: number) {
    this.gainNode.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.05);
  }

  setPan(pan: number) {
    this.pannerNode.pan.setTargetAtTime(pan, this.ctx.currentTime, 0.05);
  }
}

// 8. Forest Crickets (Night FM synth chirps)
export class CricketsGenerator implements SoundGenerator {
  gainNode: GainNode;
  pannerNode: StereoPannerNode;
  private ctx: AudioContext;
  private chirpTimer: number | null = null;
  private isRunning = false;

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
    this.gainNode = ctx.createGain();
    this.gainNode.gain.setValueAtTime(0, ctx.currentTime);
    this.pannerNode = ctx.createStereoPanner();
    this.pannerNode.connect(this.gainNode);
  }

  private chirp() {
    if (!this.isRunning || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const pulses = 3 + Math.floor(Math.random() * 4);

    for (let p = 0; p < pulses; p++) {
      const pulseTime = now + p * 0.045;
      const osc = this.ctx.createOscillator();
      const mod = this.ctx.createOscillator();
      const modGain = this.ctx.createGain();
      const env = this.ctx.createGain();
      const panner = this.ctx.createStereoPanner();

      const baseFreq = 4200 + Math.random() * 800;
      osc.frequency.setValueAtTime(baseFreq, pulseTime);
      mod.frequency.setValueAtTime(80, pulseTime);
      modGain.gain.setValueAtTime(100, pulseTime);

      mod.connect(modGain);
      modGain.connect(osc.frequency);

      const chirpVol = (0.015 + Math.random() * 0.02) * this.gainNode.gain.value;
      env.gain.setValueAtTime(0.0001, pulseTime);
      env.gain.linearRampToValueAtTime(chirpVol, pulseTime + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, pulseTime + 0.035);

      panner.pan.setValueAtTime((Math.random() - 0.5) * 1.5, pulseTime);

      osc.connect(env);
      env.connect(panner);
      panner.connect(this.gainNode);

      mod.start(pulseTime);
      osc.start(pulseTime);
      mod.stop(pulseTime + 0.04);
      osc.stop(pulseTime + 0.04);
    }

    const next = 200 + Math.random() * 1200;
    this.chirpTimer = window.setTimeout(() => this.chirp(), next);
  }

  start() {
    this.stop();
    this.isRunning = true;
    this.chirp();
  }

  stop() {
    this.isRunning = false;
    if (this.chirpTimer) {
      clearTimeout(this.chirpTimer);
      this.chirpTimer = null;
    }
  }

  setVolume(vol: number) {
    this.gainNode.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.05);
  }

  setPan(pan: number) {
    this.pannerNode.pan.setTargetAtTime(pan, this.ctx.currentTime, 0.05);
  }
}
