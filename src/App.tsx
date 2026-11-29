import { useState, useEffect, useCallback, useMemo } from 'react';
import { AudioEngine, INITIAL_CHANNELS } from './audio/AudioEngine';
import { PRESET_SOUNDSCAPES } from './audio/presets';
import type {
  AppTheme,
  BinauralMode,
  PresetSoundscape,
  SoundChannel,
  SoundChannelId,
  VisualizerMode
} from './audio/types';
import { Navbar } from './components/Navbar';
import { VisualizerCanvas } from './components/visualizer/VisualizerCanvas';
import { PresetsBar } from './components/PresetsBar';
import { SoundMixer } from './components/SoundMixer';
import { Timer } from './components/Timer';
import { BreathingGuide } from './components/BreathingGuide';
import { ZenNotes } from './components/ZenNotes';
import { FocusTasks } from './components/FocusTasks';
import { ShortcutsModal } from './components/ShortcutsModal';
import { AgentWorkspacePanel } from './components/AgentWorkspacePanel';
import { Play, Pause, Maximize2, Minimize2, Sparkles } from 'lucide-react';

export function App() {
  const audioEngine = useMemo(() => AudioEngine.getInstance(), []);

  const [channels, setChannels] = useState<SoundChannel[]>(INITIAL_CHANNELS);
  const [isPlaying, setIsPlaying] = useState(false);
  const [masterVolume, setMasterVolume] = useState(0.8);
  const [isMasterMuted, setIsMasterMuted] = useState(false);
  const [currentTheme, setCurrentTheme] = useState<AppTheme>('default');
  const [visualizerMode, setVisualizerMode] = useState<VisualizerMode>('waveform');
  const [activePresetId, setActivePresetId] = useState<string | null>('deep-focus');
  const [binauralMode, setBinauralMode] = useState<BinauralMode>('alpha');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isZenOverlayActive, setIsZenOverlayActive] = useState(false);

  // Apply theme to document
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', currentTheme);
  }, [currentTheme]);

  // Handle Play/Pause
  const handleTogglePlay = useCallback(() => {
    const nextState = audioEngine.togglePlay(channels);
    setIsPlaying(nextState);
  }, [audioEngine, channels]);

  // Master Volume Change
  const handleMasterVolumeChange = useCallback(
    (vol: number) => {
      setMasterVolume(vol);
      audioEngine.setMasterVolume(vol);
      if (isMasterMuted && vol > 0) {
        setIsMasterMuted(false);
        audioEngine.setMasterMuted(false);
      }
    },
    [audioEngine, isMasterMuted]
  );

  // Master Mute Toggle
  const handleToggleMasterMute = useCallback(() => {
    const next = !isMasterMuted;
    setIsMasterMuted(next);
    audioEngine.setMasterMuted(next);
  }, [audioEngine, isMasterMuted]);

  // Channel Volume Change
  const handleChannelVolumeChange = useCallback(
    (id: SoundChannelId, volume: number) => {
      setChannels((prev) => {
        const next = prev.map((ch) => (ch.id === id ? { ...ch, volume } : ch));
        const updated = next.find((ch) => ch.id === id);
        if (updated) {
          audioEngine.updateChannel(updated);
        }
        return next;
      });
      setActivePresetId(null);
    },
    [audioEngine]
  );

  // Channel Mute Toggle
  const handleChannelMuteToggle = useCallback(
    (id: SoundChannelId) => {
      setChannels((prev) => {
        const next = prev.map((ch) =>
          ch.id === id ? { ...ch, isMuted: !ch.isMuted } : ch
        );
        const updated = next.find((ch) => ch.id === id);
        if (updated) {
          audioEngine.updateChannel(updated);
        }
        return next;
      });
    },
    [audioEngine]
  );

  // Channel Pan Change
  const handleChannelPanChange = useCallback(
    (id: SoundChannelId, pan: number) => {
      setChannels((prev) => {
        const next = prev.map((ch) => (ch.id === id ? { ...ch, pan } : ch));
        const updated = next.find((ch) => ch.id === id);
        if (updated) {
          audioEngine.updateChannel(updated);
        }
        return next;
      });
    },
    [audioEngine]
  );

  // Binaural Mode Change
  const handleBinauralModeChange = useCallback(
    (mode: BinauralMode) => {
      setBinauralMode(mode);
      audioEngine.setBinauralMode(mode);
    },
    [audioEngine]
  );

  // Select Preset Soundscape
  const handleSelectPreset = useCallback(
    (preset: PresetSoundscape) => {
      setActivePresetId(preset.id);
      if (preset.theme) {
        setCurrentTheme(preset.theme as AppTheme);
      }
      if (preset.visualizerMode) {
        setVisualizerMode(preset.visualizerMode);
      }
      if (preset.binauralMode) {
        setBinauralMode(preset.binauralMode);
        audioEngine.setBinauralMode(preset.binauralMode);
      }

      setChannels((prev) => {
        const next = prev.map((ch) => {
          const targetVol = preset.volumes[ch.id] ?? 0;
          return { ...ch, volume: targetVol, isMuted: false };
        });

        // Update all channels in audio engine
        next.forEach((ch) => audioEngine.updateChannel(ch));
        return next;
      });

      // Auto start playback if paused
      if (!isPlaying) {
        audioEngine.play(
          channels.map((ch) => ({
            ...ch,
            volume: preset.volumes[ch.id] ?? 0,
            isMuted: false
          }))
        );
        setIsPlaying(true);
      }
    },
    [audioEngine, channels, isPlaying]
  );

  // Toggle Fullscreen
  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch(() => {});
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      }).catch(() => {});
    }
  }, []);

  // Keyboard Shortcuts Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore when inside input/textarea
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleMasterMute();
      } else if (e.key === 'f' || e.key === 'F') {
        handleToggleFullscreen();
      } else if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        setIsShortcutsOpen((o) => !o);
      } else if (e.key >= '1' && e.key <= '6') {
        const idx = parseInt(e.key, 10) - 1;
        if (PRESET_SOUNDSCAPES[idx]) {
          handleSelectPreset(PRESET_SOUNDSCAPES[idx]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleTogglePlay, handleToggleMasterMute, handleToggleFullscreen, handleSelectPreset]);

  // Fullscreen change listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  return (
    <div className="relative min-h-screen flex flex-col selection:bg-indigo-500/30 overflow-x-hidden">
      {/* Background Interactive Visualizer Canvas */}
      <VisualizerCanvas
        analyser={audioEngine.getAnalyser()}
        isPlaying={isPlaying}
        mode={visualizerMode}
      />

      {/* Top Glass Navigation Bar */}
      <Navbar
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        masterVolume={masterVolume}
        onMasterVolumeChange={handleMasterVolumeChange}
        isMasterMuted={isMasterMuted}
        onToggleMasterMute={handleToggleMasterMute}
        currentTheme={currentTheme}
        onThemeChange={setCurrentTheme}
        visualizerMode={visualizerMode}
        onVisualizerModeChange={setVisualizerMode}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
      />

      {/* Main App Container */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 space-y-6">
        {/* Curated Soundscape Presets */}
        <PresetsBar
          activePresetId={activePresetId}
          onSelectPreset={handleSelectPreset}
        />

        {/* 2-Column Responsive Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Soundscape Mixer (7 cols on desktop) */}
          <div className="lg:col-span-7 space-y-6">
            <SoundMixer
              channels={channels}
              isPlaying={isPlaying}
              onVolumeChange={handleChannelVolumeChange}
              onMuteToggle={handleChannelMuteToggle}
              onPanChange={handleChannelPanChange}
              binauralMode={binauralMode}
              onBinauralModeChange={handleBinauralModeChange}
            />
          </div>

          {/* Right Column: Focus Tools (5 cols on desktop) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Top Grid: Pomodoro Timer & Mindful Breathing */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Timer onPlayChime={(pitch) => audioEngine.playChime(pitch)} />
              <BreathingGuide onPlayChime={(pitch) => audioEngine.playChime(pitch)} />
            </div>

            {/* Bottom Grid: Zen Scratchpad & Focus Objectives */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ZenNotes />
              <FocusTasks />
            </div>
          </div>
        </div>

        {/* Multi-Agent Coursework Panel: Hybrid RAG + BudgetLedger + Verifier Judge + MCP */}
        <AgentWorkspacePanel onSelectPreset={handleSelectPreset} />
      </main>

      {/* Floating Zen Mode Trigger (Minimal distraction-free HUD) */}
      <div className="fixed bottom-6 right-6 z-40">
        <button
          onClick={() => setIsZenOverlayActive(!isZenOverlayActive)}
          className="p-3 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-xl shadow-indigo-600/30 hover:scale-110 transition-all flex items-center justify-center cursor-pointer"
          title="Distraction-Free Zen View"
        >
          <Sparkles className="w-5 h-5" />
        </button>
      </div>

      {/* Distraction-free Zen Mode Minimal Overlay */}
      {isZenOverlayActive && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-2xl flex flex-col items-center justify-center p-6 animate-fade-in">
          <button
            onClick={() => setIsZenOverlayActive(false)}
            className="absolute top-6 right-6 px-4 py-2 rounded-xl bg-white/10 text-white text-xs font-semibold hover:bg-white/20 transition-all cursor-pointer"
          >
            Exit Zen Overlay (Esc)
          </button>

          <div className="text-center space-y-6 max-w-lg">
            <h2 className="text-3xl sm:text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-300 via-purple-300 to-pink-300">
              Deep Flow State
            </h2>
            <p className="text-sm text-slate-400">
              Immerse yourself in acoustic harmony. Close external tabs and breathe.
            </p>

            <div className="flex items-center justify-center gap-4 pt-4">
              <button
                onClick={handleTogglePlay}
                className="px-6 py-3 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-medium text-sm flex items-center gap-2 shadow-lg shadow-indigo-500/30 hover:scale-105 transition-all cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isPlaying ? 'Pause Audio' : 'Resume Audio'}</span>
              </button>

              <button
                onClick={handleToggleFullscreen}
                className="p-3 rounded-full bg-white/10 text-white hover:bg-white/20 transition-all cursor-pointer"
                title="Toggle Fullscreen"
              >
                {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="relative z-10 w-full glass-nav border-t border-white/5 py-4 px-6 text-center text-xs text-slate-500 mt-12">
        <div className="flex flex-col sm:flex-row items-center justify-between max-w-7xl mx-auto gap-2">
          <span>AuraSynth © 2026 • Generative Audio Synthesizer & Mindful Workspace</span>
          <span className="text-slate-400">Press <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-indigo-300 font-mono text-[10px]">Space</kbd> to toggle audio • <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-indigo-300 font-mono text-[10px]">?</kbd> for shortcuts</span>
        </div>
      </footer>

      {/* Keyboard Shortcuts Dialog */}
      <ShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />
    </div>
  );
}
export default App;
