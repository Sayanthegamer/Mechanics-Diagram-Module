import { PhysicsCanvas } from '../PhysicsCanvas';
import type { SolidsThermalConfig } from '../types';

interface Wavefront {
  x: number;
  y: number;
  t0: number;
}

export class SolidsThermalDiagram {
  private pCanvas: PhysicsCanvas;
  private config: SolidsThermalConfig;
  public time: number = 0;

  // Doppler state
  private sourceX = 0.2;
  private wavefronts: Wavefront[] = [];
  private lastEmit = 0;

  // Potential well particle
  private px = 0.6;
  private pv = 0;

  constructor(pCanvas: PhysicsCanvas, config: SolidsThermalConfig) {
    this.pCanvas = pCanvas;
    this.config = config;
    this.resetState();
  }

  public setConfig(config: SolidsThermalConfig): void {
    const modeChanged = this.config.mode !== config.mode;
    this.config = config;
    if (modeChanged) this.resetState();
  }

  public resetState(): void {
    this.time = 0;
    this.sourceX = 0.25;
    this.wavefronts = [];
    this.lastEmit = 0;
    this.px = -1.2;
    this.pv = 0;
  }

  // Double-well / anharmonic potential U(x) = D * (0.18*x^4 - 0.72*x^2 + 0.72)
  private potentialU(x: number): number {
    const D = this.config.wellDepth || 10;
    return D * (0.18 * Math.pow(x, 4) - 0.72 * x * x + 0.72);
  }

  private forceFromU(x: number): number {
    const D = this.config.wellDepth || 10;
    return -D * (0.72 * Math.pow(x, 3) - 1.44 * x);
  }

  public step(dt: number): void {
    this.time += dt;

    if (this.config.mode === 'doppler') {
      const vScale = 0.00055;
      this.sourceX += this.config.sourceSpeed * vScale * dt;
      if (this.sourceX > 0.92) {
        this.sourceX = 0.12;
        this.wavefronts = [];
      }
      if (this.time - this.lastEmit > 0.18) {
        this.lastEmit = this.time;
        this.wavefronts.push({ x: this.sourceX, y: 0.5, t0: this.time });
        if (this.wavefronts.length > 26) this.wavefronts.shift();
      }
    } else if (this.config.mode === 'potential-well') {
      // Integrate particle in U(x) with symplectic-style energy tracking
      const sub = 6;
      const h = dt / sub;
      for (let i = 0; i < sub; i++) {
        const f = this.forceFromU(this.px) - (this.config.damping || 0) * this.pv;
        this.pv += f * h;
        this.px += this.pv * h;
        // Undamped: preserve target totalEnergy without stalling in forbidden region
        if ((this.config.damping || 0) < 0.01) {
          const u = this.potentialU(this.px);
          const targetK = this.config.totalEnergy - u;
          if (targetK <= 0) {
            // Reflect cleanly back down the potential slope toward the allowed region
            const slopeF = this.forceFromU(this.px);
            this.pv = Math.sign(slopeF || -this.px) * 0.05;
            this.px += Math.sign(slopeF || -this.px) * 0.005;
          } else {
            const speed = Math.sqrt(2 * targetK);
            const dir = Math.abs(this.pv) > 1e-4 ? Math.sign(this.pv) : Math.sign(this.forceFromU(this.px) || 1);
            this.pv = dir * speed;
          }
        }
      }
    }
  }

