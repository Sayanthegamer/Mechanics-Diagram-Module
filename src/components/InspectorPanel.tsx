import React, { useEffect, useState } from 'react';
import {
  Code2,
  Trash2,
  Eraser,
  Zap,
  ChevronDown,
  ChevronRight,
  Plus,
  Minus,
  DoorOpen,
  DoorClosed,
} from 'lucide-react';
import type { PhysicsConfig } from '../lib/types';
import type { SimulationItem } from '../data/catalog';
import { getControlsForConfig, getByPath, setByPath } from '../data/sliderSchemas';
import type { TruthTableData } from '../engine/SimulationController';

interface InspectorPanelProps {
  item: SimulationItem;
  config: PhysicsConfig;
  truthTable: TruthTableData | null;
  thermoState: {
    barrierClosed: boolean;
    activeProcess: 'none' | 'isothermal' | 'isobaric' | 'isochoric' | 'adiabatic';
  };
  selectedCircuitEl: string | null;
  onConfigChange: (next: PhysicsConfig) => void;
  onFireEmParticle: () => void;
  onAddEmCharge: (q: number) => void;
  onClearEmParticles: () => void;
  onToggleThermoBarrier: () => void;
  onSetThermoProcess: (
    proc: 'none' | 'isothermal' | 'isobaric' | 'isochoric' | 'adiabatic'
  ) => void;
  onDeleteLogic: () => void;
  onClearLogic: () => void;
}

const LOGIC_GATES = ['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR', 'SWITCH', 'BULB', 'CLOCK'];

