import { PhysicsCanvas } from '../PhysicsCanvas';
import type { MagnetismConfig } from '../types';

export class MagnetismDiagram {
  private pCanvas: PhysicsCanvas;
  private config: MagnetismConfig;
  public time: number = 0;

  // Cyclotron particle state (normalized units around center)
  private px = 0;
  private py = 0;
  private vx = 35;
  private vy = 0;
  private trail: { x: number; y: number }[] = [];
  private energyHistory: { t: number; ke: number }[] = [];

  // Velocity selector particle
  private vsX = 0;
  private vsY = 0;
  private vsVy = 0;
  private vsTrail: { x: number; y: number }[] = [];

  constructor(pCanvas: PhysicsCanvas, config: MagnetismConfig) {
    this.pCanvas = pCanvas;
    this.config = config;
    this.resetState();
  }

  public setConfig(config: MagnetismConfig): void {
    const modeChanged = this.config.mode !== config.mode;
    this.config = config;
    if (modeChanged) this.resetState();
  }

  public resetState(): void {
    this.time = 0;
    this.px = 0;
    this.py = 0;
    this.vx = 42;
    this.vy = 0;
    this.trail = [{ x: 0, y: 0 }];
    this.energyHistory = [];

    this.vsX = 0;
    this.vsY = 0;
    this.vsVy = 0;
    this.vsTrail = [{ x: 0, y: 0 }];
  }

  public step(dt: number): void {
    this.time += dt;

    if (this.config.mode === 'cyclotron') {
      const q = this.config.charge || 1;
      const m = Math.max(0.5, this.config.mass || 1);
      const B = Math.max(0.2, this.config.bField || 1.2);
      const gapHalf = 10;
      const maxR = 135;

      const subSteps = 6;
      const h = dt / subSteps;
      for (let s = 0; s < subSteps; s++) {
        if (Math.abs(this.px) < gapHalf) {
          // Accelerating electric field in gap aligned with particle motion
          const dir = this.vx >= 0 ? 1 : -1;
          const ax = (dir * (this.config.deeVoltage || 12) * 18) / m;
          this.vx += ax * h;
        } else {
          // Uniform B-field into page (×): v × B for +q moving +x points +y (CCW rotation)
          // Exact 2D rotation conserves kinetic energy inside the Dees
          const omega = (q * B * 2.2) / m;
          const dTheta = omega * h;
          const cos = Math.cos(dTheta);
          const sin = Math.sin(dTheta);
          const nvx = this.vx * cos - this.vy * sin;
          const nvy = this.vx * sin + this.vy * cos;
          this.vx = nvx;
          this.vy = nvy;
        }
        this.px += this.vx * h;
        this.py += this.vy * h;
      }

      this.trail.push({ x: this.px, y: this.py });
      if (this.trail.length > 650) this.trail.shift();

      const ke = 0.5 * m * (this.vx * this.vx + this.vy * this.vy) / 1000;
      this.energyHistory.push({ t: this.time, ke });
      if (this.energyHistory.length > 240) this.energyHistory.shift();

      if (Math.hypot(this.px, this.py) > maxR) {
        this.resetState();
      }
    } else if (this.config.mode === 'velocity-selector') {
      const v = Math.max(1, this.config.particleSpeed);
      const E = this.config.eField;
      const B = Math.max(0.1, this.config.bField);
      const q = this.config.charge || 1;
      const m = Math.max(0.5, this.config.mass || 1);

      // Top plate (+), bottom plate (-) => E points -y; B into page (×) => v × B points +y
      // Net vertical force F_y = q(vB - E)
      const ay = (q * (v * B - E) * 18) / m;
      this.vsVy += ay * dt;
      this.vsX += v * 28 * dt;
      this.vsY += this.vsVy * dt;
      this.vsTrail.push({ x: this.vsX, y: this.vsY });

      if (this.vsX > 360 || Math.abs(this.vsY) > 105) {
        this.vsX = 0;
        this.vsY = 0;
        this.vsVy = 0;
        this.vsTrail = [{ x: 0, y: 0 }];
      }
    }
  }

