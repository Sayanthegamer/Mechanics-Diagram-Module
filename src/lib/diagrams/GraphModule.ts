import type { ShmState } from './ShmDiagram';
import type { FbdState } from './FbdDiagram';
import type { FluidsState } from './FluidsDiagram';
import type { ThermoDiagram } from './ThermoDiagram';
import type { EmiState } from './EmiDiagram';

export type GraphMode = 'kinematics' | 'energy' | 'phase-space' | 'pv-diagram' | 'ts-diagram' | 'oscilloscope-yt' | 'oscilloscope-xy' | 'diode-iv';

export interface EnergyStatePoint {
  t: number;
  kineticEnergy: number;
  potentialEnergy: number;
  totalEnergy: number;
  x?: number;
  v?: number;
  p?: number;
}

export class GraphModule {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  public theme: 'light' | 'dark' = 'dark';
  public mode: GraphMode = 'kinematics';

  // BJT characteristics history buffers
  public bjtInputHistory: { V_CE: number; points: { x: number; y: number }[] }[] = [];
  public bjtOutputHistory: { I_B: number; beta: number; points: { x: number; y: number }[] }[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not get 2D context for graph');
    this.ctx = context;
    this.resize();
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.ctx.resetTransform();
    this.ctx.scale(dpr, dpr);
  }

  public checkResize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const expectedWidth = Math.floor(rect.width * dpr);
    const expectedHeight = Math.floor(rect.height * dpr);
    
