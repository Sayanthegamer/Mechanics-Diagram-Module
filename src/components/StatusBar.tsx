import React from 'react';
import type { TelemetrySnapshot } from '../engine/SimulationController';

interface StatusBarProps {
  telemetry: TelemetrySnapshot;
  isPlaying: boolean;
}

export const StatusBar: React.FC<StatusBarProps> = ({ telemetry, isPlaying }) => {
  return (
    <footer className="h-8 shrink-0 px-4 border-t border-[var(--border-hairline)] bg-[var(--bg-sidebar)] flex items-center justify-between text-[12px] select-none">
      <div className="flex items-center gap-5 overflow-x-auto">
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isPlaying ? 'bg-[var(--positive)]' : 'bg-[var(--text-muted)]'
            }`}
          />
          <span className="text-[var(--text-muted)]">Time</span>
          <span className="font-mono tabular-nums text-[var(--text-primary)]">
            {telemetry.time.toFixed(2)} s
          </span>
        </div>

        {telemetry.metrics.map((m, idx) => (
          <div key={idx} className="flex items-center gap-1.5 shrink-0">
            <span className="text-[var(--text-muted)]">{m.label}</span>
            <span className="font-mono tabular-nums text-[var(--text-primary)]">
              {m.value}
            </span>
          </div>
        ))}
      </div>

      <div className="hidden sm:flex items-center gap-3 text-[11px] text-[var(--text-muted)] shrink-0">
        <span className="inline-flex items-center gap-1">
          <span className="keycap">Space</span> Play
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="keycap">R</span> Reset
        </span>
      </div>
    </footer>
  );
};