  public getTelemetry(): { label: string; value: string }[] {
    if (this.config.mode === 'cyclotron') {
      const m = Math.max(0.5, this.config.mass);
      const B = Math.max(0.2, this.config.bField);
      const r = Math.hypot(this.px, this.py);
      const freq = (Math.abs(this.config.charge) * B * 2.2) / (2 * Math.PI * m);
      const ke = 0.5 * m * (this.vx * this.vx + this.vy * this.vy) / 1000;
      return [
        { label: 'f_c = qB/2πm', value: `${freq.toFixed(2)} rad/2πs` },
        { label: 'Orbit r', value: `${r.toFixed(0)} px` },
        { label: 'Kinetic E', value: `${ke.toFixed(1)} a.u.` },
      ];
    } else if (this.config.mode === 'velocity-selector') {
      const vSelect = this.config.eField / Math.max(0.1, this.config.bField);
      const diff = this.config.particleSpeed - vSelect;
      return [
        { label: 'v_select = E/B', value: `${vSelect.toFixed(2)} m/s` },
        { label: 'Particle v', value: `${this.config.particleSpeed.toFixed(2)} m/s` },
        { label: 'Deflection', value: Math.abs(diff) < 0.25 ? 'Undeviated (Pass)' : diff > 0 ? 'B dominates' : 'E dominates' },
      ];
    } else {
      const mu0 = 4 * Math.PI * 1e-7;
      const d = Math.max(0.01, this.config.wireSeparation * 0.01);
      const forcePerM = (mu0 * Math.abs(this.config.current1 * this.config.current2)) / (2 * Math.PI * d);
      const sameDir = this.config.current1 * this.config.current2 > 0;
      const nature = this.config.current1 === 0 || this.config.current2 === 0 ? 'Zero force' : sameDir ? 'Attractive' : 'Repulsive';
      return [
        { label: 'F / L', value: `${(forcePerM * 1e3).toFixed(2)} mN/m` },
        { label: 'Separation d', value: `${this.config.wireSeparation.toFixed(1)} cm` },
        { label: 'Interaction', value: nature },
      ];
    }
  }

  public draw(): void {
    const ctx = this.pCanvas.ctx;
    const w = this.pCanvas.canvas.clientWidth;
    const h = this.pCanvas.canvas.clientHeight;
    const isDark = this.pCanvas.theme === 'dark';
    this.pCanvas.clear();

    if (this.config.mode === 'cyclotron') {
      this.drawCyclotron(ctx, w, h, isDark);
    } else if (this.config.mode === 'velocity-selector') {
      this.drawVelocitySelector(ctx, w, h, isDark);
    } else {
      this.drawParallelWires(ctx, w, h, isDark);
    }
  }

