import { PhysicsCanvas } from '../PhysicsCanvas';
import type { ModernPhysicsConfig } from '../types';
import { wavelengthToRgb } from './WaveOpticsDiagram';

interface Electron {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface Nucleus {
  x: number;
  y: number;
  decayed: boolean;
  flash: number;
}

export class ModernPhysicsDiagram {
  private pCanvas: PhysicsCanvas;
  private config: ModernPhysicsConfig;
  public time: number = 0;

  // Photoelectric
  private electrons: Electron[] = [];
  private spawnAccum = 0;

  // Bohr
  private orbitAngle = 0;
  private photonProgress = 0;

  // Radioactivity
  private nuclei: Nucleus[] = [];
  private decayHistory: { t: number; n: number }[] = [];

  constructor(pCanvas: PhysicsCanvas, config: ModernPhysicsConfig) {
    this.pCanvas = pCanvas;
    this.config = config;
    this.resetState();
  }

  public setConfig(config: ModernPhysicsConfig): void {
    const modeChanged = this.config.mode !== config.mode;
    const nChanged = this.config.initialNuclei !== config.initialNuclei;
    this.config = config;
    if (modeChanged || (config.mode === 'radioactivity' && nChanged)) {
      this.resetState();
    }
  }

  public resetState(): void {
    this.time = 0;
    this.electrons = [];
    this.spawnAccum = 0;
    this.orbitAngle = 0;
    this.photonProgress = 0;

    // Build grid of nuclei
    const count = Math.max(36, Math.min(256, Math.round(this.config.initialNuclei || 144)));
    const cols = Math.ceil(Math.sqrt(count * 1.6));
    const rows = Math.ceil(count / cols);
    this.nuclei = [];
    for (let i = 0; i < count; i++) {
      this.nuclei.push({
        x: (i % cols) / Math.max(1, cols - 1),
        y: Math.floor(i / cols) / Math.max(1, rows - 1),
        decayed: false,
        flash: 0,
      });
    }
    this.decayHistory = [{ t: 0, n: count }];
  }

  private getPhotoelectricValues() {
    const photonEv = 1240 / Math.max(100, this.config.wavelength);
    const phi = this.config.metalWorkFunction;
    const kMax = Math.max(0, photonEv - phi);
    const stoppingV = kMax; // numerically equal in Volts for eV
    const emitted = photonEv > phi;
    const current = emitted && this.config.collectorVoltage > -stoppingV
      ? (this.config.intensity / 100) * Math.min(1, (this.config.collectorVoltage + stoppingV) / (stoppingV + 1.2))
      : 0;
    return { photonEv, phi, kMax, stoppingV, emitted, current };
  }

  private getBohrValues() {
    const ni = Math.max(1, Math.round(this.config.nInitial));
    const nf = Math.max(1, Math.round(this.config.nFinal));
    const Ei = -13.6 / (ni * ni);
    const Ef = -13.6 / (nf * nf);
    const dE = Math.abs(Ei - Ef);
    const lambdaNm = dE > 1e-4 ? 1240 / dE : Infinity;
    const low = Math.min(ni, nf);
    const series = low === 1 ? 'Lyman (UV)' : low === 2 ? 'Balmer (Visible)' : low === 3 ? 'Paschen (IR)' : 'Brackett/Pfund (IR)';
    return { ni, nf, Ei, Ef, dE, lambdaNm, series, isEmission: ni > nf };
  }

