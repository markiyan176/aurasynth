import {
  BinauralGenerator,
  CampfireGenerator,
  CelestialPadGenerator,
  CricketsGenerator,
  LoopingNoiseGenerator,
  OceanGenerator,
  RainGenerator,
  SingingBowlGenerator,
  type SoundGenerator
} from './SoundGenerators';
import { ChimeSynth } from './ChimeSynth';
import type { BinauralMode, SoundChannel, SoundChannelId } from './types';

export const INITIAL_CHANNELS: SoundChannel[] = [
  {
    id: 'binaural',
    name: 'Binaural Waves',
    category: 'binaural',
    description: 'Isochronic & binaural brainwave entrainment (Alpha 10Hz)',
    iconName: 'Brain',
    volume: 0.45,
    isMuted: false,
    pan: 0
  },
  {
    id: 'rain',
    name: 'Gentle Rain',
    category: 'nature',
    description: 'Steady soothing rainfall with soft droplet acoustics',
    iconName: 'CloudRain',
    volume: 0.55,
    isMuted: false,
    pan: 0
  },
  {
    id: 'ocean',
    name: 'Tidal Waves',
    category: 'nature',
    description: 'Periodic ocean surf and rolling coastline swells',
    iconName: 'Waves',
    volume: 0.0,
    isMuted: false,
    pan: 0
  },
  {
    id: 'campfire',
    name: 'Campfire',
    category: 'nature',
    description: 'Warm glowing hearth with natural wooden crackles',
    iconName: 'Flame',
    volume: 0.0,
    isMuted: false,
    pan: 0
  },
  {
    id: 'singing_bowl',
    name: 'Tibetan Bowls',
    category: 'melodic',
    description: 'Harmonic singing bowl resonance with shimmering sustain',
    iconName: 'Bell',
    volume: 0.35,
    isMuted: false,
    pan: 0
  },
  {
    id: 'celestial_pad',
    name: 'Celestial Synth',
    category: 'melodic',
    description: 'Ethereal ambient chords for deep focus and introspection',
    iconName: 'Sparkles',
    volume: 0.25,
    isMuted: false,
    pan: 0
  },
  {
    id: 'crickets',
    name: 'Forest Night',
    category: 'nature',
    description: 'Gentle evening crickets and nocturnal woodland atmosphere',
    iconName: 'Trees',
    volume: 0.0,
    isMuted: false,
    pan: 0
  },
  {
    id: 'brown_noise',
    name: 'Brownian Noise',
    category: 'noise',
    description: 'Deep low-frequency rumble ideal for blocking distractions',
    iconName: 'Volume2',
    volume: 0.0,
    isMuted: false,
    pan: 0
  },
  {
    id: 'pink_noise',
    name: 'Pink Noise',
    category: 'noise',
    description: 'Balanced power spectrum natural pink noise',
    iconName: 'Wind',
    volume: 0.0,
    isMuted: false,
    pan: 0
  }
];

export class AudioEngine {
  private static instance: AudioEngine | null = null;
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;
  private generators: Map<SoundChannelId, SoundGenerator> = new Map();
  private binauralGen: BinauralGenerator | null = null;
  private isPlaying = false;
  private masterVolume = 0.8;
  private isMasterMuted = false;

  private currentBinauralMode: BinauralMode = 'alpha';
  private carrierFreq = 216;
  private beatFreq = 10;

  static getInstance(): AudioEngine {
    if (!AudioEngine.instance) {
      AudioEngine.instance = new AudioEngine();
    }
    return AudioEngine.instance;
  }

  private initContext() {
    if (this.ctx) return;
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioContextClass();

    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.setValueAtTime(-18, this.ctx.currentTime);
    this.compressor.knee.setValueAtTime(30, this.ctx.currentTime);
    this.compressor.ratio.setValueAtTime(12, this.ctx.currentTime);
    this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
    this.compressor.release.setValueAtTime(0.25, this.ctx.currentTime);

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.82;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);

    this.compressor.connect(this.analyser);
    this.analyser.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // Initialize all generators
    this.binauralGen = new BinauralGenerator(this.ctx);
    this.binauralGen.setFrequencies(this.carrierFreq, this.beatFreq);
    this.binauralGen.gainNode.connect(this.compressor);
    this.generators.set('binaural', this.binauralGen);