const THERMO_PROCESSES: {
  id: 'none' | 'isothermal' | 'adiabatic' | 'isobaric' | 'isochoric';
  label: string;
}[] = [
  { id: 'none', label: 'Free' },
  { id: 'isothermal', label: 'Isothermal' },
  { id: 'adiabatic', label: 'Adiabatic' },
  { id: 'isobaric', label: 'Isobaric' },
  { id: 'isochoric', label: 'Isochoric' },
];

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  item,
  config,
  truthTable,
  thermoState,
  selectedCircuitEl,
  onConfigChange,
  onFireEmParticle,
  onAddEmCharge,
  onClearEmParticles,
  onToggleThermoBarrier,
  onSetThermoProcess,
  onDeleteLogic,
  onClearLogic,
}) => {
  const controls = getControlsForConfig(config);
  const [showCode, setShowCode] = useState(false);
  const [codeText, setCodeText] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);

  useEffect(() => {
    setCodeText(JSON.stringify(config, null, 2));
    setCodeError(null);
  }, [config]);

  const handleApplyCode = () => {
    try {
      const parsed = JSON.parse(codeText);
      setCodeError(null);
      onConfigChange(parsed);
    } catch (err: any) {
      setCodeError(err?.message || 'Invalid JSON syntax');
    }
  };

  return (
    <aside className="w-[296px] shrink-0 h-full flex flex-col border-l border-[var(--border-hairline)] bg-[var(--bg-sidebar)] overflow-y-auto">
      {/* Concept & JEE Formulas */}
      <div className="p-4 border-b border-[var(--border-hairline)] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[14px] font-medium text-[var(--text-primary)]">{item.title}</h2>
          <span className="text-[11px] font-mono text-[var(--text-muted)] shrink-0">
            {item.classLevel}
          </span>
        </div>
        <p className="text-[12px] leading-relaxed text-[var(--text-secondary)]">
          {item.description}
        </p>

        {item.formulas.length > 0 && (
          <div className="pt-1 space-y-1">
            {item.formulas.map((f, idx) => (
              <div
                key={idx}
                className="px-2.5 py-1.5 rounded-md bg-[var(--bg-page)] border border-[var(--border-hairline)] font-mono text-[11px] text-[var(--text-primary)]"
              >
                {f}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Special Context Actions: Electromagnetism */}
      {config.type === 'em' && (
        <div className="p-4 border-b border-[var(--border-hairline)] space-y-2">
          <button
            onClick={onFireEmParticle}
            className="w-full h-8 rounded-lg bg-[var(--accent)] text-white text-[13px] font-medium inline-flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-[0.98] transition-[opacity,transform] duration-150"
          >
            <Zap className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Fire test particle</span>
          </button>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              onClick={() => onAddEmCharge(2)}
              className="h-7 px-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] text-[11px] font-mono text-[var(--text-primary)] hover:border-[var(--accent)] inline-flex items-center justify-center gap-1 transition-colors duration-150"
            >
              <Plus className="w-3 h-3" strokeWidth={1.75} />
              <span>+q</span>
            </button>
            <button
              onClick={() => onAddEmCharge(-2)}
              className="h-7 px-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] text-[11px] font-mono text-[var(--text-primary)] hover:border-[var(--accent)] inline-flex items-center justify-center gap-1 transition-colors duration-150"
            >
              <Minus className="w-3 h-3" strokeWidth={1.75} />
              <span>−q</span>
            </button>
            <button
              onClick={onClearEmParticles}
              className="h-7 px-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center justify-center gap-1 transition-colors duration-150"
            >
              <Eraser className="w-3 h-3" strokeWidth={1.5} />
              <span>Clear</span>
            </button>
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            Drag charges or the particle gun directly; drag empty space to orbit 3D view.
          </p>
        </div>
      )}

      {/* Special Context Actions: Thermodynamics */}
      {config.type === 'thermo' && config.mode === 'diffusion' && (
        <div className="p-4 border-b border-[var(--border-hairline)] space-y-2">
          <div className="text-[12px] font-medium text-[var(--text-secondary)]">Chamber barrier</div>
          <button
            onClick={onToggleThermoBarrier}
            className="w-full h-8 rounded-lg bg-[var(--accent)] text-white text-[13px] font-medium inline-flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-[0.98] transition-[opacity,transform] duration-150"
          >
            {thermoState.barrierClosed ? (
              <>
                <DoorOpen className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Open barrier</span>
              </>
            ) : (
              <>
                <DoorClosed className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Close barrier</span>
              </>
            )}
          </button>
        </div>
      )}

      {config.type === 'thermo' && config.mode === 'piston-engine' && (
        <div className="p-4 border-b border-[var(--border-hairline)] space-y-2">
          <div className="text-[12px] font-medium text-[var(--text-secondary)]">Process constraint</div>
          <div className="grid grid-cols-2 gap-1.5">
            {THERMO_PROCESSES.map((proc) => {
              const active = thermoState.activeProcess === proc.id;
              return (
                <button
                  key={proc.id}
                  onClick={() => onSetThermoProcess(proc.id)}
                  className={`h-7 px-2 rounded-md border text-[11px] font-medium transition-colors duration-150 ${
                    active
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--text-primary)]'
                      : 'bg-[var(--bg-page)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {proc.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Special Context Hint: Circuit Oscilloscope Probe */}
      {config.type === 'circuit' && (
        <div className="p-4 border-b border-[var(--border-hairline)] space-y-1.5">
          <div className="text-[12px] font-medium text-[var(--text-secondary)]">Oscilloscope probe</div>
          <div className="px-2.5 py-1.5 rounded-md bg-[var(--bg-page)] border border-[var(--border-hairline)] font-mono text-[11px] text-[var(--text-primary)]">
            {selectedCircuitEl ? `Probing: ${selectedCircuitEl}` : 'Click any component to probe'}
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            Click a switch on the canvas to toggle it, or click any resistor, capacitor, or inductor to plot its live waveform.
          </p>
        </div>
      )}

      {/* Logic Sandbox Toolbox */}
      {config.type === 'semi-logic' && (
        <div className="p-4 border-b border-[var(--border-hairline)] space-y-3">
          <div className="text-[12px] font-medium text-[var(--text-secondary)]">Logic gates toolbox</div>
          <div className="grid grid-cols-3 gap-1.5">
            {LOGIC_GATES.map((gate) => (
              <div
                key={gate}
                draggable
                onDragStart={(e) => e.dataTransfer.setData('text/plain', gate)}
                className="h-8 rounded-md bg-[var(--bg-page)] border border-[var(--border-hairline)] hover:border-[var(--accent)] flex items-center justify-center font-mono text-[11px] text-[var(--text-primary)] cursor-grab active:cursor-grabbing transition-colors duration-150"
              >
                {gate}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={onDeleteLogic}
              className="h-7 px-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] text-[12px] text-[var(--text-secondary)] hover:text-[var(--negative)] inline-flex items-center justify-center gap-1.5 transition-colors duration-150"
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Delete</span>
            </button>
            <button
              onClick={onClearLogic}
              className="h-7 px-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] text-[12px] text-[var(--text-secondary)] hover:text-[var(--negative)] inline-flex items-center justify-center gap-1.5 transition-colors duration-150"
            >
              <Eraser className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Clear</span>
            </button>
          </div>
        </div>
      )}

      {/* Logic Truth Table */}
      {config.type === 'semi-logic' && truthTable && (
        <div className="p-4 border-b border-[var(--border-hairline)] space-y-2">
          <div className="text-[12px] font-medium text-[var(--text-secondary)]">Truth table</div>
          {truthTable.warning && (
            <p className="text-[11px] text-[var(--text-muted)]">{truthTable.warning}</p>
          )}
          {truthTable.headers.length > 0 && (
            <div className="max-h-40 overflow-y-auto rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)]">
              <table className="w-full text-center font-mono text-[11px] tabular-nums border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                    {truthTable.headers.map((h, i) => (
                      <th key={i} className="py-1 px-1.5 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {truthTable.rows.map((r, rIdx) => (
                    <tr
                      key={rIdx}
                      className={
                        r.active
                          ? 'bg-[var(--accent-soft)] text-[var(--text-primary)] font-medium'
                          : 'text-[var(--text-muted)] border-t border-[var(--border-hairline)]'
                      }
                    >
                      {r.cells.map((c, cIdx) => (
                        <td key={cIdx} className="py-1 px-1.5">
                          {c}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Parameters Section */}
      <div className="p-4 border-b border-[var(--border-hairline)] space-y-4">
        <div className="text-[12px] font-medium text-[var(--text-secondary)]">Parameters</div>
        {controls.length === 0 ? (
          <p className="text-[12px] text-[var(--text-muted)]">
            Interact directly with elements on the canvas or edit the JSON configuration below.
          </p>
        ) : (
          <div className="space-y-3.5">
            {controls.map((ctrl) => {
              const val = getByPath(config, ctrl.path);

              if (ctrl.kind === 'slider') {
                const numVal = typeof val === 'number' ? val : ctrl.min;
                return (
                  <div key={ctrl.path} className="space-y-1">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-[var(--text-secondary)]">{ctrl.label}</span>
                      <span className="font-mono tabular-nums text-[var(--text-primary)]">
                        {numVal.toFixed(ctrl.digits ?? 1)}
                        {ctrl.unit || ''}
                      </span>
                    </div>
                    <input
                      type="range"
                      className="lab-slider"
                      min={ctrl.min}
                      max={ctrl.max}
                      step={ctrl.step}
                      value={numVal}
                      onChange={(e) => {
                        const next = setByPath(config, ctrl.path, parseFloat(e.target.value));
                        onConfigChange(next);
                      }}
                    />
                  </div>
                );
              }

              if (ctrl.kind === 'toggle') {
                const checked = Boolean(val);
                return (
                  <label
                    key={ctrl.path}
                    className="flex items-center justify-between gap-2 cursor-pointer text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <span>{ctrl.label}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={checked}
                      onClick={() => onConfigChange(setByPath(config, ctrl.path, !checked))}
                      className={`w-9 h-5 rounded-full p-0.5 transition-colors duration-150 ${
                        checked ? 'bg-[var(--accent)]' : 'bg-[var(--bg-raised)] border border-[var(--border-hairline)]'
                      }`}
                    >
                      <span
                        className={`block w-3.5 h-3.5 rounded-full bg-white transition-transform duration-150 ${
                          checked ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </label>
                );
              }

              return (
                <div key={ctrl.path} className="space-y-1.5">
                  <span className="block text-[12px] text-[var(--text-secondary)]">{ctrl.label}</span>
                  <select
                    value={String(val ?? ctrl.options[0]?.value)}
                    onChange={(e) => onConfigChange(setByPath(config, ctrl.path, e.target.value))}
                    className="w-full h-8 px-2.5 rounded-lg bg-[var(--bg-page)] border border-[var(--border-hairline)] text-[12px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                  >
                    {ctrl.options.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Collapsible JSON Configuration Editor */}
      <div className="p-4">
        <button
          onClick={() => setShowCode((v) => !v)}
          className="w-full flex items-center justify-between text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150"
        >
          <span className="inline-flex items-center gap-1.5">
            <Code2 className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Configuration JSON</span>
          </span>
          {showCode ? (
            <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          )}
        </button>

        {showCode && (
          <div className="mt-3 space-y-2">
            <textarea
              value={codeText}
              onChange={(e) => setCodeText(e.target.value)}
              spellCheck={false}
              rows={10}
              className="w-full p-2.5 rounded-lg bg-[var(--bg-page)] border border-[var(--border-hairline)] font-mono text-[11px] leading-relaxed text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] resize-y"
            />
            {codeError && (
              <p className="text-[11px] text-[var(--negative)]">{codeError}</p>
            )}
            <button
              onClick={handleApplyCode}
              className="w-full h-7 rounded-md bg-[var(--bg-raised)] border border-[var(--border-hairline)] text-[12px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors duration-150"
            >
              Apply JSON
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
