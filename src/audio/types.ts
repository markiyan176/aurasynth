export type SoundChannelId =
  | 'binaural'
  | 'rain'
  | 'ocean'
  | 'campfire'
  | 'brown_noise'
  | 'pink_noise'
  | 'singing_bowl'
  | 'celestial_pad'
  | 'crickets';

export interface SoundChannel {
  id: SoundChannelId;
  name: string;
  category: 'binaural' | 'nature' | 'noise' | 'melodic';
  description: string;
  iconName: string;
  volume: number; // 0 to 1
  isMuted: boolean;
  pan: number; // -1 to 1
}

export type BinauralMode = 'delta' | 'theta' | 'alpha' | 'beta' | 'gamma';

export interface BinauralConfig {
  mode: BinauralMode;
  beatFrequency: number; // e.g. 10Hz
  carrierFrequency: number; // e.g. 216Hz
}

export interface PresetSoundscape {
  id: string;
  name: string;
  subtitle: string;
  tag: string;
  theme: string;
  visualizerMode: VisualizerMode;
  volumes: Partial<Record<SoundChannelId, number>>;
  binauralMode?: BinauralMode;
}

export type VisualizerMode = 'nebula' | 'waveform' | 'mandala' | 'zen_ripple';

export type AppTheme =
  | 'default'
  | 'cyber-nebula'
  | 'sunset-amber'
  | 'emerald-forest'
  | 'electric-cyan'
  | 'minimal-obsidian';

export interface TaskItem {
  id: string;
  text: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  createdAt: number;
}

export type TimerMode = 'pomodoro' | 'short_break' | 'long_break' | 'flow';

export interface BreathingPhase {
  name: 'Inhale' | 'Hold' | 'Exhale' | 'Rest';
  duration: number; // seconds
  instruction: string;
}

export type BreathingTechnique = 'box' | 'relax_478' | 'coherence' | 'energize';