  public step(dt: number): void {
    this.time += dt;

    if (this.config.mode === 'photoelectric') {
      const { kMax, emitted } = this.getPhotoelectricValues();
      if (emitted) {
        this.spawnAccum += dt * (this.config.intensity / 12);
        while (this.spawnAccum >= 1) {
          this.spawnAccum -= 1;
          const v0 = Math.sqrt(kMax) * 140 * (0.65 + 0.35 * Math.random());
          this.electrons.push({
            x: 0.22,
            y: 0.3 + Math.random() * 0.4,
            vx: v0,
            vy: (Math.random() - 0.5) * 24,
          });
        }
      }
      // Acceleration from collector voltage calibrated so V_stop = K_max/e matches tube length Δx = 0.56 * 420
      const accel = this.config.collectorVoltage * ((140 * 140) / (2 * 0.56 * 420));
      for (const e of this.electrons) {
        e.vx += accel * dt;
        e.x += (e.vx * dt) / 420;
        e.y += (e.vy * dt) / 300;
      }
      this.electrons = this.electrons.filter((e) => e.x >= 0.2 && e.x <= 0.8 && e.y >= 0.12 && e.y <= 0.88);
    } else if (this.config.mode === 'bohr') {
      const nOrb = Math.max(1, this.config.nFinal);
      this.orbitAngle += (3.6 / (nOrb * nOrb * nOrb)) * dt;
      this.photonProgress = (this.photonProgress + dt * 0.55) % 1;
    } else if (this.config.mode === 'radioactivity') {
      const lambda = Math.LN2 / Math.max(0.5, this.config.halfLife);
      const pDecay = 1 - Math.exp(-lambda * dt);
      let alive = 0;
      for (const n of this.nuclei) {
        if (!n.decayed) {
          if (Math.random() < pDecay) {
            n.decayed = true;
            n.flash = 1.0;
          } else {
            alive++;
          }
        } else if (n.flash > 0) {
          n.flash = Math.max(0, n.flash - dt * 2.5);
        }
      }
      if (this.decayHistory.length === 0 || this.time - this.decayHistory[this.decayHistory.length - 1].t > 0.12) {
        this.decayHistory.push({ t: this.time, n: alive });
        if (this.decayHistory.length > 260) this.decayHistory.shift();
      }
    }
  }

  public getTelemetry(): { label: string; value: string }[] {
    if (this.config.mode === 'photoelectric') {
      const { photonEv, kMax, stoppingV, current } = this.getPhotoelectricValues();
      return [
        { label: 'hν', value: `${photonEv.toFixed(2)} eV` },
        { label: 'K_max', value: `${kMax.toFixed(2)} eV` },
        { label: 'V_stop', value: `${stoppingV.toFixed(2)} V` },
        { label: 'Current I', value: `${(current * 100).toFixed(0)} μA` },
      ];
    } else if (this.config.mode === 'bohr') {
      const { dE, lambdaNm, series } = this.getBohrValues();
      return [
        { label: 'ΔE', value: `${dE.toFixed(2)} eV` },
        { label: 'λ', value: isFinite(lambdaNm) ? `${lambdaNm.toFixed(0)} nm` : '—' },
        { label: 'Series', value: series },
      ];
    } else {
      const alive = this.nuclei.filter((n) => !n.decayed).length;
      const lambda = Math.LN2 / Math.max(0.5, this.config.halfLife);
      const activity = lambda * alive;
      return [
        { label: 'Remaining N', value: `${alive} / ${this.nuclei.length}` },
        { label: 'T₁/₂', value: `${this.config.halfLife.toFixed(1)} s` },
        { label: 'Activity A', value: `${activity.toFixed(1)} Bq` },
      ];
    }
  }

  public draw(): void {
    const ctx = this.pCanvas.ctx;
    const w = this.pCanvas.canvas.clientWidth;
    const h = this.pCanvas.canvas.clientHeight;
    const isDark = this.pCanvas.theme === 'dark';
    this.pCanvas.clear();

    if (this.config.mode === 'photoelectric') {
      this.drawPhotoelectric(ctx, w, h, isDark);
    } else if (this.config.mode === 'bohr') {
      this.drawBohr(ctx, w, h, isDark);
    } else {
      this.drawRadioactivity(ctx, w, h, isDark);
    }
  }

  private drawPhotoelectric(ctx: CanvasRenderingContext2D, w: number, h: number, isDark: boolean): void {
    const { photonEv, phi, emitted } = this.getPhotoelectricValues();
    const color = wavelengthToRgb(this.config.wavelength);
    const tubeX = w * 0.16;
    const tubeW = w * 0.68;
    const tubeY = h * 0.18;
    const tubeH = h * 0.62;
    const textColor = isDark ? '#ededed' : '#171717';

    // Evacuated glass tube
    ctx.fillStyle = isDark ? 'rgba(237,237,237,0.03)' : 'rgba(23,23,23,0.03)';
    ctx.strokeStyle = isDark ? 'rgba(237,237,237,0.22)' : 'rgba(23,23,23,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(tubeX, tubeY, tubeW, tubeH, 28);
    ctx.fill();
    ctx.stroke();

    // Cathode (left) and Anode (right)
    const cxLeft = w * 0.22;
    const cxRight = w * 0.78;
    ctx.fillStyle = '#64748b';
    ctx.fillRect(cxLeft - 6, tubeY + 26, 12, tubeH - 52);
    ctx.fillStyle = this.config.collectorVoltage >= 0 ? '#10b981' : '#f43f5e';
    ctx.fillRect(cxRight - 6, tubeY + 26, 12, tubeH - 52);

    // Light beam hitting cathode
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const yT = tubeY + 46 + i * ((tubeH - 92) / 3);
      ctx.globalAlpha = 0.25 + (this.config.intensity / 100) * 0.65;
      ctx.beginPath();
      ctx.moveTo(cxLeft + 90, tubeY - 12);
      ctx.lineTo(cxLeft + 6, yT);
      ctx.stroke();
    }
    ctx.restore();