  public getTelemetry(): { label: string; value: string }[] {
    if (this.config.mode === 'stress-strain') {
      const stressMPa = (this.config.appliedLoad * 1000) / Math.max(1, this.config.wireArea); // N/mm^2 = MPa
      const strain = stressMPa / (this.config.youngsModulus * 1000);
      const energyDensity = 0.5 * stressMPa * 1e6 * strain; // J/m^3
      return [
        { label: 'Stress σ', value: `${stressMPa.toFixed(1)} MPa` },
        { label: 'Strain ε', value: `${(strain * 1000).toFixed(3)} ×10⁻³` },
        { label: 'u = ½σε', value: `${(energyDensity / 1000).toFixed(1)} kJ/m³` },
      ];
    } else if (this.config.mode === 'conduction') {
      const R1 = this.config.l1 / Math.max(1, this.config.k1);
      const R2 = this.config.l2 / Math.max(1, this.config.k2);
      const H = (this.config.tHot - this.config.tCold) / (R1 + R2);
      const tJunction = this.config.tHot - H * R1;
      return [
        { label: 'Junction T_J', value: `${tJunction.toFixed(1)} °C` },
        { label: 'Heat Flux H/A', value: `${(H / 1000).toFixed(2)} kW/m²` },
        { label: 'R_total', value: `${((R1 + R2) * 1000).toFixed(2)} mK·m²/W` },
      ];
    } else if (this.config.mode === 'doppler') {
      const v = this.config.waveSpeed;
      const vs = this.config.sourceSpeed;
      const vo = this.config.observerSpeed;
      const mach = vs / v;
      const fApproach = vs < v && v + vo > 0 ? this.config.sourceFreq * ((v + vo) / (v - vs)) : vs >= v ? Infinity : 0;
      const fRecede = v - vo > 0 ? this.config.sourceFreq * ((v - vo) / (v + vs)) : 0;
      return [
        { label: 'Mach vs/v', value: `${mach.toFixed(2)} M` },
        { label: 'f_approach', value: isFinite(fApproach) ? `${fApproach.toFixed(0)} Hz` : 'Sonic Boom!' },
        { label: 'f_recede', value: `${fRecede.toFixed(0)} Hz` },
      ];
    } else {
      const u = this.potentialU(this.px);
      const k = 0.5 * this.pv * this.pv;
      return [
        { label: 'Position x', value: `${this.px.toFixed(2)} m` },
        { label: 'U(x)', value: `${u.toFixed(2)} J` },
        { label: 'K(x)', value: `${k.toFixed(2)} J` },
      ];
    }
  }

  public draw(): void {
    const ctx = this.pCanvas.ctx;
    const w = this.pCanvas.canvas.clientWidth;
    const h = this.pCanvas.canvas.clientHeight;
    const isDark = this.pCanvas.theme === 'dark';
    this.pCanvas.clear();

    if (this.config.mode === 'stress-strain') {
      this.drawStressStrain(ctx, w, h, isDark);
    } else if (this.config.mode === 'conduction') {
      this.drawConduction(ctx, w, h, isDark);
    } else if (this.config.mode === 'doppler') {
      this.drawDoppler(ctx, w, h, isDark);
    } else {
      this.drawPotentialWell(ctx, w, h, isDark);
    }
  }

