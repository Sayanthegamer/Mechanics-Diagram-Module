import React from 'react';
import {
  Play,
  Pause,
  StepForward,
  RotateCcw,
  Sun,
  Moon,
  PanelLeft,
  SlidersHorizontal,
  Atom,
} from 'lucide-react';

interface TopBarProps {
  isPlaying: boolean;
  speed: number;
  theme: 'dark' | 'light';
  activeTitle: string;
  activeChapter: string;
  onTogglePlay: () => void;
  onStep: () => void;
  onReset: () => void;
  onSpeedChange: (speed: number) => void;
  onToggleTheme: () => void;
  onToggleLeftSidebar: () => void;
  onToggleRightPanel: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  isPlaying,
  speed,
  theme,
  activeTitle,
  activeChapter,
  onTogglePlay,
  onStep,
  onReset,
  onSpeedChange,
  onToggleTheme,
  onToggleLeftSidebar,
  onToggleRightPanel,
}) => {
  return (
    <header className="h-14 shrink-0 flex items-center justify-between px-4 border-b border-[var(--border-hairline)] bg-[var(--bg-sidebar)] select-none">
      {/* Left: Brand & Active Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onToggleLeftSidebar}
          className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-raised)] transition-colors duration-150"
          title="Toggle chapter sidebar"
          aria-label="Toggle chapter sidebar"
        >
          <PanelLeft className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[var(--bg-raised)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--accent)]">
            <Atom className="w-4 h-4" strokeWidth={1.75} />
          </div>
          <span className="text-[15px] font-medium tracking-tight text-[var(--text-primary)] whitespace-nowrap">
            JEE Physics Lab
          </span>
        </div>

        <span className="hidden md:inline text-[var(--border-strong)]">/</span>
        <div className="hidden md:flex items-center gap-2 text-[13px] truncate">
          <span className="text-[var(--text-muted)] truncate">{activeChapter}</span>
          <span className="text-[var(--border-strong)]">·</span>
          <span className="text-[var(--text-primary)] font-medium truncate">{activeTitle}</span>
        </div>
      </div>

      {/* Center / Right: Playback Instrument Controls */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-page)] border border-[var(--border-hairline)]">
          <button
            onClick={onTogglePlay}
            className="h-7 px-3 rounded-md inline-flex items-center gap-1.5 text-[13px] font-medium bg-[var(--text-primary)] text-[var(--bg-page)] hover:opacity-90 active:scale-[0.98] transition-[opacity,transform] duration-150"
            title="Play or pause (Space)"
          >
            {isPlaying ? (
              <Pause className="w-3.5 h-3.5" strokeWidth={1.75} />
            ) : (
              <Play className="w-3.5 h-3.5" strokeWidth={1.75} />
            )}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          <button
            onClick={onStep}
            className="h-7 px-2.5 rounded-md inline-flex items-center gap-1.5 text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-raised)] transition-colors duration-150"
            title="Step one frame"
          >
            <StepForward className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span className="hidden sm:inline">Step</span>
          </button>

          <button
            onClick={onReset}
            className="h-7 px-2.5 rounded-md inline-flex items-center gap-1.5 text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-raised)] transition-colors duration-150"
            title="Reset simulation (R)"
          >
            <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>

        {/* Speed control */}
        <div className="hidden lg:flex items-center gap-2.5 h-9 px-3 rounded-lg bg-[var(--bg-page)] border border-[var(--border-hairline)]">
          <span className="text-[12px] text-[var(--text-muted)]">Speed</span>
          <input
            type="range"
            min={0.1}
            max={2.0}
            step={0.1}
            value={speed}
            onChange={(e) => onSpeedChange(parseFloat(e.target.value))}
            className="lab-slider !w-20"
            aria-label="Simulation speed"
          />
          <span className="text-[12px] font-mono tabular-nums text-[var(--text-primary)] w-8 text-right">
            {speed.toFixed(1)}x
          </span>
        </div>

        <button
          onClick={onToggleTheme}
          className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-raised)] transition-colors duration-150"
          title="Toggle light or dark theme"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4" strokeWidth={1.5} />
          ) : (
            <Moon className="w-4 h-4" strokeWidth={1.5} />
          )}
        </button>

        <button
          onClick={onToggleRightPanel}
          className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-raised)] transition-colors duration-150"
          title="Toggle inspector panel"
          aria-label="Toggle inspector panel"
        >
          <SlidersHorizontal className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>
    </header>
  );
};
