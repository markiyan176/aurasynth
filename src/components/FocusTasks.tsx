import React, { useState, useEffect } from 'react';
import { CheckSquare, Plus, Trash2, CheckCircle2, Circle, Flag } from 'lucide-react';
import confetti from 'canvas-confetti';
import type { TaskItem } from '../audio/types';

const STORAGE_KEY = 'aurasynth_focus_tasks';

export const FocusTasks: React.FC = () => {
  const [tasks, setTasks] = useState<TaskItem[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (_) {}
    }
    return [
      { id: '1', text: 'Define top 3 goals for today', completed: true, priority: 'high', createdAt: Date.now() - 3600000 },
      { id: '2', text: 'Deep work sprint (no distractions)', completed: false, priority: 'high', createdAt: Date.now() - 1800000 },
      { id: '3', text: 'Hydrate & 5 min box breathing', completed: false, priority: 'medium', createdAt: Date.now() }
    ];
  });

  const [inputText, setInputText] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks]);

  const handleAddTask = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim()) return;

    const newTask: TaskItem = {
      id: Date.now().toString(),
      text: inputText.trim(),
      completed: false,
      priority,
      createdAt: Date.now()
    };

    setTasks([newTask, ...tasks]);
    setInputText('');
  };

  const handleToggleTask = (id: string) => {
    setTasks(
      tasks.map((t) => {
        if (t.id === id) {
          const nextCompleted = !t.completed;
          if (nextCompleted) {
            confetti({
              particleCount: 50,
              spread: 60,
              origin: { y: 0.7 }
            });
          }
          return { ...t, completed: nextCompleted };
        }
        return t;
      })
    );
  };

  const handleDeleteTask = (id: string) => {
    setTasks(tasks.filter((t) => t.id !== id));
  };

  const filteredTasks = tasks.filter((t) => {
    if (filter === 'active') return !t.completed;
    if (filter === 'completed') return t.completed;
    return true;
  });

  const completedCount = tasks.filter((t) => t.completed).length;

  return (
    <div className="glass-panel rounded-2xl p-5 flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-3">
        <div className="flex items-center gap-2">
          <CheckSquare className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-semibold text-white">Focus Objectives</h3>
        </div>

        <div className="flex items-center gap-1">
          {(['all', 'active', 'completed'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-medium capitalize transition-all ${
                filter === f
                  ? 'bg-emerald-500/20 text-emerald-300 font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Input Form */}
      <form onSubmit={handleAddTask} className="flex items-center gap-2 mb-3">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Add high-leverage task..."
          className="flex-1 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
        />

        {/* Priority cycle button */}
        <button
          type="button"
          onClick={() =>
            setPriority((p) => (p === 'low' ? 'medium' : p === 'medium' ? 'high' : 'low'))
          }
          className={`p-1.5 rounded-xl border transition-colors ${
            priority === 'high'
              ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
              : priority === 'medium'
              ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
              : 'bg-slate-500/20 border-slate-500/40 text-slate-300'
          }`}
          title={`Priority: ${priority}`}
        >
          <Flag className="w-3.5 h-3.5" />
        </button>

        <button
          type="submit"
          disabled={!inputText.trim()}
          className="p-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white transition-colors"
        >
          <Plus className="w-4 h-4" />
        </button>
      </form>

      {/* Task List */}
      <div className="flex-1 overflow-y-auto space-y-2 max-h-[180px] pr-1 custom-scrollbar">
        {filteredTasks.length === 0 ? (
          <div className="text-center py-6 text-xs text-slate-500">
            No tasks found in this view.
          </div>
        ) : (
          filteredTasks.map((task) => (
            <div
              key={task.id}
              className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                task.completed
                  ? 'bg-white/2 border-white/5 opacity-60'
                  : 'bg-white/5 border-white/5 hover:border-white/15'
              }`}
            >
              <button
                onClick={() => handleToggleTask(task.id)}
                className="flex items-center gap-2.5 text-left flex-1"
              >
                {task.completed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-slate-400 hover:text-white shrink-0" />
                )}
                <span
                  className={`text-xs ${
                    task.completed ? 'line-through text-slate-400' : 'text-slate-200'
                  }`}
                >
                  {task.text}
                </span>
              </button>

              <div className="flex items-center gap-1.5 ml-2">
                <span
                  className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-md ${
                    task.priority === 'high'
                      ? 'bg-rose-500/20 text-rose-300'
                      : task.priority === 'medium'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-slate-500/20 text-slate-300'
                  }`}
                >
                  {task.priority}
                </span>
                <button
                  onClick={() => handleDeleteTask(task.id)}
                  className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Progress Footer */}
      <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400 mt-2">
        <span>
          {completedCount} of {tasks.length} completed
        </span>
        <div className="w-24 bg-white/10 h-1.5 rounded-full overflow-hidden">
          <div
            className="bg-emerald-500 h-full transition-all duration-300"
            style={{
              width: `${tasks.length > 0 ? (completedCount / tasks.length) * 100 : 0}%`
            }}
          />
        </div>
      </div>
    </div>
  );
};
