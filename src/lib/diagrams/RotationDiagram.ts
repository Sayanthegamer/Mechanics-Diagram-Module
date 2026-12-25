import { PhysicsCanvas } from '../PhysicsCanvas';
import type { RotationConfig } from '../types';

interface RollingBody {
  name: string;
  formula: string;
  beta: number; // I / (m R^2)
  color: string;
  s: number; // distance along incline (m)
  v: number; // linear velocity (m/s)
  theta: number; // rotation angle (rad)
  finished: boolean;
  finishTime: number | null;
}

export class RotationDiagram {
  private pCanvas: PhysicsCanvas;
  private config: RotationConfig;
  public time: number = 0;

  // Rolling race bodies
  private bodies: RollingBody[] = [];
  private rampLength = 12; // meters

  // Torque & Angular Momentum state
  private angle = 0;
  private omega = 2.0;
  private prevArmRadius = 1.2;
  private angularMomentum = 0;
  private history: { t: number; omega: number; ke: number; L: number }[] = [];

  constructor(pCanvas: PhysicsCanvas, config: RotationConfig) {
    this.pCanvas = pCanvas;
    this.config = config;
    this.resetState();
  }

  public setConfig(config: RotationConfig): void {
    const modeChanged = this.config.mode !== config.mode;
    const prevR = this.config.armRadius;
    const IoldBefore = this.computeInertia(prevR);
    this.config = config;

    if (modeChanged) {
      this.resetState();
      return;
    }

    // Conservation of angular momentum when armRadius changes with zero external torque
    if (config.mode === 'torque-angular' && Math.abs(config.armRadius - prevR) > 1e-4) {
      const Inew = this.computeInertia(config.armRadius);
      if (Math.abs(config.appliedTorque) < 0.05 && Inew > 1e-4) {
        this.omega = (IoldBefore * this.omega) / Inew;
      }
      this.prevArmRadius = config.armRadius;
      this.angularMomentum = Inew * this.omega;
    }
  }

  private computeInertia(r: number): number {
    // Disk (0.5 * M_disk * R_disk^2) + two point masses at distance r
    const diskI = 0.5 * 2.0 * 0.6 * 0.6;
    const massesI = 2 * this.config.mass * r * r;
    return diskI + massesI;
  }

  public resetState(): void {
    this.time = 0;
    this.bodies = [
      { name: 'Solid Sphere', formula: '2/5 mR²', beta: 0.4, color: '#0ea5e9', s: 0, v: 0, theta: 0, finished: false, finishTime: null },
      { name: 'Solid Cylinder', formula: '1/2 mR²', beta: 0.5, color: '#10b981', s: 0, v: 0, theta: 0, finished: false, finishTime: null },
      { name: 'Hollow Sphere', formula: '2/3 mR²', beta: 2 / 3, color: '#f59e0b', s: 0, v: 0, theta: 0, finished: false, finishTime: null },
      { name: 'Thin Ring', formula: 'mR²', beta: 1.0, color: '#f43f5e', s: 0, v: 0, theta: 0, finished: false, finishTime: null },
    ];
    this.angle = 0;
    this.omega = this.config.initialOmega || 2.0;
    this.prevArmRadius = this.config.armRadius || 1.2;
    this.angularMomentum = this.computeInertia(this.prevArmRadius) * this.omega;
    this.history = [];
  }

  public step(dt: number): void {
    this.time += dt;

    if (this.config.mode === 'rolling-race') {
      const rad = (this.config.inclineAngle * Math.PI) / 180;
      const gSin = this.config.gravity * Math.sin(rad);
      const R = Math.max(0.2, this.config.radius);

      let allFinished = true;
      for (const b of this.bodies) {
        if (!b.finished) {
          const a = gSin / (1 + b.beta);
          b.v += a * dt;
          b.s += b.v * dt;
          b.theta += (b.v / R) * dt;
          if (b.s >= this.rampLength) {
            b.s = this.rampLength;
            b.finished = true;
            b.finishTime = this.time;
          } else {
            allFinished = false;
          }
        }
      }
      if (allFinished && this.time > (this.bodies[3].finishTime || 0) + 1.5) {
        this.resetState();
      }
    } else if (this.config.mode === 'torque-angular') {
      const I = this.computeInertia(this.config.armRadius);
      const alpha = this.config.appliedTorque / I;
      // Allow higher cap so angular momentum L stays conserved when armRadius is pulled inward
      this.omega = Math.max(-100, Math.min(100, this.omega + alpha * dt));
      this.angle += this.omega * dt;
      this.angularMomentum = I * this.omega;
      const ke = 0.5 * I * this.omega * this.omega;
      this.history.push({ t: this.time, omega: this.omega, ke, L: this.angularMomentum });
      if (this.history.length > 260) this.history.shift();
    }
  }

