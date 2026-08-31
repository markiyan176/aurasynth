import React, { useState, useEffect, useRef } from 'react';
import { Wind, Play, Pause, RotateCcw } from 'lucide-react';
import type { BreathingTechnique } from '../audio/types';

interface BreathingGuideProps {
  onPlayChime: (pitch?: 'low' | 'med' | 'high') => void;
}

interface Step {
  name: string;
  duration: number;
  color: string;
}

const TECHNIQUES: Record<
  BreathingTechnique,
  { label: string; desc: string; steps: Step[] }
> = {
  box: {
    label: 'Box Breathing (4-4-4-4)',
    desc: 'Navy SEAL method for instant calm & laser focus',
    steps: [
      { name: 'Inhale', duration: 4, color: '#6366f1' },
      { name: 'Hold', duration: 4, color: '#a855f7' },
      { name: 'Exhale', duration: 4, color: '#06b6d4' },
      { name: 'Hold', duration: 4, color: '#3b82f6' }
    ]
  },
  relax_478: {
    label: '4-7-8 Relaxation',
    desc: 'Soothes the nervous system & reduces anxiety',
    steps: [
      { name: 'Inhale', duration: 4, color: '#10b981' },
      { name: 'Hold', duration: 7, color: '#6366f1' },
      { name: 'Exhale', duration: 8, color: '#06b6d4' }
    ]
  },
  coherence: {
    label: 'Resonance (5-5)',
    desc: 'Balances heart rate variability and mental clarity',
    steps: [
      { name: 'Inhale', duration: 5, color: '#f59e0b' },
      { name: 'Exhale', duration: 5, color: '#10b981' }
    ]
  },
  energize: {
    label: 'Awaken (2-1-2-1)',
    desc: 'Quick rhythmic cadence to boost alertness',
    steps: [
      { name: 'Inhale', duration: 2, color: '#ec4899' },
      { name: 'Hold', duration: 1, color: '#f59e0b' },
      { name: 'Exhale', duration: 2, color: '#8b5cf6' },
      { name: 'Rest', duration: 1, color: '#6366f1' }
    ]
  }
};

export const BreathingGuide: React.FC<BreathingGuideProps> = ({ onPlayChime }) => {
  const [technique, setTechnique] = useState<BreathingTechnique>('box');
  const [isActive, setIsActive] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [stepCountdown, setStepCountdown] = useState(4);
  const [totalCycles, setTotalCycles] = useState(0);

  const timerRef = useRef<number | null>(null);

  const currentSteps = TECHNIQUES[technique].steps;
  const currentStep = currentSteps[stepIndex];

  useEffect(() => {
    if (!isActive) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = window.setInterval(() => {
      setStepCountdown((prev) => {
        if (prev <= 1) {
          // Advance to next step
          const nextIndex = (stepIndex + 1) % currentSteps.length;
          if (nextIndex === 0) {
            setTotalCycles((c) => c + 1);
          }
          setStepIndex(nextIndex);
          onPlayChime('low');
          return currentSteps[nextIndex].duration;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, stepIndex, currentSteps, onPlayChime]);

  const handleSelectTechnique = (tech: BreathingTechnique) => {
    setIsActive(false);
    setTechnique(tech);
    setStepIndex(0);
    setStepCountdown(TECHNIQUES[tech].steps[0].duration);
  };

  const handleToggle = () => {
    if (!isActive) {
      onPlayChime('med');
    }
    setIsActive(!isActive);
  };

  const handleReset = () => {
    setIsActive(false);
    setStepIndex(0);
    setStepCountdown(currentSteps[0].duration);
  };

  // Determine circle scale based on breathing step
  let scaleClass = 'scale-100';
  if (currentStep.name === 'Inhale') {
    scaleClass = 'scale-125 duration-1000';
  } else if (currentStep.name === 'Exhale') {
    scaleClass = 'scale-75 duration-1000';
  } else {
    scaleClass = 'scale-100 duration-500';
  }

  return (
    <div className="glass-panel rounded-2xl p-5 flex flex-col items-center justify-between relative overflow-hidden h-full">
      {/* Header */}
      <div className="w-full flex items-center justify-between pb-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <Wind className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-semibold text-white">Mindful Breathing</h3>
        </div>
        <div className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-xs font-mono">
          {totalCycles} cycles
        </div>
      </div>

      {/* Technique selector */}
      <div className="grid grid-cols-2 gap-1.5 w-full my-3">
        {(['box', 'relax_478', 'coherence', 'energize'] as BreathingTechnique[]).map((t) => (
          <button
            key={t}
            onClick={() => handleSelectTechnique(t)}
            className={`px-2 py-1.5 rounded-lg text-xs font-medium transition-all text-left truncate ${
              technique === t
                ? 'bg-cyan-600/30 text-cyan-200 border border-cyan-500/40 font-semibold'
                : 'text-slate-400 hover:bg-white/5 border border-transparent'
            }`}
          >
            {TECHNIQUES[t].label.split(' ')[0]} {TECHNIQUES[t].label.split(' ')[1]}
          </button>
        ))}
      </div>

      {/* Animated Breathing Orb */}
      <div className="relative my-4 flex items-center justify-center w-40 h-40">
        {/* Outer glowing aura */}
        <div
          className={`absolute inset-0 rounded-full transition-all ease-in-out ${
            isActive ? scaleClass : 'scale-100'
          }`}
          style={{
            background: `radial-gradient(circle, ${currentStep.color}40 0%, transparent 70%)`,
            filter: 'blur(16px)',
            transitionDuration: `${currentStep.duration}s`
          }}
        />

        {/* Breathing Circle */}
        <div
          className={`w-28 h-28 rounded-full border-2 flex flex-col items-center justify-center transition-all ease-in-out shadow-lg ${
            isActive ? scaleClass : 'scale-100'
          }`}
          style={{
            borderColor: currentStep.color,
            backgroundColor: `${currentStep.color}15`,
            boxShadow: `0 0 25px ${currentStep.color}50`,
            transitionDuration: `${currentStep.duration}s`
          }}
        >
          <span className="text-lg font-bold text-white tracking-wide">
            {isActive ? currentStep.name : 'Ready'}
          </span>
          <span className="text-2xl font-mono font-bold text-cyan-200 mt-0.5">
            {isActive ? `${stepCountdown}s` : '—'}
          </span>
        </div>
      </div>

      <p className="text-[11px] text-slate-400 text-center line-clamp-1 mb-2">
        {TECHNIQUES[technique].desc}
      </p>

      {/* Controls */}
      <div className="flex items-center gap-3 w-full">
        <button
          onClick={handleToggle}
          className={`flex-1 py-2 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-all shadow-md ${
            isActive
              ? 'bg-amber-600/30 text-amber-300 border border-amber-500/40 hover:bg-amber-600/40'
              : 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-cyan-600/30'
          }`}
        >
          {isActive ? (
            <>
              <Pause className="w-4 h-4 fill-current" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current ml-0.5" />
              <span>Begin Session</span>
            </>
          )}
        </button>

        <button
          onClick={handleReset}
          className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white border border-white/10 transition-colors"
          title="Reset Breathing"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
