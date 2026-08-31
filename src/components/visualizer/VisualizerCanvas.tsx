import React, { useEffect, useRef } from 'react';
import type { VisualizerMode } from '../../audio/types';

interface VisualizerCanvasProps {
  analyser: AnalyserNode | null;
  isPlaying: boolean;
  mode: VisualizerMode;
  accentColor?: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  baseSize: number;
  color: string;
  angle: number;
  speed: number;
  distance: number;
}

export const VisualizerCanvas: React.FC<VisualizerCanvasProps> = ({
  analyser,
  isPlaying,
  mode,
  accentColor = '#6366f1'
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameId = useRef<number | null>(null);
  const particlesRef = useRef<Particle[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle high DPI displays
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
    };
    resize();

    window.addEventListener('resize', resize);

    // Initialize particles for Nebula mode
    const numParticles = 85;
    const particles: Particle[] = [];
    const colors = [accentColor, '#a855f7', '#ec4899', '#06b6d4', '#10b981', '#f59e0b'];

    for (let i = 0; i < numParticles; i++) {
      particles.push({
        x: Math.random() * canvas.clientWidth,
        y: Math.random() * canvas.clientHeight,
        vx: (Math.random() - 0.5) * 0.8,
        vy: (Math.random() - 0.5) * 0.8,
        size: Math.random() * 2.5 + 1.2,
        baseSize: Math.random() * 2.5 + 1.2,
        color: colors[Math.floor(Math.random() * colors.length)],
        angle: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.015 + 0.005,
        distance: Math.random() * 180 + 30
      });
    }
    particlesRef.current = particles;

    const bufferLength = analyser ? analyser.frequencyBinCount : 128;
    const dataArray = new Uint8Array(bufferLength);
    const timeDomainArray = new Uint8Array(bufferLength);

    let phase = 0;

    const render = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;

      let energy = 0;
      let bassEnergy = 0;

      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(dataArray);
        analyser.getByteTimeDomainData(timeDomainArray);

        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
          if (i < 8) bassEnergy += dataArray[i];
        }
        energy = sum / (bufferLength * 255);
        bassEnergy = bassEnergy / (8 * 255);
      } else {
        // Idle gentle breathing animation
        energy = 0.08 + Math.sin(phase * 0.5) * 0.04;
        bassEnergy = 0.05;
      }

      phase += 0.02;

      ctx.clearRect(0, 0, width, height);

      if (mode === 'nebula') {
        renderNebula(ctx, width, height, energy, bassEnergy, particlesRef.current);
      } else if (mode === 'waveform') {
        renderWaveform(ctx, width, height, energy, timeDomainArray, phase);
      } else if (mode === 'mandala') {
        renderMandala(ctx, width, height, energy, dataArray, phase);
      } else if (mode === 'zen_ripple') {
        renderZenRipple(ctx, width, height, energy, phase);
      }

      animFrameId.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animFrameId.current) {
        cancelAnimationFrame(animFrameId.current);
      }
      window.removeEventListener('resize', resize);
    };
  }, [analyser, isPlaying, mode, accentColor]);

  // Mode 1: Cosmic Nebula Particles with constellation links
  const renderNebula = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    energy: number,
    bassEnergy: number,
    particles: Particle[]
  ) => {
    const centerX = width / 2;
    const centerY = height / 2;

    // Center ambient glow
    const radial = ctx.createRadialGradient(
      centerX,
      centerY,
      10,
      centerX,
      centerY,
      Math.max(width, height) * 0.6
    );
    radial.addColorStop(0, `rgba(99, 102, 241, ${0.15 + bassEnergy * 0.25})`);
    radial.addColorStop(0.5, `rgba(168, 85, 247, ${0.05 + energy * 0.15})`);
    radial.addColorStop(1, 'rgba(10, 11, 16, 0)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, width, height);

    // Draw & update particles
    particles.forEach((p, idx) => {
      p.angle += p.speed * (1 + energy * 2.5);
      p.x = centerX + Math.cos(p.angle) * (p.distance + bassEnergy * 60);
      p.y = centerY + Math.sin(p.angle) * (p.distance * 0.7 + bassEnergy * 40);

      p.size = p.baseSize * (1 + energy * 1.8);

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 12 * (1 + energy);
      ctx.fill();

      // Connect nearby particles with luminous lines
      for (let j = idx + 1; j < particles.length; j++) {
        const p2 = particles[j];
        const dx = p.x - p2.x;
        const dy = p.y - p2.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 85) {
          const alpha = (1 - dist / 85) * (0.2 + energy * 0.5);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = `rgba(168, 85, 247, ${alpha})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    });
    ctx.shadowBlur = 0;
  };

  // Mode 2: Multi-layer Organic Waveform Horizon
  const renderWaveform = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    energy: number,
    timeData: Uint8Array,
    phase: number
  ) => {
    const layers = 3;
    const centerY = height * 0.55;

    for (let layer = 0; layer < layers; layer++) {
      ctx.beginPath();
      ctx.moveTo(0, height);

      const amp = (height * 0.15 + energy * height * 0.22) * (1 - layer * 0.25);
      const freq = 0.006 + layer * 0.003;
      const speed = phase * (1.2 + layer * 0.8);

      for (let x = 0; x <= width; x += 6) {
        const timeIndex = Math.floor((x / width) * timeData.length);
        const rawWave = isPlaying ? (timeData[timeIndex] - 128) / 128 : 0;
        const y = centerY + Math.sin(x * freq + speed) * amp + rawWave * 45 * (1 - layer * 0.2);
        ctx.lineTo(x, y);
      }

      ctx.lineTo(width, height);
      ctx.closePath();

      const gradient = ctx.createLinearGradient(0, centerY - amp, 0, height);
      if (layer === 0) {
        gradient.addColorStop(0, `rgba(99, 102, 241, ${0.45 + energy * 0.3})`);
        gradient.addColorStop(1, 'rgba(15, 23, 42, 0.0)');
      } else if (layer === 1) {
        gradient.addColorStop(0, `rgba(168, 85, 247, ${0.35 + energy * 0.3})`);
        gradient.addColorStop(1, 'rgba(15, 23, 42, 0.0)');
      } else {
        gradient.addColorStop(0, `rgba(236, 72, 153, ${0.25 + energy * 0.25})`);
        gradient.addColorStop(1, 'rgba(15, 23, 42, 0.0)');
      }

      ctx.fillStyle = gradient;
      ctx.fill();

      // Glowing top border line
      ctx.strokeStyle = layer === 0 ? '#818cf8' : layer === 1 ? '#c084fc' : '#f472b6';
      ctx.lineWidth = 2;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 10;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
  };

  // Mode 3: Radial Frequency Mandala
  const renderMandala = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    energy: number,
    dataArray: Uint8Array,
    phase: number
  ) => {
    const cx = width / 2;
    const cy = height / 2;
    const baseRadius = Math.min(width, height) * 0.22;
    const bars = 64;
    const angleStep = (Math.PI * 2) / bars;

    // Glowing core ring
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius * (1 + energy * 0.25), 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(168, 85, 247, ${0.6 + energy * 0.4})`;
    ctx.lineWidth = 3;
    ctx.shadowColor = '#a855f7';
    ctx.shadowBlur = 15;
    ctx.stroke();

    for (let i = 0; i < bars; i++) {
      const angle = i * angleStep + phase * 0.2;
      const dataIndex = Math.floor((i / bars) * (dataArray.length / 2));
      const val = isPlaying ? dataArray[dataIndex] / 255 : Math.sin(i * 0.3 + phase) * 0.2 + 0.2;

      const barLen = val * (Math.min(width, height) * 0.25);
      const x1 = cx + Math.cos(angle) * baseRadius;
      const y1 = cy + Math.sin(angle) * baseRadius;
      const x2 = cx + Math.cos(angle) * (baseRadius + barLen);
      const y2 = cy + Math.sin(angle) * (baseRadius + barLen);

      const hue = (i / bars) * 120 + 240; // Violet to Cyan range
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = `hsl(${hue}, 90%, 65%)`;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.shadowColor = `hsl(${hue}, 90%, 65%)`;
      ctx.shadowBlur = 8;
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  };

  // Mode 4: Minimal Zen Concentric Ripples
  const renderZenRipple = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    energy: number,
    phase: number
  ) => {
    const cx = width / 2;
    const cy = height / 2;
    const ringCount = 7;
    const maxRadius = Math.min(width, height) * 0.45;

    for (let r = 0; r < ringCount; r++) {
      const progress = ((phase * 0.4 + r / ringCount) % 1);
      const radius = progress * maxRadius;
      const alpha = (1 - progress) * (0.35 + energy * 0.65);

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(99, 102, 241, ${alpha})`;
      ctx.lineWidth = 2 * (1 + energy * 1.5);
      ctx.shadowColor = '#6366f1';
      ctx.shadowBlur = 10 * (1 - progress);
      ctx.stroke();
    }

    // Center glowing lotus orb
    ctx.beginPath();
    ctx.arc(cx, cy, 14 * (1 + energy * 0.5), 0, Math.PI * 2);
    ctx.fillStyle = '#c084fc';
    ctx.shadowColor = '#c084fc';
    ctx.shadowBlur = 20;
    ctx.fill();
    ctx.shadowBlur = 0;
  };

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-0 transition-opacity duration-700"
    />
  );
};