  public getTelemetry(): { label: string; value: string }[] {
    if (this.config.mode === 'rolling-race') {
      const rad = (this.config.inclineAngle * Math.PI) / 180;
      const aSphere = (this.config.gravity * Math.sin(rad)) / 1.4;
      const aRing = (this.config.gravity * Math.sin(rad)) / 2.0;
      return [
        { label: 'a (Sphere)', value: `${aSphere.toFixed(2)} m/s²` },
        { label: 'a (Ring)', value: `${aRing.toFixed(2)} m/s²` },
        { label: 'Leader v', value: `${this.bodies[0].v.toFixed(2)} m/s` },
      ];
    } else if (this.config.mode === 'torque-angular') {
      const I = this.computeInertia(this.config.armRadius);
      const ke = 0.5 * I * this.omega * this.omega;
      return [
        { label: 'Inertia I', value: `${I.toFixed(2)} kg·m²` },
        { label: 'ω', value: `${this.omega.toFixed(2)} rad/s` },
        { label: 'L = Iω', value: `${(I * this.omega).toFixed(2)} J·s` },
        { label: 'KE rot', value: `${ke.toFixed(1)} J` },
      ];
    } else {
      const thetaRad = (this.config.inclineAngle * Math.PI) / 180;
      const tanTheta = Math.tan(thetaRad);
      const tanTopple = this.config.blockWidth / Math.max(0.2, this.config.blockHeight);
      const toppleDeg = (Math.atan(tanTopple) * 180) / Math.PI;
      const slideDeg = (Math.atan(this.config.mu) * 180) / Math.PI;
      let status = 'Equilibrium';
      if (tanTheta > tanTopple && tanTheta > this.config.mu) {
        status = toppleDeg < slideDeg ? 'Topples first' : 'Slides first';
      } else if (tanTheta > tanTopple) {
        status = 'Toppling!';
      } else if (tanTheta > this.config.mu) {
        status = 'Sliding!';
      }
      return [
        { label: 'θ_topple', value: `${toppleDeg.toFixed(1)}°` },
        { label: 'θ_slide', value: `${slideDeg.toFixed(1)}°` },
        { label: 'Regime', value: status },
      ];
    }
  }

  public draw(): void {
    const ctx = this.pCanvas.ctx;
    const w = this.pCanvas.canvas.clientWidth;
    const h = this.pCanvas.canvas.clientHeight;
    const isDark = this.pCanvas.theme === 'dark';

    this.pCanvas.clear();

    if (this.config.mode === 'rolling-race') {
      this.drawRollingRace(ctx, w, h, isDark);
    } else if (this.config.mode === 'torque-angular') {
      this.drawTorqueAngular(ctx, w, h, isDark);
    } else {
      this.drawToppling(ctx, w, h, isDark);
    }
  }

