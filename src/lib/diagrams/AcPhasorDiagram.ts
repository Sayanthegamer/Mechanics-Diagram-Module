import { PhysicsCanvas } from '../PhysicsCanvas';
import type { AcPhasorConfig } from '../types';

export class AcPhasorDiagram {
  private pCanvas: PhysicsCanvas;
  private config: AcPhasorConfig;
  public time: number = 0;

  constructor(pCanvas: PhysicsCanvas, config: AcPhasorConfig) {
    this.pCanvas = pCanvas;
    this.config = config;
  }

  public setConfig(config: AcPhasorConfig): void {
    this.config = config;
  }

  public resetState(): void {
    this.time = 0;
  }

  public step(dt: number): void {
    this.time += dt;
  }

  private solveLcr(freqOverride?: number) {
    const f = freqOverride ?? this.config.frequency;
    const w = 2 * Math.PI * f;
    const R = Math.max(1, this.config.resistance);
    const L = this.config.inductance * 1e-3; // mH -> H
    const C = this.config.capacitance * 1e-6; // uF -> F
    const XL = w * L;
    const XC = 1 / Math.max(1e-9, w * C);
    const Z = Math.sqrt(R * R + (XL - XC) * (XL - XC));
    const iPeak = this.config.vPeak / Z;
    const phi = Math.atan2(XL - XC, R); // voltage leads current by phi
    const f0 = 1 / (2 * Math.PI * Math.sqrt(L * C));
    const qFactor = (1 / R) * Math.sqrt(L / C);
    const cosPhi = R / Z;
    return { f, w, R, XL, XC, Z, iPeak, phi, f0, qFactor, cosPhi };
  }

  public getTelemetry(): { label: string; value: string }[] {
    const { Z, iPeak, phi, f0, qFactor, cosPhi } = this.solveLcr();
    return [
      { label: 'Z', value: `${Z.toFixed(1)} Ω` },
      { label: 'I_peak', value: `${(iPeak * 1000).toFixed(1)} mA` },
      { label: 'f₀ (Resonance)', value: `${f0.toFixed(1)} Hz` },
      { label: 'cos φ / Q', value: `${cosPhi.toFixed(2)} / ${qFactor.toFixed(1)}` },
    ];
  }

  public draw(): void {
    const ctx = this.pCanvas.ctx;
    const w = this.pCanvas.canvas.clientWidth;
    const h = this.pCanvas.canvas.clientHeight;
    const isDark = this.pCanvas.theme === 'dark';
    this.pCanvas.clear();

    const { R, XL, XC, Z, iPeak, phi, f0 } = this.solveLcr();
    const textColor = isDark ? '#ededed' : '#171717';
    const muted = isDark ? '#85858b' : '#737373';
    const grid = isDark ? 'rgba(237,237,237,0.08)' : 'rgba(23,23,23,0.08)';

    // Left half: Rotating Phasor Diagram
    const cx = w * 0.28;
    const cy = h * 0.52;
    const maxR = Math.min(w * 0.2, h * 0.36);

    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
    ctx.moveTo(cx - maxR - 14, cy);
    ctx.lineTo(cx + maxR + 14, cy);
    ctx.moveTo(cx, cy - maxR - 14);
    ctx.lineTo(cx, cy + maxR + 14);
    ctx.stroke();

    const theta = this.time * 2.2; // visual angular rotation speed
    const vR = iPeak * R;
    const vL = iPeak * XL;
    const vC = iPeak * XC;
    const vMaxScale = Math.max(this.config.vPeak, vR, vL, vC, 1);

    const drawPhasor = (mag: number, angle: number, color: string, label: string) => {
      const len = (mag / vMaxScale) * maxR;
      const ex = cx + len * Math.cos(angle);
      const ey = cy - len * Math.sin(angle);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ex, ey, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText(label, ex + 6, ey - 4);
      ctx.restore();
    };

    // Current phasor along theta
    drawPhasor(vMaxScale * 0.55, theta, '#10b981', 'I');
    // V_R in phase with I
    drawPhasor(vR, theta, '#38bdf8', 'V_R');
    // V_L leads I by +90 deg
    drawPhasor(vL, theta + Math.PI / 2, '#f59e0b', 'V_L');
    // V_C lags I by -90 deg
    drawPhasor(vC, theta - Math.PI / 2, '#a855f7', 'V_C');
    // Net V leads I by phi
    drawPhasor(this.config.vPeak, theta + phi, '#f43f5e', 'V_net');

    // Right half: Live Waveforms v(t) and i(t)
    const wx0 = w * 0.54;
    const ww = w * 0.41;
    const wy0 = h * 0.52;
    const amp = h * 0.3;

    ctx.strokeStyle = grid;
    ctx.beginPath();
    ctx.moveTo(wx0, wy0);
    ctx.lineTo(wx0 + ww, wy0);
    ctx.stroke();

    // v(t)
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 140; i++) {
      const frac = i / 140;
      const x = wx0 + frac * ww;
      const y = wy0 - Math.sin(theta + phi - frac * Math.PI * 3) * amp;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // i(t)
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 140; i++) {
      const frac = i / 140;
      const x = wx0 + frac * ww;
      const y = wy0 - Math.sin(theta - frac * Math.PI * 3) * (amp * 0.65);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Header annotations
    ctx.fillStyle = textColor;
    ctx.font = '11px JetBrains Mono, monospace';
    ctx.fillText(`X_L = ${XL.toFixed(1)} Ω  |  X_C = ${XC.toFixed(1)} Ω  |  φ = ${((phi * 180) / Math.PI).toFixed(1)}°`, 20, 24);
    ctx.fillStyle = Math.abs(this.config.frequency - f0) < f0 * 0.05 ? '#10b981' : muted;
    ctx.fillText(
      Math.abs(this.config.frequency - f0) < f0 * 0.05
        ? 'AT RESONANCE (X_L = X_C, Z = R, φ = 0°)'
        : XL > XC
        ? 'Inductive (Voltage leads Current)'
        : 'Capacitive (Current leads Voltage)',
      wx0,
      24
    );
  }

