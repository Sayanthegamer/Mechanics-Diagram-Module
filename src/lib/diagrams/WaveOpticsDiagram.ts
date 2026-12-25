import { PhysicsCanvas } from '../PhysicsCanvas';
import type { WaveOpticsConfig } from '../types';

export function wavelengthToRgb(nm: number): string {
  let r = 0, g = 0, b = 0;
  if (nm >= 380 && nm < 440) { r = -(nm - 440) / 60; b = 1; }
  else if (nm >= 440 && nm < 490) { g = (nm - 440) / 50; b = 1; }
  else if (nm >= 490 && nm < 510) { g = 1; b = -(nm - 510) / 20; }
  else if (nm >= 510 && nm < 580) { r = (nm - 510) / 70; g = 1; }
  else if (nm >= 580 && nm < 645) { r = 1; g = -(nm - 645) / 65; }
  else if (nm >= 645 && nm <= 750) { r = 1; }
  else if (nm < 380) { r = 0.55; b = 1; }
  else { r = 0.8; }
  return `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`;
}

export class WaveOpticsDiagram {
  private pCanvas: PhysicsCanvas;
  private config: WaveOpticsConfig;
  public time: number = 0;

  constructor(pCanvas: PhysicsCanvas, config: WaveOpticsConfig) {
    this.pCanvas = pCanvas;
    this.config = config;
  }

  public setConfig(config: WaveOpticsConfig): void {
    this.config = config;
  }

  public resetState(): void {
    this.time = 0;
  }

  public step(dt: number): void {
    this.time += dt;
  }

  private getYdseMetrics() {
    const lambdaM = this.config.wavelength * 1e-9;
    const dM = this.config.slitSeparation * 1e-3;
    const D = this.config.screenDistance;
    const betaMm = ((lambdaM * D) / dM) * 1e3; // mm
    const slabShiftMm = ((this.config.slabRefractiveIndex - 1) * this.config.slabThickness * 1e-6 * D) / dM * 1e3;
    return { betaMm, slabShiftMm };
  }

  public getTelemetry(): { label: string; value: string }[] {
    if (this.config.mode === 'ydse') {
      const { betaMm, slabShiftMm } = this.getYdseMetrics();
      return [
        { label: 'λ', value: `${this.config.wavelength.toFixed(0)} nm` },
        { label: 'Fringe β', value: `${betaMm.toFixed(2)} mm` },
        { label: 'Slab Shift', value: `${slabShiftMm.toFixed(2)} mm` },
      ];
    } else if (this.config.mode === 'diffraction') {
      const lambdaM = this.config.wavelength * 1e-9;
      const aM = this.config.slitWidth * 1e-3;
      const centralWidthMm = ((2 * lambdaM * this.config.screenDistance) / aM) * 1e3;
      const firstMinDeg = (Math.asin(Math.min(1, lambdaM / aM)) * 180) / Math.PI;
      return [
        { label: 'λ', value: `${this.config.wavelength.toFixed(0)} nm` },
        { label: 'Central Max', value: `${centralWidthMm.toFixed(2)} mm` },
        { label: '1st Min θ₁', value: `${firstMinDeg.toFixed(3)}°` },
      ];
    } else {
      const rad = (this.config.analyzerAngle * Math.PI) / 180;
      let transmitted = 0.5 * Math.cos(rad) ** 2;
      if (this.config.useMiddlePolarizer) {
        const mRad = (this.config.middleAngle * Math.PI) / 180;
        transmitted = 0.5 * Math.cos(mRad) ** 2 * Math.cos(rad - mRad) ** 2;
      }
      return [
        { label: 'Analyzer θ', value: `${this.config.analyzerAngle.toFixed(0)}°` },
        { label: 'I / I₀', value: `${(transmitted * 100).toFixed(1)}%` },
        { label: 'Law', value: 'I = I₁ cos²θ' },
      ];
    }
  }

  public draw(): void {
    const ctx = this.pCanvas.ctx;
    const w = this.pCanvas.canvas.clientWidth;
    const h = this.pCanvas.canvas.clientHeight;
    const isDark = this.pCanvas.theme === 'dark';
    this.pCanvas.clear();

    if (this.config.mode === 'ydse') {
      this.drawYdse(ctx, w, h, isDark);
    } else if (this.config.mode === 'diffraction') {
      this.drawDiffraction(ctx, w, h, isDark);
    } else {
      this.drawPolarization(ctx, w, h, isDark);
    }
  }

