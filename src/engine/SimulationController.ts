import { PhysicsCanvas } from '../lib/PhysicsCanvas';
import type {
  PhysicsConfig,
  SemiLogicConfig,
  EmConfig,
  FbdConfig,
  VectorConfig,
  ThermoConfig,
} from '../lib/types';
import { FbdDiagram } from '../lib/diagrams/FbdDiagram';
import { VectorDiagram } from '../lib/diagrams/VectorDiagram';
import { ShmDiagram } from '../lib/diagrams/ShmDiagram';
import { WaveDiagram } from '../lib/diagrams/WaveDiagram';
import { MechanicsDiagram } from '../lib/diagrams/MechanicsDiagram';
import { FluidsDiagram } from '../lib/diagrams/FluidsDiagram';
import { GravityDiagram } from '../lib/diagrams/GravityDiagram';
import { ThermoDiagram } from '../lib/diagrams/ThermoDiagram';
import { EmDiagram } from '../lib/diagrams/EmDiagram';
import { EmiDiagram } from '../lib/diagrams/EmiDiagram';
import { SemiDiagram } from '../lib/diagrams/SemiDiagram';
import { GraphModule } from '../lib/diagrams/GraphModule';
import type { GraphMode } from '../lib/diagrams/GraphModule';
import { Circuit } from '../lib/diagrams/circuit/circuit';
import { deserializeCircuit } from '../lib/diagrams/circuit/serialization';
import { CircuitDiagram } from '../lib/diagrams/CircuitDiagram';
import { SemiLogicDiagram } from '../lib/diagrams/SemiLogicDiagram';
import { LogicNode, LogicWire } from '../lib/logic/LogicSimulation';
import type { NodeType } from '../lib/logic/LogicSimulation';

// New JEE Physics Engines
import { RotationDiagram } from '../lib/diagrams/RotationDiagram';
import { OpticsDiagram } from '../lib/diagrams/OpticsDiagram';
import { WaveOpticsDiagram } from '../lib/diagrams/WaveOpticsDiagram';
import { ModernPhysicsDiagram } from '../lib/diagrams/ModernPhysicsDiagram';
import { MagnetismDiagram } from '../lib/diagrams/MagnetismDiagram';
import { AcPhasorDiagram } from '../lib/diagrams/AcPhasorDiagram';
import { SolidsThermalDiagram } from '../lib/diagrams/SolidsThermalDiagram';

export interface TelemetrySnapshot {
  time: number;
  metrics: { label: string; value: string }[];
}

export interface TruthTableData {
  headers: string[];
  rows: { cells: string[]; active: boolean }[];
  warning?: string;
}

export interface ControllerCallbacks {
  onTelemetry: (snap: TelemetrySnapshot) => void;
  onTruthTable: (table: TruthTableData | null) => void;
  onConfigSync?: (next: PhysicsConfig) => void;
  onThermoStateChange?: (state: {
    barrierClosed: boolean;
    activeProcess: 'none' | 'isothermal' | 'isobaric' | 'isochoric' | 'adiabatic';
  }) => void;
  onCircuitSelectionChange?: (label: string | null) => void;
}

interface MechanicsHistoryPoint {
  t: number;
  a: number;
  b: number;
}

function distToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export class SimulationController {
  private mainCanvasEl: HTMLCanvasElement;
  private graphCanvasEl: HTMLCanvasElement;
  private pCanvas: PhysicsCanvas;
  private graphModule: GraphModule;
  private callbacks: ControllerCallbacks;

  private activeConfig: PhysicsConfig | null = null;
  private activePresetId = '';
  private rafId: number | null = null;
  private lastTs = 0;
  private lastTelemetryTs = 0;
  public isPlaying = true;
  public simSpeed = 1.0;
  public theme: 'dark' | 'light' = 'dark';
  public graphMode: GraphMode = 'kinematics';

  // Existing diagram instances
  private fbd: FbdDiagram;
  private vector: VectorDiagram;
  private shm: ShmDiagram;
  private wave: WaveDiagram;
  private mechanics: MechanicsDiagram;
  private mechanicsHistory: MechanicsHistoryPoint[] = [];
  private fluids: FluidsDiagram;
  private gravity: GravityDiagram;
  private thermo: ThermoDiagram;
  private em: EmDiagram;
  private circuitEngine: Circuit;
  private circuitDiagram: CircuitDiagram;
  private circuitHistory: any[] = [];
  private lastSwitchToggleTime = 0;
  private emi: EmiDiagram;
  private semi: SemiDiagram;
  private semiLogic: SemiLogicDiagram;
  private logicTime = 0;
  private logicHistory: { t: number; values: Record<string, boolean> }[] = [];

  // New JEE diagram instances
  private rotation: RotationDiagram | null = null;
  private optics: OpticsDiagram | null = null;
  private waveOptics: WaveOpticsDiagram | null = null;
  private modern: ModernPhysicsDiagram | null = null;
  private magnetism: MagnetismDiagram | null = null;
  private acPhasor: AcPhasorDiagram | null = null;
  private solidsThermal: SolidsThermalDiagram | null = null;

  // Interactive pointer drag state
  private draggingChargeId: string | null = null;
  private draggingEmGun: 'gun-base' | 'gun-barrel' | null = null;
  private isOrbitingEm3D = false;
  private draggingFluidTarget: any = null;
  private isDraggingEmi = false;
  private isDraggingSemi = false;
  private draggingVectorIndex: number | null = null;
  private draggingFbdTarget: 'force' | 'incline' | null = null;
  private isDraggingShm = false;
  private isPanning = false;
  private lastMouseX = 0;
  private lastMouseY = 0;

  constructor(
    mainCanvasEl: HTMLCanvasElement,
    graphCanvasEl: HTMLCanvasElement,
    callbacks: ControllerCallbacks
  ) {
    this.mainCanvasEl = mainCanvasEl;
    this.graphCanvasEl = graphCanvasEl;
    this.callbacks = callbacks;

    this.pCanvas = new PhysicsCanvas(mainCanvasEl);
    this.graphModule = new GraphModule(graphCanvasEl);

    this.fbd = new FbdDiagram(this.pCanvas);
    this.vector = new VectorDiagram(this.pCanvas);
    this.shm = new ShmDiagram(this.pCanvas);
    this.wave = new WaveDiagram(this.pCanvas);
    this.mechanics = new MechanicsDiagram(this.pCanvas);
    this.fluids = new FluidsDiagram(this.pCanvas);
    this.gravity = new GravityDiagram(this.pCanvas);
    this.thermo = new ThermoDiagram(this.pCanvas);
    this.em = new EmDiagram(this.pCanvas);
    this.emi = new EmiDiagram(this.pCanvas);
    this.semi = new SemiDiagram(this.pCanvas);
    this.circuitEngine = new Circuit();
    this.circuitDiagram = new CircuitDiagram(this.pCanvas);
    this.circuitDiagram.setCircuit(this.circuitEngine);
    this.semiLogic = new SemiLogicDiagram(this.pCanvas);

    this.bindEvents();
    this.startLoop();
  }

  private bindEvents(): void {
    this.mainCanvasEl.addEventListener('mousedown', this.onMouseDown);
    this.mainCanvasEl.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mouseup', this.onMouseUp);
    this.mainCanvasEl.addEventListener('dragover', this.onDragOver);
    this.mainCanvasEl.addEventListener('drop', this.onDrop);
  }

  public destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.mainCanvasEl.removeEventListener('mousedown', this.onMouseDown);
    this.mainCanvasEl.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mouseup', this.onMouseUp);
    this.mainCanvasEl.removeEventListener('dragover', this.onDragOver);
    this.mainCanvasEl.removeEventListener('drop', this.onDrop);
  }

  public setTheme(theme: 'dark' | 'light'): void {
    this.theme = theme;
    this.pCanvas.theme = theme;
    this.graphModule.theme = theme;
    this.drawFrame();
  }

  public setPlaying(playing: boolean): void {
    this.isPlaying = playing;
    if (playing) this.lastTs = performance.now();
  }

  public setSpeed(speed: number): void {
    this.simSpeed = speed;
  }

  public setGraphMode(mode: GraphMode): void {
    this.graphMode = mode;
    this.graphModule.mode = mode;
    this.drawFrame();
  }

  public resetView(): void {
    this.pCanvas.panX = 0;
    this.pCanvas.panY = 0;
    this.pCanvas.scale = 50;
    this.pCanvas.resetOrigin();
    this.em.cameraPitch = -20;
    this.em.cameraYaw = 45;
    this.em.cameraDistance = 15;
    this.drawFrame();
  }

  public exportPng(filename = 'jee-physics-diagram.png'): void {
    const src = this.mainCanvasEl;
    const out = document.createElement('canvas');
    out.width = src.width;
    out.height = src.height;
    const ctx = out.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = this.theme === 'dark' ? '#19191b' : '#ffffff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(src, 0, 0);
    const link = document.createElement('a');
    link.download = filename;
    link.href = out.toDataURL('image/png');
    link.click();
  }

  public applyConfig(config: PhysicsConfig, reset = false, presetId?: string): void {
    const typeChanged = !this.activeConfig || this.activeConfig.type !== config.type;
    if (presetId) this.activePresetId = presetId;
    if (typeChanged) {
      this.pCanvas.panX = 0;
      this.pCanvas.panY = 0;
      this.pCanvas.scale = 50;
      this.pCanvas.resetOrigin();
    }
    this.activeConfig = structuredClone(config);

    switch (config.type) {
      case 'fbd':
        this.fbd.setConfig(config);
        if (reset) this.fbd.resetState();
        break;
      case 'vector':
        this.vector.setConfig(config);
        break;
      case 'shm':
        this.shm.setConfig(config);
        if (reset) this.shm.resetState();
        break;
      case 'wave':
        this.wave.setConfig(config);
        if (reset) this.wave.resetState();
        break;
      case 'mechanics':
        this.mechanics.setConfig(config);
        if (reset) {
          this.mechanics.resetState();
          this.mechanicsHistory = [];
        }
        break;
      case 'fluids':
        this.fluids.setConfig(config);
        if (reset) this.fluids.resetState();
        break;
      case 'gravity':
        this.gravity.setConfig(config);
        if (reset) this.gravity.resetState();
        break;
      case 'thermo':
        this.thermo.setConfig(config);
        if (reset) this.thermo.resetState();
        this.emitThermoState();
        break;
      case 'em':
        this.em.setConfig(config);
        if (reset) this.em.resetState();
        break;
      case 'circuit':
        if (typeChanged || reset) {
          this.circuitEngine = new Circuit();
          deserializeCircuit(this.circuitEngine, JSON.stringify({ elements: config.elements || [] }));
          this.circuitDiagram.setCircuit(this.circuitEngine);
          this.circuitDiagram.selectedElementId = null;
          this.circuitDiagram.hoveredElementId = null;
          this.circuitHistory = [];
          this.lastSwitchToggleTime = 0;
          this.callbacks.onCircuitSelectionChange?.(null);
        }
        break;
      case 'emi':
        this.emi.setConfig(config);
        if (reset) this.emi.resetState();
        break;
      case 'semiconductor':
        this.semi.setConfig(config);
        if (reset) this.semi.resetState();
        break;
      case 'semi-logic':
        if (typeChanged || reset) {
          this.initLogicSandbox(config);
        }
        break;

      // New JEE engines
      case 'rotation':
        if (!this.rotation || typeChanged) this.rotation = new RotationDiagram(this.pCanvas, config);
        else this.rotation.setConfig(config);
        if (reset) this.rotation.resetState();
        break;
      case 'optics':
        if (!this.optics || typeChanged) this.optics = new OpticsDiagram(this.pCanvas, config);
        else this.optics.setConfig(config);
        if (reset) this.optics.resetState();
        break;
      case 'wave-optics':
        if (!this.waveOptics || typeChanged) this.waveOptics = new WaveOpticsDiagram(this.pCanvas, config);
        else this.waveOptics.setConfig(config);
        if (reset) this.waveOptics.resetState();
        break;
      case 'modern':
        if (!this.modern || typeChanged) this.modern = new ModernPhysicsDiagram(this.pCanvas, config);
        else this.modern.setConfig(config);
        if (reset) this.modern.resetState();
        break;
      case 'magnetism':
        if (!this.magnetism || typeChanged) this.magnetism = new MagnetismDiagram(this.pCanvas, config);
        else this.magnetism.setConfig(config);
        if (reset) this.magnetism.resetState();
        break;
      case 'ac-phasor':
        if (!this.acPhasor || typeChanged) this.acPhasor = new AcPhasorDiagram(this.pCanvas, config);
        else this.acPhasor.setConfig(config);
        if (reset) this.acPhasor.resetState();
        break;
      case 'solids-thermal':
        if (!this.solidsThermal || typeChanged) this.solidsThermal = new SolidsThermalDiagram(this.pCanvas, config);
        else this.solidsThermal.setConfig(config);
        if (reset) this.solidsThermal.resetState();
        break;
    }

    if (config.type !== 'semi-logic') {
      this.callbacks.onTruthTable(null);
    }

    this.drawFrame();
    this.emitTelemetry();
  }

  public reset(): void {
    if (!this.activeConfig) return;
    this.applyConfig(this.activeConfig, true);
  }

  public stepSingleFrame(): void {
    this.isPlaying = false;
    this.stepPhysics(0.016 * this.simSpeed);
    this.drawFrame();
    this.emitTelemetry();
  }

  // EM special actions
  public fireEmParticle(): void {
    if (this.activeConfig?.type === 'em') {
      this.em.fireParticle();
    }
  }

  public addEmCharge(q: number): void {
    if (this.activeConfig?.type !== 'em') return;
    const cfg = structuredClone(this.activeConfig) as EmConfig;
    const idx = cfg.charges.length + 1;
    const angle = idx * 1.1;
    const radius = 1.6 + (idx % 3) * 0.7;
    cfg.charges.push({
      id: `q_${Date.now()}_${idx}`,
      x: Number((Math.cos(angle) * radius).toFixed(2)),
      y: Number((Math.sin(angle) * radius).toFixed(2)),
      z: 0,
      q,
    });
    this.activeConfig = cfg;
    this.em.setConfig(cfg);
    this.callbacks.onConfigSync?.(cfg);
    this.drawFrame();
  }

  public clearEmParticles(): void {
    if (this.activeConfig?.type !== 'em') return;
    this.em.particles = [];
    this.em.history = [];
    this.drawFrame();
  }

  // Thermo special actions
  public toggleThermoBarrier(): void {
    if (this.activeConfig?.type !== 'thermo') return;
    if (this.thermo.barrierClosed) {
      this.thermo.openBarrier();
    } else {
      this.thermo.closeBarrier();
    }
    this.emitThermoState();
    this.drawFrame();
  }

  public setThermoProcess(
    proc: 'none' | 'isothermal' | 'isobaric' | 'isochoric' | 'adiabatic'
  ): void {
    if (this.activeConfig?.type !== 'thermo') return;
    this.thermo.activeProcess = proc;
    this.thermo.captureReferenceState();
    if (proc !== 'none') {
      const cfg = structuredClone(this.activeConfig) as ThermoConfig;
      cfg.autoCycle = false;
      this.activeConfig = cfg;
      this.thermo.autoCycle = false;
      this.callbacks.onConfigSync?.(cfg);
    }
    this.emitThermoState();
    this.drawFrame();
  }

  private emitThermoState(): void {
    this.callbacks.onThermoStateChange?.({
      barrierClosed: this.thermo.barrierClosed,
      activeProcess: this.thermo.activeProcess,
    });
  }

  // Logic sandbox actions
  public deleteSelectedLogic(): void {
    this.semiLogic.deleteSelected();
    this.updateLogicTruthTable();
  }

  public clearLogic(): void {
    this.semiLogic.sim.clear();
    this.logicHistory = [];
    this.updateLogicTruthTable();
  }

  private initLogicSandbox(config: SemiLogicConfig): void {
    this.logicHistory = [];
    this.logicTime = 0;
    this.semiLogic.sim.clear();
    this.semiLogic.selectedNodeId = null;
    this.semiLogic.selectedWire = null;
    this.semiLogic.hoveredNodeId = null;
    this.semiLogic.hoveredWire = null;

    if (config.nodes) {
      config.nodes.forEach((n) => {
        const node = new LogicNode(n.id, n.type as NodeType, n.x, n.y, n.label);
        if (n.output !== undefined) node.output = n.output;
        this.semiLogic.sim.addNode(node);
      });
    }
    if (config.wires) {
      config.wires.forEach((w) => {
        this.semiLogic.sim.addWire(new LogicWire(w.sourceNodeId, w.targetNodeId, w.targetPinIndex));
      });
    }
    this.recordLogicHistoryPoint();
    this.updateLogicTruthTable();
  }

  private recordLogicHistoryPoint(): void {
    const values: Record<string, boolean> = {};
    this.semiLogic.sim.nodes.forEach((n) => {
      if (n.type === 'SWITCH' || n.type === 'BULB') {
        values[n.id] = n.type === 'SWITCH' ? n.output : (n.inputs[0] ?? false);
      }
    });
    if (
      this.logicHistory.length > 0 &&
      Math.abs(this.logicHistory[this.logicHistory.length - 1].t - this.logicTime) < 1e-4
    ) {
      this.logicHistory[this.logicHistory.length - 1].values = values;
    } else {
      this.logicHistory.push({ t: this.logicTime, values });
      if (this.logicHistory.length > 260) this.logicHistory.shift();
    }
  }

  private updateLogicTruthTable(): void {
    const nodes = this.semiLogic.sim.nodes;
    const switches = nodes
      .filter((n) => n.type === 'SWITCH')
      .sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));
    const bulbs = nodes
      .filter((n) => n.type === 'BULB')
      .sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));
    if (switches.length === 0 || bulbs.length === 0) {
      this.callbacks.onTruthTable({
        headers: [],
        rows: [],
        warning: 'Add Switch & Bulb nodes to evaluate truth table.',
      });
      return;
    }
    const headers = [
      ...switches.map((s, i) => s.label || `IN${i + 1}`),
      ...bulbs.map((b, i) => b.label || `OUT${i + 1}`),
    ];
    // Use LogicSimulation.generateTruthTable() (clones nodes & settles 30 ticks without mutating live state)
    const evaluated = this.semiLogic.sim.generateTruthTable();
    const rows = evaluated.map((row) => ({
      cells: [
        ...switches.map((s) => (row.inputs[s.id] ? '1' : '0')),
        ...bulbs.map((b) => (row.outputs[b.id] ? '1' : '0')),
      ],
      active: switches.every((s) => Boolean(row.inputs[s.id]) === Boolean(s.output)),
    }));
    this.callbacks.onTruthTable({
      headers,
      rows,
      warning: switches.length > 4 ? 'More than 4 inputs — showing active state only.' : undefined,
    });
  }

  private startLoop(): void {
    this.lastTs = performance.now();
    const tick = (ts: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;

      if (this.isPlaying && this.activeConfig) {
        this.stepPhysics(rawDt * this.simSpeed);
      }
      this.drawFrame();

      if (ts - this.lastTelemetryTs > 90) {
        this.lastTelemetryTs = ts;
        this.emitTelemetry();
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stepPhysics(dt: number): void {
    if (!this.activeConfig) return;
    switch (this.activeConfig.type) {
      case 'fbd':
        this.fbd.step(dt);
        break;
      case 'shm':
        if (!this.isDraggingShm) this.shm.step(dt);
        break;
      case 'wave':
        this.wave.step(dt);
        break;
      case 'mechanics':
        this.mechanics.step(dt);
        this.recordMechanicsHistory();
        break;
      case 'fluids':
        this.fluids.step(dt);
        break;
      case 'gravity':
        this.gravity.step(dt);
        break;
      case 'thermo':
        this.thermo.step(dt);
        break;
      case 'em':
        this.em.step(dt);
        break;
      case 'circuit': {
        const steps = Math.min(100, Math.ceil(dt / this.circuitEngine.maxTimeStep));
        for (let i = 0; i < steps; i++) {
          const ok = this.circuitEngine.runStep(true);
          if (!ok) break;
        }
        this.circuitHistory.push({
          t: this.circuitEngine.t,
          voltages: Array.from(this.circuitEngine.nodeVoltages),
          elementStates: this.circuitEngine.getState().elementStates,
        });
        if (this.circuitHistory.length > 500) this.circuitHistory.shift();
        if (this.activePresetId === 'circuit-switch') {
          // RC preset has τ = 1kΩ * 1µF = 1 ms; toggle every 15 ms (15τ) for crisp charge/discharge cycles
          const elapsed = this.circuitEngine.t;
          if (elapsed - this.lastSwitchToggleTime >= 0.015) {
            const sw = this.circuitEngine.elements.find((e) => e.type === 'switch');
            if (sw && typeof (sw as any).toggle === 'function') {
              (sw as any).toggle();
              this.circuitEngine.analyzeCircuit();
            }
            this.lastSwitchToggleTime = elapsed;
          }
        }
        break;
      }
      case 'emi':
        this.emi.step(dt);
        break;
      case 'semiconductor':
        this.semi.step(dt);
        break;
      case 'semi-logic':
        this.logicTime += dt;
        this.semiLogic.sim.tick(dt, this.activeConfig.clockFrequency || 1);
        this.recordLogicHistoryPoint();
        break;
      case 'rotation':
        this.rotation?.step(dt);
        break;
      case 'optics':
        this.optics?.step(dt);
        break;
      case 'wave-optics':
        this.waveOptics?.step(dt);
        break;
      case 'modern':
        this.modern?.step(dt);
        break;
      case 'magnetism':
        this.magnetism?.step(dt);
        break;
      case 'ac-phasor':
        this.acPhasor?.step(dt);
        break;
      case 'solids-thermal':
        this.solidsThermal?.step(dt);
        break;
    }
  }

  private recordMechanicsHistory(): void {
    if (this.activeConfig?.type !== 'mechanics') return;
    const m: any = this.mechanics;
    const t = m.t || 0;
    let a = 0;
    let b = 0;
    if (this.activeConfig.mode === 'projectile') {
      a = m.py || 0;
      b = m.pvy || 0;
    } else if (this.activeConfig.mode === 'pulley') {
      a = m.pulleyDisp || 0;
      b = m.pulleyVel || 0;
    } else if (this.activeConfig.mode === 'collision') {
      a = m.cvxA || 0;
      b = m.cvxB || 0;
    } else {
      a = m.circularX || 0;
      b = m.circularY || 0;
    }
    this.mechanicsHistory.push({ t, a, b });
    if (this.mechanicsHistory.length > 260) this.mechanicsHistory.shift();
  }

  private drawMechanicsGraph(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const isDark = this.theme === 'dark';
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = isDark ? '#19191b' : '#ffffff';
    ctx.fillRect(0, 0, w, h);

    if (this.mechanicsHistory.length < 2 || this.activeConfig?.type !== 'mechanics') return;

    const padL = 44;
    const padR = 16;
    const padT = 22;
    const padB = 22;
    const pw = Math.max(20, w - padL - padR);
    const ph = Math.max(20, h - padT - padB);

    let maxAbs = 1;
    for (const pt of this.mechanicsHistory) {
      maxAbs = Math.max(maxAbs, Math.abs(pt.a), Math.abs(pt.b));
    }
    maxAbs *= 1.15;

    const tMin = this.mechanicsHistory[0].t;
    const tMax = Math.max(tMin + 0.1, this.mechanicsHistory[this.mechanicsHistory.length - 1].t);

    // Axes & zero line
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
    ctx.lineWidth = 1;
    const zeroY = padT + ph / 2;
    ctx.beginPath();
    ctx.moveTo(padL, zeroY);
    ctx.lineTo(padL + pw, zeroY);
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + ph);
    ctx.stroke();

    const plotSeries = (key: 'a' | 'b', color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      this.mechanicsHistory.forEach((pt, idx) => {
        const x = padL + ((pt.t - tMin) / (tMax - tMin)) * pw;
        const y = zeroY - (pt[key] / maxAbs) * (ph / 2);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    };

    plotSeries('a', '#0ea5e9');
    plotSeries('b', '#f59e0b');

    const labels: Record<string, [string, string]> = {
      projectile: ['Height y (m)', 'Vert. vel vy (m/s)'],
      pulley: ['Displacement x (m)', 'Velocity v (m/s)'],
      collision: ['v_A (m/s)', 'v_B (m/s)'],
      circular: ['x(t) (m)', 'y(t) (m)'],
    };
    const [la, lb] = labels[this.activeConfig.mode] || ['Series A', 'Series B'];

    ctx.font = '11px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#0ea5e9';
    ctx.fillText(`● ${la}`, padL + 8, 14);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(`● ${lb}`, padL + 130, 14);

    ctx.fillStyle = isDark ? '#71717a' : '#64748b';
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillText(`+${maxAbs.toFixed(1)}`, 6, padT + 8);
    ctx.fillText(`0`, 16, zeroY + 3);
    ctx.fillText(`-${maxAbs.toFixed(1)}`, 6, padT + ph);
  }

  private drawFrame(): void {
    if (!this.activeConfig) return;
    this.pCanvas.checkResize();
    this.graphModule.checkResize();

    const gCtx = this.graphCanvasEl.getContext('2d');
    const gw = this.graphCanvasEl.clientWidth;
    const gh = this.graphCanvasEl.clientHeight;

    switch (this.activeConfig.type) {
      case 'fbd':
        this.fbd.draw();
        this.graphModule.drawFbd(this.fbd.history);
        break;
      case 'vector':
        this.vector.draw();
        break;
      case 'shm':
        this.shm.draw();
        this.graphModule.draw(this.shm.history);
        break;
      case 'wave':
        this.wave.draw();
        break;
      case 'mechanics':
        this.mechanics.draw();
        if (gCtx && gw > 0 && gh > 0) this.drawMechanicsGraph(gCtx, gw, gh);
        break;
      case 'fluids':
        this.fluids.draw(this.pCanvas);
        this.graphModule.drawFluids(this.fluids.history, this.activeConfig.mode);
        break;
      case 'gravity':
        this.gravity.draw();
        this.graphModule.draw(this.gravity.history);
        break;
      case 'thermo':
        this.thermo.draw();
        this.graphModule.drawThermo(this.thermo);
        break;
      case 'em':
        this.em.draw(this.pCanvas, this.draggingChargeId);
        if (this.em.particles.length > 0) {
          this.graphModule.draw(this.em.history);
        } else if (gCtx && gw > 0 && gh > 0) {
          gCtx.clearRect(0, 0, gw, gh);
        }
        break;
      case 'circuit':
        this.circuitDiagram.draw(
          this.circuitEngine,
          this.circuitDiagram.selectedElementId,
          this.circuitDiagram.hoveredElementId,
          this.circuitDiagram.hoveredNode
        );
        this.graphModule.drawCircuit(
          this.circuitHistory,
          this.circuitDiagram.selectedElementId,
          this.activePresetId
        );
        break;
      case 'emi':
        this.emi.draw();
        this.graphModule.drawEmi(this.emi.history, this.activeConfig.mode);
        break;
      case 'semiconductor':
        this.semi.draw();
        this.graphModule.drawSemi(this.semi.history, this.activeConfig, this.semi.getBiasVoltage());
        break;
      case 'semi-logic': {
        this.semiLogic.draw(this.activeConfig.showGrid);
        const activeChannels = this.semiLogic.sim.nodes
          .filter((n) => n.type === 'SWITCH' || n.type === 'BULB')
          .sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y))
          .map((n) => ({ id: n.id, label: n.label || '', type: n.type as 'SWITCH' | 'BULB' }));
        this.graphModule.drawLogic(this.logicHistory, activeChannels);
        break;
      }

      // New JEE engines
      case 'rotation':
        this.rotation?.draw();
        if (gCtx && gw > 0 && gh > 0) this.rotation?.drawGraph(gCtx, gw, gh, this.theme);
        break;
      case 'optics':
        this.optics?.draw();
        if (gCtx && gw > 0 && gh > 0) this.optics?.drawGraph(gCtx, gw, gh, this.theme);
        break;
      case 'wave-optics':
        this.waveOptics?.draw();
        if (gCtx && gw > 0 && gh > 0) this.waveOptics?.drawGraph(gCtx, gw, gh, this.theme);
        break;
      case 'modern':
        this.modern?.draw();
        if (gCtx && gw > 0 && gh > 0) this.modern?.drawGraph(gCtx, gw, gh, this.theme);
        break;
      case 'magnetism':
        this.magnetism?.draw();
        if (gCtx && gw > 0 && gh > 0) this.magnetism?.drawGraph(gCtx, gw, gh, this.theme);
        break;
      case 'ac-phasor':
        this.acPhasor?.draw();
        if (gCtx && gw > 0 && gh > 0) this.acPhasor?.drawGraph(gCtx, gw, gh, this.theme);
        break;
      case 'solids-thermal':
        this.solidsThermal?.draw();
        if (gCtx && gw > 0 && gh > 0) this.solidsThermal?.drawGraph(gCtx, gw, gh, this.theme);
        break;
    }
  }

  private emitTelemetry(): void {
    if (!this.activeConfig) return;
    let time = 0;
    let metrics: { label: string; value: string }[] = [];

    switch (this.activeConfig.type) {
      case 'rotation':
        time = this.rotation?.time || 0;
        metrics = this.rotation?.getTelemetry() || [];
        break;
      case 'optics':
        time = this.optics?.time || 0;
        metrics = this.optics?.getTelemetry() || [];
        break;
      case 'wave-optics':
        time = this.waveOptics?.time || 0;
        metrics = this.waveOptics?.getTelemetry() || [];
        break;
      case 'modern':
        time = this.modern?.time || 0;
        metrics = this.modern?.getTelemetry() || [];
        break;
      case 'magnetism':
        time = this.magnetism?.time || 0;
        metrics = this.magnetism?.getTelemetry() || [];
        break;
      case 'ac-phasor':
        time = this.acPhasor?.time || 0;
        metrics = this.acPhasor?.getTelemetry() || [];
        break;
      case 'solids-thermal':
        time = this.solidsThermal?.time || 0;
        metrics = this.solidsThermal?.getTelemetry() || [];
        break;

      // Original 13 engines (using actual public `.t` and live state fields)
      case 'fbd': {
        time = this.fbd.t || 0;
        metrics = [
          { label: 'a', value: `${(this.fbd.a || 0).toFixed(2)} m/s²` },
          { label: 'v', value: `${(this.fbd.v || 0).toFixed(2)} m/s` },
          { label: 'x', value: `${(this.fbd.x || 0).toFixed(2)} m` },
        ];
        break;
      }
      case 'vector': {
        const vs = this.activeConfig.vectors || [];
        let rx = 0;
        let ry = 0;
        let rz = 0;
        for (const v of vs) {
          rx += v.x || 0;
          ry += v.y || 0;
          rz += v.z || 0;
        }
        const v1 = vs[0] || { x: 0, y: 0, z: 0 };
        const v2 = vs[1] || { x: 0, y: 0, z: 0 };
        const x1 = v1.x || 0, y1 = v1.y || 0, z1 = v1.z || 0;
        const x2 = v2.x || 0, y2 = v2.y || 0, z2 = v2.z || 0;
        const dot = x1 * x2 + y1 * y2 + z1 * z2;
        const cx = y1 * z2 - z1 * y2;
        const cy = z1 * x2 - x1 * z2;
        const cz = x1 * y2 - y1 * x2;
        metrics = [
          { label: '|R|', value: `${Math.hypot(rx, ry, rz).toFixed(2)}` },
          { label: 'A·B', value: `${dot.toFixed(2)}` },
          { label: '|A×B|', value: `${Math.hypot(cx, cy, cz).toFixed(2)}` },
        ];
        break;
      }
      case 'shm': {
        time = this.shm.t || 0;
        const unit = this.activeConfig.systemType === 'simple-pendulum' ? 'rad' : 'm';
        metrics = [
          { label: 'x', value: `${(this.shm.x || 0).toFixed(2)} ${unit}` },
          { label: 'v', value: `${(this.shm.v || 0).toFixed(2)} ${unit}/s` },
          {
            label: 'ω₀',
            value:
              this.activeConfig.systemType === 'simple-pendulum'
                ? `${Math.sqrt(this.activeConfig.gravity / Math.max(0.2, this.activeConfig.length)).toFixed(2)} rad/s`
                : `${Math.sqrt(this.activeConfig.springK / Math.max(0.1, this.activeConfig.mass)).toFixed(2)} rad/s`,
          },
        ];
        break;
      }
      case 'wave': {
        time = this.wave.t || 0;
        if (this.activeConfig.waveType === 'superposition' && this.activeConfig.superposition) {
          const pA = this.activeConfig.superposition.pulseA;
          const pB = this.activeConfig.superposition.pulseB;
          metrics = [
            { label: 'v_A', value: `${(pA.speed || 0).toFixed(2)} m/s` },
            { label: 'v_B', value: `${(pB.speed || 0).toFixed(2)} m/s` },
            { label: 'A_sum', value: `${((pA.amplitude || 0) + (pB.amplitude || 0)).toFixed(2)} m` },
          ];
        } else {
          const f = this.activeConfig.frequency || 1;
          const lam = this.activeConfig.wavelength || 2;
          metrics = [
            { label: 'v = fλ', value: `${(f * lam).toFixed(2)} m/s` },
            { label: 'λ', value: `${lam.toFixed(2)} m` },
            { label: 'f', value: `${f.toFixed(2)} Hz` },
          ];
        }
        break;
      }
      case 'mechanics': {
        const m: any = this.mechanics;
        time = m.t || 0;
        if (this.activeConfig.mode === 'projectile') {
          metrics = [
            { label: 'x', value: `${(m.px || 0).toFixed(2)} m` },
            { label: 'y', value: `${(m.py || 0).toFixed(2)} m` },
            { label: '|v|', value: `${Math.hypot(m.pvx || 0, m.pvy || 0).toFixed(2)} m/s` },
          ];
        } else if (this.activeConfig.mode === 'pulley') {
          metrics = [
            { label: 'Disp', value: `${(m.pulleyDisp || 0).toFixed(2)} m` },
            { label: 'Vel', value: `${(m.pulleyVel || 0).toFixed(2)} m/s` },
          ];
        } else if (this.activeConfig.mode === 'collision') {
          if (this.activeConfig.collision?.dimension === '2d') {
            metrics = [
              { label: '|v_A|', value: `${Math.hypot(m.cvxA || 0, m.cvyA || 0).toFixed(2)} m/s` },
              { label: '|v_B|', value: `${Math.hypot(m.cvxB || 0, m.cvyB || 0).toFixed(2)} m/s` },
            ];
          } else {
            metrics = [
              { label: 'v_A', value: `${(m.cvxA || 0).toFixed(2)} m/s` },
              { label: 'v_B', value: `${(m.cvxB || 0).toFixed(2)} m/s` },
            ];
          }
        } else {
          const r = Math.max(0.1, this.activeConfig.circular?.radius || 2);
          const vLive = Math.hypot(m.circularVx || 0, m.circularVy || 0);
          metrics = [
            { label: 'v', value: `${vLive.toFixed(2)} m/s` },
            { label: 'a_c = v²/r', value: `${((vLive * vLive) / r).toFixed(2)} m/s²` },
          ];
        }
        break;
      }
      case 'fluids': {
        time = this.fluids.t || 0;
        const pProbe = this.fluids.getProbePressure();
        const mode = this.activeConfig.mode;
        if (mode === 'viscosity') {
          metrics = [
            { label: 'P_probe', value: `${(pProbe / 1000).toFixed(1)} kPa` },
            { label: 'y_sphere', value: `${(this.fluids.sphereY || 0).toFixed(2)} m` },
            { label: 'v_y', value: `${(this.fluids.sphereVy || 0).toFixed(2)} m/s` },
          ];
        } else if (mode === 'buoyancy') {
          metrics = [
            { label: 'P_probe', value: `${(pProbe / 1000).toFixed(1)} kPa` },
            { label: 'y_block', value: `${(this.fluids.blockY ?? 0).toFixed(2)} m` },
            { label: 'Mode', value: mode },
          ];
        } else {
          metrics = [
            { label: 'P_probe', value: `${(pProbe / 1000).toFixed(1)} kPa` },
            { label: 'Mode', value: mode },
          ];
        }
        break;
      }
      case 'gravity': {
        time = this.gravity.t || 0;
        const g: any = this.gravity;
        if (this.activeConfig.mode === 'twobody') {
          const sep = Math.hypot((g.x2 || 0) - (g.x1 || 0), (g.y2 || 0) - (g.y1 || 0));
          const v1 = Math.hypot(g.vx1 || 0, g.vy1 || 0);
          metrics = [
            { label: 'Sep r', value: `${sep.toFixed(2)} u` },
            { label: 'v₁', value: `${v1.toFixed(2)} u/s` },
            { label: 'Mode', value: 'twobody' },
          ];
        } else if (this.activeConfig.mode === 'escape') {
          const r = Math.hypot(g.px || 0, g.py || 0);
          const v = Math.hypot(g.pvx || 0, g.pvy || 0);
          const vEsc = Math.sqrt((2 * (this.activeConfig.escape?.planetMass || 15)) / Math.max(0.1, this.activeConfig.escape?.launchAltitude || 1.2));
          metrics = [
            { label: 'r', value: `${r.toFixed(2)} u` },
            { label: 'v', value: `${v.toFixed(2)} u/s` },
            { label: 'v_esc', value: `${vEsc.toFixed(2)} u/s` },
          ];
        } else {
          const r = Math.hypot(this.gravity.planetX || 0, this.gravity.planetY || 0);
          const v = Math.hypot(this.gravity.planetVx || 0, this.gravity.planetVy || 0);
          metrics = [
            { label: 'r', value: `${r.toFixed(2)} AU` },
            { label: 'v', value: `${v.toFixed(2)} u/s` },
            { label: 'Mode', value: 'kepler' },
          ];
        }
        break;
      }
      case 'thermo': {
        time = this.thermo.t || 0;
        metrics = [
          { label: 'P', value: `${(this.thermo.pressure || 0).toFixed(2)} atm` },
          { label: 'V', value: `${(this.thermo.volume || 0).toFixed(2)} L` },
          { label: 'T', value: `${(this.thermo.temperature || 0).toFixed(2)} K` },
        ];
        break;
      }
      case 'em': {
        time = this.em.t || 0;
        metrics = [
          { label: 'Charges', value: `${this.em.charges.length}` },
          { label: 'Particles', value: `${this.em.particles.length}` },
          { label: 'B_z', value: `${(this.activeConfig.bField || 0).toFixed(1)} T` },
        ];
        break;
      }
      case 'emi': {
        time = this.emi.t || 0;
        metrics = [
          { label: 'EMF ε', value: `${(this.emi.emf || 0).toFixed(2)} V` },
          { label: 'I', value: `${(this.emi.current || 0).toFixed(2)} A` },
          { label: 'Φ_B', value: `${(this.emi.flux || 0).toFixed(2)} Wb` },
        ];
        break;
      }
      case 'semiconductor': {
        time = this.semi.t || 0;
        if (this.activeConfig.mode === 'bjt') {
          // solveBJT() stores bjtIB in mA; convert to µA for display
          metrics = [
            { label: 'I_B', value: `${((this.semi.bjtIB || 0) * 1000).toFixed(1)} µA` },
            { label: 'I_C', value: `${(this.semi.bjtIC || 0).toFixed(2)} mA` },
            { label: 'V_CE', value: `${(this.semi.bjtVCE || 0).toFixed(2)} V` },
          ];
        } else {
          metrics = [
            { label: 'Bias V', value: `${this.semi.getBiasVoltage().toFixed(2)} V` },
            { label: 'V_out', value: `${(this.semi.vOut || 0).toFixed(2)} V` },
            { label: 'Mode', value: this.activeConfig.mode },
          ];
        }
        break;
      }
      case 'semi-logic':
        time = this.logicTime;
        metrics = [
          { label: 'Nodes', value: `${this.semiLogic.sim.nodes.length}` },
          { label: 'Wires', value: `${this.semiLogic.sim.wires.length}` },
          { label: 'Clock', value: `${this.activeConfig.clockFrequency.toFixed(1)} Hz` },
        ];
        break;
      case 'circuit': {
        time = this.circuitEngine.t || 0;
        const sel = this.circuitEngine.elements.find(
          (e) => e.id === this.circuitDiagram.selectedElementId
        );
        if (sel) {
          const vDiff = typeof sel.getVoltageDiff === 'function' ? sel.getVoltageDiff() : 0;
          const iCur = typeof sel.getCurrent === 'function' ? sel.getCurrent() : 0;
          metrics = [
            { label: 'Probe', value: `${sel.type} (${sel.id})` },
            { label: 'V', value: `${vDiff.toFixed(2)} V` },
            { label: 'I', value: `${(iCur * 1000).toFixed(2)} mA` },
          ];
        } else {
          metrics = [
            { label: 'Elements', value: `${this.circuitEngine.elements.length}` },
            { label: 'Probe', value: 'Click element' },
          ];
        }
        break;
      }
      default:
        metrics = [{ label: 'Module', value: String((this.activeConfig as any).type) }];
        break;
    }

    this.callbacks.onTelemetry({ time, metrics });
  }

  private hitTestCircuitElement(sx: number, sy: number) {
    let bestEl: any = null;
    let bestDist = 16;
    for (const el of this.circuitEngine.elements) {
      const p1 = this.circuitDiagram.toScreen(el.x, el.y);
      const p2 = this.circuitDiagram.toScreen(el.x2, el.y2);
      const d = distToSegment(sx, sy, p1.x, p1.y, p2.x, p2.y);
      if (d < bestDist) {
        bestDist = d;
        bestEl = el;
      }
    }
    return bestEl;
  }

  // Interactive Canvas Pointer Handlers
  private onWheel = (e: WheelEvent): void => {
    if (!this.activeConfig) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.08 : 0.92;
    this.pCanvas.scale = Math.max(18, Math.min(140, this.pCanvas.scale * factor));
    this.drawFrame();
  };

  private onMouseDown = (e: MouseEvent): void => {
    if (!this.activeConfig) return;
    const rect = this.mainCanvasEl.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const p = this.pCanvas.toPhysics(sx, sy);
    this.lastMouseX = sx;
    this.lastMouseY = sy;

    if (this.activeConfig.type === 'semi-logic') {
      this.semiLogic.handleMouseDown(sx, sy);
      this.updateLogicTruthTable();
      return;
    }

    if (this.activeConfig.type === 'emi') {
      this.isDraggingEmi = this.emi.handleDragStart(p.x, p.y);
      if (this.isDraggingEmi) return;
    } else if (this.activeConfig.type === 'semiconductor') {
      // Fixed: SemiDiagram expects physics coordinates, not screen pixels
      this.isDraggingSemi = this.semi.handleDragStart(p.x, p.y);
      if (this.isDraggingSemi) return;
    } else if (this.activeConfig.type === 'fluids') {
      this.draggingFluidTarget = this.fluids.getDragTarget(p);
      if (this.draggingFluidTarget) return;
    } else if (this.activeConfig.type === 'vector') {
      const cfg = this.activeConfig as VectorConfig;
      for (let i = 0; i < cfg.vectors.length; i++) {
        const v = cfg.vectors[i];
        if (Math.hypot(p.x - v.x, p.y - v.y) < 0.7) {
          this.draggingVectorIndex = i;
          return;
        }
      }
    } else if (this.activeConfig.type === 'fbd') {
      const cfg = this.activeConfig as FbdConfig;
      const rad = ((cfg.appliedForce.angle + (cfg.surfaceType === 'inclined' ? cfg.inclineAngle : 0)) * Math.PI) / 180;
      const fLen = Math.min(3.5, Math.max(0.8, cfg.appliedForce.magnitude * 0.08));
      const baseX = this.fbd.x;
      const baseY = 0.5;
      const tipX = baseX + Math.cos(rad) * fLen;
      const tipY = baseY + Math.sin(rad) * fLen;
      if (Math.hypot(p.x - tipX, p.y - tipY) < 0.9) {
        this.draggingFbdTarget = 'force';
        return;
      }
    } else if (this.activeConfig.type === 'shm') {
      const eqX = this.activeConfig.systemType === 'spring-mass-horizontal' ? 2.0 : 0;
      const eqY =
        this.activeConfig.systemType === 'spring-mass-vertical'
          ? -2.0 - (this.activeConfig.mass * this.activeConfig.gravity) / Math.max(0.1, this.activeConfig.springK)
          : 0.5;
      const bobX =
        this.activeConfig.systemType === 'simple-pendulum'
          ? this.activeConfig.length * Math.sin(this.shm.x)
          : this.activeConfig.systemType === 'spring-mass-horizontal'
            ? eqX + this.shm.x
            : 0;
      const bobY =
        this.activeConfig.systemType === 'simple-pendulum'
          ? -this.activeConfig.length * Math.cos(this.shm.x)
          : this.activeConfig.systemType === 'spring-mass-vertical'
            ? eqY + this.shm.x
            : 0.5;
      if (Math.hypot(p.x - bobX, p.y - bobY) < 1.1) {
        this.isDraggingShm = true;
        return;
      }
    } else if (this.activeConfig.type === 'em') {
      const cfg = this.activeConfig as EmConfig;
      const pZ0 = this.em.unprojectToZ0(sx, sy);
      // 1. Check charges in screen space using 3D projection
      for (const ch of cfg.charges) {
        const proj = this.em.project(ch.x, ch.y, ch.z || 0);
        if (Math.hypot(sx - proj.x, sy - proj.y) < 22) {
          this.draggingChargeId = ch.id;
          return;
        }
      }
      // 2. Check particle gun base / barrel
      const gunTarget = this.em.getGunDragTarget(pZ0);
      if (gunTarget) {
        this.draggingEmGun = gunTarget;
        return;
      }
      // 3. Otherwise orbit 3D camera
      this.isOrbitingEm3D = true;
      return;
    } else if (this.activeConfig.type === 'circuit') {
      const hit = this.hitTestCircuitElement(sx, sy);
      if (hit) {
        this.circuitDiagram.selectedElementId = hit.id;
        this.callbacks.onCircuitSelectionChange?.(`${hit.type} (${hit.id})`);
        if (hit.type === 'switch' && typeof hit.toggle === 'function') {
          hit.toggle();
          this.circuitEngine.analyzeCircuit();
        }
        this.drawFrame();
        this.emitTelemetry();
        return;
      }
    }

    // Default: pan viewport on empty canvas drag
    this.isPanning = true;
    this.mainCanvasEl.style.cursor = 'grabbing';
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (!this.activeConfig) return;
    const rect = this.mainCanvasEl.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const dx = sx - this.lastMouseX;
    const dy = sy - this.lastMouseY;
    this.lastMouseX = sx;
    this.lastMouseY = sy;
    const p = this.pCanvas.toPhysics(sx, sy);

    if (this.activeConfig.type === 'semi-logic') {
      this.semiLogic.handleMouseMove(sx, sy);
      return;
    }
    if (this.isDraggingEmi) {
      this.emi.handleDragMove(p.x, p.y, 0.016);
      return;
    }
    if (this.isDraggingSemi) {
      this.semi.handleDragMove(p.x, p.y);
      return;
    }
    if (this.draggingFluidTarget) {
      this.fluids.updateDrag(this.draggingFluidTarget, p);
      return;
    }
    if (this.draggingVectorIndex !== null && this.activeConfig.type === 'vector') {
      const cfg = structuredClone(this.activeConfig) as VectorConfig;
      const v = cfg.vectors[this.draggingVectorIndex];
      if (v) {
        v.x = Number(Math.max(-6, Math.min(6, p.x)).toFixed(1));
        v.y = Number(Math.max(-6, Math.min(6, p.y)).toFixed(1));
        this.activeConfig = cfg;
        this.vector.setConfig(cfg);
        this.callbacks.onConfigSync?.(cfg);
      }
      return;
    }
    if (this.draggingFbdTarget === 'force' && this.activeConfig.type === 'fbd') {
      const cfg = structuredClone(this.activeConfig) as FbdConfig;
      const fx = p.x - this.fbd.x;
      const fy = p.y - 0.5;
      const mag = Math.round(Math.max(0, Math.min(200, Math.hypot(fx, fy) / 0.08)));
      let ang = Math.round((Math.atan2(fy, fx) * 180) / Math.PI);
      if (cfg.surfaceType === 'inclined') ang -= cfg.inclineAngle;
      cfg.appliedForce.magnitude = mag;
      cfg.appliedForce.angle = Math.max(-90, Math.min(90, ang));
      this.activeConfig = cfg;
      this.fbd.setConfig(cfg);
      this.callbacks.onConfigSync?.(cfg);
      return;
    }
    if (this.isDraggingShm && this.activeConfig.type === 'shm') {
      if (this.activeConfig.systemType === 'simple-pendulum') {
        this.shm.x = Math.max(-1.3, Math.min(1.3, Math.atan2(p.x, -p.y)));
      } else if (this.activeConfig.systemType === 'spring-mass-horizontal') {
        this.shm.x = Math.max(-2.5, Math.min(2.5, p.x - 2.0));
      } else {
        const eqY = -2.0 - (this.activeConfig.mass * this.activeConfig.gravity) / Math.max(0.1, this.activeConfig.springK);
        this.shm.x = Math.max(-2.5, Math.min(2.5, p.y - eqY));
      }
      this.shm.v = 0;
      return;
    }
    if (this.draggingChargeId && this.activeConfig.type === 'em') {
      const pZ0 = this.em.unprojectToZ0(sx, sy);
      const cfg = structuredClone(this.activeConfig) as EmConfig;
      const ch = cfg.charges.find((c) => c.id === this.draggingChargeId);
      if (ch) {
        ch.x = Number(pZ0.x.toFixed(2));
        ch.y = Number(pZ0.y.toFixed(2));
        this.activeConfig = cfg;
        this.em.setConfig(cfg);
        this.callbacks.onConfigSync?.(cfg);
      }
      return;
    }
    if (this.draggingEmGun && this.activeConfig.type === 'em') {
      const pZ0 = this.em.unprojectToZ0(sx, sy);
      const cfg = structuredClone(this.activeConfig) as EmConfig;
      if (this.draggingEmGun === 'gun-base') {
        cfg.gunX = Number(pZ0.x.toFixed(2));
        cfg.gunY = Number(pZ0.y.toFixed(2));
      } else {
        const ang = Math.round((Math.atan2(pZ0.y - cfg.gunY, pZ0.x - cfg.gunX) * 180) / Math.PI);
        cfg.gunAngle = ang;
        cfg.launchYaw = ang;
      }
      this.activeConfig = cfg;
      this.em.setConfig(cfg);
      this.callbacks.onConfigSync?.(cfg);
      return;
    }
    if (this.isOrbitingEm3D && this.activeConfig.type === 'em') {
      this.em.cameraYaw += dx * 0.45;
      this.em.cameraPitch = Math.max(-85, Math.min(85, this.em.cameraPitch + dy * 0.45));
      return;
    }
    if (this.isPanning) {
      this.pCanvas.panX += dx;
      this.pCanvas.panY += dy;
      this.pCanvas.resetOrigin();
      return;
    }

    // Passive hover feedback for Circuit elements
    if (this.activeConfig.type === 'circuit') {
      const hit = this.hitTestCircuitElement(sx, sy);
      this.circuitDiagram.hoveredElementId = hit ? hit.id : null;
      this.mainCanvasEl.style.cursor = hit ? 'pointer' : 'default';
    }
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (this.activeConfig?.type === 'semi-logic') {
      const rect = this.mainCanvasEl.getBoundingClientRect();
      this.semiLogic.handleMouseUp(e.clientX - rect.left, e.clientY - rect.top);
      this.updateLogicTruthTable();
    }
    if (this.isDraggingEmi) {
      this.emi.handleDragEnd();
      this.isDraggingEmi = false;
    }
    if (this.isDraggingSemi) {
      this.semi.handleDragEnd();
      this.isDraggingSemi = false;
    }
    this.draggingFluidTarget = null;
    this.draggingChargeId = null;
    this.draggingEmGun = null;
    this.isOrbitingEm3D = false;
    this.draggingVectorIndex = null;
    this.draggingFbdTarget = null;
    this.isDraggingShm = false;
    if (this.isPanning) {
      this.isPanning = false;
      this.mainCanvasEl.style.cursor = 'default';
    }
  };

  private onDragOver = (e: DragEvent): void => {
    if (this.activeConfig?.type === 'semi-logic') {
      e.preventDefault();
    }
  };

  private onDrop = (e: DragEvent): void => {
    if (this.activeConfig?.type !== 'semi-logic') return;
    e.preventDefault();
    const gateType = e.dataTransfer?.getData('text/plain');
    if (!gateType) return;
    const rect = this.mainCanvasEl.getBoundingClientRect();
    this.semiLogic.handleDrop(gateType as NodeType, e.clientX - rect.left, e.clientY - rect.top);
    this.updateLogicTruthTable();
  };
}
