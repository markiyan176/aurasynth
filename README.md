# AuraSynth 🌌

> **Generative Ambient Soundscape & Mindful Focus Workspace**

AuraSynth is an interactive, browser-based ambient acoustic studio and productivity environment designed to cultivate deep work, flow state, meditation, and relaxation.

---

## ✨ Features

- **Procedural Web Audio Engine**: Zero external audio asset dependencies — 100% synthesized in real-time with Web Audio API.
  - **Binaural Brainwave Entrainment**: Alpha (10 Hz for flow), Theta (6 Hz for meditation), Delta (2.5 Hz for sleep), Beta (18 Hz for alertness), and Gamma (40 Hz for peak cognition).
  - **9 Ambient Layers**: Gentle Rain, Ocean Surf, Pine Campfire, Tibetan Singing Bowls, Celestial Synthesizer Chords, Forest Crickets, Brownian Noise, Pink Noise, and Binaural Beats.
  - **Spatial Mixer**: Individual volume faders, stereo panning, and channel mute controls.
- **Dynamic Audio Visualizers**:
  - **Waveform Horizon**: Multi-layer flowing gradient bezier curves.
  - **Cosmic Nebula**: Reactive constellation particle physics reacting to acoustic frequency bins.
  - **Radial Mandala**: 64-band circular audio spectrum mandala.
  - **Zen Ripple**: Concentric pulsing ripples with glowing center orb.
- **Productivity & Mindfulness Suite**:
  - **Focus Timer**: Pomodoro (25/5), Deep Flow (50m), custom presets, circular SVG progress, and crystal singing bowl chime alerts.
  - **Mindful Box Breathing**: Box Breathing (4-4-4-4), 4-7-8 Relaxation, Coherence (5-5), and Awaken cadences with animated pulsing visualizer.
  - **Zen Scratchpad**: Distraction-free markdown notepad with live word count, auto-save to `localStorage`, and Markdown export.
  - **Priority Tasks**: Checklist with priority badges, filter tabs, and confetti celebrations upon completion.
- **Aesthetics & Keyboard Controls**:
  - 6 Glassmorphic themes (Obsidian Glow, Cyber Nebula, Sunset Amber, Emerald Forest, Electric Cyan, Pure Zen).
  - Fullscreen Zen Mode (`F`) for distraction-free focus.
  - Keyboard shortcuts (`Space` to play/pause, `M` to mute, `1-6` for presets, `?` for cheat-sheet).

---

## 🛠 Tech Stack

- **Framework**: React 19 + TypeScript
- **Bundler**: Vite 8
- **Styling**: Tailwind CSS v4 + Glassmorphism
- **Icons**: Lucide React
- **Audio Synthesis**: Web Audio API (`AudioContext`, `OscillatorNode`, `BiquadFilterNode`, `StereoPannerNode`, `DynamicsCompressorNode`, `AnalyserNode`)
- **Effects**: HTML5 Canvas + Canvas-Confetti

---

## 🚀 Getting Started

### Prerequisites

- Node.js (v18+)
- npm or yarn or pnpm

### Installation

```bash
# Clone the repository
git clone https://github.com/markiyan176/aurasynth.git

# Navigate to directory
cd aurasynth

# Install dependencies
npm install

# Start local dev server
npm run dev
```

### Production Build

```bash
npm run build
npm run preview
```

---

## 📜 License

MIT License © 2026 Markiyan
