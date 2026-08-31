import type { PresetSoundscape } from './types';

export const PRESET_SOUNDSCAPES: PresetSoundscape[] = [
  {
    id: 'deep-focus',
    name: 'Deep Focus Alpha',
    subtitle: '10Hz Alpha Waves • Soft Rain • Ambient Synth',
    tag: 'Focus',
    theme: 'default',
    visualizerMode: 'waveform',
    binauralMode: 'alpha',
    volumes: {
      binaural: 0.45,
      rain: 0.5,
      celestial_pad: 0.3,
      singing_bowl: 0.2,
      ocean: 0,
      campfire: 0,
      crickets: 0,
      brown_noise: 0,
      pink_noise: 0
    }
  },
  {
    id: 'kyoto-rain',
    name: 'Midnight in Kyoto',
    subtitle: 'Heavy Rainfall • Singing Bowls • Forest Crickets',
    tag: 'Meditation',
    theme: 'cyber-nebula',
    visualizerMode: 'mandala',
    binauralMode: 'theta',
    volumes: {
      rain: 0.75,
      singing_bowl: 0.55,
      crickets: 0.35,
      binaural: 0.2,
      celestial_pad: 0,
      ocean: 0,
      campfire: 0,
      brown_noise: 0,
      pink_noise: 0
    }
  },
  {
    id: 'pacific-coast',
    name: 'Pacific Coast Sunset',
    subtitle: 'Rolling Ocean Waves • Pink Noise Breeze',
    tag: 'Calm',
    theme: 'sunset-amber',
    visualizerMode: 'nebula',
    binauralMode: 'theta',
    volumes: {
      ocean: 0.7,
      pink_noise: 0.25,
      celestial_pad: 0.3,
      binaural: 0.25,
      rain: 0,
      campfire: 0,
      singing_bowl: 0,
      crickets: 0,
      brown_noise: 0
    }
  },
  {
    id: 'cyber-lounge',
    name: 'Cyberpunk Study Lab',
    subtitle: '18Hz Beta Waves • Ethereal Pads • Brown Noise',
    tag: 'Coding',
    theme: 'electric-cyan',
    visualizerMode: 'nebula',
    binauralMode: 'beta',
    volumes: {
      binaural: 0.6,
      celestial_pad: 0.45,
      brown_noise: 0.3,
      rain: 0.2,
      ocean: 0,
      campfire: 0,
      singing_bowl: 0,
      crickets: 0,
      pink_noise: 0
    }
  },
  {
    id: 'starlit-campfire',
    name: 'Starlit Pine Campfire',
    subtitle: 'Wood Crackles • Night Forest • Soft Rain',
    tag: 'Cozy',
    theme: 'emerald-forest',
    visualizerMode: 'zen_ripple',
    binauralMode: 'delta',
    volumes: {
      campfire: 0.65,
      crickets: 0.4,
      rain: 0.25,
      brown_noise: 0.15,
      binaural: 0,
      ocean: 0,
      singing_bowl: 0,
      celestial_pad: 0,
      pink_noise: 0
    }
  },
  {
    id: 'zen-temple',
    name: 'Zen Monastery Silence',
    subtitle: 'Singing Bowls • 6Hz Theta Waves • Ocean Drift',
    tag: 'Zen',
    theme: 'minimal-obsidian',
    visualizerMode: 'mandala',
    binauralMode: 'theta',
    volumes: {
      singing_bowl: 0.65,
      binaural: 0.4,
      ocean: 0.3,
      rain: 0.15,
      campfire: 0,
      celestial_pad: 0.2,
      crickets: 0,
      brown_noise: 0,
      pink_noise: 0
    }
  }
];