  private drawYdse(ctx: CanvasRenderingContext2D, w: number, h: number, isDark: boolean): void {
    const color = wavelengthToRgb(this.config.wavelength);
    const slitX = w * 0.24;
    const screenX = w * 0.78;
    const cy = h * 0.5;
    const slitSepPx = Math.min(h * 0.28, Math.max(24, this.config.slitSeparation * 28));
    const s1y = cy - slitSepPx / 2;
    const s2y = cy + slitSepPx / 2;

    // Animated wavefronts from S1 and S2
    ctx.save();
    ctx.beginPath();
    ctx.rect(slitX, 0, screenX - slitX, h);
    ctx.clip();

    const waveSpacing = Math.max(12, (this.config.wavelength / 550) * 20);
    const phase = (this.time * 42) % waveSpacing;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.2;

    for (let r = phase; r < (screenX - slitX) * 1.2; r += waveSpacing) {
      const alpha = Math.max(0.05, 0.45 * (1 - r / ((screenX - slitX) * 1.2)));
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(slitX, s1y, r, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(slitX, s2y, r, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }
    ctx.restore();

    // Slit barrier
    ctx.fillStyle = isDark ? '#3f3f46' : '#52525b';
    ctx.fillRect(slitX - 4, 10, 8, s1y - 16);
    ctx.fillRect(slitX - 4, s1y + 6, 8, s2y - s1y - 12);
    ctx.fillRect(slitX - 4, s2y + 6, 8, h - s2y - 16);

    // Optional glass slab over S1
    if (this.config.slabThickness > 0.1) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.strokeStyle = '#38bdf8';
      ctx.fillRect(slitX + 6, s1y - 12, 10, 24);
      ctx.strokeRect(slitX + 6, s1y - 12, 10, 24);
    }

    // Incoming plane waves left of slits
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.45;
    for (let x = ((this.time * 42) % waveSpacing); x < slitX - 8; x += waveSpacing) {
      ctx.beginPath();
      ctx.moveTo(x, 24);
      ctx.lineTo(x, h - 24);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Screen fringe band
    const { betaMm, slabShiftMm } = this.getYdseMetrics();
    const mmPerPx = 12 / (h - 40);
    for (let py = 20; py < h - 20; py += 2) {
      const yMm = (cy - py) * mmPerPx;
      const phi = (Math.PI * (yMm - slabShiftMm)) / Math.max(0.1, betaMm);
      const intensity = Math.cos(phi) ** 2;
      ctx.fillStyle = color;
      ctx.globalAlpha = intensity * 0.92;
      ctx.fillRect(screenX, py, 24, 2);
    }
    ctx.globalAlpha = 1;

    // Intensity profile right of screen
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let py = 20; py < h - 20; py += 2) {
      const yMm = (cy - py) * mmPerPx;
      const phi = (Math.PI * (yMm - slabShiftMm)) / Math.max(0.1, betaMm);
      const intensity = Math.cos(phi) ** 2;
      const px = screenX + 34 + intensity * (w - screenX - 54);
      if (py === 20) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  private drawDiffraction(ctx: CanvasRenderingContext2D, w: number, h: number, isDark: boolean): void {
    const color = wavelengthToRgb(this.config.wavelength);
    const slitX = w * 0.24;
    const screenX = w * 0.72;
    const cy = h * 0.5;
    const slitHalfPx = Math.max(6, this.config.slitWidth * 36);

    // Barrier with single slit
    ctx.fillStyle = isDark ? '#3f3f46' : '#52525b';
    ctx.fillRect(slitX - 4, 10, 8, cy - slitHalfPx - 10);
    ctx.fillRect(slitX - 4, cy + slitHalfPx, 8, h - (cy + slitHalfPx) - 10);

    // Huygens secondary wavelets from slit
    const waveSpacing = 18;
    const phase = (this.time * 42) % waveSpacing;
    ctx.save();
    ctx.beginPath();
    ctx.rect(slitX, 0, screenX - slitX, h);
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.1;
    for (let r = phase; r < screenX - slitX; r += waveSpacing) {
      ctx.globalAlpha = 0.25 * (1 - r / (screenX - slitX));
      for (const offset of [-slitHalfPx * 0.6, 0, slitHalfPx * 0.6]) {
        ctx.beginPath();
        ctx.arc(slitX, cy + offset, r, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Screen Fraunhofer diffraction sinc^2 pattern
    const lambdaM = this.config.wavelength * 1e-9;
    const aM = this.config.slitWidth * 1e-3;
    const D = this.config.screenDistance;
    const mmPerPx = 28 / (h - 40);

    for (let py = 20; py < h - 20; py += 2) {
      const yM = ((cy - py) * mmPerPx) * 1e-3;
      const alpha = (Math.PI * aM * yM) / (lambdaM * D);
      const I = Math.abs(alpha) < 1e-4 ? 1 : (Math.sin(alpha) / alpha) ** 2;
      ctx.fillStyle = color;
      ctx.globalAlpha = Math.pow(I, 0.55);
      ctx.fillRect(screenX, py, 22, 2);
    }
    ctx.globalAlpha = 1;

    // Profile curve
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let py = 20; py < h - 20; py += 2) {
      const yM = ((cy - py) * mmPerPx) * 1e-3;
      const alpha = (Math.PI * aM * yM) / (lambdaM * D);
      const I = Math.abs(alpha) < 1e-4 ? 1 : (Math.sin(alpha) / alpha) ** 2;
      const px = screenX + 32 + I * (w - screenX - 52);
      if (py === 20) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  private drawPolarization(ctx: CanvasRenderingContext2D, w: number, h: number, isDark: boolean): void {
    const cy = h * 0.52;
    const x0 = w * 0.12;
    const xPol = w * 0.38;
    const xMid = w * 0.56;
    const xAna = w * 0.74;
    const xEnd = w * 0.92;
    const textColor = isDark ? '#ededed' : '#171717';

    // Optical axis
    ctx.strokeStyle = isDark ? 'rgba(237,237,237,0.18)' : 'rgba(23,23,23,0.18)';
    ctx.beginPath();
    ctx.moveTo(x0, cy);
    ctx.lineTo(xEnd, cy);
    ctx.stroke();

    // Unpolarized wave (multiple planes)
    for (let a = 0; a < 4; a++) {
      const tilt = (a * Math.PI) / 4;
      ctx.strokeStyle = a % 2 === 0 ? '#38bdf8' : '#f59e0b';
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      for (let x = x0; x <= xPol; x += 3) {
        const amp = 28 * Math.sin(0.08 * x - this.time * 5);
        const px = x + amp * Math.cos(tilt) * 0.25;
        const py = cy + amp * Math.sin(tilt);
        if (x === x0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Draw Polarizer (vertical, 0 deg)
    this.drawPolarizerDisk(ctx, xPol, cy, 0, 'Polarizer (0°)', textColor, isDark);

    // Vertically polarized wave after P1
    const segEnd = this.config.useMiddlePolarizer ? xMid : xAna;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = xPol; x <= segEnd; x += 2) {
      const y = cy + 28 * Math.sin(0.08 * x - this.time * 5);
      if (x === xPol) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    let prevAmp = 28;
    let prevAngleDeg = 0;

    if (this.config.useMiddlePolarizer) {
      this.drawPolarizerDisk(ctx, xMid, cy, this.config.middleAngle, `Mid (${this.config.middleAngle.toFixed(0)}°)`, textColor, isDark);
      const mRad = (this.config.middleAngle * Math.PI) / 180;
      prevAmp = 28 * Math.abs(Math.cos(mRad));
      prevAngleDeg = this.config.middleAngle;
      ctx.strokeStyle = '#10b981';
      ctx.beginPath();
      for (let x = xMid; x <= xAna; x += 2) {
        const y = cy + prevAmp * Math.sin(0.08 * x - this.time * 5);
        if (x === xMid) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Analyzer
    this.drawPolarizerDisk(ctx, xAna, cy, this.config.analyzerAngle, `Analyzer (${this.config.analyzerAngle.toFixed(0)}°)`, textColor, isDark);

    // Final transmitted wave
    const diffRad = ((this.config.analyzerAngle - prevAngleDeg) * Math.PI) / 180;
    const finalAmp = prevAmp * Math.abs(Math.cos(diffRad));
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = xAna; x <= xEnd; x += 2) {
      const y = cy + finalAmp * Math.sin(0.08 * x - this.time * 5);
      if (x === xAna) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  private drawPolarizerDisk(ctx: CanvasRenderingContext2D, x: number, y: number, angleDeg: number, label: string, textColor: string, isDark: boolean): void {
    ctx.save();
    ctx.fillStyle = isDark ? 'rgba(237,237,237,0.06)' : 'rgba(23,23,23,0.06)';
    ctx.strokeStyle = isDark ? 'rgba(237,237,237,0.35)' : 'rgba(23,23,23,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y, 14, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Transmission axis indicator
    const rad = (angleDeg * Math.PI) / 180;
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 10 * Math.sin(rad), y - 34 * Math.cos(rad));
    ctx.lineTo(x + 10 * Math.sin(rad), y + 34 * Math.cos(rad));
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y + 64);
    ctx.restore();
  }

  public drawGraph(ctx: CanvasRenderingContext2D, w: number, h: number, theme: 'dark' | 'light'): void {
    const isDark = theme === 'dark';
    const text = isDark ? '#a1a1a6' : '#525252';
    const grid = isDark ? 'rgba(237,237,237,0.08)' : 'rgba(23,23,23,0.08)';
    ctx.clearRect(0, 0, w, h);

    const padL = 40;
    const padB = 22;
    const pw = w - padL - 16;
    const ph = h - padB - 14;
    ctx.strokeStyle = grid;
    ctx.strokeRect(padL, 10, pw, ph);

    const color = this.config.mode === 'polarization' ? '#0ea5e9' : wavelengthToRgb(this.config.wavelength);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();

    if (this.config.mode === 'polarization') {
      const mRad = (this.config.middleAngle * Math.PI) / 180;
      const malusRatio = (deg: number) => {
        const aRad = (deg * Math.PI) / 180;
        if (this.config.useMiddlePolarizer) {
          return 0.5 * Math.cos(mRad) ** 2 * Math.cos(aRad - mRad) ** 2;
        }
        return 0.5 * Math.cos(aRad) ** 2;
      };
      for (let deg = 0; deg <= 180; deg += 2) {
        const I = malusRatio(deg);
        const x = padL + (deg / 180) * pw;
        const y = 10 + ph - (I / 0.5) * ph;
        if (deg === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      const clampedAngle = Math.min(180, Math.max(0, this.config.analyzerAngle));
      const curX = padL + (clampedAngle / 180) * pw;
      const curY = 10 + ph - (malusRatio(clampedAngle) / 0.5) * ph;
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(curX, curY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = text;
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText(
        this.config.useMiddlePolarizer
          ? `3-Polarizer Malus Law: I/I₀ = ½ cos²(${this.config.middleAngle.toFixed(0)}°) cos²(θ - ${this.config.middleAngle.toFixed(0)}°)`
          : "Malus's Law: I/I₀ = ½ cos²θ (0° to 180°)",
        padL + 8,
        22
      );
    } else if (this.config.mode === 'ydse') {
      const { betaMm, slabShiftMm } = this.getYdseMetrics();
      for (let i = 0; i <= 200; i++) {
        const yMm = -6 + (i / 200) * 12;
        const I = Math.cos((Math.PI * (yMm - slabShiftMm)) / Math.max(0.1, betaMm)) ** 2;
        const x = padL + (i / 200) * pw;
        const y = 10 + ph - I * ph * 0.9;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = text;
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText(`YDSE Intensity I(y) = 4I₀ cos²(πdy / λD)  |  β = ${betaMm.toFixed(2)} mm`, padL + 8, 22);
    } else {
      const lambdaM = this.config.wavelength * 1e-9;
      const aM = this.config.slitWidth * 1e-3;
      const D = this.config.screenDistance;
      for (let i = 0; i <= 240; i++) {
        const yM = (-14 + (i / 240) * 28) * 1e-3;
        const alpha = (Math.PI * aM * yM) / (lambdaM * D);
        const I = Math.abs(alpha) < 1e-4 ? 1 : (Math.sin(alpha) / alpha) ** 2;
        const x = padL + (i / 240) * pw;
        const y = 10 + ph - I * ph * 0.92;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = text;
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText('Fraunhofer Single-Slit Diffraction: I(θ) = I₀ (sin α / α)²', padL + 8, 22);
    }
  }
}
