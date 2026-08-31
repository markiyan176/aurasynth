import React from 'react';
import { PRESET_SOUNDSCAPES } from '../audio/presets';
import type { PresetSoundscape } from '../audio/types';
import { Wand2, Sparkles } from 'lucide-react';

interface PresetsBarProps {
  activePresetId: string | null;
  onSelectPreset: (preset: PresetSoundscape) => void;
}

export const PresetsBar: React.FC<PresetsBarProps> = ({
  activePresetId,
  onSelectPreset
}) => {
  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-5">
      <div className="flex items-center gap-2 mb-3.5">
        <Wand2 className="w-4 h-4 text-indigo-400" />
        <h2 className="text-sm font-semibold tracking-tight text-white uppercase tracking-wider text-xs">
          Curated Soundscapes
        </h2>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {PRESET_SOUNDSCAPES.map((preset) => {
          const isSelected = activePresetId === preset.id;
          return (
            <button
              key={preset.id}
              onClick={() => onSelectPreset(preset)}
              className={`p-3 rounded-xl text-left border transition-all duration-300 relative overflow-hidden group cursor-pointer ${
                isSelected
                  ? 'bg-gradient-to-b from-indigo-900/60 to-purple-950/60 border-indigo-400/60 shadow-lg shadow-indigo-950/50'
                  : 'bg-white/4 border-white/5 hover:bg-white/8 hover:border-white/15'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-white/10 text-indigo-300">
                  {preset.tag}
                </span>
                {isSelected && <Sparkles className="w-3.5 h-3.5 text-indigo-300 animate-pulse" />}
              </div>
              <h3 className="text-xs font-bold text-white group-hover:text-indigo-200 transition-colors line-clamp-1">
                {preset.name}
              </h3>
              <p className="text-[10px] text-slate-400 mt-1 line-clamp-1">
                {preset.subtitle}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
