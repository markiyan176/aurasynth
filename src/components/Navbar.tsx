import React from 'react';
import {
  Volume2,
  VolumeX,
  Play,
  Pause,
  Maximize2,
  Minimize2,
  HelpCircle,
  Palette,
  Sparkles,
  Activity
} from 'lucide-react';
import type { AppTheme, VisualizerMode } from '../audio/types';

interface NavbarProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  masterVolume: number;
  onMasterVolumeChange: (val: number) => void;
  isMasterMuted: boolean;
  onToggleMasterMute: () => void;
  currentTheme: AppTheme;
  onThemeChange: (theme: AppTheme) => void;
  visualizerMode: VisualizerMode;
  onVisualizerModeChange: (mode: VisualizerMode) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onOpenShortcuts: () => void;
}

const THEMES: { id: AppTheme; label: string; dotColor: string }[] = [
  { id: 'default', label: 'Obsidian Glow', dotColor: '#6366f1' },
  { id: 'cyber-nebula', label: 'Cyber Nebula', dotColor: '#d946ef' },
  { id: 'sunset-amber', label: 'Sunset Amber', dotColor: '#f97316' },
  { id: 'emerald-forest', label: 'Emerald Forest', dotColor: '#10b981' },
  { id: 'electric-cyan', label: 'Electric Cyan', dotColor: '#06b6d4' },
  { id: 'minimal-obsidian', label: 'Pure Zen', dotColor: '#ffffff' }
];

const VIS_MODES: { id: VisualizerMode; label: string }[] = [
  { id: 'waveform', label: 'Waves' },
  { id: 'nebula', label: 'Nebula' },
  { id: 'mandala', label: 'Mandala' },
  { id: 'zen_ripple', label: 'Ripple' }
];

export const Navbar: React.FC<NavbarProps> = ({
  isPlaying,
  onTogglePlay,
  masterVolume,
  onMasterVolumeChange,
  isMasterMuted,
  onToggleMasterMute,
  currentTheme,
  onThemeChange,
  visualizerMode,
  onVisualizerModeChange,
  isFullscreen,
  onToggleFullscreen,
  onOpenShortcuts
}) => {
  return (
    <header className="sticky top-0 z-30 w-full glass-nav px-4 sm:px-8 py-3.5 flex items-center justify-between border-b border-white/10 transition-all duration-300">
      {/* Brand Logo */}
      <div className="flex items-center gap-3">
        <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 p-[1px] shadow-lg shadow-indigo-500/20">
          <div className="w-full h-full bg-[#0a0b10] rounded-xl flex items-center justify-center">
            <Sparkles className={`w-5 h-5 text-indigo-400 ${isPlaying ? 'animate-spin' : ''}`} style={{ animationDuration: '8s' }} />
          </div>
          {isPlaying && (
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-400 rounded-full animate-ping opacity-75" />
          )}
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-indigo-200 to-purple-300">
            AuraSynth
          </h1>
          <p className="text-[11px] text-slate-400 hidden sm:block">Generative Sound & Mindful Space</p>
        </div>
      </div>

      {/* Center Controls: Master Play & Visualizer mode selector */}
      <div className="flex items-center gap-2 sm:gap-4">
        <button
          onClick={onTogglePlay}
          className={`flex items-center gap-2.5 px-5 py-2 rounded-full font-medium text-sm transition-all duration-300 shadow-md cursor-pointer ${
            isPlaying
              ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-emerald-500/25 hover:brightness-110'
              : 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-indigo-500/30 hover:shadow-indigo-500/50 hover:scale-105'
          }`}
          title="Play/Pause Ambient Audio (Space)"
        >
          {isPlaying ? (
            <>
              <Pause className="w-4 h-4 fill-current" />
              <span>Playing</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current ml-0.5" />
              <span>Start Flow</span>
            </>
          )}
        </button>

        {/* Visualizer Mode Tabs (Desktop) */}
        <div className="hidden md:flex items-center bg-white/5 p-1 rounded-xl border border-white/10 text-xs">
          <Activity className="w-3.5 h-3.5 text-slate-400 ml-2 mr-1" />
          {VIS_MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => onVisualizerModeChange(m.id)}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                visualizerMode === m.id
                  ? 'bg-indigo-600 text-white font-medium shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Right Controls: Master Volume, Theme selector, Zen Mode, Help */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Master Volume Slider */}
        <div className="hidden sm:flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-xl border border-white/10">
          <button
            onClick={onToggleMasterMute}
            className="text-slate-400 hover:text-white transition-colors cursor-pointer"
            title={isMasterMuted ? 'Unmute (M)' : 'Mute (M)'}
          >
            {isMasterMuted || masterVolume === 0 ? (
              <VolumeX className="w-4 h-4 text-red-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-indigo-400" />
            )}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={isMasterMuted ? 0 : masterVolume}
            onChange={(e) => onMasterVolumeChange(parseFloat(e.target.value))}
            className="w-16 md:w-24 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        {/* Theme Picker Dropdown */}
        <div className="relative group">
          <button
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 transition-all flex items-center gap-1.5 text-xs cursor-pointer"
            title="Change Theme"
          >
            <Palette className="w-4 h-4" />
          </button>
          <div className="absolute right-0 mt-2 w-44 py-2 bg-[#121420] border border-white/15 rounded-xl shadow-2xl backdrop-blur-xl opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all duration-200 z-50">
            <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 border-b border-white/10 mb-1">
              Themes
            </div>
            {THEMES.map((th) => (
              <button
                key={th.id}
                onClick={() => onThemeChange(th.id)}
                className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between transition-colors cursor-pointer ${
                  currentTheme === th.id
                    ? 'bg-indigo-600/20 text-indigo-300 font-medium'
                    : 'text-slate-300 hover:bg-white/5'
                }`}
              >
                <span>{th.label}</span>
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: th.dotColor }}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Fullscreen Zen Mode */}
        <button
          onClick={onToggleFullscreen}
          className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 transition-all cursor-pointer"
          title={isFullscreen ? 'Exit Fullscreen (F)' : 'Fullscreen Zen Mode (F)'}
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>

        {/* Keyboard Shortcuts Modal */}
        <button
          onClick={onOpenShortcuts}
          className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 transition-all cursor-pointer"
          title="Keyboard Shortcuts (?)"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