  public drawGraph(ctx: CanvasRenderingContext2D, w: number, h: number, theme: 'dark' | 'light'): void {
    const isDark = theme === 'dark';
    const text = isDark ? '#a1a1a6' : '#525252';
    const grid = isDark ? 'rgba(237,237,237,0.08)' : 'rgba(23,23,23,0.08)';
    ctx.clearRect(0, 0, w, h);

    const padL = 44;
    const padB = 22;
    const pw = w - padL - 18;
    const ph = h - padB - 14;
    ctx.strokeStyle = grid;
    ctx.strokeRect(padL, 10, pw, ph);

    const { f0, R } = this.solveLcr();
    const fMin = Math.max(5, Math.min(this.config.frequency * 0.8, f0 * 0.2));
    const fMax = Math.max(this.config.frequency * 1.15, f0 * 2.2);
    const iMax = this.config.vPeak / R;

    // Resonance curve I_peak(f)
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 180; i++) {
      const f = fMin + (i / 180) * (fMax - fMin);
      const { iPeak } = this.solveLcr(f);
      const x = padL + (i / 180) * pw;
      const y = 10 + ph - (iPeak / iMax) * ph * 0.9;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // f0 dashed line & half-power bandwidth (-3 dB => I = I_max / √2) in resonance-curve mode
    const x0 = padL + ((f0 - fMin) / (fMax - fMin)) * pw;
    ctx.strokeStyle = '#10b981';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(x0, 10);
    ctx.lineTo(x0, 10 + ph);
    ctx.stroke();
    ctx.setLineDash([]);

    const { qFactor } = this.solveLcr();
    if (this.config.mode === 'resonance-curve') {
      const yHalf = 10 + ph - (1 / Math.SQRT2) * ph * 0.9;
      const bw = f0 / Math.max(0.1, qFactor);
      const f1 = f0 - bw / 2;
      const f2 = f0 + bw / 2;
      ctx.strokeStyle = '#f59e0b';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(padL, yHalf);
      ctx.lineTo(padL + pw, yHalf);
      ctx.stroke();
      ctx.setLineDash([]);

      for (const fEdge of [f1, f2]) {
        if (fEdge >= fMin && fEdge <= fMax) {
          const xe = padL + ((fEdge - fMin) / (fMax - fMin)) * pw;
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(xe, yHalf, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = '#f59e0b';
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText(`Δf = ${bw.toFixed(1)} Hz  |  Q = ${qFactor.toFixed(2)} (I_max/√2)`, padL + 8, 36);
    }

    // Active operating frequency marker
    const cur = this.solveLcr();
    const cx = padL + (Math.max(0, Math.min(1, (this.config.frequency - fMin) / (fMax - fMin)))) * pw;
    const cy = 10 + ph - (cur.iPeak / iMax) * ph * 0.9;
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = text;
    ctx.font = '10px JetBrains Mono, monospace';
    ctx.fillText(
      this.config.mode === 'resonance-curve'
        ? `Resonance & Bandwidth I(f)  |  f₀ = ${f0.toFixed(1)} Hz`
        : `Series LCR Resonance Curve I(f)  |  Peak at f₀ = ${f0.toFixed(1)} Hz`,
      padL + 8,
      22
    );
  }
}
