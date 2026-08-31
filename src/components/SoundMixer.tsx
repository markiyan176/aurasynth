import React, { useState } from 'react';
import {
  Brain,
  CloudRain,
  Waves,
  Flame,
  Bell,
  Sparkles,
  Trees,
  Volume2,
  VolumeX,
  Sliders,
  Compass,
  Radio
} from 'lucide-react';
import type { BinauralMode, SoundChannel, SoundChannelId } from '../audio/types';

interface SoundMixerProps {
  channels: SoundChannel[];
  isPlaying: boolean;
  onVolumeChange: (id: SoundChannelId, volume: number) => void;
  onMuteToggle: (id: SoundChannelId) => void;
  onPanChange: (id: SoundChannelId, pan: number) => void;
  binauralMode: BinauralMode;
  onBinauralModeChange: (mode: BinauralMode) => void;
}

const ICON_MAP: Record<string, React.ReactNode> = {
  Brain: <Brain className="w-5 h-5" />,
  CloudRain: <CloudRain className="w-5 h-5" />,
  Waves: <Waves className="w-5 h-5" />,
  Flame: <Flame className="w-5 h-5" />,
  Bell: <Bell className="w-5 h-5" />,
  Sparkles: <Sparkles className="w-5 h-5" />,
  Trees: <Trees className="w-5 h-5" />,
  Volume2: <Volume2 className="w-5 h-5" />,
  Wind: <Radio className="w-5 h-5" />
};

const BINAURAL_MODES: { mode: BinauralMode; label: string; desc: string }[] = [
  { mode: 'alpha', label: 'Alpha (10 Hz)', desc: 'Calm focus, relaxation, flow state' },
  { mode: 'theta', label: 'Theta (6 Hz)', desc: 'Deep meditation, memory, creativity' },
  { mode: 'delta', label: 'Delta (2.5 Hz)', desc: 'Deep restorative sleep, recovery' },
  { mode: 'beta', label: 'Beta (18 Hz)', desc: 'High alertness, logical thinking' },
  { mode: 'gamma', label: 'Gamma (40 Hz)', desc: 'Peak cognitive performance' }
];

export const SoundMixer: React.FC<SoundMixerProps> = ({
  channels,
  isPlaying,
  onVolumeChange,
  onMuteToggle,
  onPanChange,
  binauralMode,
  onBinauralModeChange
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'nature' | 'melodic' | 'binaural' | 'noise'>('all');
  const [expandedPan, setExpandedPan] = useState<string | null>(null);

  const filteredChannels = channels.filter((ch) =>
    selectedCategory === 'all' ? true : ch.category === selectedCategory
  );

  return (
    <div className="glass-panel rounded-2xl p-5 sm:p-6 transition-all duration-300">
      {/* Header & Category Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-semibold tracking-tight text-white">Soundscape Mixer</h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Craft your acoustic atmosphere with 9 procedural audio layers
          </p>
        </div>

        {/* Category filter pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {(['all', 'nature', 'melodic', 'binaural', 'noise'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-lg text-xs font-medium capitalize transition-all whitespace-nowrap cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Binaural Entrainment Selector Banner (shown if binaural is included) */}
      {(selectedCategory === 'all' || selectedCategory === 'binaural') && (
        <div className="mt-5 p-4 rounded-xl bg-indigo-950/40 border border-indigo-500/20 backdrop-blur-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Brain className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                Binaural Brainwave Frequency
              </span>
            </div>
            <span className="text-xs text-indigo-300/80">Best experienced with headphones</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {BINAURAL_MODES.map((bm) => (
              <button
                key={bm.mode}
                onClick={() => onBinauralModeChange(bm.mode)}
                className={`p-2.5 rounded-lg text-left transition-all border cursor-pointer ${
                  binauralMode === bm.mode
                    ? 'bg-indigo-600 text-white border-indigo-400 shadow-md shadow-indigo-600/30 font-medium'
                    : 'bg-white/5 text-slate-300 border-white/5 hover:bg-white/10 hover:border-white/15'
                }`}
              >
                <div className="text-xs font-semibold">{bm.label}</div>
                <div className={`text-[10px] mt-0.5 ${binauralMode === bm.mode ? 'text-indigo-100' : 'text-slate-400'}`}>
                  {bm.desc}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Sound Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-5">
        {filteredChannels.map((channel) => {
          const isActive = isPlaying && channel.volume > 0 && !channel.isMuted;
          const isPanOpen = expandedPan === channel.id;

          return (
            <div
              key={channel.id}
              className={`p-4 rounded-xl border transition-all duration-300 relative group ${
                isActive
                  ? 'bg-white/8 border-indigo-500/30 shadow-lg shadow-indigo-950/30'
                  : 'bg-white/3 border-white/5 hover:bg-white/5 hover:border-white/10'
              }`}
            >
              {/* Channel Header */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2.5 rounded-xl transition-all ${
                      isActive
                        ? 'bg-gradient-to-tr from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-500/25 scale-105'
                        : 'bg-white/5 text-slate-400 group-hover:text-slate-200'
                    }`}
                  >
                    {ICON_MAP[channel.iconName] || <Volume2 className="w-5 h-5" />}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white tracking-tight">
                      {channel.name}
                    </h3>
                    <p className="text-[11px] text-slate-400 line-clamp-1">
                      {channel.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {/* Spatial Pan Button */}
                  <button
                    onClick={() => setExpandedPan(isPanOpen ? null : channel.id)}
                    className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                      isPanOpen || channel.pan !== 0
                        ? 'text-indigo-400 bg-indigo-500/20'
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                    title="Stereo Panning"
                  >
                    <Compass className="w-3.5 h-3.5" />
                  </button>

                  {/* Mute Button */}
                  <button
                    onClick={() => onMuteToggle(channel.id)}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      channel.isMuted
                        ? 'text-red-400 bg-red-500/10'
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                    title={channel.isMuted ? 'Unmute' : 'Mute'}
                  >
                    {channel.isMuted ? (
                      <VolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Volume Slider */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Volume</span>
                  <span className="font-mono text-indigo-300">
                    {Math.round(channel.volume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={channel.volume}
                  onChange={(e) => onVolumeChange(channel.id, parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-slate-700/50 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              {/* Collapsible Stereo Pan Slider */}
              {isPanOpen && (
                <div className="mt-3 pt-3 border-t border-white/5 space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>L ({channel.pan < 0 ? Math.abs(Math.round(channel.pan * 100)) + '%' : '0%'})</span>
                    <span className="text-slate-300 font-medium">Stereo Balance</span>
                    <span>R ({channel.pan > 0 ? Math.round(channel.pan * 100) + '%' : '0%'})</span>
                  </div>
                  <input
                    type="range"
                    min="-1"
                    max="1"
                    step="0.05"
                    value={channel.pan}
                    onChange={(e) => onPanChange(channel.id, parseFloat(e.target.value))}
                    className="w-full h-1 bg-slate-700/50 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