  private drawCyclotron(ctx: CanvasRenderingContext2D, w: number, h: number, isDark: boolean): void {
    const cx = w / 2;
    const cy = h / 2;
    const R = Math.min(w, h) * 0.4;
    const scale = R / 140;
    const gapPx = 10 * scale;

    // Draw Left & Right D-chambers
    ctx.fillStyle = isDark ? 'rgba(14, 165, 233, 0.08)' : 'rgba(14, 165, 233, 0.09)';
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 2;

    // Right Dee
    ctx.beginPath();
    ctx.arc(cx + gapPx, cy, R, -Math.PI / 2, Math.PI / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Left Dee
    ctx.beginPath();
    ctx.arc(cx - gapPx, cy, R, Math.PI / 2, (3 * Math.PI) / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // B-field crosses inside Dees
    ctx.fillStyle = isDark ? 'rgba(237,237,237,0.22)' : 'rgba(23,23,23,0.22)';
    ctx.font = '12px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    for (let x = -R * 0.7; x <= R * 0.7; x += 34) {
      for (let y = -R * 0.6; y <= R * 0.6; y += 34) {
        if (Math.abs(x) > gapPx + 8 && Math.hypot(x, y) < R - 14) {
          ctx.fillText('×', cx + x, cy + y + 4);
        }
      }
    }

    // Spiral trajectory
    if (this.trail.length > 1) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      this.trail.forEach((pt, idx) => {
        const sx = cx + pt.x * scale;
        const sy = cy - pt.y * scale;
        if (idx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.stroke();
    }

    // Particle
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(cx + this.px * scale, cy - this.py * scale, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawVelocitySelector(ctx: CanvasRenderingContext2D, w: number, h: number, isDark: boolean): void {
    const xStart = w * 0.14;
    const chamberW = w * 0.68;
    const cy = h * 0.5;
    const plateGap = Math.min(h * 0.62, 180);
    const yTop = cy - plateGap / 2;
    const yBot = cy + plateGap / 2;

    // Electric plates (+ top, - bottom)
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(xStart, yTop - 8, chamberW, 8);
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(xStart, yBot, chamberW, 8);

    // B-field symbols inside
    ctx.fillStyle = isDark ? 'rgba(237,237,237,0.2)' : 'rgba(23,23,23,0.2)';
    ctx.font = '13px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    for (let x = xStart + 28; x < xStart + chamberW - 16; x += 42) {
      for (let y = yTop + 26; y < yBot - 14; y += 36) {
        ctx.fillText('×', x, y);
      }
    }

    // Exit collimator slit
    const slitX = xStart + chamberW + 18;
    ctx.fillStyle = isDark ? '#52525b' : '#3f3f46';
    ctx.fillRect(slitX, yTop - 16, 10, plateGap / 2 - 2);
    ctx.fillRect(slitX, cy + 18, 10, plateGap / 2 - 2);

    // Reference undeviated line
    ctx.strokeStyle = isDark ? 'rgba(237,237,237,0.14)' : 'rgba(23,23,23,0.14)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(xStart - 20, cy);
    ctx.lineTo(slitX + 40, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Trajectory
    const scaleX = chamberW / 320;
    const scaleY = (plateGap / 2) / 100;
    if (this.vsTrail.length > 1) {
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      this.vsTrail.forEach((pt, idx) => {
        const sx = xStart + pt.x * scaleX;
        const sy = cy - pt.y * scaleY;
        if (idx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.stroke();
    }

    // Particle
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(xStart + this.vsX * scaleX, cy - this.vsY * scaleY, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawParallelWires(ctx: CanvasRenderingContext2D, w: number, h: number, isDark: boolean): void {
    const cx = w / 2;
    const cy = h / 2;
    const sepPx = Math.min(w * 0.48, Math.max(70, this.config.wireSeparation * 16));
    const x1 = cx - sepPx / 2;
    const x2 = cx + sepPx / 2;
    const textColor = isDark ? '#ededed' : '#171717';

    // Concentric magnetic field rings around each wire
    const drawWire = (wx: number, current: number, label: string) => {
      const absI = Math.abs(current);
      if (absI > 0.2) {
        for (let r = 24; r <= 88; r += 22) {
          ctx.strokeStyle = current > 0 ? 'rgba(14, 165, 233, 0.28)' : 'rgba(244, 63, 94, 0.28)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(wx, cy, r, r * 0.34, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Vertical conductor rod
      ctx.strokeStyle = isDark ? '#a1a1a6' : '#525252';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(wx, 32);
      ctx.lineTo(wx, h - 32);
      ctx.stroke();

      // Current direction arrows moving along wire
      if (absI > 0.2) {
        const dir = current > 0 ? -1 : 1; // + is upward
        const offset = ((this.time * absI * 6) % 44) * dir;
        ctx.fillStyle = current > 0 ? '#0ea5e9' : '#f43f5e';
        for (let y = 60; y < h - 50; y += 44) {
          const yy = y + offset;
          ctx.beginPath();
          ctx.moveTo(wx, yy + dir * 7);
          ctx.lineTo(wx - 5, yy - dir * 4);
          ctx.lineTo(wx + 5, yy - dir * 4);
          ctx.closePath();
          ctx.fill();
        }
      }

      ctx.fillStyle = textColor;
      ctx.font = '12px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${label} = ${current >= 0 ? '+' : ''}${current.toFixed(0)} A`, wx, 20);
    };

    drawWire(x1, this.config.current1, 'I₁');
    drawWire(x2, this.config.current2, 'I₂');

    // Force arrows between wires
    if (this.config.current1 !== 0 && this.config.current2 !== 0) {
      const attract = this.config.current1 * this.config.current2 > 0;
      const fLen = Math.min(sepPx * 0.35, 58);
      const color = attract ? '#10b981' : '#f59e0b';
      const drawF = (fx: number, dir: number, lbl: string) => {
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(fx, cy);
        ctx.lineTo(fx + dir * fLen, cy);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(fx + dir * fLen, cy);
        ctx.lineTo(fx + dir * (fLen - 8), cy - 5);
        ctx.lineTo(fx + dir * (fLen - 8), cy + 5);
        ctx.closePath();
        ctx.fill();
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(lbl, fx + dir * (fLen * 0.5), cy - 10);
      };
      drawF(x1, attract ? 1 : -1, 'F₁₂');
      drawF(x2, attract ? -1 : 1, 'F₂₁');
    }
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

    if (this.config.mode === 'cyclotron') {
      if (this.energyHistory.length > 1) {
        const maxKe = Math.max(10, ...this.energyHistory.map((p) => p.ke));
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        this.energyHistory.forEach((pt, idx) => {
          const x = padL + (idx / (this.energyHistory.length - 1)) * pw;
          const y = 10 + ph - (pt.ke / maxKe) * ph * 0.9;
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
      }
      ctx.fillStyle = text;
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText('Cyclotron Kinetic Energy Staircase K(t) — steps up on every gap crossing', padL + 8, 22);
    } else if (this.config.mode === 'velocity-selector') {
      // Actual Lorentz force line F_y(v) = q(vB - E)
      const q = this.config.charge || 1;
      const E = this.config.eField;
      const B = Math.max(0.1, this.config.bField);
      const vSelect = E / B;
      const maxV = Math.max(15, vSelect * 1.35, this.config.particleSpeed * 1.1);
      const f0 = q * (0 * B - E);
      const fMax = q * (maxV * B - E);
      const maxAbsF = Math.max(1, Math.abs(f0), Math.abs(fMax));
      const yForF = (f: number) => 10 + ph * 0.5 - (f / maxAbsF) * ph * 0.42;

      // Zero-force reference line
      ctx.strokeStyle = isDark ? 'rgba(237,237,237,0.12)' : 'rgba(23,23,23,0.12)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(padL, 10 + ph * 0.5);
      ctx.lineTo(padL + pw, 10 + ph * 0.5);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padL, yForF(f0));
      ctx.lineTo(padL + pw, yForF(fMax));
      ctx.stroke();

      // Zero crossing at v = E/B
      if (vSelect >= 0 && vSelect <= maxV) {
        const vx = padL + (vSelect / maxV) * pw;
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(vx, yForF(0), 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Current particle speed operating point
      const curF = q * (this.config.particleSpeed * B - E);
      const cx = padL + (Math.min(maxV, Math.max(0, this.config.particleSpeed)) / maxV) * pw;
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(cx, yForF(curF), 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = text;
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText(`Net Lorentz Force F_y(v) = q(vB - E)  |  Zero at v = E/B = ${vSelect.toFixed(2)} m/s`, padL + 8, 22);
    } else {
      // Force per unit length vs separation d (1/d hyperbola)
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let dCm = 2; dCm <= 15; dCm += 0.25) {
        const val = 1 / dCm;
        const x = padL + ((dCm - 2) / 13) * pw;
        const y = 10 + ph - (val / 0.5) * ph * 0.9;
        if (dCm === 2) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      const curX = padL + ((this.config.wireSeparation - 2) / 13) * pw;
      const curY = 10 + ph - ((1 / this.config.wireSeparation) / 0.5) * ph * 0.9;
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(curX, curY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = text;
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText('F/L = (μ₀ I₁ I₂) / (2π d)  ∝  1/d', padL + 8, 22);
    }
  }
}