    if (this.canvas.width !== expectedWidth || this.canvas.height !== expectedHeight) {
      this.resize();
    }
  }

  public clear(): void {
    this.checkResize();
    this.ctx.clearRect(0, 0, this.canvas.clientWidth, this.canvas.clientHeight);
  }

  // Draw real-time plot
  public draw(history: EnergyStatePoint[]): void {
    this.clear();
    if (history.length < 2) return;

    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    
    // Grid colors
    const axisColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)';
    const gridColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
    const textColor = this.theme === 'dark' ? '#888' : '#666';

    const padding = { top: 25, right: 20, bottom: 25, left: 45 };
    const graphWidth = width - padding.left - padding.right;
    const graphHeight = height - padding.top - padding.bottom;

    if (this.mode === 'phase-space') {
      this.drawPhaseSpace(history as ShmState[], graphWidth, graphHeight, padding, axisColor, gridColor, textColor);
      return;
    }

    // Determine Y scale bounds dynamically from history
    let yMin = Infinity;
    let yMax = -Infinity;

    if (this.mode === 'energy') {
      history.forEach((d) => {
        yMin = Math.min(yMin, d.kineticEnergy, d.potentialEnergy, d.totalEnergy);
        yMax = Math.max(yMax, d.kineticEnergy, d.potentialEnergy, d.totalEnergy);
      });
    } else {
      // kinematics (plots x and v)
      history.forEach((d) => {
        yMin = Math.min(yMin, d.x ?? 0, d.v ?? 0);
        yMax = Math.max(yMax, d.x ?? 0, d.v ?? 0);
      });
    }

    // Add small buffer to top/bottom
    const yRange = yMax - yMin;
    if (yRange < 0.01) {
      yMin -= 0.5;
      yMax += 0.5;
    } else {
      yMin -= yRange * 0.1;
      yMax += yRange * 0.1;
    }

    // X axis bounds
    const xMin = history[0].t;
    const xMax = history[history.length - 1].t;
    const xRange = xMax - xMin;

    const getXScreen = (t: number) => {
      return padding.left + ((t - xMin) / xRange) * graphWidth;
    };

    const getYScreen = (val: number) => {
      return padding.top + (1.0 - (val - yMin) / (yMax - yMin)) * graphHeight;
    };

    this.ctx.save();

    // 1. Draw Grid
    this.ctx.strokeStyle = gridColor;
    this.ctx.lineWidth = 1;
    
    // Draw Y grid lines (3 divisions)
    for (let i = 0; i <= 4; i++) {
      const val = yMin + (i / 4) * (yMax - yMin);
      const sy = getYScreen(val);

      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, sy);
      this.ctx.lineTo(width - padding.right, sy);
      this.ctx.stroke();

      // Label
      this.ctx.fillStyle = textColor;
      this.ctx.font = '9px Outfit, sans-serif';
      this.ctx.textAlign = 'right';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(val.toFixed(2), padding.left - 8, sy);
    }

    // 2. Draw axes borders
    this.ctx.strokeStyle = axisColor;
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.moveTo(padding.left, padding.top);
    this.ctx.lineTo(padding.left, height - padding.bottom);
    this.ctx.lineTo(width - padding.right, height - padding.bottom);
    this.ctx.stroke();

    // Draw equilibrium zero axis line if it's within bounds
    if (yMin < 0 && yMax > 0) {
      const zeroY = getYScreen(0);
      this.ctx.strokeStyle = this.theme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, zeroY);
      this.ctx.lineTo(width - padding.right, zeroY);
      this.ctx.stroke();
    }

    // 3. Plot curves
    const plotCurve = (
      getField: (s: EnergyStatePoint) => number,
      color: string,
      label: string,
      legendIdx: number
    ) => {
      this.ctx.save();
      this.ctx.strokeStyle = color;
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();

      history.forEach((d, idx) => {
        const sx = getXScreen(d.t);
        const sy = getYScreen(getField(d));
        if (idx === 0) this.ctx.moveTo(sx, sy);
        else this.ctx.lineTo(sx, sy);
      });
      this.ctx.stroke();

      // Legend draw
      const legendX = padding.left + legendIdx * 90;
      const legendY = padding.top - 12;

      this.ctx.fillStyle = color;
      this.ctx.beginPath();
      this.ctx.arc(legendX, legendY, 4, 0, 2 * Math.PI);
      this.ctx.fill();

      this.ctx.fillStyle = this.theme === 'dark' ? '#eee' : '#333';
      this.ctx.font = 'bold 10px Outfit, sans-serif';
      this.ctx.textAlign = 'left';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(label, legendX + 8, legendY);
      this.ctx.restore();
    };

    if (this.mode === 'energy') {
      plotCurve((d) => d.kineticEnergy, '#10b981', 'Kinetic (KE)', 0);
      plotCurve((d) => d.potentialEnergy, '#3b82f6', 'Potential (PE)', 1);
      plotCurve((d) => d.totalEnergy, '#ef4444', 'Total Energy', 2);
    } else {
      plotCurve((d) => d.x ?? 0, '#f59e0b', 'Position (x)', 0);
      plotCurve((d) => d.v ?? 0, '#10b981', 'Velocity (v)', 1);
    }

    this.ctx.restore();
  }

  // Draw Phase Space Plot (Velocity vs Position)
  private drawPhaseSpace(
    history: ShmState[],
    graphWidth: number,
    graphHeight: number,
    padding: { top: number; right: number; bottom: number; left: number },
    axisColor: string,
    gridColor: string,
    textColor: string
  ): void {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    // Bounds
    let xMin = Infinity;
    let xMax = -Infinity;
    let vMin = Infinity;
    let vMax = -Infinity;

    history.forEach((d) => {
      xMin = Math.min(xMin, d.x);
      xMax = Math.max(xMax, d.x);
      vMin = Math.min(vMin, d.v);
      vMax = Math.max(vMax, d.v);
    });

    const xRange = xMax - xMin;
    const vRange = vMax - vMin;

    if (xRange < 0.01) { xMin -= 0.5; xMax += 0.5; }
    else { xMin -= xRange * 0.15; xMax += xRange * 0.15; }

    if (vRange < 0.01) { vMin -= 0.5; vMax += 0.5; }
    else { vMin -= vRange * 0.15; vMax += vRange * 0.15; }

    const getXScreen = (xVal: number) => {
      return padding.left + ((xVal - xMin) / (xMax - xMin)) * graphWidth;
    };

    const getYScreen = (vVal: number) => {
      return padding.top + (1.0 - (vVal - vMin) / (vMax - vMin)) * graphHeight;
    };

    this.ctx.save();

    // 1. Draw Grid Lines
    this.ctx.strokeStyle = gridColor;
    this.ctx.lineWidth = 1;

    // X divisions
    for (let i = 0; i <= 4; i++) {
      const xVal = xMin + (i / 4) * (xMax - xMin);
      const sx = getXScreen(xVal);
      this.ctx.beginPath();
      this.ctx.moveTo(sx, padding.top);
      this.ctx.lineTo(sx, height - padding.bottom);
      this.ctx.stroke();

      // Label X
      this.ctx.fillStyle = textColor;
      this.ctx.font = '9px Outfit, sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'top';
      this.ctx.fillText(xVal.toFixed(2), sx, height - padding.bottom + 6);
    }

    // Y divisions
    for (let i = 0; i <= 4; i++) {
      const vVal = vMin + (i / 4) * (vMax - vMin);
      const sy = getYScreen(vVal);
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, sy);
      this.ctx.lineTo(width - padding.right, sy);
      this.ctx.stroke();

      // Label Y
      this.ctx.textAlign = 'right';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(vVal.toFixed(2), padding.left - 8, sy);
    }

    // 2. Main axes crossing in center (or at 0, 0)
    this.ctx.strokeStyle = axisColor;
    this.ctx.lineWidth = 1.5;

    // X axis (v = 0 line)
    if (vMin < 0 && vMax > 0) {
      const vZero = getYScreen(0);
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, vZero);
      this.ctx.lineTo(width - padding.right, vZero);
      this.ctx.stroke();
    }

    // Y axis (x = 0 line)
    if (xMin < 0 && xMax > 0) {
      const xZero = getXScreen(0);
      this.ctx.beginPath();
      this.ctx.moveTo(xZero, padding.top);
      this.ctx.lineTo(xZero, height - padding.bottom);
      this.ctx.stroke();
    }

    // Axis Labels
    this.ctx.fillStyle = this.theme === 'dark' ? '#eee' : '#333';
    this.ctx.font = 'bold 10px Outfit, sans-serif';
    
    // Y Axis Label (Velocity)
    this.ctx.textAlign = 'left';
    this.ctx.fillText('Velocity (v)', padding.left + 5, padding.top - 12);
    // X Axis Label (Position)
    this.ctx.textAlign = 'right';
    this.ctx.fillText('Position (x)', width - padding.right, height - padding.bottom - 12);

    // 3. Plot Trajectory Line (damped spirals or closed ellipses)
    this.ctx.strokeStyle = '#a855f7'; // purple phase trail
    this.ctx.lineWidth = 2.0;
    this.ctx.beginPath();
    history.forEach((d, idx) => {
      const sx = getXScreen(d.x);
      const sy = getYScreen(d.v);
      if (idx === 0) this.ctx.moveTo(sx, sy);
      else this.ctx.lineTo(sx, sy);
    });
    this.ctx.stroke();

    // Draw current state dot at the tip of history
    const last = history[history.length - 1];
    const sLastX = getXScreen(last.x);
    const sLastY = getYScreen(last.v);
    
    this.ctx.fillStyle = '#ef4444'; // red dot for current state
    this.ctx.beginPath();
    this.ctx.arc(sLastX, sLastY, 5, 0, 2 * Math.PI);
    this.ctx.fill();

    this.ctx.restore();
  }

  // Draw EMI real-time graph (current, power, flux, emf vs time)
  public drawEmi(history: EmiState[], mode: 'rails' | 'solenoid' | 'generator' | 'transformer'): void {
    this.clear();
    if (history.length < 2) return;
    if (mode === 'generator' || mode === 'transformer') {
      this.drawEmiPhasors(history);
      return;
    }

    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    const axisColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)';
    const gridColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
    const textColor = this.theme === 'dark' ? '#888' : '#666';

    const padding = { top: 25, right: 20, bottom: 25, left: 45 };
    const graphWidth = width - padding.left - padding.right;
    const graphHeight = height - padding.top - padding.bottom;

    this.ctx.save();

    // 1. Draw Grid
    this.ctx.strokeStyle = gridColor;
    this.ctx.lineWidth = 1;
    // Draw Y grid lines
    const gridDivs = 4;
    for (let i = 0; i <= gridDivs; i++) {
      const gy = padding.top + (i / gridDivs) * graphHeight;
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, gy);
      this.ctx.lineTo(width - padding.right, gy);
      this.ctx.stroke();
    }

    // 2. Determine min/max bounds based on mode
    let minVal = 0;
    let maxVal = 0.01;

    if (mode === 'rails') {
      // Find min/max for Current, mechanical power, thermal power
      history.forEach(pt => {
        minVal = Math.min(minVal, pt.current, pt.pMech, pt.pHeat);
        maxVal = Math.max(maxVal, pt.current, pt.pMech, pt.pHeat);
      });
    } else {
      // Find min/max for Flux and EMF
      history.forEach(pt => {
        minVal = Math.min(minVal, pt.flux, pt.emf);
        maxVal = Math.max(maxVal, pt.flux, pt.emf);
      });
    }

    // Pad limits
    const range = maxVal - minVal;
    if (range < 0.001) {
      maxVal += 0.5;
      minVal -= 0.5;
    } else {
      maxVal += range * 0.1;
      minVal -= range * 0.1;
    }

    // Draw equilibrium (zero) axis line if within bounds
    if (minVal < 0 && maxVal > 0) {
      const zeroY = padding.top + ((maxVal - 0) / (maxVal - minVal)) * graphHeight;
      this.ctx.strokeStyle = this.theme === 'dark' ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, zeroY);
      this.ctx.lineTo(width - padding.right, zeroY);
      this.ctx.stroke();
    }

    // Draw borders & Y axis labels
    this.ctx.strokeStyle = axisColor;
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.moveTo(padding.left, padding.top);
    this.ctx.lineTo(padding.left, height - padding.bottom);
    this.ctx.lineTo(width - padding.right, height - padding.bottom);
    this.ctx.stroke();

    this.ctx.font = '10px JetBrains Mono';
    this.ctx.fillStyle = textColor;
    this.ctx.textAlign = 'right';
    // Max label
    this.ctx.fillText(maxVal.toFixed(2), padding.left - 6, padding.top + 4);
    // Min label
    this.ctx.fillText(minVal.toFixed(2), padding.left - 6, height - padding.bottom);
    // Middle label
    this.ctx.fillText(((maxVal + minVal) / 2).toFixed(2), padding.left - 6, padding.top + graphHeight / 2 + 4);

    // X Axis Label
    this.ctx.textAlign = 'center';
    this.ctx.fillText('Time (s)', padding.left + graphWidth / 2, height - padding.bottom + 18);

    // Helpers to scale points
    const getX = (idx: number) => padding.left + (idx / Math.max(1, history.length - 1)) * graphWidth;
    const getY = (val: number) => padding.top + ((maxVal - val) / (maxVal - minVal)) * graphHeight;

    // Plot curves
    if (mode === 'rails') {
      // 1. Current curve (Amber #f59e0b)
      this.ctx.lineWidth = 2.0;
      this.ctx.strokeStyle = '#f59e0b';
      this.ctx.beginPath();
      history.forEach((pt, i) => {
        const sx = getX(i);
        const sy = getY(pt.current);
        if (i === 0) this.ctx.moveTo(sx, sy);
        else this.ctx.lineTo(sx, sy);
      });
      this.ctx.stroke();

      // 2. Mechanical Power P_mech (Green #10b981)
      this.ctx.strokeStyle = '#10b981';
      this.ctx.beginPath();
      history.forEach((pt, i) => {
        const sx = getX(i);
        const sy = getY(pt.pMech);
        if (i === 0) this.ctx.moveTo(sx, sy);
        else this.ctx.lineTo(sx, sy);
      });
      this.ctx.stroke();

      // 3. Electrical Power P_heat (Red #ef4444)
      this.ctx.strokeStyle = '#ef4444';
      this.ctx.beginPath();
      history.forEach((pt, i) => {
        const sx = getX(i);
        const sy = getY(pt.pHeat);
        if (i === 0) this.ctx.moveTo(sx, sy);
        else this.ctx.lineTo(sx, sy);
      });
      this.ctx.stroke();

      // Legend
      this.ctx.font = 'bold 10px Outfit';
      this.ctx.textAlign = 'left';
      
      this.ctx.fillStyle = '#f59e0b';
      this.ctx.fillText('Current I (A)', padding.left + 10, padding.top - 10);
      this.ctx.fillStyle = '#10b981';
      this.ctx.fillText('Mech Power P_in (W)', padding.left + 110, padding.top - 10);
      this.ctx.fillStyle = '#ef4444';
      this.ctx.fillText('Joule Heat P_heat (W)', padding.left + 240, padding.top - 10);

    } else {
      // 1. Magnetic Flux (Cyan #06b6d4)
      this.ctx.lineWidth = 2.0;
      this.ctx.strokeStyle = '#06b6d4';
      this.ctx.beginPath();
      history.forEach((pt, i) => {
        const sx = getX(i);
        const sy = getY(pt.flux);
        if (i === 0) this.ctx.moveTo(sx, sy);
        else this.ctx.lineTo(sx, sy);
      });
      this.ctx.stroke();

      // 2. EMF (Amber #f59e0b)
      this.ctx.strokeStyle = '#f59e0b';
      this.ctx.beginPath();
      history.forEach((pt, i) => {
        const sx = getX(i);
        const sy = getY(pt.emf);
        if (i === 0) this.ctx.moveTo(sx, sy);
        else this.ctx.lineTo(sx, sy);
      });
      this.ctx.stroke();

      // Legend
      this.ctx.font = 'bold 10px Outfit';
      this.ctx.textAlign = 'left';
      
      this.ctx.fillStyle = '#06b6d4';
      this.ctx.fillText('Flux Φ (Wb)', padding.left + 10, padding.top - 10);
      this.ctx.fillStyle = '#f59e0b';
      this.ctx.fillText('Induced EMF ε (V)', padding.left + 110, padding.top - 10);
    }

    this.ctx.restore();
  }

  private drawEmiPhasors(history: EmiState[]): void {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    const axisColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)';
    const gridColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
    const textColor = this.theme === 'dark' ? '#888' : '#666';

    // Left 30% for phasors, Right 70% for graph
    const phasorWidth = width * 0.3;
    const padding = { top: 25, right: 20, bottom: 25, left: phasorWidth + 45 };
    const graphWidth = width - padding.left - padding.right;
    const graphHeight = height - padding.top - padding.bottom;

    this.ctx.save();

    // 1. Determine min/max bounds
    let minVal = 0;
    let maxVal = 0.01;
    history.forEach(pt => {
      minVal = Math.min(minVal, pt.flux, pt.emf, pt.current);
      maxVal = Math.max(maxVal, pt.flux, pt.emf, pt.current);
    });

    const range = maxVal - minVal;
    if (range < 0.001) { maxVal += 0.5; minVal -= 0.5; } 
    else { maxVal += range * 0.1; minVal -= range * 0.1; }

    const getX = (idx: number) => padding.left + (idx / Math.max(1, history.length - 1)) * graphWidth;
    const getY = (val: number) => padding.top + ((maxVal - val) / (maxVal - minVal)) * graphHeight;

    // Draw Graph Grid & Axes
    this.ctx.strokeStyle = gridColor;
    this.ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const gy = padding.top + (i / 4) * graphHeight;
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, gy);
      this.ctx.lineTo(width - padding.right, gy);
      this.ctx.stroke();
    }

    if (minVal < 0 && maxVal > 0) {
      const zeroY = getY(0);
      this.ctx.strokeStyle = this.theme === 'dark' ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, zeroY);
      this.ctx.lineTo(width - padding.right, zeroY);
      this.ctx.stroke();
    }

    this.ctx.strokeStyle = axisColor;
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.moveTo(padding.left, padding.top);
    this.ctx.lineTo(padding.left, height - padding.bottom);
    this.ctx.lineTo(width - padding.right, height - padding.bottom);
    this.ctx.stroke();

    this.ctx.font = '10px JetBrains Mono';
    this.ctx.fillStyle = textColor;
    this.ctx.textAlign = 'right';
    this.ctx.fillText(maxVal.toFixed(2), padding.left - 6, padding.top + 4);
    this.ctx.fillText(minVal.toFixed(2), padding.left - 6, height - padding.bottom);

    // Plot Curves
    const plotCurve = (getField: (s: EmiState) => number, color: string) => {
      this.ctx.lineWidth = 2.0;
      this.ctx.strokeStyle = color;
      this.ctx.beginPath();
      history.forEach((pt, i) => {
        const sx = getX(i);
        const sy = getY(getField(pt));
        if (i === 0) this.ctx.moveTo(sx, sy);
        else this.ctx.lineTo(sx, sy);
      });
      this.ctx.stroke();
    };

    plotCurve(pt => pt.flux, '#06b6d4'); // Cyan
    plotCurve(pt => pt.emf, '#f59e0b'); // Amber
    plotCurve(pt => pt.current, '#eab308'); // Yellow

    // Current Phasor state
    const currentPt = history[history.length - 1];
    
    // Draw Phasor Circle (Left side)
    const cx = phasorWidth / 2;
    const cy = padding.top + graphHeight / 2;
    const r = Math.min(cx - 20, graphHeight / 2);

    this.ctx.strokeStyle = axisColor;
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.arc(cx, cy, r, 0, Math.PI * 2);
    this.ctx.stroke();
    
    // Crosshairs
    this.ctx.beginPath();
    this.ctx.moveTo(cx - r, cy);
    this.ctx.lineTo(cx + r, cy);
    this.ctx.moveTo(cx, cy - r);
    this.ctx.lineTo(cx, cy + r);
    this.ctx.stroke();

    // Draw Phasor Vectors and guide lines (true rotating circle with per-quantity normalization)
    const drawPhasor = (key: 'flux' | 'emf' | 'current', color: string, isCos: boolean = false) => {
      const val = currentPt[key];
      const theta = currentPt.x;

      let amplitude = 0;
      history.forEach(pt => amplitude = Math.max(amplitude, Math.abs(pt[key])));
      if (amplitude < 1e-6) return;

      // Normalize each quantity to a distinct visual ring so small flux isn't crushed by high-voltage emf
      const ringScale = key === 'emf' ? 0.92 : key === 'current' ? 0.72 : 0.56;
      const R_scaled = r * ringScale;
      // Keep phasor tip strictly on its ring: y = cy - R*sin(angle), x = cx + R*cos(angle)
      const angle = isCos ? theta + Math.PI / 2 : theta;
      const tip_x = cx + R_scaled * Math.cos(angle);
      const tip_y = cy - R_scaled * Math.sin(angle);

      this.ctx.strokeStyle = color;
      this.ctx.lineWidth = 2.5;
      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy);
      this.ctx.lineTo(tip_x, tip_y);
      this.ctx.stroke();

      // Guide line from phasor tip to graph axis
      this.ctx.beginPath();
      this.ctx.setLineDash([4, 4]);
      this.ctx.strokeStyle = `${color}88`;
      this.ctx.lineWidth = 1;
      this.ctx.moveTo(tip_x, tip_y);
      this.ctx.lineTo(padding.left, tip_y);
      this.ctx.stroke();
      this.ctx.setLineDash([]);

      // Dot at tip
      this.ctx.fillStyle = color;
      this.ctx.beginPath();
      this.ctx.arc(tip_x, tip_y, 3, 0, Math.PI * 2);
      this.ctx.fill();
    };

    // $\Phi$ (Cyan), EMF $e$ (Amber), and Current $I$ (Yellow).
    // Flux is cosine, Emf is sine
    drawPhasor('flux', '#06b6d4', true);
    drawPhasor('emf', '#f59e0b', false);
    drawPhasor('current', '#eab308', false);

    // Legend
    this.ctx.font = 'bold 10px Outfit';
    this.ctx.textAlign = 'left';
    this.ctx.fillStyle = '#06b6d4';
    this.ctx.fillText('Flux Φ', padding.left + 10, padding.top - 10);
    this.ctx.fillStyle = '#f59e0b';
    this.ctx.fillText('EMF ε', padding.left + 80, padding.top - 10);
    this.ctx.fillStyle = '#eab308';
    this.ctx.fillText('Current I', padding.left + 150, padding.top - 10);

    this.ctx.restore();
  }

  // Draw FBD real-time graph (position, velocity, acceleration vs time)
  public drawFbd(history: FbdState[]): void {
    this.clear();
    if (history.length < 2) return;

    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    const axisColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)';
    const gridColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
    const textColor = this.theme === 'dark' ? '#888' : '#666';

    const padding = { top: 25, right: 20, bottom: 25, left: 45 };
    const graphWidth = width - padding.left - padding.right;
    const graphHeight = height - padding.top - padding.bottom;

    // Determine Y scale bounds dynamically
    let yMin = Infinity;
    let yMax = -Infinity;

    history.forEach((d) => {
      yMin = Math.min(yMin, d.x, d.v, d.a);
      yMax = Math.max(yMax, d.x, d.v, d.a);
    });

    const yRange = yMax - yMin;
    if (yRange < 0.01) {
      yMin -= 0.5;
      yMax += 0.5;
    } else {
      yMin -= yRange * 0.1;
      yMax += yRange * 0.1;
    }

    const xMin = history[0].t;
    const xMax = history[history.length - 1].t;
    const xRange = xMax - xMin;

    const getXScreen = (t: number) => {
      return padding.left + ((t - xMin) / xRange) * graphWidth;
    };

    const getYScreen = (val: number) => {
      return padding.top + (1.0 - (val - yMin) / (yMax - yMin)) * graphHeight;
    };

    this.ctx.save();

    // Grid
    this.ctx.strokeStyle = gridColor;
    this.ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const val = yMin + (i / 4) * (yMax - yMin);
      const sy = getYScreen(val);
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, sy);
      this.ctx.lineTo(width - padding.right, sy);
      this.ctx.stroke();

      this.ctx.fillStyle = textColor;
      this.ctx.font = '9px Outfit, sans-serif';
      this.ctx.textAlign = 'right';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(val.toFixed(1), padding.left - 8, sy);
    }

    // Axes border
    this.ctx.strokeStyle = axisColor;
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.moveTo(padding.left, padding.top);
    this.ctx.lineTo(padding.left, height - padding.bottom);
    this.ctx.lineTo(width - padding.right, height - padding.bottom);
    this.ctx.stroke();

    // Zero line
    if (yMin < 0 && yMax > 0) {
      const zeroY = getYScreen(0);
      this.ctx.strokeStyle = this.theme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, zeroY);
      this.ctx.lineTo(width - padding.right, zeroY);
      this.ctx.stroke();
    }

    // Plot curves helper
    const plotCurve = (
      getField: (s: FbdState) => number,
      color: string,
      label: string,
      legendIdx: number
    ) => {
      this.ctx.save();
      this.ctx.strokeStyle = color;
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();

      history.forEach((d, idx) => {
        const sx = getXScreen(d.t);
        const sy = getYScreen(getField(d));
        if (idx === 0) this.ctx.moveTo(sx, sy);
        else this.ctx.lineTo(sx, sy);
      });
      this.ctx.stroke();

      // Legend
      const legendX = padding.left + legendIdx * 110;
      const legendY = padding.top - 12;

      this.ctx.fillStyle = color;
      this.ctx.beginPath();
      this.ctx.arc(legendX, legendY, 4, 0, 2 * Math.PI);
      this.ctx.fill();

      this.ctx.fillStyle = this.theme === 'dark' ? '#eee' : '#333';
      this.ctx.font = 'bold 10px Outfit, sans-serif';
      this.ctx.textAlign = 'left';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(label, legendX + 8, legendY);
      this.ctx.restore();
    };

    plotCurve((d) => d.x, '#f59e0b', 'Position (x)', 0);
    plotCurve((d) => d.v, '#22d3ee', 'Velocity (v)', 1);
    plotCurve((d) => d.a, '#ef4444', 'Accel (a)', 2);

    this.ctx.restore();
  }

  // Draw Fluids real-time graph (blockY, blockVy, pressureGauge in kPa vs time)
  public drawFluids(history: FluidsState[], mode: 'buoyancy' | 'pascal' | 'bernoulli' | 'viscosity' = 'buoyancy'): void {
    this.clear();
    if (history.length < 2) return;

    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    const axisColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)';
    const gridColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
    const textColor = this.theme === 'dark' ? '#888' : '#666';

    const padding = { top: 25, right: 20, bottom: 25, left: 45 };
    const graphWidth = width - padding.left - padding.right;
    const graphHeight = height - padding.top - padding.bottom;

    // Determine scale bounds dynamically based on active mode
    let yMin = Infinity;
    let yMax = -Infinity;

    if (mode === 'buoyancy') {
      history.forEach((d) => {
        const pKpa = d.pressureGauge / 1000 - 101.325;
        yMin = Math.min(yMin, d.blockY, d.blockVy, pKpa);
        yMax = Math.max(yMax, d.blockY, d.blockVy, pKpa);
      });
    } else if (mode === 'pascal') {
      history.forEach((d) => {
        const pKpa = d.pressureGauge / 1000 - 101.325;
        yMin = Math.min(yMin, d.piston1Y ?? 0, d.piston2Y ?? 0, pKpa);
        yMax = Math.max(yMax, d.piston1Y ?? 0, d.piston2Y ?? 0, pKpa);
      });
    } else if (mode === 'bernoulli') {
      history.forEach((d) => {
        yMin = Math.min(yMin, d.v1 ?? 0, d.v2 ?? 0, d.deltaP ?? 0);
        yMax = Math.max(yMax, d.v1 ?? 0, d.v2 ?? 0, d.deltaP ?? 0);
      });
    } else if (mode === 'viscosity') {
      history.forEach((d) => {
        const speed = Math.abs(d.sphereVy ?? 0);
        yMin = Math.min(yMin, d.sphereY ?? 0, speed, d.terminalVy ?? 0);
        yMax = Math.max(yMax, d.sphereY ?? 0, speed, d.terminalVy ?? 0);
      });
    }

    const yRange = yMax - yMin;
    if (yRange < 0.01) {
      yMin -= 0.5;
      yMax += 0.5;
    } else {
      yMin -= yRange * 0.1;
      yMax += yRange * 0.1;
    }

    const xMin = history[0].t;
    const xMax = history[history.length - 1].t;
    const xRange = xMax - xMin;

    const getXScreen = (t: number) => {
      return padding.left + ((t - xMin) / xRange) * graphWidth;
    };

    const getYScreen = (val: number) => {
      return padding.top + (1.0 - (val - yMin) / (yMax - yMin)) * graphHeight;
    };

    this.ctx.save();

    // Grid
    this.ctx.strokeStyle = gridColor;
    this.ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const val = yMin + (i / 4) * (yMax - yMin);
      const sy = getYScreen(val);
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, sy);
      this.ctx.lineTo(width - padding.right, sy);
      this.ctx.stroke();

      this.ctx.fillStyle = textColor;
      this.ctx.font = '9px Outfit, sans-serif';
      this.ctx.textAlign = 'right';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(val.toFixed(1), padding.left - 8, sy);
    }

    // Axes border
    this.ctx.strokeStyle = axisColor;
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.moveTo(padding.left, padding.top);
    this.ctx.lineTo(padding.left, height - padding.bottom);
    this.ctx.lineTo(width - padding.right, height - padding.bottom);
    this.ctx.stroke();

    // Zero line
    if (yMin < 0 && yMax > 0) {
      const zeroY = getYScreen(0);
      this.ctx.strokeStyle = this.theme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, zeroY);
      this.ctx.lineTo(width - padding.right, zeroY);
      this.ctx.stroke();
    }

    // Plot curves helper
    const plotCurve = (
      getField: (s: FluidsState) => number,
      color: string,
      label: string,
      legendIdx: number
    ) => {
      this.ctx.save();
      this.ctx.strokeStyle = color;
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();

      history.forEach((d, idx) => {
        const sx = getXScreen(d.t);
        const sy = getYScreen(getField(d));
        if (idx === 0) this.ctx.moveTo(sx, sy);
        else this.ctx.lineTo(sx, sy);
      });
      this.ctx.stroke();

      // Legend
      const legendX = padding.left + legendIdx * 125;
      const legendY = padding.top - 12;

      this.ctx.fillStyle = color;
      this.ctx.beginPath();
      this.ctx.arc(legendX, legendY, 4, 0, 2 * Math.PI);
      this.ctx.fill();

      this.ctx.fillStyle = this.theme === 'dark' ? '#eee' : '#333';
      this.ctx.font = 'bold 9px Outfit, sans-serif';
      this.ctx.textAlign = 'left';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(label, legendX + 8, legendY);
      this.ctx.restore();
    };

    if (mode === 'buoyancy') {
      plotCurve((d) => d.blockY, '#f59e0b', 'Block Y (m)', 0);
      plotCurve((d) => d.blockVy, '#22d3ee', 'Velocity Y (m/s)', 1);
      plotCurve((d) => d.pressureGauge / 1000 - 101.325, '#8b5cf6', 'Gauge P (kPa)', 2);
    } else if (mode === 'pascal') {
      plotCurve((d) => d.piston1Y ?? 0, '#f59e0b', 'Piston 1 Y (m)', 0);
      plotCurve((d) => d.piston2Y ?? 0, '#22d3ee', 'Piston 2 Y (m)', 1);
      plotCurve((d) => d.pressureGauge / 1000 - 101.325, '#8b5cf6', 'Fluid P (kPa)', 2);
    } else if (mode === 'bernoulli') {
      plotCurve((d) => d.v1 ?? 0, '#f59e0b', 'Inlet Speed v1 (m/s)', 0);
      plotCurve((d) => d.v2 ?? 0, '#22d3ee', 'Throat Speed v2 (m/s)', 1);
      plotCurve((d) => d.deltaP ?? 0, '#8b5cf6', 'Press Drop ΔP (kPa)', 2);
    } else if (mode === 'viscosity') {
      plotCurve((d) => d.sphereY ?? 0, '#f59e0b', 'Sphere Pos Y (m)', 0);
      plotCurve((d) => Math.abs(d.sphereVy ?? 0), '#22d3ee', 'Sphere Speed (m/s)', 1);
      plotCurve((d) => d.terminalVy ?? 0, '#8b5cf6', 'Terminal vt (m/s)', 2);
    }

    this.ctx.restore();
  }

  public drawThermo(diagram: ThermoDiagram): void {
    this.clear();

    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    const axisColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)';
    const gridColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
    const textColor = this.theme === 'dark' ? '#888' : '#666';

    const padding = { top: 25, right: 20, bottom: 25, left: 45 };
    const graphWidth = width - padding.left - padding.right;
    const graphHeight = height - padding.top - padding.bottom;

    const mode = diagram.config?.mode || 'kinetic-theory';

    this.ctx.save();

    if (mode === 'kinetic-theory') {
      // 1. Particle Speed Histogram Binning (20 bins)
      const B = 20;
      const vMax = 8.0; // Capturing typical speed range
      const w = vMax / B;

      const countsA = new Array(B).fill(0);
      const countsB = new Array(B).fill(0);
      let nA = 0;
      let nB = 0;

      for (const p of diagram.particles) {
        const v = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
        const b = Math.max(0, Math.min(B - 1, Math.floor((v / vMax) * B)));
        if (p.species === 'A') {
          countsA[b]++;
          nA++;
        } else {
          countsB[b]++;
          nB++;
        }
      }

      // Calculate experimental probability densities
      const P_A = new Array(B).fill(0);
      const P_B = new Array(B).fill(0);
      let maxDensity = 0.5;

      for (let b = 0; b < B; b++) {
        if (nA > 0) {
          P_A[b] = countsA[b] / (nA * w);
          maxDensity = Math.max(maxDensity, P_A[b]);
        }
        if (nB > 0) {
          P_B[b] = countsB[b] / (nB * w);
          maxDensity = Math.max(maxDensity, P_B[b]);
        }
      }

      // Theoretical Rayleigh distribution peak calculations
      const T = diagram.temperature;
      if (T > 0.01) {
        // Peak of Rayleigh is at v_peak = sqrt(T / m). Peak value: sqrt(m/T)*exp(-0.5)
        const peakValA = Math.sqrt(4.0 / T) * Math.exp(-0.5); // m=4.0
        const peakValB = Math.sqrt(1.0 / T) * Math.exp(-0.5); // m=1.0
        maxDensity = Math.max(maxDensity, peakValA, peakValB);
      }

      const yMax = maxDensity * 1.15;

      // Draw Y grid lines
      this.ctx.strokeStyle = gridColor;
      this.ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const val = (i / 4) * yMax;
        const sy = padding.top + (1.0 - i / 4) * graphHeight;
        this.ctx.beginPath();
        this.ctx.moveTo(padding.left, sy);
        this.ctx.lineTo(width - padding.right, sy);
        this.ctx.stroke();

        this.ctx.fillStyle = textColor;
        this.ctx.font = '9px Outfit, sans-serif';
        this.ctx.textAlign = 'right';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(val.toFixed(2), padding.left - 8, sy);
      }

      // Draw X grid lines / speed labels
      for (let i = 0; i <= 5; i++) {
        const speedVal = (i / 5) * vMax;
        const sx = padding.left + (i / 5) * graphWidth;
        this.ctx.beginPath();
        this.ctx.moveTo(sx, padding.top);
        this.ctx.lineTo(sx, height - padding.bottom);
        this.ctx.stroke();

        this.ctx.fillStyle = textColor;
        this.ctx.font = '9px Outfit, sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'top';
        this.ctx.fillText(speedVal.toFixed(1), sx, height - padding.bottom + 6);
      }

      // Draw binned histograms
      const barW = graphWidth / B - 1.5;
      for (let b = 0; b < B; b++) {
        const sx = padding.left + (b / B) * graphWidth;
        
        // Species A: Heavy (Red)
        if (nA > 0 && P_A[b] > 0) {
          const barH = (P_A[b] / yMax) * graphHeight;
          this.ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
          this.ctx.fillRect(sx, padding.top + graphHeight - barH, barW, barH);
        }

        // Species B: Light (Blue)
        if (nB > 0 && P_B[b] > 0) {
          const barH = (P_B[b] / yMax) * graphHeight;
          this.ctx.fillStyle = 'rgba(59, 130, 246, 0.28)';
          this.ctx.fillRect(sx, padding.top + graphHeight - barH, barW, barH);
        }
      }

      // Plot Theoretical Rayleigh Distribution Curves
      if (T > 0.01) {
        const drawRayleighCurve = (m: number, color: string) => {
          this.ctx.beginPath();
          this.ctx.strokeStyle = color;
          this.ctx.lineWidth = 2.0;

          let first = true;
          for (let v = 0; v <= vMax; v += 0.08) {
            // f(v) = m * v / T * exp(-m * v^2 / 2T)
            const fVal = (m * v / T) * Math.exp(-m * v * v / (2 * T));
            const sx = padding.left + (v / vMax) * graphWidth;
            const sy = padding.top + (1.0 - fVal / yMax) * graphHeight;

            if (first) {
              this.ctx.moveTo(sx, sy);
              first = false;
            } else {
              this.ctx.lineTo(sx, sy);
            }
          }
          this.ctx.stroke();
        };

        // Species A: Red m=4.0
        drawRayleighCurve(4.0, '#ef4444');
        // Species B: Blue m=1.0
        drawRayleighCurve(1.0, '#3b82f6');
      }

      // Render legend
      const drawLegendItem = (label: string, color: string, idx: number) => {
        const lx = padding.left + idx * 110;
        const ly = padding.top - 12;
        this.ctx.fillStyle = color;
        this.ctx.beginPath();
        this.ctx.arc(lx, ly, 4, 0, 2 * Math.PI);
        this.ctx.fill();
        this.ctx.fillStyle = this.theme === 'dark' ? '#eee' : '#333';
        this.ctx.font = 'bold 9px Outfit, sans-serif';
        this.ctx.textAlign = 'left';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(label, lx + 8, ly);
      };
      drawLegendItem('Heavy Species (A)', '#ef4444', 0);
      drawLegendItem('Light Species (B)', '#3b82f6', 1);
    } else if (mode === 'piston-engine') {
      if (this.mode === 'ts-diagram') {
        // 2b. Temperature-Entropy (TS) Diagram
        let sMin = 2.5;
        let sMax = 3.5;
        let tMin = 2.0;
        let tMax = 7.0;

        const sVals: number[] = [];
        const tVals: number[] = [];

        const calcEntropy = (t: number, v: number) => {
          const safeT = Math.max(0.1, t);
          const safeV = Math.max(0.1, v);
          return 1.5 * Math.log(safeT) + Math.log(safeV);
        };

        const N = diagram.particles.length > 0 ? diagram.particles.length : 60;

        for (const pt of diagram.history) {
          if (pt.v !== undefined && pt.kineticEnergy !== undefined) {
            const ptT = pt.kineticEnergy / N;
            const ptS = calcEntropy(ptT, pt.v);
            sVals.push(ptS);
            tVals.push(ptT);
          }
        }

        if (diagram.autoCycle) {
          const loop = diagram.getCarnotLoopPoints();
          for (const pt of loop) {
            const ptT = (pt.y * pt.x) / N;
            const ptS = calcEntropy(ptT, pt.x);
            sVals.push(ptS);
            tVals.push(ptT);
          }
        }

        if (sVals.length > 0) {
          const maxS = Math.max(...sVals);
          const minS = Math.min(...sVals);
          const rangeS = maxS - minS;
          sMin = minS - Math.max(0.08, rangeS * 0.15);
          sMax = maxS + Math.max(0.08, rangeS * 0.15);

          const maxT = Math.max(...tVals);
          const minT = Math.min(...tVals);
          const rangeT = maxT - minT;
          tMin = Math.max(0.2, minT - Math.max(0.4, rangeT * 0.15));
          tMax = maxT + Math.max(0.4, rangeT * 0.15);
        }

        const getXScreen = (s: number) => padding.left + ((s - sMin) / (sMax - sMin)) * graphWidth;
        const getYScreen = (t: number) => padding.top + (1.0 - (t - tMin) / (tMax - tMin)) * graphHeight;

        // Draw Grid divisions
        this.ctx.strokeStyle = gridColor;
        this.ctx.lineWidth = 1;

        // Y Grid
        for (let i = 0; i <= 4; i++) {
          const val = tMin + (i / 4) * (tMax - tMin);
          const sy = getYScreen(val);
          this.ctx.beginPath();
          this.ctx.moveTo(padding.left, sy);
          this.ctx.lineTo(width - padding.right, sy);
          this.ctx.stroke();

          this.ctx.fillStyle = textColor;
          this.ctx.font = '9px Outfit, sans-serif';
          this.ctx.textAlign = 'right';
          this.ctx.textBaseline = 'middle';
          this.ctx.fillText(`T=${val.toFixed(1)}`, padding.left - 8, sy);
        }

        // X Grid
        for (let i = 0; i <= 4; i++) {
          const val = sMin + (i / 4) * (sMax - sMin);
          const sx = getXScreen(val);
          this.ctx.beginPath();
          this.ctx.moveTo(sx, padding.top);
          this.ctx.lineTo(sx, height - padding.bottom);
          this.ctx.stroke();

          this.ctx.fillStyle = textColor;
          this.ctx.font = '9px Outfit, sans-serif';
          this.ctx.textAlign = 'center';
          this.ctx.textBaseline = 'top';
          this.ctx.fillText(`S=${val.toFixed(2)}`, sx, height - padding.bottom + 6);
        }

        // Draw Carnot Loop Segment Paths in T-S Coordinates
        if (diagram.autoCycle) {
          const loop = diagram.getCarnotLoopPoints();
          if (loop.length >= 100) {
            const drawStageSegment = (startIdx: number, endIdx: number, color: string) => {
              this.ctx.beginPath();
              this.ctx.strokeStyle = color;
              this.ctx.lineWidth = 3;
              this.ctx.setLineDash([4, 3]);

              const firstT = (loop[startIdx].y * loop[startIdx].x) / N;
              const firstS = calcEntropy(firstT, loop[startIdx].x);
              this.ctx.moveTo(getXScreen(firstS), getYScreen(firstT));

              for (let idx = startIdx + 1; idx <= endIdx; idx++) {
                const ptT = (loop[idx].y * loop[idx].x) / N;
                const ptS = calcEntropy(ptT, loop[idx].x);
                this.ctx.lineTo(getXScreen(ptS), getYScreen(ptT));
              }
              this.ctx.stroke();
              this.ctx.setLineDash([]);
            };

            // Stage 0: Isothermal Exp
            drawStageSegment(0, 25, '#10b981');
            // Stage 1: Adiabatic Exp
            drawStageSegment(25, 50, '#eab308');
            // Stage 2: Isothermal Comp
            drawStageSegment(50, 75, '#3b82f6');
            // Stage 3: Adiabatic Comp
            drawStageSegment(75, 100, '#ef4444');
          }
        }

        // Draw real-time trace path
        if (diagram.history.length > 1) {
          this.ctx.beginPath();
          this.ctx.strokeStyle = '#8b5cf6';
          this.ctx.lineWidth = 2.5;
          let first = true;
          for (const pt of diagram.history) {
            if (pt.v !== undefined && pt.kineticEnergy !== undefined) {
              const ptT = pt.kineticEnergy / N;
              const ptS = calcEntropy(ptT, pt.v);
              const sx = getXScreen(ptS);
              const sy = getYScreen(ptT);
              if (first) {
                this.ctx.moveTo(sx, sy);
                first = false;
              } else {
                this.ctx.lineTo(sx, sy);
              }
            }
          }
          this.ctx.stroke();
        }

        // Draw current state tracking dot
        const curT = diagram.temperature;
        const curS = calcEntropy(curT, diagram.volume);
        const dotX = getXScreen(curS);
        const dotY = getYScreen(curT);

        this.ctx.beginPath();
        this.ctx.fillStyle = diagram.getCycleStageColor();
        this.ctx.shadowColor = diagram.getCycleStageColor();
        this.ctx.shadowBlur = 10;
        this.ctx.arc(dotX, dotY, 6, 0, 2 * Math.PI);
        this.ctx.fill();
        this.ctx.shadowBlur = 0; // Reset shadow

        // Draw legend
        const drawPistLegend = (label: string, color: string, idx: number) => {
          const lx = padding.left + idx * 82;
          const ly = padding.top - 12;
          this.ctx.fillStyle = color;
          this.ctx.fillRect(lx, ly - 3, 10, 6);
          this.ctx.fillStyle = this.theme === 'dark' ? '#eee' : '#333';
          this.ctx.font = 'bold 8px Outfit, sans-serif';
          this.ctx.textAlign = 'left';
          this.ctx.textBaseline = 'middle';
          this.ctx.fillText(label, lx + 14, ly);
        };
        if (diagram.autoCycle) {
          drawPistLegend('Isotherm Exp', '#10b981', 0);
          drawPistLegend('Adiabat Exp', '#eab308', 1);
          drawPistLegend('Isotherm Comp', '#3b82f6', 2);
          drawPistLegend('Adiabat Comp', '#ef4444', 3);
        } else {
          drawPistLegend('TS State Trace', '#8b5cf6', 0);
        }

      } else {
        // 2. Pressure-Volume (PV) Diagram
        let yMin = 0;
        let yMax = 300;
        const pValues: number[] = [];

        for (const pt of diagram.history) {
          if (pt.p !== undefined) pValues.push(pt.p);
        }
        if (diagram.autoCycle) {
          const loop = diagram.getCarnotLoopPoints();
          for (const pt of loop) pValues.push(pt.y);
        }

        if (pValues.length > 0) {
          const maxP = Math.max(...pValues);
          const minP = Math.min(...pValues);
          const range = maxP - minP;
          yMin = Math.max(0, minP - range * 0.15);
          yMax = maxP + range * 0.15;
          if (yMax - yMin < 10) {
            yMin = Math.max(0, yMin - 10);
            yMax += 10;
          }
        }

        const getXScreen = (v: number) => padding.left + ((v - 1.0) / 4.0) * graphWidth;
        const getYScreen = (p: number) => padding.top + (1.0 - (p - yMin) / (yMax - yMin)) * graphHeight;

        // Draw Grid divisions
        this.ctx.strokeStyle = gridColor;
        this.ctx.lineWidth = 1;

        // Y Grid
        for (let i = 0; i <= 4; i++) {
          const val = yMin + (i / 4) * (yMax - yMin);
          const sy = getYScreen(val);
          this.ctx.beginPath();
          this.ctx.moveTo(padding.left, sy);
          this.ctx.lineTo(width - padding.right, sy);
          this.ctx.stroke();

          this.ctx.fillStyle = textColor;
          this.ctx.font = '9px Outfit, sans-serif';
          this.ctx.textAlign = 'right';
          this.ctx.textBaseline = 'middle';
          this.ctx.fillText(val.toFixed(1), padding.left - 8, sy);
        }

        // X Grid (Volume 1.0 to 5.0)
        for (let v = 1.0; v <= 5.0; v += 1.0) {
          const sx = getXScreen(v);
          this.ctx.beginPath();
          this.ctx.moveTo(sx, padding.top);
          this.ctx.lineTo(sx, height - padding.bottom);
          this.ctx.stroke();

          this.ctx.fillStyle = textColor;
          this.ctx.font = '9px Outfit, sans-serif';
          this.ctx.textAlign = 'center';
          this.ctx.textBaseline = 'top';
          this.ctx.fillText(`V=${v.toFixed(1)}`, sx, height - padding.bottom + 6);
        }

        // Draw Carnot Loop Segment Paths
        if (diagram.autoCycle) {
          const loop = diagram.getCarnotLoopPoints();
          if (loop.length >= 100) {
            const drawStageSegment = (startIdx: number, endIdx: number, color: string) => {
              this.ctx.beginPath();
              this.ctx.strokeStyle = color;
              this.ctx.lineWidth = 3;
              this.ctx.setLineDash([4, 3]);

              this.ctx.moveTo(getXScreen(loop[startIdx].x), getYScreen(loop[startIdx].y));
              for (let idx = startIdx + 1; idx <= endIdx; idx++) {
                this.ctx.lineTo(getXScreen(loop[idx].x), getYScreen(loop[idx].y));
              }
              this.ctx.stroke();
              this.ctx.setLineDash([]);
            };

            // Stage 0: Isothermal Exp
            drawStageSegment(0, 25, '#10b981');
            // Stage 1: Adiabatic Exp
            drawStageSegment(25, 50, '#eab308');
            // Stage 2: Isothermal Comp
            drawStageSegment(50, 75, '#3b82f6');
            // Stage 3: Adiabatic Comp
            drawStageSegment(75, 100, '#ef4444');
          }
        }

        // Draw real-time trace path
        if (diagram.history.length > 1) {
          this.ctx.beginPath();
          this.ctx.strokeStyle = '#8b5cf6';
          this.ctx.lineWidth = 2.5;
          let first = true;
          for (const pt of diagram.history) {
            if (pt.v !== undefined && pt.p !== undefined) {
              const sx = getXScreen(pt.v);
              const sy = getYScreen(pt.p);
              if (first) {
                this.ctx.moveTo(sx, sy);
                first = false;
              } else {
                this.ctx.lineTo(sx, sy);
              }
            }
          }
          this.ctx.stroke();
        }

        // Draw current state tracking dot
        const curV = diagram.volume;
        const curP = diagram.pressure;
        const dotX = getXScreen(curV);
        const dotY = getYScreen(curP);

        this.ctx.beginPath();
        this.ctx.fillStyle = diagram.getCycleStageColor();
        this.ctx.shadowColor = diagram.getCycleStageColor();
        this.ctx.shadowBlur = 10;
        this.ctx.arc(dotX, dotY, 6, 0, 2 * Math.PI);
        this.ctx.fill();
        this.ctx.shadowBlur = 0; // Reset shadow

        // Draw legend
        const drawPistLegend = (label: string, color: string, idx: number) => {
          const lx = padding.left + idx * 82;
          const ly = padding.top - 12;
          this.ctx.fillStyle = color;
          this.ctx.fillRect(lx, ly - 3, 10, 6);
          this.ctx.fillStyle = this.theme === 'dark' ? '#eee' : '#333';
          this.ctx.font = 'bold 8px Outfit, sans-serif';
          this.ctx.textAlign = 'left';
          this.ctx.textBaseline = 'middle';
          this.ctx.fillText(label, lx + 14, ly);
        };
        if (diagram.autoCycle) {
          drawPistLegend('Isotherm Exp', '#10b981', 0);
          drawPistLegend('Adiabat Exp', '#eab308', 1);
          drawPistLegend('Isotherm Comp', '#3b82f6', 2);
          drawPistLegend('Adiabat Comp', '#ef4444', 3);
        } else {
          drawPistLegend('PV State Trace', '#8b5cf6', 0);
        }
      }
    } else if (mode === 'diffusion') {
      // 3. Shannon Entropy over time
      const yMin = 0.0;
      const yMax = 0.8;

      const getXScreen = (t: number, tMin: number, tMax: number) => {
        const range = tMax - tMin;
        return padding.left + (range > 0 ? (t - tMin) / range : 0) * graphWidth;
      };
      const getYScreen = (s: number) => padding.top + (1.0 - (s - yMin) / (yMax - yMin)) * graphHeight;

      let tMin = 0;
      let tMax = 10;
      if (diagram.entropyHistory.length > 0) {
        tMin = diagram.entropyHistory[0].t;
        tMax = diagram.entropyHistory[diagram.entropyHistory.length - 1].t;
      }

      // Draw Y Grid lines
      this.ctx.strokeStyle = gridColor;
      this.ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const val = (i / 4) * yMax;
        const sy = getYScreen(val);
        this.ctx.beginPath();
        this.ctx.moveTo(padding.left, sy);
        this.ctx.lineTo(width - padding.right, sy);
        this.ctx.stroke();

        this.ctx.fillStyle = textColor;
        this.ctx.font = '9px Outfit, sans-serif';
        this.ctx.textAlign = 'right';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(val.toFixed(2), padding.left - 8, sy);
      }

      // Draw X Grid lines
      for (let i = 0; i <= 4; i++) {
        const val = tMin + (i / 4) * (tMax - tMin);
        const sx = padding.left + (i / 4) * graphWidth;
        this.ctx.beginPath();
        this.ctx.moveTo(sx, padding.top);
        this.ctx.lineTo(sx, height - padding.bottom);
        this.ctx.stroke();

        this.ctx.fillStyle = textColor;
        this.ctx.font = '9px Outfit, sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'top';
        this.ctx.fillText(`${val.toFixed(1)}s`, sx, height - padding.bottom + 6);
      }

      // Draw dashed reference line at Max Shannon entropy = ln(2) approx 0.693
      const sMaxY = getYScreen(Math.log(2));
      this.ctx.beginPath();
      this.ctx.strokeStyle = 'rgba(239, 68, 68, 0.6)';
      this.ctx.lineWidth = 1.5;
      this.ctx.setLineDash([4, 4]);
      this.ctx.moveTo(padding.left, sMaxY);
      this.ctx.lineTo(width - padding.right, sMaxY);
      this.ctx.stroke();
      this.ctx.setLineDash([]);

      // Draw theoretical limit text
      this.ctx.fillStyle = 'rgba(239, 68, 68, 0.8)';
      this.ctx.font = '8px Outfit, sans-serif';
      this.ctx.textAlign = 'left';
      this.ctx.fillText('Max Mixed Entropy S=ln(2) ≈ 0.693', padding.left + 6, sMaxY - 4);

      // Plot experimental Shannon entropy history path
      if (diagram.entropyHistory.length > 1) {
        this.ctx.beginPath();
        this.ctx.strokeStyle = '#06b6d4';
        this.ctx.lineWidth = 3.0;
        let first = true;
        for (const pt of diagram.entropyHistory) {
          const sx = getXScreen(pt.t, tMin, tMax);
          const sy = getYScreen(pt.entropy);
          if (first) {
            this.ctx.moveTo(sx, sy);
            first = false;
          } else {
            this.ctx.lineTo(sx, sy);
          }
        }
        this.ctx.stroke();
      }

      // Display live entropy value in corner
      this.ctx.fillStyle = this.theme === 'dark' ? '#fff' : '#000';
      this.ctx.font = 'bold 11px Outfit, sans-serif';
      this.ctx.textAlign = 'right';
      this.ctx.fillText(`Entropy S: ${diagram.entropy.toFixed(4)}`, width - padding.right - 8, padding.top + 15);
    }

    // 4. Draw axes borders
    this.ctx.strokeStyle = axisColor;
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.moveTo(padding.left, padding.top);
    this.ctx.lineTo(padding.left, height - padding.bottom);
    this.ctx.lineTo(width - padding.right, height - padding.bottom);
    this.ctx.stroke();

    this.ctx.restore();
  }

  public drawCircuit(
    history: {
      t: number;
      voltages: number[];
      elementStates?: {
        id: string;
        volts: number[];
        current: number;
        voltageDiff: number;
        power: number;
      }[];
    }[],
    selectedElementId?: string | null,
    presetName?: string
  ): void {
    if (this.mode === 'oscilloscope-yt') {
      this.drawOscilloscopeYT(history, selectedElementId || null, presetName || '');
      return;
    }
    if (this.mode === 'oscilloscope-xy') {
      this.drawOscilloscopeXY(history, selectedElementId || null, presetName || '');
      return;
    }

    this.clear();
    if (history.length < 2) return;

    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    const axisColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)';
    const gridColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
    const textColor = this.theme === 'dark' ? '#888' : '#666';

    const padding = { top: 25, right: 20, bottom: 25, left: 45 };
    const graphWidth = width - padding.left - padding.right;
    const graphHeight = height - padding.top - padding.bottom;

    // Determine Y scale bounds dynamically based on all node voltages in history
    let yMin = Infinity;
    let yMax = -Infinity;

    history.forEach((d) => {
      d.voltages.forEach((v) => {
        yMin = Math.min(yMin, v);
        yMax = Math.max(yMax, v);
      });
    });

    // Default bounds if empty or static
    if (yMin === Infinity) {
      yMin = -1;
      yMax = 6;
    }

    const yRange = yMax - yMin;
    if (yRange < 0.01) {
      yMin -= 1.0;
      yMax += 1.0;
    } else {
      yMin -= yRange * 0.1;
      yMax += yRange * 0.1;
    }

    const xMin = history[0].t;
    const xMax = history[history.length - 1].t;
    const xRange = xMax - xMin;

    const getXScreen = (t: number) => {
      return padding.left + ((t - xMin) / (xRange || 1)) * graphWidth;
    };

    const getYScreen = (val: number) => {
      return padding.top + (1.0 - (val - yMin) / (yMax - yMin)) * graphHeight;
    };

    this.ctx.save();

    // Grid
    this.ctx.strokeStyle = gridColor;
    this.ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const val = yMin + (i / 4) * (yMax - yMin);
      const sy = getYScreen(val);
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, sy);
      this.ctx.lineTo(width - padding.right, sy);
      this.ctx.stroke();

      this.ctx.fillStyle = textColor;
      this.ctx.font = '9px Outfit, sans-serif';
      this.ctx.textAlign = 'right';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(val.toFixed(2) + ' V', padding.left - 8, sy);
    }

    // Axes border
    this.ctx.strokeStyle = axisColor;
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.moveTo(padding.left, padding.top);
    this.ctx.lineTo(padding.left, height - padding.bottom);
    this.ctx.lineTo(width - padding.right, height - padding.bottom);
    this.ctx.stroke();

    // Zero line
    if (yMin < 0 && yMax > 0) {
      const zeroY = getYScreen(0);
      this.ctx.strokeStyle = this.theme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, zeroY);
      this.ctx.lineTo(width - padding.right, zeroY);
      this.ctx.stroke();
    }

    // Plot curves for each node in the history
    const colors = ['#f59e0b', '#10b981', '#3b82f6', '#ec4899', '#8b5cf6'];
    const numNodes = history[0].voltages.length;

    for (let nodeIdx = 0; nodeIdx < numNodes; nodeIdx++) {
      const color = colors[nodeIdx % colors.length];
      this.ctx.strokeStyle = color;
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();

      history.forEach((d, idx) => {
        const sx = getXScreen(d.t);
        const sy = getYScreen(d.voltages[nodeIdx] ?? 0);
        if (idx === 0) this.ctx.moveTo(sx, sy);
        else this.ctx.lineTo(sx, sy);
      });
      this.ctx.stroke();

      // Legend
      const legendX = padding.left + nodeIdx * 100;
      const legendY = padding.top - 12;

      this.ctx.fillStyle = color;
      this.ctx.beginPath();
      this.ctx.arc(legendX, legendY, 4, 0, 2 * Math.PI);
      this.ctx.fill();

      this.ctx.fillStyle = this.theme === 'dark' ? '#eee' : '#333';
      this.ctx.font = 'bold 9px Outfit, sans-serif';
      this.ctx.textAlign = 'left';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(`Node ${nodeIdx + 1}`, legendX + 8, legendY);
    }

    this.ctx.restore();
  }

  private getChannelValues(
    pt: {
      t: number;
      voltages: number[];
      elementStates?: {
        id: string;
        volts: number[];
        current: number;
        voltageDiff: number;
        power: number;
      }[];
    },
    selectedElementId: string | null,
    _presetName: string
  ) {
    if (selectedElementId && pt.elementStates) {
      const state = pt.elementStates.find(e => e.id === selectedElementId);
      const valA = state ? state.voltageDiff : 0;
      const valB = state ? state.current * 1000 : 0; // Convert to mA
      return {
        valA, labelA: `${selectedElementId.toUpperCase()} Volts`, unitA: 'V',
        valB, labelB: `${selectedElementId.toUpperCase()} Current`, unitB: 'mA'
      };
    }

    // Fallback defaults for presets
    const vsrc = pt.elementStates?.find(e => e.id === 'vsrc');
    const c1 = pt.elementStates?.find(e => e.id === 'c1');
    return {
      valA: vsrc ? vsrc.voltageDiff : 0, labelA: 'Source Voltage', unitA: 'V',
      valB: c1 ? c1.voltageDiff : 0, labelB: 'Capacitor Voltage', unitB: 'V'
    };
  }

  private drawOscilloscopeYT(
    history: {
      t: number;
      voltages: number[];
      elementStates?: {
        id: string;
        volts: number[];
        current: number;
        voltageDiff: number;
        power: number;
      }[];
    }[],
    selectedElementId: string | null,
    presetName: string
  ): void {
    this.clear();
    if (history.length < 2) return;

    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    const axisColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)';
    const gridColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
    const textColor = this.theme === 'dark' ? '#888' : '#666';

    const padding = { top: 30, right: 20, bottom: 25, left: 45 };
    const graphWidth = width - padding.left - padding.right;
    const graphHeight = height - padding.top - padding.bottom;

    let yMinA = Infinity;
    let yMaxA = -Infinity;
    let yMinB = Infinity;
    let yMaxB = -Infinity;

    history.forEach((pt) => {
      const vals = this.getChannelValues(pt, selectedElementId, presetName);
      yMinA = Math.min(yMinA, vals.valA);
      yMaxA = Math.max(yMaxA, vals.valA);
      yMinB = Math.min(yMinB, vals.valB);
      yMaxB = Math.max(yMaxB, vals.valB);
    });

    if (yMinA === Infinity) { yMinA = -1; yMaxA = 1; }
    if (yMinB === Infinity) { yMinB = -1; yMaxB = 1; }

    let rangeA = yMaxA - yMinA;
    if (rangeA < 0.01) {
      yMinA -= 0.5;
      yMaxA += 0.5;
      rangeA = 1.0;
    } else {
      yMinA -= rangeA * 0.1;
      yMaxA += rangeA * 0.1;
      rangeA = yMaxA - yMinA;
    }

    let rangeB = yMaxB - yMinB;
    if (rangeB < 0.01) {
      yMinB -= 0.5;
      yMaxB += 0.5;
      rangeB = 1.0;
    } else {
      yMinB -= rangeB * 0.1;
      yMaxB += rangeB * 0.1;
      rangeB = yMaxB - yMinB;
    }

    const xMin = history[0].t;
    const xMax = history[history.length - 1].t;
    const xRange = xMax - xMin;

    const getXScreen = (t: number) => {
      return padding.left + ((t - xMin) / (xRange || 1)) * graphWidth;
    };

    const getYScreenA = (val: number) => {
      return padding.top + (1.0 - (val - yMinA) / (rangeA || 1)) * graphHeight;
    };

    const getYScreenB = (val: number) => {
      return padding.top + (1.0 - (val - yMinB) / (rangeB || 1)) * graphHeight;
    };

    this.ctx.save();

    // 1. Draw Grid
    this.ctx.strokeStyle = gridColor;
    this.ctx.lineWidth = 1;

    for (let i = 0; i <= 4; i++) {
      const sy = padding.top + (i / 4) * graphHeight;
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, sy);
      this.ctx.lineTo(width - padding.right, sy);
      this.ctx.stroke();
    }

    for (let i = 0; i <= 4; i++) {
      const sx = padding.left + (i / 4) * graphWidth;
      this.ctx.beginPath();
      this.ctx.moveTo(sx, padding.top);
      this.ctx.lineTo(sx, height - padding.bottom);
      this.ctx.stroke();

      const valT = xMin + (i / 4) * xRange;
      this.ctx.fillStyle = textColor;
      this.ctx.font = '9px Outfit, sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'top';
      this.ctx.fillText(`${valT.toFixed(3)}s`, sx, height - padding.bottom + 6);
    }

    // 2. Draw axes borders
    this.ctx.strokeStyle = axisColor;
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.moveTo(padding.left, padding.top);
    this.ctx.lineTo(padding.left, height - padding.bottom);
    this.ctx.lineTo(width - padding.right, height - padding.bottom);
    this.ctx.stroke();

    // 3. Plot curves
    const colorA = '#3b82f6';
    const colorB = '#10b981';

    // Channel A
    this.ctx.beginPath();
    this.ctx.strokeStyle = colorA;
    this.ctx.lineWidth = 2;
    history.forEach((pt, idx) => {
      const sx = getXScreen(pt.t);
      const vals = this.getChannelValues(pt, selectedElementId, presetName);
      const sy = getYScreenA(vals.valA);
      if (idx === 0) this.ctx.moveTo(sx, sy);
      else this.ctx.lineTo(sx, sy);
    });
    this.ctx.stroke();

    // Channel B
    this.ctx.beginPath();
    this.ctx.strokeStyle = colorB;
    this.ctx.lineWidth = 2;
    history.forEach((pt, idx) => {
      const sx = getXScreen(pt.t);
      const vals = this.getChannelValues(pt, selectedElementId, presetName);
      const sy = getYScreenB(vals.valB);
      if (idx === 0) this.ctx.moveTo(sx, sy);
      else this.ctx.lineTo(sx, sy);
    });
    this.ctx.stroke();

    // 4. Draw legends
    const latestPt = history[history.length - 1];
    const latestVals = this.getChannelValues(latestPt, selectedElementId, presetName);

    const drawLegend = (label: string, value: number, unit: string, color: string, legendIdx: number) => {
      const legendX = padding.left + legendIdx * 160;
      const legendY = padding.top - 12;

      this.ctx.fillStyle = color;
      this.ctx.beginPath();
      this.ctx.arc(legendX, legendY, 4, 0, 2 * Math.PI);
      this.ctx.fill();

      this.ctx.fillStyle = this.theme === 'dark' ? '#eee' : '#333';
      this.ctx.font = 'bold 10px Outfit, sans-serif';
      this.ctx.textAlign = 'left';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(`${label}: ${value.toFixed(2)}${unit}`, legendX + 8, legendY);
    };

    drawLegend(latestVals.labelA, latestVals.valA, latestVals.unitA, colorA, 0);
    drawLegend(latestVals.labelB, latestVals.valB, latestVals.unitB, colorB, 1);

    this.ctx.restore();
  }

  private drawOscilloscopeXY(
    history: {
      t: number;
      voltages: number[];
      elementStates?: {
        id: string;
        volts: number[];
        current: number;
        voltageDiff: number;
        power: number;
      }[];
    }[],
    selectedElementId: string | null,
    presetName: string
  ): void {
    this.clear();
    if (history.length < 2) return;

    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    const axisColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)';
    const gridColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';

    const padding = { top: 30, right: 20, bottom: 25, left: 45 };
    const graphWidth = width - padding.left - padding.right;
    const graphHeight = height - padding.top - padding.bottom;

    // Restrict plotted history to the last 200 points
    const windowPoints = history.slice(-200);

    let xMin = Infinity;
    let xMax = -Infinity;
    let yMin = Infinity;
    let yMax = -Infinity;

    windowPoints.forEach((pt) => {
      const vals = this.getChannelValues(pt, selectedElementId, presetName);
      xMin = Math.min(xMin, vals.valA);
      xMax = Math.max(xMax, vals.valA);
      yMin = Math.min(yMin, vals.valB);
      yMax = Math.max(yMax, vals.valB);
    });

    if (xMin === Infinity) { xMin = -1; xMax = 1; }
    if (yMin === Infinity) { yMin = -1; yMax = 1; }

    let rangeX = xMax - xMin;
    if (rangeX < 0.01) {
      xMin -= 0.5;
      xMax += 0.5;
      rangeX = 1.0;
    } else {
      xMin -= rangeX * 0.1;
      xMax += rangeX * 0.1;
      rangeX = xMax - xMin;
    }

    let rangeY = yMax - yMin;
    if (rangeY < 0.01) {
      yMin -= 0.5;
      yMax += 0.5;
      rangeY = 1.0;
    } else {
      yMin -= rangeY * 0.1;
      yMax += rangeY * 0.1;
      rangeY = yMax - yMin;
    }

    const getXScreen = (valA: number) => {
      return padding.left + ((valA - xMin) / (rangeX || 1)) * graphWidth;
    };

    const getYScreen = (valB: number) => {
      return padding.top + (1.0 - (valB - yMin) / (rangeY || 1)) * graphHeight;
    };

    this.ctx.save();

    // 1. Draw Grid Lines
    this.ctx.strokeStyle = gridColor;
    this.ctx.lineWidth = 1;

    for (let i = 0; i <= 4; i++) {
      const sy = padding.top + (i / 4) * graphHeight;
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, sy);
      this.ctx.lineTo(width - padding.right, sy);
      this.ctx.stroke();
    }

    for (let i = 0; i <= 4; i++) {
      const sx = padding.left + (i / 4) * graphWidth;
      this.ctx.beginPath();
      this.ctx.moveTo(sx, padding.top);
      this.ctx.lineTo(sx, height - padding.bottom);
      this.ctx.stroke();
    }

    // 2. Draw zero crossing lines
    this.ctx.strokeStyle = axisColor;
    this.ctx.lineWidth = 1.5;

    if (yMin < 0 && yMax > 0) {
      const yZero = getYScreen(0);
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, yZero);
      this.ctx.lineTo(width - padding.right, yZero);
      this.ctx.stroke();
    }

    if (xMin < 0 && xMax > 0) {
      const xZero = getXScreen(0);
      this.ctx.beginPath();
      this.ctx.moveTo(xZero, padding.top);
      this.ctx.lineTo(xZero, height - padding.bottom);
      this.ctx.stroke();
    }

    // 3. Trailing orbit path
    this.ctx.strokeStyle = '#a855f7';
    this.ctx.lineWidth = 2.0;
    this.ctx.beginPath();
    windowPoints.forEach((pt, idx) => {
      const vals = this.getChannelValues(pt, selectedElementId, presetName);
      const sx = getXScreen(vals.valA);
      const sy = getYScreen(vals.valB);
      if (idx === 0) this.ctx.moveTo(sx, sy);
      else this.ctx.lineTo(sx, sy);
    });
    this.ctx.stroke();

    // 4. Current state dot
    const latestPt = windowPoints[windowPoints.length - 1];
    const latestVals = this.getChannelValues(latestPt, selectedElementId, presetName);
    const sLastX = getXScreen(latestVals.valA);
    const sLastY = getYScreen(latestVals.valB);

    this.ctx.fillStyle = '#ef4444';
    this.ctx.beginPath();
    this.ctx.arc(sLastX, sLastY, 5, 0, 2 * Math.PI);
    this.ctx.fill();

    // 5. Draw Axis Labels
    this.ctx.fillStyle = this.theme === 'dark' ? '#eee' : '#333';
    this.ctx.font = 'bold 10px Outfit, sans-serif';
    
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(`${latestVals.labelB} (${latestVals.unitB})`, padding.left + 5, padding.top - 12);
    
    this.ctx.textAlign = 'right';
    this.ctx.fillText(`${latestVals.labelA} (${latestVals.unitA})`, width - padding.right, height - padding.bottom - 12);

    this.ctx.restore();
  }

  public drawEmptyState(heading: string, body: string): void {
    this.clear();
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    this.ctx.save();
    
    // Draw heading
    this.ctx.fillStyle = this.theme === 'dark' ? '#eee' : '#333';
    this.ctx.font = 'bold 13px Outfit, sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(heading, width / 2, height / 2 - 10);

    // Draw body
    this.ctx.fillStyle = this.theme === 'dark' ? '#888' : '#666';
    this.ctx.font = '11px Outfit, sans-serif';
    this.ctx.fillText(body, width / 2, height / 2 + 10);

    this.ctx.restore();
  }

  private calculateDiodeCurrentForPlot(v: number, knee: number = 0.7): number {
    const Is = 0.8; // mA
    const V_breakdown = -12.0; // Volts
    if (v < V_breakdown) {
      return -Is - 4.0 * Math.pow(Math.abs(v - V_breakdown), 1.8);
    }
    if (v > 0) {
      return Is * (Math.exp((v - (knee - 0.7)) / 0.13) - Math.exp(-(knee - 0.7) / 0.13));
    }
    return -Is * (1 - Math.exp(v / 2.0));
  }

  public drawSemi(
    history: { t: number; vIn: number; vOut: number }[],
    config: any,
    currentBiasVoltage: number
  ): void {
    if (config.mode === 'diode') {
      this.drawDiodeIV(currentBiasVoltage);
    } else if (config.mode === 'led') {
      this.drawLedIV(currentBiasVoltage, config.ledColor || 'red');
    } else if (config.mode === 'solar') {
      this.drawSolarIV(config, currentBiasVoltage);
    } else if (config.mode === 'zener') {
      this.drawZenerIV(config, currentBiasVoltage);
    } else if (config.mode === 'bjt') {
      if ((config.bjtGraphTab ?? 'input') === 'input') {
        this.drawBjtInput(config);
      } else {
        this.drawBjtOutput(config);
      }
    } else {
      this.drawSemiOscilloscope(history, config.mode);
    }
  }

  private drawDiodeIV(biasVoltage: number): void {
    this.clear();
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    const axisColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.25)';
    const gridColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
    const textColor = this.theme === 'dark' ? '#9ca3af' : '#4b5563';

    const padding = { top: 30, right: 25, bottom: 30, left: 50 };
    const graphWidth = width - padding.left - padding.right;
    const graphHeight = height - padding.top - padding.bottom;

    const vMin = -15.0;
    const vMax = 3.0;
    const iMin = -100.0;
    const iMax = 150.0;

    const getXScreen = (v: number) => padding.left + ((v - vMin) / (vMax - vMin)) * graphWidth;
    const getYScreen = (i: number) => padding.top + (1.0 - (i - iMin) / (iMax - iMin)) * graphHeight;

    this.ctx.save();

    // 1. Draw Grid Lines
    this.ctx.strokeStyle = gridColor;
    this.ctx.lineWidth = 1;

    for (let v = -15; v <= 3; v += 3) {
      const sx = getXScreen(v);
      this.ctx.beginPath();
      this.ctx.moveTo(sx, padding.top);
      this.ctx.lineTo(sx, height - padding.bottom);
      this.ctx.stroke();

      this.ctx.fillStyle = textColor;
      this.ctx.font = '9px Outfit, sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'top';
      this.ctx.fillText(`${v}V`, sx, height - padding.bottom + 6);
    }

    for (let i = -100; i <= 150; i += 50) {
      const sy = getYScreen(i);
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, sy);
      this.ctx.lineTo(width - padding.right, sy);
      this.ctx.stroke();

      this.ctx.fillStyle = textColor;
      this.ctx.font = '9px Outfit, sans-serif';
      this.ctx.textAlign = 'right';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(`${i}mA`, padding.left - 8, sy);
    }

    // 2. Draw axes
    this.ctx.strokeStyle = axisColor;
    this.ctx.lineWidth = 1.5;
    
    const xZero = getXScreen(0);
    this.ctx.beginPath();
    this.ctx.moveTo(xZero, padding.top);
    this.ctx.lineTo(xZero, height - padding.bottom);
    this.ctx.stroke();

    const yZero = getYScreen(0);
    this.ctx.beginPath();
    this.ctx.moveTo(padding.left, yZero);
    this.ctx.lineTo(width - padding.right, yZero);
    this.ctx.stroke();

    // Axis Labels
    this.ctx.fillStyle = this.theme === 'dark' ? '#fff' : '#000';
    this.ctx.font = 'bold 10px Outfit, sans-serif';
    this.ctx.textAlign = 'left';
    this.ctx.fillText('Current I (mA)', xZero + 8, padding.top - 10);
    this.ctx.textAlign = 'right';
    this.ctx.fillText('Voltage V (V)', width - padding.right, yZero - 8);

    // 3. Draw theoretical I-V Curve
    this.ctx.strokeStyle = '#6366f1';
    this.ctx.lineWidth = 2.5;
    this.ctx.beginPath();

    const steps = 180;
    for (let step = 0; step <= steps; step++) {
      const v = vMin + (step / steps) * (vMax - vMin);
      const i = this.calculateDiodeCurrentForPlot(v);
      const sx = getXScreen(v);
      const sy = getYScreen(i);
      if (step === 0) this.ctx.moveTo(sx, sy);
      else this.ctx.lineTo(sx, sy);
    }
    this.ctx.stroke();

    // 4. Draw Live Sweeping Indicator Dot
    const liveI = this.calculateDiodeCurrentForPlot(biasVoltage);
    const liveX = getXScreen(biasVoltage);
    const liveY = getYScreen(liveI);

    const pulseRadius = 6 + Math.abs(Math.sin(performance.now() * 0.006)) * 4;
    this.ctx.fillStyle = 'rgba(239, 68, 68, 0.3)';
    this.ctx.beginPath();
    this.ctx.arc(liveX, liveY, pulseRadius, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.fillStyle = '#ef4444';
    this.ctx.beginPath();
    this.ctx.arc(liveX, liveY, 4.5, 0, Math.PI * 2);
    this.ctx.fill();

    // Text info overlay
    this.ctx.fillStyle = this.theme === 'dark' ? '#eee' : '#111';
    this.ctx.font = 'bold 11px JetBrains Mono, monospace';
    this.ctx.textAlign = 'left';
    this.ctx.fillText(
      `Bias Voltage: ${biasVoltage.toFixed(2)} V  |  Current: ${liveI.toFixed(2)} mA`,
      padding.left + 10,
      padding.top + 10
    );

    this.ctx.restore();
  }

  private drawLedIV(biasVoltage: number, ledColor: 'red' | 'green' | 'blue'): void {
    this.clear();
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    const axisColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.25)';
    const gridColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
    const textColor = this.theme === 'dark' ? '#9ca3af' : '#4b5563';

    const padding = { top: 30, right: 25, bottom: 30, left: 50 };
    const graphWidth = width - padding.left - padding.right;
    const graphHeight = height - padding.top - padding.bottom;

    const vMin = -15.0;
    const vMax = 5.0;
    const iMin = -100.0;
    const iMax = 150.0;

    const getXScreen = (v: number) => padding.left + ((v - vMin) / (vMax - vMin)) * graphWidth;
    const getYScreen = (i: number) => padding.top + (1.0 - (i - iMin) / (iMax - iMin)) * graphHeight;

    const knee = ledColor === 'blue' ? 3.0 : ledColor === 'green' ? 2.2 : 1.8;

    this.ctx.save();

    // 1. Grid
    this.ctx.strokeStyle = gridColor;
    this.ctx.lineWidth = 1;

    for (let v = -15; v <= 5; v += 2) {
      const sx = getXScreen(v);
      this.ctx.beginPath();
      this.ctx.moveTo(sx, padding.top);
      this.ctx.lineTo(sx, height - padding.bottom);
      this.ctx.stroke();

      this.ctx.fillStyle = textColor;
      this.ctx.font = '9px Outfit, sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'top';
      this.ctx.fillText(`${v}V`, sx, height - padding.bottom + 6);
    }

    for (let i = -100; i <= 150; i += 50) {
      const sy = getYScreen(i);
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, sy);
      this.ctx.lineTo(width - padding.right, sy);
      this.ctx.stroke();

      this.ctx.fillStyle = textColor;
      this.ctx.font = '9px Outfit, sans-serif';
      this.ctx.textAlign = 'right';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(`${i}mA`, padding.left - 8, sy);
    }

    // 2. Axes
    this.ctx.strokeStyle = axisColor;
    this.ctx.lineWidth = 1.5;
    
    const xZero = getXScreen(0);
    this.ctx.beginPath();
    this.ctx.moveTo(xZero, padding.top);
    this.ctx.lineTo(xZero, height - padding.bottom);
    this.ctx.stroke();

    const yZero = getYScreen(0);
    this.ctx.beginPath();
    this.ctx.moveTo(padding.left, yZero);
    this.ctx.lineTo(width - padding.right, yZero);
    this.ctx.stroke();

    // Axis Labels
    this.ctx.fillStyle = this.theme === 'dark' ? '#fff' : '#000';
    this.ctx.font = 'bold 10px Outfit, sans-serif';
    this.ctx.textAlign = 'left';
    this.ctx.fillText('Current I (mA)', xZero + 8, padding.top - 10);
    this.ctx.textAlign = 'right';
    this.ctx.fillText('Voltage V (V)', width - padding.right, yZero - 8);

    // 3. LED I-V Curve
    const ledCurveColor = ledColor === 'blue' ? '#3b82f6' : ledColor === 'green' ? '#10b981' : '#ef4444';
    this.ctx.strokeStyle = ledCurveColor;
    this.ctx.lineWidth = 2.5;
    this.ctx.beginPath();

    const steps = 200;
    for (let step = 0; step <= steps; step++) {
      const v = vMin + (step / steps) * (vMax - vMin);
      const i = this.calculateDiodeCurrentForPlot(v, knee);
      const sx = getXScreen(v);
      const sy = getYScreen(i);
      if (step === 0) this.ctx.moveTo(sx, sy);
      else this.ctx.lineTo(sx, sy);
    }
    this.ctx.stroke();

    // 4. Live dot
    const liveI = this.calculateDiodeCurrentForPlot(biasVoltage, knee);
    const liveX = getXScreen(biasVoltage);
    const liveY = getYScreen(liveI);

    const pulseRadius = 6 + Math.abs(Math.sin(performance.now() * 0.006)) * 4;
    this.ctx.fillStyle = ledCurveColor + '44';
    this.ctx.beginPath();
    this.ctx.arc(liveX, liveY, pulseRadius, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.fillStyle = ledCurveColor;
    this.ctx.beginPath();
    this.ctx.arc(liveX, liveY, 4.5, 0, Math.PI * 2);
    this.ctx.fill();

    // Overlay text
    this.ctx.fillStyle = this.theme === 'dark' ? '#eee' : '#111';
    this.ctx.font = 'bold 11px JetBrains Mono, monospace';
    this.ctx.textAlign = 'left';
    this.ctx.fillText(
      `LED: ${ledColor.toUpperCase()} | Knee: ${knee.toFixed(1)}V | Bias: ${biasVoltage.toFixed(2)}V | I: ${liveI.toFixed(1)}mA`,
      padding.left + 10,
      padding.top + 10
    );

    this.ctx.restore();
  }

  private drawSolarIV(config: any, terminalV: number): void {
    this.clear();
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    const axisColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.25)';
    const gridColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
    const textColor = this.theme === 'dark' ? '#9ca3af' : '#4b5563';

    const padding = { top: 35, right: 25, bottom: 30, left: 55 };
    const graphWidth = width - padding.left - padding.right;
    const graphHeight = height - padding.top - padding.bottom;

    const vMin = -0.1;
    const vMax = 0.8;
    const iMin = -120.0;
    const iMax = 20.0;

    const getXScreen = (v: number) => padding.left + ((v - vMin) / (vMax - vMin)) * graphWidth;
    const getYScreen = (i: number) => padding.top + (1.0 - (i - iMin) / (iMax - iMin)) * graphHeight;

    const intensity = config.solarLightIntensity ?? 50;
    const lambda = config.solarWavelength ?? 550;
    const isEHPAllowed = lambda <= 620;
    const I_sc = isEHPAllowed ? intensity * 1.0 : 0;
    const I_0 = 1e-4;
    const V_T = 0.05;

    this.ctx.save();

    // 1. Grid
    this.ctx.strokeStyle = gridColor;
    this.ctx.lineWidth = 1;

    for (let v = 0; v <= 0.8; v += 0.2) {
      const sx = getXScreen(v);
      this.ctx.beginPath();
      this.ctx.moveTo(sx, padding.top);
      this.ctx.lineTo(sx, height - padding.bottom);
      this.ctx.stroke();

      this.ctx.fillStyle = textColor;
      this.ctx.font = '9px Outfit, sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'top';
      this.ctx.fillText(`${v.toFixed(1)}V`, sx, height - padding.bottom + 6);
    }

    for (let i = -120; i <= 20; i += 20) {
      const sy = getYScreen(i);
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, sy);
      this.ctx.lineTo(width - padding.right, sy);
      this.ctx.stroke();

      this.ctx.fillStyle = textColor;
      this.ctx.font = '9px Outfit, sans-serif';
      this.ctx.textAlign = 'right';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(`${i}mA`, padding.left - 8, sy);
    }

    // 2. Axes
    this.ctx.strokeStyle = axisColor;
    this.ctx.lineWidth = 1.5;

    const xZero = getXScreen(0);
    this.ctx.beginPath();
    this.ctx.moveTo(xZero, padding.top);
    this.ctx.lineTo(xZero, height - padding.bottom);
    this.ctx.stroke();

    const yZero = getYScreen(0);
    this.ctx.beginPath();
    this.ctx.moveTo(padding.left, yZero);
    this.ctx.lineTo(width - padding.right, yZero);
    this.ctx.stroke();

    // Axis Labels
    this.ctx.fillStyle = this.theme === 'dark' ? '#fff' : '#000';
    this.ctx.font = 'bold 10px Outfit, sans-serif';
    this.ctx.textAlign = 'left';
    this.ctx.fillText('Current I (mA)', xZero + 8, padding.top - 10);
    this.ctx.textAlign = 'right';
    this.ctx.fillText('Voltage V (V)', width - padding.right, yZero - 8);

    // 3. Solar Cell IV Curve
    this.ctx.strokeStyle = '#fbbf24';
    this.ctx.lineWidth = 2.5;
    this.ctx.beginPath();

    const steps = 150;
    for (let step = 0; step <= steps; step++) {
      const v = vMin + (step / steps) * (vMax - vMin);
      const i = I_0 * (Math.exp(v / V_T) - 1) - I_sc;
      const sx = getXScreen(v);
      const sy = getYScreen(i);
      if (step === 0) this.ctx.moveTo(sx, sy);
      else this.ctx.lineTo(sx, sy);
    }
    this.ctx.stroke();

    // 4. Operating Point and Resistor load line
    if (I_sc > 0) {
      const opV = terminalV;
      const opI = I_0 * (Math.exp(opV / V_T) - 1) - I_sc;
      
      const opX = getXScreen(opV);
      const opY = getYScreen(opI);

      // Resistor Load Line
      this.ctx.strokeStyle = 'rgba(156, 163, 175, 0.4)';
      this.ctx.setLineDash([4, 4]);
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.moveTo(getXScreen(0), getYScreen(0));
      this.ctx.lineTo(opX, opY);
      this.ctx.stroke();
      this.ctx.setLineDash([]);

      // Operating point dot
      const pulseRadius = 6 + Math.abs(Math.sin(performance.now() * 0.006)) * 4;
      this.ctx.fillStyle = 'rgba(251, 191, 36, 0.3)';
      this.ctx.beginPath();
      this.ctx.arc(opX, opY, pulseRadius, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.fillStyle = '#fbbf24';
      this.ctx.beginPath();
      this.ctx.arc(opX, opY, 4.5, 0, Math.PI * 2);
      this.ctx.fill();

      // Live metrics text
      const power_mW = opV * Math.abs(opI);
      this.ctx.fillStyle = this.theme === 'dark' ? '#eee' : '#111';
      this.ctx.font = 'bold 11px JetBrains Mono, monospace';
      this.ctx.textAlign = 'left';
      this.ctx.fillText(
        `V_cell: ${opV.toFixed(3)}V | I_cell: ${Math.abs(opI).toFixed(1)}mA | P_out: ${power_mW.toFixed(1)}mW`,
        padding.left + 10,
        padding.top + 10
      );
    } else {
      this.ctx.fillStyle = '#ef4444';
      this.ctx.font = 'bold 11px JetBrains Mono, monospace';
      this.ctx.textAlign = 'left';
      this.ctx.fillText('Blocked / No Carrier Generation', padding.left + 10, padding.top + 10);
    }

    this.ctx.restore();
  }

  private drawZenerIV(config: any, vIn: number): void {
    this.clear();
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    const isDark = this.theme === 'dark';
    const axisColor = isDark ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.25)';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)';
    const textColor = isDark ? '#9ca3af' : '#4b5563';

    const padding = { top: 28, right: 24, bottom: 28, left: 50 };
    const graphWidth = width - padding.left - padding.right;
    const graphHeight = height - padding.top - padding.bottom;

    const vZ = config.zenerVoltage ?? 5.0;
    const rL = config.loadResistance ?? 1000;
    const rS = 220;
    const vMin = -12;
    const vMax = 3;
    const iMin = -60;
    const iMax = 60;

    const getX = (v: number) => padding.left + ((v - vMin) / (vMax - vMin)) * graphWidth;
    const getY = (i: number) => padding.top + (1 - (i - iMin) / (iMax - iMin)) * graphHeight;

    this.ctx.save();
    this.ctx.strokeStyle = gridColor;
    this.ctx.lineWidth = 1;
    for (let v = vMin; v <= vMax; v += 3) {
      const sx = getX(v);
      this.ctx.beginPath();
      this.ctx.moveTo(sx, padding.top);
      this.ctx.lineTo(sx, height - padding.bottom);
      this.ctx.stroke();
      this.ctx.fillStyle = textColor;
      this.ctx.font = '9px JetBrains Mono, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(`${v}V`, sx, height - padding.bottom + 14);
    }

    // Axes
    this.ctx.strokeStyle = axisColor;
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.moveTo(getX(0), padding.top);
    this.ctx.lineTo(getX(0), height - padding.bottom);
    this.ctx.moveTo(padding.left, getY(0));
    this.ctx.lineTo(width - padding.right, getY(0));
    this.ctx.stroke();

    // Zener I-V characteristic (forward knee at +0.7 V, sharp breakdown at -V_Z)
    const evalI = (v: number): number => {
      if (v >= 0.7) return Math.min(iMax, (v - 0.7) * 80);
      if (v <= -vZ) return Math.max(iMin, (v + vZ) * 90);
      return -0.2;
    };

    this.ctx.strokeStyle = '#0ea5e9';
    this.ctx.lineWidth = 2.5;
    this.ctx.beginPath();
    for (let s = 0; s <= 180; s++) {
      const v = vMin + (s / 180) * (vMax - vMin);
      const sx = getX(v);
      const sy = getY(evalI(v));
      if (s === 0) this.ctx.moveTo(sx, sy);
      else this.ctx.lineTo(sx, sy);
    }
    this.ctx.stroke();

    // Breakdown marker line at -V_Z
    this.ctx.strokeStyle = '#f59e0b';
    this.ctx.setLineDash([4, 4]);
    this.ctx.beginPath();
    this.ctx.moveTo(getX(-vZ), padding.top);
    this.ctx.lineTo(getX(-vZ), height - padding.bottom);
    this.ctx.stroke();
    this.ctx.setLineDash([]);

    // Active operating point from current circuit divider bias (Zener cathode = -v_diode)
    const divider = rL / (rS + rL);
    let vOut = vIn * divider;
    let iZ_mA = 0;
    if (vIn >= 0 && vIn * divider > vZ) {
      vOut = vZ;
      iZ_mA = ((vIn - vZ) / rS - vZ / rL) * 1000;
    } else if (vIn < 0 && vIn * divider < -0.7) {
      vOut = -0.7;
      iZ_mA = ((vIn + 0.7) / rS + 0.7 / rL) * 1000;
    }
    const opV = Math.max(vMin, Math.min(vMax, -vOut));
    const opI = Math.max(iMin, Math.min(iMax, -iZ_mA));
    this.ctx.fillStyle = '#f43f5e';
    this.ctx.beginPath();
    this.ctx.arc(getX(opV), getY(opI), 5, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.fillStyle = isDark ? '#eee' : '#111';
    this.ctx.font = 'bold 10px JetBrains Mono, monospace';
    this.ctx.textAlign = 'left';
    this.ctx.fillText(
      `Zener I-V Curve  |  V_Z = ${vZ.toFixed(1)} V  |  V_out = ${vOut.toFixed(2)} V  |  I_Z = ${Math.abs(iZ_mA).toFixed(1)} mA`,
      padding.left + 8,
      padding.top - 10
    );
    this.ctx.restore();
  }

  private drawSemiOscilloscope(
    history: { t: number; vIn: number; vOut: number }[],
    _mode: 'half-wave' | 'full-wave'
  ): void {
    this.clear();
    if (history.length < 2) return;

    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    const axisColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)';
    const gridColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
    const textColor = this.theme === 'dark' ? '#888' : '#666';

    const padding = { top: 30, right: 20, bottom: 25, left: 45 };
    const graphWidth = width - padding.left - padding.right;
    const graphHeight = height - padding.top - padding.bottom;

    const yMin = -15.0;
    const yMax = 15.0;
    const yRange = yMax - yMin;

    const xMin = history[0].t;
    const xMax = history[history.length - 1].t;
    const xRange = xMax - xMin;

    const getXScreen = (t: number) => padding.left + ((t - xMin) / (xRange || 1)) * graphWidth;
    const getYScreen = (val: number) => padding.top + (1.0 - (val - yMin) / yRange) * graphHeight;

    this.ctx.save();

    // 1. Draw Grid
    this.ctx.strokeStyle = gridColor;
    this.ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const val = yMin + (i / 4) * yRange;
      const sy = getYScreen(val);
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, sy);
      this.ctx.lineTo(width - padding.right, sy);
      this.ctx.stroke();

      this.ctx.fillStyle = textColor;
      this.ctx.font = '9px Outfit, sans-serif';
      this.ctx.textAlign = 'right';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(`${val.toFixed(0)} V`, padding.left - 8, sy);
    }

    // 2. Draw Axes
    this.ctx.strokeStyle = axisColor;
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.moveTo(padding.left, padding.top);
    this.ctx.lineTo(padding.left, height - padding.bottom);
    this.ctx.lineTo(width - padding.right, height - padding.bottom);
    this.ctx.stroke();

    const zeroY = getYScreen(0);
    this.ctx.strokeStyle = this.theme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
    this.ctx.beginPath();
    this.ctx.moveTo(padding.left, zeroY);
    this.ctx.lineTo(width - padding.right, zeroY);
    this.ctx.stroke();

    // 3. Plot Channel A: Vin(t)
    this.ctx.strokeStyle = '#06b6d4';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    history.forEach((d, idx) => {
      const sx = getXScreen(d.t);
      const sy = getYScreen(d.vIn);
      if (idx === 0) this.ctx.moveTo(sx, sy);
      else this.ctx.lineTo(sx, sy);
    });
    this.ctx.stroke();

    // 4. Plot Channel B: Vout(t)
    this.ctx.strokeStyle = '#10b981';
    this.ctx.lineWidth = 2.5;
    this.ctx.beginPath();
    history.forEach((d, idx) => {
      const sx = getXScreen(d.t);
      const sy = getYScreen(d.vOut);
      if (idx === 0) this.ctx.moveTo(sx, sy);
      else this.ctx.lineTo(sx, sy);
    });
    this.ctx.stroke();

    // 5. Draw Legend
    const legendY = padding.top - 12;
    
    this.ctx.fillStyle = '#06b6d4';
    this.ctx.beginPath();
    this.ctx.arc(padding.left + 10, legendY, 4, 0, 2 * Math.PI);
    this.ctx.fill();

    this.ctx.fillStyle = this.theme === 'dark' ? '#eee' : '#333';
    this.ctx.font = 'bold 10px Outfit, sans-serif';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText('Input voltage Vin(t)', padding.left + 18, legendY);

    this.ctx.fillStyle = '#10b981';
    this.ctx.beginPath();
    this.ctx.arc(padding.left + 150, legendY, 4, 0, 2 * Math.PI);
    this.ctx.fill();

    this.ctx.fillStyle = this.theme === 'dark' ? '#eee' : '#333';
    this.ctx.fillText('Output voltage Vout(t)', padding.left + 158, legendY);

    this.ctx.restore();
  }

  public clearBjtHistory(): void {
    this.bjtInputHistory = [];
    this.bjtOutputHistory = [];
  }

  public recordActiveBjtCurve(config: any): void {
    const R_C = 1000;
    const R_B = 10000;
    const I_B0 = 1e-10;
    const V_T = 0.026;
    const V_A = 100.0;
    const V_sat = 0.1;
    const beta = config.bjtBeta ?? 100;
    const V_BB = config.bjtVBB ?? 1.5;
    const V_CC = config.bjtVCC ?? 10.0;
    
    // Solve BJT operating point
    let low_vbe = 0;
    let high_vbe = Math.min(V_BB, 1.2);
    let V_BE = 0;
    if (V_BB > 0.01) {
      for (let i = 0; i < 24; i++) {
        V_BE = (low_vbe + high_vbe) / 2;
        const I_diode = I_B0 * (Math.exp(V_BE / V_T) - 1);
        const I_res = (V_BB - V_BE) / R_B;
        if (I_diode < I_res) {
          low_vbe = V_BE;
        } else {
          high_vbe = V_BE;
        }
      }
    } else {
      V_BE = V_BB;
    }
    const I_B_A = (V_BB - V_BE) / R_B;
    const I_B_mA = I_B_A * 1000;

    let low_ic = 0;
    const max_ic = V_CC / R_C;
    let high_ic = max_ic;
    let I_C_A = 0;
    if (I_B_mA > 1e-6 && V_CC > 0.01) {
      for (let i = 0; i < 24; i++) {
        I_C_A = (low_ic + high_ic) / 2;
        const V_CE = Math.max(0, V_CC - I_C_A * R_C);
        const I_model = beta * I_B_A * (1 + V_CE / V_A) * Math.tanh(V_CE / V_sat);
        if (I_model > I_C_A) {
          low_ic = I_C_A;
        } else {
          high_ic = I_C_A;
        }
      }
    }
    const V_CE = Math.max(0, V_CC - I_C_A * R_C);

    if ((config.bjtGraphTab ?? 'input') === 'input') {
      const points: { x: number; y: number }[] = [];
      for (let vbe = 0.0; vbe <= 1.201; vbe += 0.02) {
        const factor = Math.max(0.5, 1.0 - 0.02 * V_CE);
        const ib_A = I_B0 * (Math.exp(vbe / V_T) - 1) * factor;
        points.push({ x: vbe, y: ib_A * 1000 });
      }
      this.bjtInputHistory.push({ V_CE, points });
      if (this.bjtInputHistory.length > 5) {
        this.bjtInputHistory.shift();
      }
    } else {
      const points: { x: number; y: number }[] = [];
      for (let vce = 0.0; vce <= 15.001; vce += 0.2) {
        const ic = beta * I_B_mA * (1 + vce / V_A) * Math.tanh(vce / V_sat);
        points.push({ x: vce, y: ic });
      }
      this.bjtOutputHistory.push({ I_B: I_B_mA, beta, points });
      if (this.bjtOutputHistory.length > 5) {
        this.bjtOutputHistory.shift();
      }
    }
  }

  public drawBjtInput(config: any): void {
    this.clear();
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    const axisColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.25)';
    const gridColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
    const textColor = this.theme === 'dark' ? '#9ca3af' : '#4b5563';

    const padding = { top: 35, right: 30, bottom: 35, left: 55 };
    const graphWidth = width - padding.left - padding.right;
    const graphHeight = height - padding.top - padding.bottom;

    const vMin = 0.0;
    const vMax = 1.2;
    const iMin = 0.0;
    const iMax = 0.6; // mA

    const getXScreen = (v: number) => padding.left + ((v - vMin) / (vMax - vMin)) * graphWidth;
    const getYScreen = (i: number) => padding.top + (1.0 - (i - iMin) / (iMax - iMin)) * graphHeight;

    this.ctx.save();

    // 1. Draw Grid Lines
    this.ctx.strokeStyle = gridColor;
    this.ctx.lineWidth = 1;

    for (let v = 0.0; v <= 1.201; v += 0.2) {
      const sx = getXScreen(v);
      this.ctx.beginPath();
      this.ctx.moveTo(sx, padding.top);
      this.ctx.lineTo(sx, height - padding.bottom);
      this.ctx.stroke();

      this.ctx.fillStyle = textColor;
      this.ctx.font = '9px Outfit, sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'top';
      this.ctx.fillText(`${v.toFixed(1)}V`, sx, height - padding.bottom + 6);
    }

    for (let i = 0.0; i <= 0.601; i += 0.1) {
      const sy = getYScreen(i);
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, sy);
      this.ctx.lineTo(width - padding.right, sy);
      this.ctx.stroke();

      this.ctx.fillStyle = textColor;
      this.ctx.font = '9px Outfit, sans-serif';
      this.ctx.textAlign = 'right';
      this.ctx.textBaseline = 'middle';
      const uA = Math.round(i * 1000);
      this.ctx.fillText(`${uA}µA`, padding.left - 8, sy);
    }

    // 2. Draw axes
    this.ctx.strokeStyle = axisColor;
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.moveTo(padding.left, padding.top);
    this.ctx.lineTo(padding.left, height - padding.bottom);
    this.ctx.lineTo(width - padding.right, height - padding.bottom);
    this.ctx.stroke();

    // Axis Labels
    this.ctx.fillStyle = this.theme === 'dark' ? '#fff' : '#000';
    this.ctx.font = 'bold 10px Outfit, sans-serif';
    this.ctx.textAlign = 'left';
    this.ctx.fillText('Base Current Ib (µA)', padding.left + 8, padding.top - 12);
    this.ctx.textAlign = 'right';
    this.ctx.fillText('Base-Emitter Voltage Vbe (V)', width - padding.right, height - padding.bottom - 8);

    // Solve BJT DC operating point parameters
    const R_B = 10000;
    const I_B0 = 1e-10;
    const V_T = 0.026;
    const V_A = 100.0;
    const V_sat = 0.1;
    const beta = config.bjtBeta ?? 100;
    const V_BB = config.bjtVBB ?? 1.5;
    const V_CC = config.bjtVCC ?? 10.0;

    let low_vbe = 0;
    let high_vbe = Math.min(V_BB, 1.2);
    let V_BE = 0;
    if (V_BB > 0.01) {
      for (let i = 0; i < 24; i++) {
        V_BE = (low_vbe + high_vbe) / 2;
        const I_diode = I_B0 * (Math.exp(V_BE / V_T) - 1);
        const I_res = (V_BB - V_BE) / R_B;
        if (I_diode < I_res) {
          low_vbe = V_BE;
        } else {
          high_vbe = V_BE;
        }
      }
    } else {
      V_BE = V_BB;
    }
    const I_B_A = (V_BB - V_BE) / R_B;
    const I_B_mA = I_B_A * 1000;

    const R_C = 1000;
    let low_ic = 0;
    const max_ic = V_CC / R_C;
    let high_ic = max_ic;
    let I_C_A = 0;
    if (I_B_mA > 1e-6 && V_CC > 0.01) {
      for (let i = 0; i < 24; i++) {
        I_C_A = (low_ic + high_ic) / 2;
        const V_CE = Math.max(0, V_CC - I_C_A * R_C);
        const I_model = beta * I_B_A * (1 + V_CE / V_A) * Math.tanh(V_CE / V_sat);
        if (I_model > I_C_A) {
          low_ic = I_C_A;
        } else {
          high_ic = I_C_A;
        }
      }
    }
    const V_CE = Math.max(0, V_CC - I_C_A * R_C);

    // 3. Draw History Curves (opacity 0.35)
    this.bjtInputHistory.forEach(sweep => {
      this.ctx.strokeStyle = this.theme === 'dark' ? 'rgba(99, 102, 241, 0.35)' : 'rgba(99, 102, 241, 0.22)';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      sweep.points.forEach((p, idx) => {
        const sx = getXScreen(p.x);
        const sy = getYScreen(p.y);
        if (idx === 0) {
          this.ctx.moveTo(sx, sy);
        } else {
          this.ctx.lineTo(sx, sy);
        }
      });
      this.ctx.stroke();
    });

    // 4. Draw reference curves (Vce = 0, 2, 10 V)
    const refVceValues = [0, 2, 10];
    const refColors = [
      this.theme === 'dark' ? 'rgba(239, 68, 68, 0.4)' : 'rgba(239, 68, 68, 0.25)', // Red
      this.theme === 'dark' ? 'rgba(16, 185, 129, 0.4)' : 'rgba(16, 185, 129, 0.25)', // Green
      this.theme === 'dark' ? 'rgba(245, 158, 11, 0.4)' : 'rgba(245, 158, 11, 0.25)'  // Amber
    ];

    refVceValues.forEach((refVce, idx) => {
      this.ctx.strokeStyle = refColors[idx];
      this.ctx.lineWidth = 1.2;
      this.ctx.beginPath();
      const steps = 60;
      for (let s = 0; s <= steps; s++) {
        const vbe = vMin + (s / steps) * (vMax - vMin);
        const factor = Math.max(0.5, 1.0 - 0.02 * refVce);
        const ib = I_B0 * (Math.exp(vbe / V_T) - 1) * factor * 1000;
        const sx = getXScreen(vbe);
        const sy = getYScreen(ib);
        if (s === 0) {
          this.ctx.moveTo(sx, sy);
        } else {
          this.ctx.lineTo(sx, sy);
        }
      }
      this.ctx.stroke();
      
      // Label reference curve
      this.ctx.fillStyle = refColors[idx];
      this.ctx.font = '8px Outfit, sans-serif';
      const labelX = getXScreen(0.95);
      const factor = Math.max(0.5, 1.0 - 0.02 * refVce);
      const ibLabel = I_B0 * (Math.exp(0.95 / V_T) - 1) * factor * 1000;
      this.ctx.fillText(`Vce = ${refVce}V`, labelX, getYScreen(ibLabel) - 6);
    });

    // 5. Draw Active Curve
    this.ctx.strokeStyle = '#06b6d4';
    this.ctx.lineWidth = 2.5;
    this.ctx.beginPath();
    const activeSteps = 80;
    for (let s = 0; s <= activeSteps; s++) {
      const vbe = vMin + (s / activeSteps) * (vMax - vMin);
      const factor = Math.max(0.5, 1.0 - 0.02 * V_CE);
      const ib = I_B0 * (Math.exp(vbe / V_T) - 1) * factor * 1000;
      const sx = getXScreen(vbe);
      const sy = getYScreen(ib);
      if (s === 0) {
        this.ctx.moveTo(sx, sy);
      } else {
        this.ctx.lineTo(sx, sy);
      }
    }
    this.ctx.stroke();

    // 6. Draw Active Operating Point
    if (V_BE >= vMin && V_BE <= vMax && I_B_mA >= iMin && I_B_mA <= iMax) {
      const sx = getXScreen(V_BE);
      const sy = getYScreen(I_B_mA);
      
      this.ctx.fillStyle = '#06b6d4';
      this.ctx.beginPath();
      this.ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
      this.ctx.fill();
      
      this.ctx.strokeStyle = '#fff';
      this.ctx.lineWidth = 1.5;
      this.ctx.stroke();

      this.ctx.fillStyle = this.theme === 'dark' ? '#fff' : '#000';
      this.ctx.font = 'bold 9.5px Outfit, sans-serif';
      this.ctx.textAlign = 'left';
      this.ctx.fillText(
        ` (${V_BE.toFixed(3)}V, ${Math.round(I_B_mA * 1000)}µA)`,
        sx + 8,
        sy - 2
      );
    }

    this.ctx.restore();
  }

  public drawBjtOutput(config: any): void {
    this.clear();
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    const axisColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.25)';
    const gridColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
    const textColor = this.theme === 'dark' ? '#9ca3af' : '#4b5563';

    const padding = { top: 35, right: 30, bottom: 35, left: 55 };
    const graphWidth = width - padding.left - padding.right;
    const graphHeight = height - padding.top - padding.bottom;

    const vMin = 0.0;
    const vMax = 15.0;
    const iMin = 0.0;
    const iMax = 15.0; // mA

    const getXScreen = (v: number) => padding.left + ((v - vMin) / (vMax - vMin)) * graphWidth;
    const getYScreen = (i: number) => padding.top + (1.0 - (i - iMin) / (iMax - iMin)) * graphHeight;

    this.ctx.save();

    // 1. Draw Grid Lines
    this.ctx.strokeStyle = gridColor;
    this.ctx.lineWidth = 1;

    for (let v = 0; v <= 15.001; v += 3.0) {
      const sx = getXScreen(v);
      this.ctx.beginPath();
      this.ctx.moveTo(sx, padding.top);
      this.ctx.lineTo(sx, height - padding.bottom);
      this.ctx.stroke();

      this.ctx.fillStyle = textColor;
      this.ctx.font = '9px Outfit, sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'top';
      this.ctx.fillText(`${v.toFixed(0)}V`, sx, height - padding.bottom + 6);
    }

    for (let i = 0; i <= 15.001; i += 3.0) {
      const sy = getYScreen(i);
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, sy);
      this.ctx.lineTo(width - padding.right, sy);
      this.ctx.stroke();

      this.ctx.fillStyle = textColor;
      this.ctx.font = '9px Outfit, sans-serif';
      this.ctx.textAlign = 'right';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(`${i.toFixed(0)}mA`, padding.left - 8, sy);
    }

    // 2. Draw axes
    this.ctx.strokeStyle = axisColor;
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.moveTo(padding.left, padding.top);
    this.ctx.lineTo(padding.left, height - padding.bottom);
    this.ctx.lineTo(width - padding.right, height - padding.bottom);
    this.ctx.stroke();

    // Axis Labels
    this.ctx.fillStyle = this.theme === 'dark' ? '#fff' : '#000';
    this.ctx.font = 'bold 10px Outfit, sans-serif';
    this.ctx.textAlign = 'left';
    this.ctx.fillText('Collector Current Ic (mA)', padding.left + 8, padding.top - 12);
    this.ctx.textAlign = 'right';
    this.ctx.fillText('Collector-Emitter Voltage Vce (V)', width - padding.right, height - padding.bottom - 8);

    // BJT Physics parameters
    const R_B = 10000;
    const R_C = 1000;
    const I_B0 = 1e-10;
    const V_T = 0.026;
    const V_A = 100.0;
    const V_sat = 0.1;
    const beta = config.bjtBeta ?? 100;
    const V_BB = config.bjtVBB ?? 1.5;
    const V_CC = config.bjtVCC ?? 10.0;

    // Solve Operating Point
    let low_vbe = 0;
    let high_vbe = Math.min(V_BB, 1.2);
    let V_BE = 0;
    if (V_BB > 0.01) {
      for (let i = 0; i < 24; i++) {
        V_BE = (low_vbe + high_vbe) / 2;
        const I_diode = I_B0 * (Math.exp(V_BE / V_T) - 1);
        const I_res = (V_BB - V_BE) / R_B;
        if (I_diode < I_res) {
          low_vbe = V_BE;
        } else {
          high_vbe = V_BE;
        }
      }
    } else {
      V_BE = V_BB;
    }
    const I_B_A = (V_BB - V_BE) / R_B;
    const I_B_mA = I_B_A * 1000;

    let low_ic = 0;
    const max_ic = V_CC / R_C;
    let high_ic = max_ic;
    let I_C_A = 0;
    if (I_B_mA > 1e-6 && V_CC > 0.01) {
      for (let i = 0; i < 24; i++) {
        I_C_A = (low_ic + high_ic) / 2;
        const V_CE = Math.max(0, V_CC - I_C_A * R_C);
        const I_model = beta * I_B_A * (1 + V_CE / V_A) * Math.tanh(V_CE / V_sat);
        if (I_model > I_C_A) {
          low_ic = I_C_A;
        } else {
          high_ic = I_C_A;
        }
      }
    }
    const I_C_mA = I_C_A * 1000;
    const V_CE = Math.max(0, V_CC - I_C_A * R_C);

    // 3. Draw History Curves (opacity 0.35)
    this.bjtOutputHistory.forEach(sweep => {
      this.ctx.strokeStyle = this.theme === 'dark' ? 'rgba(99, 102, 241, 0.35)' : 'rgba(99, 102, 241, 0.22)';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      sweep.points.forEach((p, idx) => {
        const sx = getXScreen(p.x);
        const sy = getYScreen(p.y);
        if (idx === 0) {
          this.ctx.moveTo(sx, sy);
        } else {
          this.ctx.lineTo(sx, sy);
        }
      });
      this.ctx.stroke();
    });

    // 4. Draw theoretical curves family for fixed Ib levels
    const refIbLevels = [0.02, 0.04, 0.06, 0.08, 0.10, 0.12]; // in mA
    refIbLevels.forEach(ibVal => {
      this.ctx.strokeStyle = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.12)';
      this.ctx.lineWidth = 1.2;
      this.ctx.beginPath();
      const steps = 80;
      for (let s = 0; s <= steps; s++) {
        const vce = vMin + (s / steps) * (vMax - vMin);
        const ic = beta * ibVal * (1 + vce / V_A) * Math.tanh(vce / V_sat);
        const sx = getXScreen(vce);
        const sy = getYScreen(ic);
        if (s === 0) {
          this.ctx.moveTo(sx, sy);
        } else {
          this.ctx.lineTo(sx, sy);
        }
      }
      this.ctx.stroke();

      this.ctx.fillStyle = textColor;
      this.ctx.font = '8px Outfit, sans-serif';
      const labelX = getXScreen(13.5);
      const icLabel = beta * ibVal * (1 + 13.5 / V_A) * Math.tanh(13.5 / V_sat);
      this.ctx.fillText(`Ib=${Math.round(ibVal * 1000)}µA`, labelX, getYScreen(icLabel) - 6);
    });

    // 5. Draw Active Curve
    if (I_B_mA > 1e-6) {
      this.ctx.strokeStyle = '#10b981'; // Active operating curve in green
      this.ctx.lineWidth = 2.5;
      this.ctx.beginPath();
      const activeSteps = 100;
      for (let s = 0; s <= activeSteps; s++) {
        const vce = vMin + (s / activeSteps) * (vMax - vMin);
        const ic = beta * I_B_mA * (1 + vce / V_A) * Math.tanh(vce / V_sat);
        const sx = getXScreen(vce);
        const sy = getYScreen(ic);
        if (s === 0) {
          this.ctx.moveTo(sx, sy);
        } else {
          this.ctx.lineTo(sx, sy);
        }
      }
      this.ctx.stroke();
    }

    // 6. Draw Load Line
    if (V_CC > 0.01) {
      const sxStart = getXScreen(0);
      const syStart = getYScreen(V_CC);
      const sxEnd = getXScreen(V_CC);
      const syEnd = getYScreen(0);

      this.ctx.strokeStyle = '#ef4444';
      this.ctx.lineWidth = 2;
      this.ctx.setLineDash([4, 2]);
      this.ctx.beginPath();
      this.ctx.moveTo(sxStart, syStart);
      this.ctx.lineTo(sxEnd, syEnd);
      this.ctx.stroke();
      this.ctx.setLineDash([]);

      this.ctx.fillStyle = '#ef4444';
      this.ctx.font = 'bold 9px Outfit, sans-serif';
      this.ctx.fillText('Load Line', sxStart + 15, syStart + 15);
    }

    // 7. Draw active Q-point
    if (V_CE >= vMin && V_CE <= vMax && I_C_mA >= iMin && I_C_mA <= iMax) {
      const sx = getXScreen(V_CE);
      const sy = getYScreen(I_C_mA);

      this.ctx.fillStyle = '#ef4444';
      this.ctx.beginPath();
      this.ctx.arc(sx, sy, 6, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.strokeStyle = '#fff';
      this.ctx.lineWidth = 1.5;
      this.ctx.stroke();

      this.ctx.fillStyle = this.theme === 'dark' ? '#fff' : '#000';
      this.ctx.font = 'bold 9.5px Outfit, sans-serif';
      this.ctx.textAlign = 'left';
      this.ctx.fillText(
        ` Q (${V_CE.toFixed(2)}V, ${I_C_mA.toFixed(2)}mA)`,
        sx + 8,
        sy - 3
      );
    }

    this.ctx.restore();
  }

  public drawLogic(
    history: { t: number; values: Record<string, boolean> }[],
    activeChannels: { id: string; label: string; type: 'SWITCH' | 'BULB' }[]
  ): void {
    this.clear();
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    const axisColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)';
    const gridColor = this.theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
    const textColor = this.theme === 'dark' ? '#9ca3af' : '#4b5563';

    // Margins
    const padding = { top: 20, right: 20, bottom: 20, left: 65 };
    const graphWidth = width - padding.left - padding.right;
    const graphHeight = height - padding.top - padding.bottom;

    if (activeChannels.length === 0 || history.length === 0) {
      this.drawEmptyState('No Signals Active', 'Place switches or bulbs in the sandbox to track timing diagrams.');
      return;
    }

    const tMax = history[history.length - 1].t;
    const tMin = Math.max(0, tMax - 10.0);
    const timeWindow = 10.0;

    const getXScreen = (t: number) => {
      const frac = (t - tMin) / timeWindow;
      return padding.left + Math.max(0, Math.min(1, frac)) * graphWidth;
    };

    const M = activeChannels.length;
    const rowHeight = graphHeight / M;

    this.ctx.save();

    // 1. Draw Grid Vertical Time-lines (every 2 seconds)
    this.ctx.strokeStyle = gridColor;
    this.ctx.lineWidth = 1;
    
    // Find grid line starts
    const startSec = Math.ceil(tMin / 2) * 2;
    for (let sec = startSec; sec <= tMax; sec += 2) {
      const sx = getXScreen(sec);
      this.ctx.beginPath();
      this.ctx.moveTo(sx, padding.top);
      this.ctx.lineTo(sx, height - padding.bottom);
      this.ctx.stroke();

      // Label at bottom
      this.ctx.fillStyle = textColor;
      this.ctx.font = '9px Outfit, sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(`${sec.toFixed(0)}s`, sx, height - padding.bottom + 12);
    }

    // 2. Draw axes and horizontal divider lines
    this.ctx.strokeStyle = axisColor;
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.moveTo(padding.left, padding.top);
    this.ctx.lineTo(padding.left, height - padding.bottom);
    this.ctx.lineTo(width - padding.right, height - padding.bottom);
    this.ctx.stroke();

    // 3. Plot each channel
    activeChannels.forEach((ch, idx) => {
      const yTop = padding.top + idx * rowHeight;
      const yHigh = yTop + rowHeight * 0.25;
      const yLow = yTop + rowHeight * 0.75;

      // Draw dashed horizontal divider line
      if (idx > 0) {
        this.ctx.strokeStyle = gridColor;
        this.ctx.lineWidth = 1;
        this.ctx.setLineDash([4, 4]);
        this.ctx.beginPath();
        this.ctx.moveTo(padding.left, yTop);
        this.ctx.lineTo(width - padding.right, yTop);
        this.ctx.stroke();
        this.ctx.setLineDash([]);
      }

      // Draw Channel Label on the left
      this.ctx.fillStyle = this.theme === 'dark' ? '#fff' : '#000';
      this.ctx.font = 'bold 10px Outfit, sans-serif';
      this.ctx.textAlign = 'right';
      this.ctx.textBaseline = 'middle';
      const typeLabel = ch.type === 'SWITCH' ? 'In' : 'Out';
      this.ctx.fillText(`${ch.label || ch.id} (${typeLabel})`, padding.left - 10, yTop + rowHeight / 2);

      // Plot square waveform
      this.ctx.strokeStyle = ch.type === 'SWITCH' 
        ? (this.theme === 'dark' ? '#60a5fa' : '#2563eb') // Blue for Switch
        : (this.theme === 'dark' ? '#fbbf24' : '#d97706'); // Amber/Orange for Bulb
      this.ctx.lineWidth = 2.0;
      this.ctx.beginPath();

      let isFirst = true;
      let lastVal = false;
      let lastX = padding.left;

      // Filter history points within range
      const visibleHistory = history.filter(pt => pt.t >= tMin - 0.2); // slight buffer to connect from off-screen

      visibleHistory.forEach(pt => {
        const val = pt.values[ch.id] ?? false;
        const sx = getXScreen(pt.t);
        const sy = val ? yHigh : yLow;

        if (isFirst) {
          this.ctx.moveTo(sx, sy);
          isFirst = false;
        } else {
          // Draw vertical step if value changed
          if (val !== lastVal) {
            this.ctx.lineTo(sx, lastVal ? yHigh : yLow);
          }
          this.ctx.lineTo(sx, sy);
        }
        lastVal = val;
        lastX = sx;
      });

      // Extend waveform to the very rightmost time edge if needed
      if (!isFirst && lastX < width - padding.right) {
        const finalX = getXScreen(tMax);
        this.ctx.lineTo(finalX, lastVal ? yHigh : yLow);
      }

      this.ctx.stroke();
    });

    this.ctx.restore();
  }
}