    const rainGen = new RainGenerator(this.ctx);
    rainGen.gainNode.connect(this.compressor);
    this.generators.set('rain', rainGen);

    const oceanGen = new OceanGenerator(this.ctx);
    oceanGen.gainNode.connect(this.compressor);
    this.generators.set('ocean', oceanGen);

    const campGen = new CampfireGenerator(this.ctx);
    campGen.gainNode.connect(this.compressor);
    this.generators.set('campfire', campGen);

    const bowlGen = new SingingBowlGenerator(this.ctx);
    bowlGen.gainNode.connect(this.compressor);
    this.generators.set('singing_bowl', bowlGen);

    const padGen = new CelestialPadGenerator(this.ctx);
    padGen.gainNode.connect(this.compressor);
    this.generators.set('celestial_pad', padGen);

    const cricketsGen = new CricketsGenerator(this.ctx);
    cricketsGen.gainNode.connect(this.compressor);
    this.generators.set('crickets', cricketsGen);

    const brownGen = new LoopingNoiseGenerator(this.ctx, 'brown', 450);
    brownGen.gainNode.connect(this.compressor);
    this.generators.set('brown_noise', brownGen);

    const pinkGen = new LoopingNoiseGenerator(this.ctx, 'pink', 1800);
    pinkGen.gainNode.connect(this.compressor);
    this.generators.set('pink_noise', pinkGen);
  }

  async play(channels: SoundChannel[]) {
    this.initContext();
    if (!this.ctx) return;

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    this.isPlaying = true;

    // Start all generators if not already started
    this.generators.forEach((gen) => gen.start());

    // Apply channels volume
    channels.forEach((ch) => {
      this.updateChannel(ch);
    });
  }

  pause() {
    this.isPlaying = false;
    this.generators.forEach((gen) => gen.stop());
  }

  togglePlay(channels: SoundChannel[]) {
    if (this.isPlaying) {
      this.pause();
      return false;
    } else {
      this.play(channels);
      return true;
    }
  }

  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  setMasterVolume(volume: number) {
    this.masterVolume = volume;
    if (this.masterGain && this.ctx) {
      const target = this.isMasterMuted ? 0 : volume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.05);
    }
  }

  setMasterMuted(muted: boolean) {
    this.isMasterMuted = muted;
    if (this.masterGain && this.ctx) {
      const target = muted ? 0 : this.masterVolume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.05);
    }
  }

  updateChannel(channel: SoundChannel) {
    const gen = this.generators.get(channel.id);
    if (!gen || !this.ctx) return;

    const actualVol = channel.isMuted ? 0 : channel.volume;
    gen.setVolume(actualVol);
    gen.setPan(channel.pan);
  }

  setBinauralMode(mode: BinauralMode) {
    this.currentBinauralMode = mode;
    let beat = 10;
    switch (mode) {
      case 'delta': beat = 2.5; break; // Deep sleep / healing
      case 'theta': beat = 6.0; break; // Meditation / creativity
      case 'alpha': beat = 10.0; break; // Calm focus / flow
      case 'beta': beat = 18.0; break; // High alertness / analysis
      case 'gamma': beat = 40.0; break; // Peak problem solving
    }
    this.beatFreq = beat;
    if (this.binauralGen) {
      this.binauralGen.setFrequencies(this.carrierFreq, this.beatFreq);
    }
  }

  setBinauralCustom(carrier: number, beat: number) {
    this.carrierFreq = carrier;
    this.beatFreq = beat;
    if (this.binauralGen) {
      this.binauralGen.setFrequencies(carrier, beat);
    }
  }

  getBinauralMode(): BinauralMode {
    return this.currentBinauralMode;
  }

  getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  playChime(pitch: 'low' | 'med' | 'high' = 'med') {
    this.initContext();
    if (this.ctx) {
      ChimeSynth.playBell(this.ctx, pitch);
    }
  }

  playClick() {
    this.initContext();
    if (this.ctx) {
      ChimeSynth.playSoftClick(this.ctx);
    }
  }
}