  private drawRollingRace(ctx: CanvasRenderingContext2D, w: number, h: number, isDark: boolean): void {
    const padX = 64;
    const laneCount = this.bodies.length;
    const laneH = (h - 60) / laneCount;
    const angleRad = (this.config.inclineAngle * Math.PI) / 180;
    const maxDrop = Math.min(laneH * 0.45, 58);
    const trackRun = w - padX * 2 - 120;
    const actualDrop = Math.min(maxDrop, trackRun * Math.tan(angleRad) * 0.28);

    const textColor = isDark ? '#ededed' : '#171717';
    const mutedColor = isDark ? '#85858b' : '#737373';
    const trackColor = isDark ? 'rgba(237,237,237,0.18)' : 'rgba(23,23,23,0.18)';

    this.bodies.forEach((b, idx) => {
      const yTop = 44 + idx * laneH;
      const xStart = padX + 120;
      const xEnd = w - padX;
      const yStart = yTop + 16;
      const yEnd = yStart + actualDrop;

      // Label column
      ctx.save();
      ctx.fillStyle = textColor;
      ctx.font = '500 12px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(b.name, 20, yStart + 10);
      ctx.fillStyle = mutedColor;
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText(`I = ${b.formula}`, 20, yStart + 26);

      // Incline track line
      ctx.strokeStyle = trackColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(xStart, yStart);
      ctx.lineTo(xEnd, yEnd);
      ctx.stroke();

      // Finish flag line
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = isDark ? 'rgba(237,237,237,0.14)' : 'rgba(23,23,23,0.14)';
      ctx.beginPath();
      ctx.moveTo(xEnd, yEnd - 26);
      ctx.lineTo(xEnd, yEnd + 4);
      ctx.stroke();
      ctx.setLineDash([]);

      // Position along track
      const frac = Math.min(1, b.s / this.rampLength);
      const slopeAngle = Math.atan2(yEnd - yStart, xEnd - xStart);
      const radPx = 15;
      const bx = xStart + frac * (xEnd - xStart) + Math.sin(slopeAngle) * radPx;
      const by = yStart + frac * (yEnd - yStart) - Math.cos(slopeAngle) * radPx;

      // Draw body according to geometry
      ctx.translate(bx, by);
      ctx.rotate(b.theta);
      ctx.strokeStyle = b.color;
      ctx.fillStyle = b.color + '28';
      ctx.lineWidth = b.beta === 1.0 ? 4 : b.beta > 0.6 ? 3 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, radPx, 0, Math.PI * 2);
      if (b.beta <= 0.5) ctx.fill();
      ctx.stroke();

      // Spoke to show rotation
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(radPx - 2, 0);
      ctx.strokeStyle = textColor;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      // Velocity vectors at top (2v), center (v), bottom (0)
      if (this.config.showVelocityVectors && b.v > 0.1) {
        const vScale = Math.min(34, b.v * 3.8);
        const ux = Math.cos(slopeAngle);
        const uy = Math.sin(slopeAngle);
        this.drawMiniArrow(ctx, bx, by, bx + ux * vScale, by + uy * vScale, '#10b981');
        // Top point velocity = 2v (pure rolling without slipping)
        const tx = bx + Math.sin(slopeAngle) * radPx;
        const ty = by - Math.cos(slopeAngle) * radPx;
        this.drawMiniArrow(ctx, tx, ty, tx + ux * vScale * 2.0, ty + uy * vScale * 2.0, '#f59e0b');
      }

      // Finish time or speed tag
      ctx.fillStyle = b.finished ? b.color : mutedColor;
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'right';
      const readout = b.finishTime !== null ? `${b.finishTime.toFixed(2)}s` : `${b.v.toFixed(1)} m/s`;
      ctx.fillText(readout, w - 16, yEnd - 8);
    });
  }

  private drawMiniArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string): void {
    const ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 6 * Math.cos(ang - 0.5), y2 - 6 * Math.sin(ang - 0.5));
    ctx.lineTo(x2 - 6 * Math.cos(ang + 0.5), y2 - 6 * Math.sin(ang + 0.5));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawTorqueAngular(ctx: CanvasRenderingContext2D, w: number, h: number, isDark: boolean): void {
    const cx = w / 2;
    const cy = h / 2;
    const maxR = Math.min(w, h) * 0.36;
    const armPx = (this.config.armRadius / 2.5) * maxR;
    const textColor = isDark ? '#ededed' : '#171717';
    const mutedColor = isDark ? '#85858b' : '#737373';

    // Reference circles
    ctx.save();
    ctx.strokeStyle = isDark ? 'rgba(237,237,237,0.08)' : 'rgba(23,23,23,0.08)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, armPx, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Central flywheel disk
    ctx.fillStyle = isDark ? '#232325' : '#e4e4e7';
    ctx.strokeStyle = isDark ? 'rgba(237,237,237,0.22)' : 'rgba(23,23,23,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rotating rod & sliding masses
    ctx.translate(cx, cy);
    ctx.rotate(this.angle);

    ctx.strokeStyle = isDark ? '#a1a1a6' : '#525252';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-maxR, 0);
    ctx.lineTo(maxR, 0);
    ctx.stroke();

    // Two sliding masses at +/- armPx
    for (const sign of [-1, 1]) {
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.arc(sign * armPx, 0, 12 + this.config.mass * 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isDark ? '#ededed' : '#171717';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Tangential torque force vector if torque != 0
      if (Math.abs(this.config.appliedTorque) > 0.1) {
        const fLen = Math.min(60, Math.abs(this.config.appliedTorque) * 5) * Math.sign(this.config.appliedTorque) * sign;
        this.drawMiniArrow(ctx, sign * armPx, 0, sign * armPx, fLen, '#f43f5e');
      }
    }

    // Center pivot
    ctx.fillStyle = textColor;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Angular velocity arc & readout
    ctx.fillStyle = textColor;
    ctx.font = '12px JetBrains Mono, monospace';
    ctx.textAlign = 'left';
    const I = this.computeInertia(this.config.armRadius);
    ctx.fillText(`I = ${I.toFixed(2)} kg·m²   |   L = ${(I * this.omega).toFixed(2)} J·s`, 20, 28);
    ctx.fillStyle = mutedColor;
    ctx.fillText(
      Math.abs(this.config.appliedTorque) < 0.05
        ? 'Zero net torque: L conserved (pull r inward → ω increases)'
        : `External torque τ = ${this.config.appliedTorque.toFixed(1)} N·m → α = ${(this.config.appliedTorque / I).toFixed(2)} rad/s²`,
      20,
      46
    );
  }

  private drawToppling(ctx: CanvasRenderingContext2D, w: number, h: number, isDark: boolean): void {
    const cx = w * 0.5;
    const cy = h * 0.62;
    const thetaRad = (this.config.inclineAngle * Math.PI) / 180;
    const rampLen = Math.min(w, h) * 0.68;
    const scale = 38;
    const bw = this.config.blockWidth * scale;
    const bh = this.config.blockHeight * scale;
    const textColor = isDark ? '#ededed' : '#171717';

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-thetaRad);

    // Draw incline plane surface
    ctx.strokeStyle = isDark ? 'rgba(237,237,237,0.35)' : 'rgba(23,23,23,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-rampLen / 2, 0);
    ctx.lineTo(rampLen / 2, 0);
    ctx.stroke();

    // Check toppling vs sliding condition (must match telemetry)
    const tanTheta = Math.tan(thetaRad);
    const tanTopple = this.config.blockWidth / Math.max(0.2, this.config.blockHeight);
    const toppleDeg = (Math.atan(tanTopple) * 180) / Math.PI;
    const slideDeg = (Math.atan(this.config.mu) * 180) / Math.PI;
    const isToppling = tanTheta > tanTopple && (tanTheta <= this.config.mu || toppleDeg < slideDeg);
    const isSliding = tanTheta > this.config.mu && !isToppling;
    const shiftX = (this.config.blockHeight / 2) * tanTheta * scale; // Normal force shift toward downhill edge
    const tiltAnim = isToppling ? Math.min(0.45, ((this.time * 1.4) % 1.2) * 0.45) : 0;
    const slideOffset = isSliding ? -(((this.time * 55) % (rampLen * 0.35))) : 0;

    // Draw block (pivot around downhill bottom-left corner if toppling, translate downhill if sliding)
    ctx.save();
    ctx.translate(-bw / 2 + slideOffset, 0);
    ctx.rotate(-tiltAnim);
    ctx.fillStyle = isToppling
      ? 'rgba(244, 63, 94, 0.22)'
      : isSliding
        ? 'rgba(245, 158, 11, 0.22)'
        : 'rgba(14, 165, 233, 0.22)';
    ctx.strokeStyle = isToppling ? '#f43f5e' : isSliding ? '#f59e0b' : '#0ea5e9';
    ctx.lineWidth = 2;
    ctx.fillRect(0, -bh, bw, bh);
    ctx.strokeRect(0, -bh, bw, bh);

    // Center of Mass dot
    ctx.fillStyle = textColor;
    ctx.beginPath();
    ctx.arc(bw / 2, -bh / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Normal force N shifted by x = (h/2) tan(theta)
    const clampedShift = Math.min(bw / 2, shiftX);
    this.drawMiniArrow(ctx, slideOffset - clampedShift, 0, slideOffset - clampedShift, -68, '#10b981');
    ctx.fillStyle = '#10b981';
    ctx.font = '11px JetBrains Mono, monospace';
    ctx.fillText('N', slideOffset - clampedShift + 8, -56);

    // Friction force up the incline
    this.drawMiniArrow(ctx, 0, -2, 56, -2, '#f59e0b');
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('f_s', 44, -10);

    // Weight mg vertically downward in world frame
    const gx = -Math.sin(thetaRad) * 80;
    const gy = Math.cos(thetaRad) * 80;
    this.drawMiniArrow(ctx, 0, -bh / 2, gx, -bh / 2 + gy, '#f43f5e');
    ctx.fillStyle = '#f43f5e';
    ctx.fillText('mg', gx - 22, -bh / 2 + gy);

    ctx.restore();

    // Info caption
    ctx.fillStyle = textColor;
    ctx.font = '12px JetBrains Mono, monospace';
    ctx.fillText(
      `Shift x = (h/2)tanθ = ${((this.config.blockHeight / 2) * tanTheta).toFixed(2)} m  (edge at b/2 = ${(this.config.blockWidth / 2).toFixed(2)} m)`,
      20,
      28
    );
  }

  public drawGraph(ctx: CanvasRenderingContext2D, w: number, h: number, theme: 'dark' | 'light'): void {
    const isDark = theme === 'dark';
    const text = isDark ? '#a1a1a6' : '#525252';
    const grid = isDark ? 'rgba(237,237,237,0.07)' : 'rgba(23,23,23,0.08)';
    ctx.clearRect(0, 0, w, h);

    if (this.config.mode === 'rolling-race') {
      // Bar chart: Translational vs Rotational KE fraction for each body
      const padL = 110;
      const padR = 24;
      const barW = w - padL - padR;
      const rowH = (h - 24) / this.bodies.length;

      this.bodies.forEach((b, i) => {
        const y = 14 + i * rowH;
        const transFrac = 1 / (1 + b.beta);
        const rotFrac = b.beta / (1 + b.beta);

        ctx.fillStyle = text;
        ctx.font = '11px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(b.name, 14, y + rowH * 0.52);

        const bh = Math.min(18, rowH * 0.52);
        const by = y + (rowH - bh) / 2;
        ctx.fillStyle = '#0ea5e9';
        ctx.fillRect(padL, by, barW * transFrac, bh);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(padL + barW * transFrac, by, barW * rotFrac, bh);

        ctx.fillStyle = '#ffffff';
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.fillText(`Trans ${(transFrac * 100).toFixed(0)}%`, padL + 6, by + bh * 0.72);
        ctx.fillText(`Rot ${(rotFrac * 100).toFixed(0)}%`, padL + barW * transFrac + 6, by + bh * 0.72);
      });
    } else if (this.config.mode === 'torque-angular') {
      // Plot omega(t) and KE_rot(t)
      const pad = 32;
      ctx.strokeStyle = grid;
      ctx.beginPath();
      ctx.moveTo(pad, h / 2);
      ctx.lineTo(w - 12, h / 2);
      ctx.stroke();

      if (this.history.length > 2) {
        const maxW = Math.max(8, ...this.history.map((p) => Math.abs(p.omega)));
        ctx.strokeStyle = '#0ea5e9';
        ctx.lineWidth = 2;
        ctx.beginPath();
        this.history.forEach((p, idx) => {
          const x = pad + (idx / (this.history.length - 1)) * (w - pad - 16);
          const y = h / 2 - (p.omega / maxW) * (h * 0.38);
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
      }
      ctx.fillStyle = '#0ea5e9';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText('ω(t) rad/s', pad + 6, 18);
    } else {
      // Phase diagram of mu vs b/h showing Sliding vs Toppling boundary
      const padL = 44;
      const padB = 26;
      const plotW = w - padL - 20;
      const plotH = h - padB - 16;
      ctx.strokeStyle = grid;
      ctx.strokeRect(padL, 12, plotW, plotH);

      // Diagonal mu = b/h
      ctx.strokeStyle = '#f59e0b';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(padL, 12 + plotH);
      ctx.lineTo(padL + plotW, 12);
      ctx.stroke();
      ctx.setLineDash([]);

      const ratio = Math.min(2, this.config.blockWidth / Math.max(0.2, this.config.blockHeight));
      const muVal = Math.min(2, this.config.mu);
      const px = padL + (ratio / 2) * plotW;
      const py = 12 + plotH - (muVal / 2) * plotH;

      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = text;
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText('Topples first (μ > b/h)', padL + 8, 26);
      ctx.fillText('Slides first (μ < b/h)', padL + plotW - 140, 12 + plotH - 8);
    }
  }
}
