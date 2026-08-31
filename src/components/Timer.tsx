import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Bell, CheckCircle2, Clock } from 'lucide-react';
import confetti from 'canvas-confetti';
import type { TimerMode } from '../audio/types';

interface TimerProps {
  onPlayChime: (pitch?: 'low' | 'med' | 'high') => void;
}

const TIMER_PRESETS: { mode: TimerMode; label: string; minutes: number }[] = [
  { mode: 'pomodoro', label: 'Pomodoro', minutes: 25 },
  { mode: 'short_break', label: 'Short Break', minutes: 5 },
  { mode: 'long_break', label: 'Long Break', minutes: 15 },
  { mode: 'flow', label: 'Deep Flow', minutes: 50 }
];

export const Timer: React.FC<TimerProps> = ({ onPlayChime }) => {
  const [currentMode, setCurrentMode] = useState<TimerMode>('pomodoro');
  const [totalSeconds, setTotalSeconds] = useState(25 * 60);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [completedSessions, setCompletedSessions] = useState(0);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (isRunning) {
      timerRef.current = window.setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            setIsRunning(false);
            onPlayChime('high');

            if (currentMode === 'pomodoro' || currentMode === 'flow') {
              setCompletedSessions((s) => s + 1);
              confetti({
                particleCount: 80,
                spread: 70,
                origin: { y: 0.6 }
              });
            }

            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, currentMode, onPlayChime]);

  const handleSelectMode = (mode: TimerMode, minutes: number) => {
    setIsRunning(false);
    setCurrentMode(mode);
    setTotalSeconds(minutes * 60);
    setTimeLeft(minutes * 60);
  };

  const handleToggle = () => {
    if (timeLeft === 0) {
      setTimeLeft(totalSeconds);
    }
    setIsRunning(!isRunning);
  };

  const handleReset = () => {
    setIsRunning(false);
    setTimeLeft(totalSeconds);
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
  };

  const progress = totalSeconds > 0 ? ((totalSeconds - timeLeft) / totalSeconds) * 100 : 0;
  const radius = 68;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="glass-panel rounded-2xl p-5 flex flex-col items-center justify-between relative overflow-hidden h-full">
      {/* Header */}
      <div className="w-full flex items-center justify-between pb-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-indigo-400" />
          <h3 className="text-sm font-semibold text-white">Focus Timer</h3>
        </div>
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-mono">
          <CheckCircle2 className="w-3 h-3" />
          <span>{completedSessions} done</span>
        </div>
      </div>

      {/* Mode Pills */}
      <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10 my-3 w-full justify-between">
        {TIMER_PRESETS.map((p) => (
          <button
            key={p.mode}
            onClick={() => handleSelectMode(p.mode, p.minutes)}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              currentMode === p.mode
                ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Circular Progress Gauge */}
      <div className="relative flex items-center justify-center my-3">
        <svg className="w-44 h-44 -rotate-90 transform">
          {/* Background circle */}
          <circle
            cx="88"
            cy="88"
            r={radius}
            className="text-white/10"
            strokeWidth="8"
            stroke="currentColor"
            fill="transparent"
          />
          {/* Progress circle */}
          <circle
            cx="88"
            cy="88"
            r={radius}
            strokeWidth="8"
            stroke="url(#timerGradient)"
            fill="transparent"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-500"
          />
          <defs>
            <linearGradient id="timerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6366f1" />
              <stop offset="50%" stopColor="#a855f7" />
              <stop offset="100%" stopColor="#ec4899" />
            </linearGradient>
          </defs>
        </svg>

        {/* Center Time Display */}
        <div className="absolute flex flex-col items-center">
          <span className="text-3xl sm:text-4xl font-mono font-bold tracking-tight text-white glow-text">
            {formatTime(timeLeft)}
          </span>
          <span className="text-[11px] text-slate-400 capitalize mt-0.5">
            {currentMode.replace('_', ' ')}
          </span>
        </div>
      </div>

      {/* Control Actions */}
      <div className="flex items-center gap-3 w-full mt-2">
        <button
          onClick={handleToggle}
          className={`flex-1 py-2.5 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer ${
            isRunning
              ? 'bg-amber-600/30 text-amber-300 border border-amber-500/40 hover:bg-amber-600/40'
              : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30'
          }`}
        >
          {isRunning ? (
            <>
              <Pause className="w-4 h-4 fill-current" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current ml-0.5" />
              <span>{timeLeft === 0 ? 'Restart' : 'Start Focus'}</span>
            </>
          )}
        </button>

        <button
          onClick={handleReset}
          className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white border border-white/10 transition-colors cursor-pointer"
          title="Reset Timer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          onClick={() => onPlayChime('med')}
          className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white border border-white/10 transition-colors cursor-pointer"
          title="Test Bell Chime"
        >
          <Bell className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