  private drawStressStrain(ctx: CanvasRenderingContext2D, w: number, h: number, isDark: boolean): void {
    const cx = w * 0.32;
    const topY = 36;
    const baseLen = h * 0.44;
    const stressMPa = (this.config.appliedLoad * 1000) / Math.max(1, this.config.wireArea);
    const strain = stressMPa / (this.config.youngsModulus * 1000);
    const yieldStress = 250; // MPa
    const fractureStress = 420; // MPa
    const isBroken = stressMPa >= fractureStress;
    const stretchPx = Math.min(72, strain * 18000);
    const textColor = isDark ? '#ededed' : '#171717';

    // Ceiling clamp
    ctx.fillStyle = isDark ? '#3f3f46' : '#a1a1aa';
    ctx.fillRect(cx - 48, topY - 12, 96, 12);

    // Wire
    const wireW = Math.max(2, Math.min(10, Math.sqrt(this.config.wireArea) * 1.4));
    ctx.strokeStyle = isBroken ? '#f43f5e' : stressMPa > yieldStress ? '#f59e0b' : '#0ea5e9';
    ctx.lineWidth = wireW;
    ctx.beginPath();
    if (isBroken) {
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx, topY + baseLen * 0.45);
      ctx.moveTo(cx, topY + baseLen * 0.62);
      ctx.lineTo(cx, topY + baseLen + stretchPx);
    } else {
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx, topY + baseLen + stretchPx);
    }
    ctx.stroke();

    // Hanging load mass
    const massY = topY + baseLen + stretchPx;
    ctx.fillStyle = isDark ? '#27272a' : '#e4e4e7';
    ctx.strokeStyle = textColor;
    ctx.lineWidth = 1.8;
    ctx.fillRect(cx - 28, massY, 56, 36);
    ctx.strokeRect(cx - 28, massY, 56, 36);
    ctx.fillStyle = textColor;
    ctx.font = '11px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${this.config.appliedLoad.toFixed(1)} kN`, cx, massY + 22);

    // Right panel: Stress regime readout
    const rx = w * 0.56;
    ctx.textAlign = 'left';
    ctx.font = '500 13px Inter, sans-serif';
    ctx.fillText('Mechanical Regime', rx, 56);
    const regime = isBroken
      ? 'Fractured (σ ≥ σ_ult)'
      : stressMPa > yieldStress
      ? 'Plastic Deformation (Permanent Set)'
      : 'Elastic / Hookean Region (σ = Yε)';
    ctx.fillStyle = isBroken ? '#f43f5e' : stressMPa > yieldStress ? '#f59e0b' : '#10b981';
    ctx.font = '12px JetBrains Mono, monospace';
    ctx.fillText(regime, rx, 80);

    ctx.fillStyle = textColor;
    ctx.fillText(`Young's Modulus Y = ${this.config.youngsModulus} GPa`, rx, 114);
    ctx.fillText(`Cross-section A   = ${this.config.wireArea} mm²`, rx, 136);
    ctx.fillText(`Elongation ΔL/L   = ${(strain * 100).toFixed(3)} %`, rx, 158);
  }

  private drawConduction(ctx: CanvasRenderingContext2D, w: number, h: number, isDark: boolean): void {
    const padX = w * 0.14;
    const rodW = w * 0.72;
    const rodH = 74;
    const cy = h * 0.5;
    const totalL = this.config.l1 + this.config.l2;
    const w1 = (this.config.l1 / totalL) * rodW;
    const w2 = (this.config.l2 / totalL) * rodW;

    const R1 = this.config.l1 / Math.max(1, this.config.k1);
    const R2 = this.config.l2 / Math.max(1, this.config.k2);
    const tJ = this.config.tHot - ((this.config.tHot - this.config.tCold) * R1) / (R1 + R2);
    const textColor = isDark ? '#ededed' : '#171717';

    // Hot reservoir (left)
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(padX - 34, cy - rodH / 2 - 12, 34, rodH + 24);
    // Cold reservoir (right)
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(padX + rodW, cy - rodH / 2 - 12, 34, rodH + 24);

    // Slab 1 gradient
    const g1 = ctx.createLinearGradient(padX, 0, padX + w1, 0);
    g1.addColorStop(0, '#ef4444');
    g1.addColorStop(1, '#f59e0b');
    ctx.fillStyle = g1;
    ctx.fillRect(padX, cy - rodH / 2, w1, rodH);

    // Slab 2 gradient
    const g2 = ctx.createLinearGradient(padX + w1, 0, padX + rodW, 0);
    g2.addColorStop(0, '#f59e0b');
    g2.addColorStop(1, '#0ea5e9');
    ctx.fillStyle = g2;
    ctx.fillRect(padX + w1, cy - rodH / 2, w2, rodH);

    // Junction divider
    ctx.strokeStyle = isDark ? '#ededed' : '#171717';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX + w1, cy - rodH / 2 - 8);
    ctx.lineTo(padX + w1, cy + rodH / 2 + 8);
    ctx.stroke();

    // Animated heat flux dots (respect direction of T_H - T_C)
    const rawFlux = ((this.config.tHot - this.config.tCold) / (R1 + R2)) * 0.004;
    const speed = Math.abs(rawFlux) < 1e-2 ? 0 : Math.sign(rawFlux) * Math.max(15, Math.min(80, Math.abs(rawFlux)));
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 8; i++) {
      const rawFrac = (this.time * speed * 0.08 + i / 8) % 1;
      const frac = rawFrac < 0 ? rawFrac + 1 : rawFrac;
      ctx.beginPath();
      ctx.arc(padX + frac * rodW, cy + Math.sin(i * 2.3) * 18, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Labels
    ctx.fillStyle = textColor;
    ctx.font = '11px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`T_H = ${this.config.tHot}°C`, padX - 17, cy - rodH / 2 - 20);
    ctx.fillText(`T_C = ${this.config.tCold}°C`, padX + rodW + 17, cy - rodH / 2 - 20);
    ctx.fillText(`T_J = ${tJ.toFixed(1)}°C`, padX + w1, cy - rodH / 2 - 16);
    ctx.fillText(`k₁=${this.config.k1}, L₁=${this.config.l1}m`, padX + w1 / 2, cy + rodH / 2 + 22);
    ctx.fillText(`k₂=${this.config.k2}, L₂=${this.config.l2}m`, padX + w1 + w2 / 2, cy + rodH / 2 + 22);
  }

  private drawDoppler(ctx: CanvasRenderingContext2D, w: number, h: number, isDark: boolean): void {
    const vScale = 0.00055 * w;
    const textColor = isDark ? '#ededed' : '#171717';

    // Expanding circular wavefronts
    for (const wf of this.wavefronts) {
      const age = this.time - wf.t0;
      const r = age * this.config.waveSpeed * vScale;
      const alpha = Math.max(0.05, 0.7 - r / (w * 0.8));
      ctx.strokeStyle = `rgba(14, 165, 233, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(wf.x * w, wf.y * h, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Source
    const sx = this.sourceX * w;
    const sy = h * 0.5;
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(sx, sy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = textColor;
    ctx.font = '11px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`Source (${this.config.sourceSpeed} m/s)`, sx, sy - 14);

    // Observer on right
    const ox = w * 0.85;
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(ox, sy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = textColor;
    ctx.fillText('Observer', ox, sy + 20);
  }

  private drawPotentialWell(ctx: CanvasRenderingContext2D, w: number, h: number, isDark: boolean): void {
    const padL = 48;
    const padR = 28;
    const padT = 26;
    const padB = 34;
    const pw = w - padL - padR;
    const ph = h - padT - padB;
    const maxE = Math.max(this.config.wellDepth * 1.4, this.config.totalEnergy * 1.2, 12);
    const textColor = isDark ? '#ededed' : '#171717';

    const toX = (x: number) => padL + ((x + 2.4) / 4.8) * pw;
    const toY = (e: number) => padT + ph - (e / maxE) * ph;

    // U(x) curve
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= 160; i++) {
      const x = -2.4 + (i / 160) * 4.8;
      const u = this.potentialU(x);
      const sx = toX(x);
      const sy = Math.max(padT, toY(u));
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Particle on curve
    const u = this.potentialU(this.px);
    const kInst = 0.5 * this.pv * this.pv;
    const eDisplay = (this.config.damping || 0) >= 0.01 ? u + kInst : this.config.totalEnergy;
    const ey = toY(eDisplay);
    ctx.strokeStyle = '#10b981';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(padL, ey);
    ctx.lineTo(padL + pw, ey);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#10b981';
    ctx.font = '11px JetBrains Mono, monospace';
    ctx.fillText(
      (this.config.damping || 0) >= 0.01
        ? `Live E(t) = ${eDisplay.toFixed(1)} J`
        : `Total E = ${eDisplay.toFixed(1)} J`,
      padL + 8,
      Math.max(padT + 12, ey - 6)
    );

    const pxScr = toX(this.px);
    const pyScr = toY(u);

    // Kinetic energy vertical bar from U(x) up to displayed energy line
    if (eDisplay > u) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pxScr, pyScr);
      ctx.lineTo(pxScr, ey);
      ctx.stroke();
    }

    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(pxScr, pyScr, 6.5, 0, Math.PI * 2);
    ctx.fill();

    // Equilibria markers
    ctx.fillStyle = textColor;
    ctx.font = '10px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Unstable eq.', toX(0), toY(this.potentialU(0)) - 10);
    ctx.fillText('Stable', toX(-1.41), toY(0) + 14);
    ctx.fillText('Stable', toX(1.41), toY(0) + 14);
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

    if (this.config.mode === 'stress-strain') {
      // Canonical ductile metal stress-strain curve
      const p0 = { x: padL, y: 10 + ph };
      const p1 = { x: padL + pw * 0.25, y: 10 + ph * 0.38 }; // Proportional / yield (~250 MPa)
      const p2 = { x: padL + pw * 0.45, y: 10 + ph * 0.14 }; // Control point
      const p3 = { x: padL + pw * 0.72, y: 10 + ph * 0.18 }; // UTS (~420 MPa)
      const p4 = { x: padL + pw * 0.88, y: 10 + ph * 0.34 }; // Fracture
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.quadraticCurveTo(p2.x, p2.y, p3.x, p3.y);
      ctx.lineTo(p4.x, p4.y);
      ctx.stroke();

      const stressMPa = (this.config.appliedLoad * 1000) / Math.max(1, this.config.wireArea);
      let dotX = p0.x;
      let dotY = p0.y;
      if (stressMPa <= 250) {
        const t = Math.max(0, stressMPa / 250);
        dotX = p0.x + (p1.x - p0.x) * t;
        dotY = p0.y + (p1.y - p0.y) * t;
      } else if (stressMPa <= 420) {
        const t = (stressMPa - 250) / (420 - 250);
        const omt = 1 - t;
        dotX = omt * omt * p1.x + 2 * omt * t * p2.x + t * t * p3.x;
        dotY = omt * omt * p1.y + 2 * omt * t * p2.y + t * t * p3.y;
      } else {
        const t = Math.min(1, (stressMPa - 420) / 180);
        dotX = p3.x + (p4.x - p3.x) * t;
        dotY = p3.y + (p4.y - p3.y) * t;
      }
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(dotX, dotY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = text;
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText('Stress σ vs Strain ε  (Hookean Linear → Yield → UTS → Fracture)', padL + 8, 22);
    } else if (this.config.mode === 'conduction') {
      // Temperature profile T(x) across composite rod
      const totalL = this.config.l1 + this.config.l2;
      const R1 = this.config.l1 / Math.max(1, this.config.k1);
      const R2 = this.config.l2 / Math.max(1, this.config.k2);
      const tJ = this.config.tHot - ((this.config.tHot - this.config.tCold) * R1) / (R1 + R2);
      const tMin = Math.min(0, this.config.tCold);
      const tMax = Math.max(120, this.config.tHot);
      const yT = (t: number) => 10 + ph - ((t - tMin) / (tMax - tMin)) * ph;

      const xJ = padL + (this.config.l1 / totalL) * pw;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(padL, yT(this.config.tHot));
      ctx.lineTo(xJ, yT(tJ));
      ctx.lineTo(padL + pw, yT(this.config.tCold));
      ctx.stroke();

      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.arc(xJ, yT(tJ), 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = text;
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText(`Steady-State Temperature Gradient T(x)  |  Junction T_J = ${tJ.toFixed(1)}°C`, padL + 8, 22);
    } else if (this.config.mode === 'doppler') {
      // Observed frequency vs source speed (including observer speed v_o and Mach 1 asymptote)
      const v = this.config.waveSpeed;
      const vo = this.config.observerSpeed;
      const maxVs = 420;
      const maxF = Math.max(1, this.config.sourceFreq * 4);
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      ctx.beginPath();
      let started = false;
      for (let vs = 0; vs < v - 2; vs += 3) {
        const fApp = Math.max(0, this.config.sourceFreq * ((v + vo) / (v - vs)));
        const x = padL + (vs / maxVs) * pw;
        const y = 10 + ph - Math.min(1, fApp / maxF) * ph;
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Mach 1 vertical asymptote line
      const machX = padL + (v / maxVs) * pw;
      ctx.strokeStyle = isDark ? 'rgba(244,63,94,0.45)' : 'rgba(244,63,94,0.55)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(machX, 10);
      ctx.lineTo(machX, 10 + ph);
      ctx.stroke();
      ctx.setLineDash([]);

      // Active source speed marker
      if (this.config.sourceSpeed < v - 2) {
        const curF = Math.max(0, this.config.sourceFreq * ((v + vo) / (v - this.config.sourceSpeed)));
        const cx = padL + (Math.min(maxVs, Math.max(0, this.config.sourceSpeed)) / maxVs) * pw;
        const cy = 10 + ph - Math.min(1, curF / maxF) * ph;
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = text;
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText(`Approaching f' = f·(v+v_o)/(v-v_s)  |  Mach 1 at ${v} m/s`, padL + 8, 22);
    } else {
      // Force F(x) = -dU/dx
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const x = -2.2 + (i / 140) * 4.4;
        const f = this.forceFromU(x);
        const sx = padL + (i / 140) * pw;
        const sy = 10 + ph / 2 - Math.max(-1, Math.min(1, f / 35)) * (ph * 0.44);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.fillStyle = text;
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText('Restoring Force F(x) = -dU/dx  (Zero crossings = Equilibrium points)', padL + 8, 22);
    }
  }
}
