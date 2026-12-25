import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Download, Maximize2 } from 'lucide-react';
import { CATALOG, CHAPTERS } from './data/catalog';
import type { SimulationItem } from './data/catalog';
import type { PhysicsConfig } from './lib/types';
import type { GraphMode } from './lib/diagrams/GraphModule';
import { SimulationController } from './engine/SimulationController';
import type { TelemetrySnapshot, TruthTableData } from './engine/SimulationController';
import { TopBar } from './components/TopBar';
import { ChapterSidebar } from './components/ChapterSidebar';
import { InspectorPanel } from './components/InspectorPanel';
import { StatusBar } from './components/StatusBar';

const DEFAULT_ITEM = CATALOG.find((c) => c.id === 'rot-rolling-race') || CATALOG[0];

export const App: React.FC = () => {
  const [activeItem, setActiveItem] = useState<SimulationItem>(DEFAULT_ITEM);
  const [config, setConfig] = useState<PhysicsConfig>(() => structuredClone(DEFAULT_ITEM.config));
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1.0);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [graphMode, setGraphMode] = useState<GraphMode>('kinematics');
  const [showGraph, setShowGraph] = useState(true);
  const [showLeftSidebar, setShowLeftSidebar] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>({ time: 0, metrics: [] });
  const [truthTable, setTruthTable] = useState<TruthTableData | null>(null);
  const [thermoState, setThermoState] = useState<{
    barrierClosed: boolean;
    activeProcess: 'none' | 'isothermal' | 'isobaric' | 'isochoric' | 'adiabatic';
  }>({ barrierClosed: true, activeProcess: 'none' });
  const [selectedCircuitEl, setSelectedCircuitEl] = useState<string | null>(null);

  const mainCanvasRef = useRef<HTMLCanvasElement>(null);
  const graphCanvasRef = useRef<HTMLCanvasElement>(null);
  const controllerRef = useRef<SimulationController | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Initialize SimulationController once canvases mount
  useEffect(() => {
    if (!mainCanvasRef.current || !graphCanvasRef.current) return;
    const ctrl = new SimulationController(mainCanvasRef.current, graphCanvasRef.current, {
      onTelemetry: setTelemetry,
      onTruthTable: setTruthTable,
      onConfigSync: setConfig,
      onThermoStateChange: setThermoState,
      onCircuitSelectionChange: setSelectedCircuitEl,
    });
    controllerRef.current = ctrl;
    ctrl.applyConfig(config, true, DEFAULT_ITEM.id);

    return () => {
      ctrl.destroy();
      controllerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync theme to document root and controller
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    controllerRef.current?.setTheme(theme);
  }, [theme]);

  // Global keyboard shortcuts (Space, R, /)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((prev) => {
          const next = !prev;
          controllerRef.current?.setPlaying(next);
          return next;
        });
      } else if (e.key === 'r' || e.key === 'R') {
        controllerRef.current?.reset();
      } else if (e.key === '/') {
        e.preventDefault();
        setShowLeftSidebar(true);
        setTimeout(() => searchInputRef.current?.focus(), 20);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectItem = (item: SimulationItem) => {
    const freshConfig = structuredClone(item.config);
    setActiveItem(item);
    setConfig(freshConfig);
    setShowGraph(item.hasGraph);
    if (freshConfig.type === 'thermo' && !['pv-diagram', 'ts-diagram'].includes(graphMode)) {
      setGraphMode('pv-diagram');
      controllerRef.current?.setGraphMode('pv-diagram');
    } else if (freshConfig.type === 'shm' && !['kinematics', 'energy', 'phase-space'].includes(graphMode)) {
      setGraphMode('kinematics');
      controllerRef.current?.setGraphMode('kinematics');
    }
    controllerRef.current?.applyConfig(freshConfig, true, item.id);
  };

  const handleConfigChange = (next: PhysicsConfig) => {
    setConfig(next);
    controllerRef.current?.applyConfig(next, false, activeItem.id);
  };

  const handleTogglePlay = () => {
    setIsPlaying((prev) => {
      const next = !prev;
      controllerRef.current?.setPlaying(next);
      return next;
    });
  };

  const handleStep = () => {
    setIsPlaying(false);
    controllerRef.current?.stepSingleFrame();
  };

  const handleReset = () => {
    controllerRef.current?.reset();
  };

  const handleSpeedChange = (val: number) => {
    setSpeed(val);
    controllerRef.current?.setSpeed(val);
  };

  const handleGraphModeChange = (mode: GraphMode) => {
    setGraphMode(mode);
    controllerRef.current?.setGraphMode(mode);
  };

  const activeChapter =
    CHAPTERS.find((ch) => ch.id === activeItem.chapterId)?.title || activeItem.classLevel;

  const showGraphModeSelect =
    config.type === 'shm' || config.type === 'thermo';

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[var(--bg-page)] text-[var(--text-primary)]">
      <TopBar
        isPlaying={isPlaying}
        speed={speed}
        theme={theme}
        activeTitle={activeItem.title}
        activeChapter={activeChapter}
        onTogglePlay={handleTogglePlay}
        onStep={handleStep}
        onReset={handleReset}
        onSpeedChange={handleSpeedChange}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onToggleLeftSidebar={() => setShowLeftSidebar((v) => !v)}
        onToggleRightPanel={() => setShowRightPanel((v) => !v)}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        {showLeftSidebar && (
          <ChapterSidebar
            activeId={activeItem.id}
            searchInputRef={searchInputRef}
            onSelect={handleSelectItem}
          />
        )}

        {/* Center Simulation Stage */}
        <main className="flex-1 min-w-0 flex flex-col p-3 gap-3 overflow-hidden">
          {/* Primary Physics Canvas Card */}
          <section className="flex-[2.2] min-h-0 flex flex-col rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] overflow-hidden">
            <div className="h-10 shrink-0 px-3.5 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                  {activeItem.title}
                </span>
                <span className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                  {activeChapter}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => controllerRef.current?.resetView()}
                  title="Reset pan and zoom"
                  className="h-6 px-2 rounded-md text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-raised)] inline-flex items-center gap-1 transition-colors duration-150"
                >
                  <Maximize2 className="w-3 h-3" strokeWidth={1.5} />
                  <span>Reset view</span>
                </button>
                <button
                  onClick={() =>
                    controllerRef.current?.exportPng(`${activeItem.id}.png`)
                  }
                  title="Export canvas as PNG"
                  className="h-6 px-2 rounded-md text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-raised)] inline-flex items-center gap-1 transition-colors duration-150"
                >
                  <Download className="w-3 h-3" strokeWidth={1.5} />
                  <span>PNG</span>
                </button>
                {activeItem.hasGraph && (
                  <button
                    onClick={() => setShowGraph((v) => !v)}
                    className="h-6 px-2 rounded-md text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-raised)] inline-flex items-center gap-1 transition-colors duration-150"
                  >
                    {showGraph ? (
                      <>
                        <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>Hide graph</span>
                      </>
                    ) : (
                      <>
                        <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>Show graph</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 relative min-h-0">
              <canvas ref={mainCanvasRef} className="w-full h-full block" />
            </div>
          </section>

          {/* Real-Time Graph / Oscilloscope Card */}
          <section
            className={`min-h-0 flex flex-col rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] overflow-hidden ${
              activeItem.hasGraph && showGraph ? 'flex-1' : 'hidden'
            }`}
          >
            <div className="h-9 shrink-0 px-3.5 border-b border-[var(--border-hairline)] flex items-center justify-between">
              <span className="text-[12px] font-medium text-[var(--text-secondary)]">
                {activeItem.graphTitle || 'Real-time plot'}
              </span>

              {showGraphModeSelect && (
                <select
                  value={graphMode}
                  onChange={(e) => handleGraphModeChange(e.target.value as GraphMode)}
                  className="h-6 px-2 rounded-md bg-[var(--bg-page)] border border-[var(--border-hairline)] text-[11px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                >
                  {config.type === 'shm' ? (
                    <>
                      <option value="kinematics">Kinematics (x, v)</option>
                      <option value="energy">Energy Conservation</option>
                      <option value="phase-space">Phase Space Orbit</option>
                    </>
                  ) : (
                    <>
                      <option value="pv-diagram">PV Diagram</option>
                      <option value="ts-diagram">TS Diagram</option>
                    </>
                  )}
                </select>
              )}
            </div>

            <div className="flex-1 relative min-h-0">
              <canvas ref={graphCanvasRef} className="w-full h-full block" />
            </div>
          </section>
        </main>

        {showRightPanel && (
          <InspectorPanel
            item={activeItem}
            config={config}
            truthTable={truthTable}
            thermoState={thermoState}
            selectedCircuitEl={selectedCircuitEl}
            onConfigChange={handleConfigChange}
            onFireEmParticle={() => controllerRef.current?.fireEmParticle()}
            onAddEmCharge={(q) => controllerRef.current?.addEmCharge(q)}
            onClearEmParticles={() => controllerRef.current?.clearEmParticles()}
            onToggleThermoBarrier={() => controllerRef.current?.toggleThermoBarrier()}
            onSetThermoProcess={(proc) => controllerRef.current?.setThermoProcess(proc)}
            onDeleteLogic={() => controllerRef.current?.deleteSelectedLogic()}
            onClearLogic={() => controllerRef.current?.clearLogic()}
          />
        )}
      </div>

      <StatusBar telemetry={telemetry} isPlaying={isPlaying} />
    </div>
  );
};

export default App;
