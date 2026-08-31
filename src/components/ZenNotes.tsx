import React, { useState, useEffect } from 'react';
import { FileText, Copy, Download, Trash2, Check, Sparkles } from 'lucide-react';

const STORAGE_KEY = 'aurasynth_zen_notes';

export const ZenNotes: React.FC = () => {
  const [content, setContent] = useState<string>(() => {
    return (
      localStorage.getItem(STORAGE_KEY) ||
      '# My Zen Focus Space\n\n- [x] Clear mind & set intention\n- [ ] Deep flow block (50 min)\n- [ ] Reflect and capture breakthroughs\n\nWrite freely. Everything auto-saves locally.'
    );
  });

  const [copied, setCopied] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, content);
  }, [content]);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aurasynth-notes-${new Date().toISOString().slice(0, 10)}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleClear = () => {
    if (window.confirm('Clear all notes?')) {
      setContent('');
    }
  };

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
  const charCount = content.length;
  const readTime = Math.ceil(wordCount / 200);

  return (
    <div className="glass-panel rounded-2xl p-5 flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-3">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-purple-400" />
          <h3 className="text-sm font-semibold text-white">Zen Scratchpad</h3>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={handleCopy}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            title="Copy to Clipboard"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>
          <button
            onClick={handleDownload}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            title="Export Markdown"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            onClick={handleClear}
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-white/5 transition-colors cursor-pointer"
            title="Clear Scratchpad"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Textarea */}
      <div className="flex-1 min-h-[140px] relative">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Capture your thoughts, ideas, or markdown notes here..."
          className="w-full h-full bg-transparent resize-none outline-none text-xs sm:text-sm text-slate-200 placeholder-slate-500 font-sans leading-relaxed custom-scrollbar p-1"
        />
      </div>

      {/* Footer Info */}
      <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
        <div className="flex items-center gap-2.5">
          <span>{wordCount} words</span>
          <span>•</span>
          <span>{charCount} chars</span>
          <span>•</span>
          <span>{readTime}m read</span>
        </div>
        <div className="flex items-center gap-1 text-[10px] text-slate-500">
          <Sparkles className="w-3 h-3 text-indigo-400/70" />
          <span>Auto-saved</span>
        </div>
      </div>
    </div>
  );
};