    // Emitted electrons
    ctx.fillStyle = '#38bdf8';
    for (const e of this.electrons) {
      ctx.beginPath();
      ctx.arc(e.x * w, e.y * h, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Labels
    ctx.fillStyle = textColor;
    ctx.font = '11px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`Cathode (φ₀ = ${phi.toFixed(2)} eV)`, cxLeft, tubeY + tubeH + 18);
    ctx.fillText(`Anode (V = ${this.config.collectorVoltage >= 0 ? '+' : ''}${this.config.collectorVoltage.toFixed(1)} V)`, cxRight, tubeY + tubeH + 18);

    if (!emitted) {
      ctx.fillStyle = '#f59e0b';
      ctx.font = '500 12px Inter, sans-serif';
      ctx.fillText(`No emission: hν (${photonEv.toFixed(2)} eV) < φ₀ (${phi.toFixed(2)} eV)`, w / 2, h / 2);
    }
  }

  private drawBohr(ctx: CanvasRenderingContext2D, w: number, h: number, isDark: boolean): void {
    const { ni, nf, dE, lambdaNm, isEmission } = this.getBohrValues();
    const cx = w * 0.36;
    const cy = h * 0.52;
    const maxR = Math.min(w * 0.28, h * 0.42);
    const textColor = isDark ? '#ededed' : '#171717';
    const muted = isDark ? '#85858b' : '#737373';

    // Nucleus
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();

    // Quantized orbits n = 1..6 (compressed visual radii r_n ~ n^1.2 for readability)
    const rFor = (n: number) => (Math.pow(n, 1.15) / Math.pow(6, 1.15)) * maxR;
    for (let n = 1; n <= 6; n++) {
      const r = rFor(n);
      const isHighlight = n === ni || n === nf;
      ctx.strokeStyle = isHighlight ? '#0ea5e9' : (isDark ? 'rgba(237,237,237,0.14)' : 'rgba(23,23,23,0.14)');
      ctx.lineWidth = isHighlight ? 2 : 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = muted;
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText(`n=${n}`, cx + r + 4, cy - 3);
    }

    // Orbiting electron on nf
    const eR = rFor(nf);
    const ex = cx + eR * Math.cos(this.orbitAngle);
    const ey = cy + eR * Math.sin(this.orbitAngle);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(ex, ey, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Photon wave packet if ni != nf
    if (ni !== nf) {
      const pColor = wavelengthToRgb(lambdaNm);
      const px = cx + rFor(ni) + (isEmission ? this.photonProgress * 120 : (1 - this.photonProgress) * 120);
      const py = cy - 20;
      ctx.strokeStyle = pColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const wx = px + i * 1.8;
        const wy = py + Math.sin(i * 0.9) * 6;
        if (i === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
    }

    // Energy level ladder on right side
    const lx = w * 0.62;
    const lw = w * 0.18;
    ctx.fillStyle = textColor;
    ctx.font = '500 12px Inter, sans-serif';
    ctx.fillText('Energy Levels (eV)', lx, 26);

    const yForE = (n: number) => {
      const E = -13.6 / (n * n);
      return 44 + ((0 - E) / 13.6) * (h - 76);
    };

    for (let n = 1; n <= 6; n++) {
      const y = yForE(n);
      ctx.strokeStyle = n === ni || n === nf ? '#0ea5e9' : (isDark ? 'rgba(237,237,237,0.22)' : 'rgba(23,23,23,0.22)');
      ctx.lineWidth = n === ni || n === nf ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(lx, y);
      ctx.lineTo(lx + lw, y);
      ctx.stroke();

      ctx.fillStyle = muted;
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText(`n=${n} (${(-13.6 / (n * n)).toFixed(2)})`, lx + lw + 6, y + 3);
    }

    // Transition arrow
    if (ni !== nf) {
      const y1 = yForE(ni);
      const y2 = yForE(nf);
      const pColor = wavelengthToRgb(lambdaNm);
      ctx.strokeStyle = pColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(lx + lw * 0.5, y1);
      ctx.lineTo(lx + lw * 0.5, y2);
      ctx.stroke();
      ctx.fillStyle = pColor;
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText(`${isEmission ? 'Emit' : 'Absorb'} ${dE.toFixed(2)} eV`, lx, h - 14);
    }
  }

  private drawRadioactivity(ctx: CanvasRenderingContext2D, w: number, h: number, isDark: boolean): void {
    const padX = 48;
    const padY = 44;
    const gw = w - padX * 2;
    const gh = h - padY * 2;

    for (const n of this.nuclei) {
      const px = padX + n.x * gw;
      const py = padY + n.y * gh;
      ctx.beginPath();
      ctx.arc(px, py, n.flash > 0 ? 7 : 5.5, 0, Math.PI * 2);
      if (!n.decayed) {
        ctx.fillStyle = '#0ea5e9';
      } else if (n.flash > 0) {
        ctx.fillStyle = '#f59e0b';
      } else {
        ctx.fillStyle = isDark ? 'rgba(237,237,237,0.16)' : 'rgba(23,23,23,0.16)';
      }
      ctx.fill();
    }

    // Legend
    ctx.font = '11px Inter, sans-serif';
    ctx.fillStyle = '#0ea5e9';
    ctx.fillText('● Parent (Undecayed)', 20, 22);
    ctx.fillStyle = isDark ? '#85858b' : '#737373';
    ctx.fillText('● Daughter (Decayed)', 170, 22);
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

    if (this.config.mode === 'photoelectric') {
      // K_max vs Frequency (Einstein's linear graph)
      const { photonEv, phi, kMax } = this.getPhotoelectricValues();
      const maxE = 8;
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const xThresh = padL + (phi / maxE) * pw;
      ctx.moveTo(xThresh, 10 + ph);
      ctx.lineTo(padL + pw, 10 + ph - ((maxE - phi) / maxE) * ph);
      ctx.stroke();

      // Current photon point
      const cx = padL + (Math.min(maxE, photonEv) / maxE) * pw;
      const cy = 10 + ph - (Math.min(maxE, kMax) / maxE) * ph;
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = text;
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText(`K_max vs hν  |  Threshold φ₀ = ${phi.toFixed(2)} eV  |  Slope = 1 (vs ν: h)`, padL + 8, 22);
    } else if (this.config.mode === 'bohr') {
      // Balmer & Lyman spectral lines bar
      const lines = [
        { name: 'Hα (3→2)', nm: 656 },
        { name: 'Hβ (4→2)', nm: 486 },
        { name: 'Hγ (5→2)', nm: 434 },
        { name: 'Hδ (6→2)', nm: 410 },
      ];
      for (const l of lines) {
        const x = padL + ((l.nm - 380) / 340) * pw;
        ctx.strokeStyle = wavelengthToRgb(l.nm);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, 26);
        ctx.lineTo(x, 10 + ph - 6);
        ctx.stroke();
        ctx.fillStyle = text;
        ctx.font = '9px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${l.nm}`, x, 10 + ph + 12);
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = text;
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText('Hydrogen Balmer Visible Emission Spectrum (nm)', padL + 8, 20);
    } else {
      // Exponential Decay Curve N(t) = N0 e^(-lambda t) + live stochastic trace
      const N0 = this.nuclei.length;
      const tMax = Math.max(this.config.halfLife * 4, this.time + 1);
      const lambda = Math.LN2 / Math.max(0.5, this.config.halfLife);

      // Theoretical dashed curve
      ctx.strokeStyle = '#f59e0b';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const t = (i / 100) * tMax;
        const n = N0 * Math.exp(-lambda * t);
        const x = padL + (t / tMax) * pw;
        const y = 10 + ph - (n / N0) * ph;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Empirical live trace
      if (this.decayHistory.length > 1) {
        ctx.strokeStyle = '#0ea5e9';
        ctx.lineWidth = 2;
        ctx.beginPath();
        this.decayHistory.forEach((pt, idx) => {
          const x = padL + (pt.t / tMax) * pw;
          const y = 10 + ph - (pt.n / N0) * ph;
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
      }
      ctx.fillStyle = text;
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText('N(t) = N₀ e^(-λt)  (Blue: Live Stochastic | Amber: Theoretical)', padL + 8, 22);
    }
  }
}
