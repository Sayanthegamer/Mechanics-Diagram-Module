import { PhysicsCanvas } from '../PhysicsCanvas';
import type { OpticsConfig } from '../types';

export class OpticsDiagram {
  private pCanvas: PhysicsCanvas;
  private config: OpticsConfig;
  public time: number = 0;

  constructor(pCanvas: PhysicsCanvas, config: OpticsConfig) {
    this.pCanvas = pCanvas;
    this.config = config;
  }

  public setConfig(config: OpticsConfig): void {
    this.config = config;
  }

  public resetState(): void {
    this.time = 0;
  }

  public step(dt: number): void {
    this.time += dt;
  }

  private getMirrorSolution() {
    const f = this.config.elementKind === 'concave' ? -Math.abs(this.config.focalLength) : Math.abs(this.config.focalLength);
    const u = -Math.abs(this.config.objectDistance);
    // 1/v + 1/u = 1/f => 1/v = 1/f - 1/u
    const invV = 1 / f - 1 / u;
    const v = Math.abs(invV) < 1e-5 ? Infinity : 1 / invV;
    const m = isFinite(v) ? -v / u : Infinity;
    return { f, u, v, m };
  }

  private getLensSolution() {
    const f = this.config.elementKind === 'convex' ? Math.abs(this.config.focalLength) : -Math.abs(this.config.focalLength);
    const u = -Math.abs(this.config.objectDistance);
    // 1/v - 1/u = 1/f => 1/v = 1/f + 1/u
    const invV = 1 / f + 1 / u;
    const v = Math.abs(invV) < 1e-5 ? Infinity : 1 / invV;
    const m = isFinite(v) ? v / u : Infinity;
    return { f, u, v, m, power: 100 / f };
  }

  private getPrismDeviation(iDeg: number, Adeg: number, n: number) {
    const i = (iDeg * Math.PI) / 180;
    const A = (Adeg * Math.PI) / 180;
    const sinR1 = Math.sin(i) / n;
    if (Math.abs(sinR1) > 1) return { tir: true, r1: 0, r2: 0, e: NaN, delta: NaN, deltaMin: NaN };
    const r1 = Math.asin(sinR1);
    const r2 = A - r1;
    const sinE = n * Math.sin(r2);
    const sinHalf = n * Math.sin(A / 2);
    const deltaMin = sinHalf <= 1 ? (2 * Math.asin(sinHalf) - A) * (180 / Math.PI) : NaN;
    if (Math.abs(sinE) > 1) {
      return { tir: true, r1: (r1 * 180) / Math.PI, r2: (r2 * 180) / Math.PI, e: NaN, delta: NaN, deltaMin };
    }
    const e = Math.asin(sinE);
    const delta = ((i + e - A) * 180) / Math.PI;
    return { tir: false, r1: (r1 * 180) / Math.PI, r2: (r2 * 180) / Math.PI, e: (e * 180) / Math.PI, delta, deltaMin };
  }

  public getTelemetry(): { label: string; value: string }[] {
    if (this.config.mode === 'mirror') {
      const { f, u, v, m } = this.getMirrorSolution();
      return [
        { label: 'u / f', value: `${u.toFixed(0)} / ${f.toFixed(0)} cm` },
        { label: 'Image v', value: isFinite(v) ? `${v.toFixed(1)} cm` : '∞' },
        { label: 'Mag m', value: isFinite(m) ? `${m.toFixed(2)}×` : '∞' },
        { label: 'Nature', value: !isFinite(v) ? 'At Infinity' : v < 0 ? 'Real, Inverted' : 'Virtual, Erect' },
      ];
    } else if (this.config.mode === 'lens') {
      const { f, v, m, power } = this.getLensSolution();
      return [
        { label: 'Image v', value: isFinite(v) ? `${v.toFixed(1)} cm` : '∞' },
        { label: 'Mag m', value: isFinite(m) ? `${m.toFixed(2)}×` : '∞' },
        { label: 'Power P', value: `${power >= 0 ? '+' : ''}${power.toFixed(2)} D` },
        { label: 'Nature', value: !isFinite(v) ? 'At Infinity' : v > 0 ? 'Real, Inverted' : 'Virtual, Erect' },
      ];
    } else if (this.config.mode === 'tir') {
      const { n1, n2, incidentAngle } = this.config;
      const sinR = (n1 * Math.sin((incidentAngle * Math.PI) / 180)) / n2;
      const hasCrit = n1 > n2;
      const critDeg = hasCrit ? (Math.asin(n2 / n1) * 180) / Math.PI : null;
      const isTir = sinR >= 1;
      const rDeg = isTir ? incidentAngle : (Math.asin(sinR) * 180) / Math.PI;
      return [
        { label: 'θ_c', value: critDeg ? `${critDeg.toFixed(1)}°` : 'None (n₁≤n₂)' },
        { label: isTir ? 'Reflected' : 'Refracted r', value: `${rDeg.toFixed(1)}°` },
        { label: 'Regime', value: isTir ? 'Total Internal Reflection' : 'Refraction' },
      ];
    } else {
      const sol = this.getPrismDeviation(this.config.incidentAngle, this.config.prismAngle, this.config.prismN);
      return [
        { label: 'Emergent e', value: sol.tir ? 'TIR inside' : `${sol.e.toFixed(1)}°` },
        { label: 'Deviation δ', value: isFinite(sol.delta) ? `${sol.delta.toFixed(1)}°` : 'N/A (TIR)' },
        { label: 'Min δ_m', value: isFinite(sol.deltaMin) ? `${sol.deltaMin.toFixed(1)}°` : 'None (A>2θ_c)' },
      ];
    }
  }

  public draw(): void {
    const ctx = this.pCanvas.ctx;
    const w = this.pCanvas.canvas.clientWidth;
    const h = this.pCanvas.canvas.clientHeight;
    const isDark = this.pCanvas.theme === 'dark';

    this.pCanvas.clear();

    if (this.config.mode === 'mirror') {
      this.drawMirror(ctx, w, h, isDark);
    } else if (this.config.mode === 'lens') {
      this.drawLens(ctx, w, h, isDark);
    } else if (this.config.mode === 'tir') {
      this.drawTir(ctx, w, h, isDark);
    } else {
      this.drawPrism(ctx, w, h, isDark);
    }
  }

  private drawRayArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, dashed = false): void {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.8;
    if (dashed) ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);

    if (!dashed) {
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const ang = Math.atan2(y2 - y1, x2 - x1);
      ctx.beginPath();
      ctx.moveTo(mx + 4 * Math.cos(ang), my + 4 * Math.sin(ang));
      ctx.lineTo(mx - 5 * Math.cos(ang - 0.5), my - 5 * Math.sin(ang - 0.5));
      ctx.lineTo(mx - 5 * Math.cos(ang + 0.5), my - 5 * Math.sin(ang + 0.5));
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawMirror(ctx: CanvasRenderingContext2D, w: number, h: number, isDark: boolean): void {
    const cx = w * 0.55;
    const cy = h * 0.52;
    const pxPerCm = Math.min(w, h) / 75;
    const { f, u, v, m } = this.getMirrorSolution();
    const axisColor = isDark ? 'rgba(237,237,237,0.22)' : 'rgba(23,23,23,0.22)';
    const textColor = isDark ? '#ededed' : '#171717';

    // Principal axis
    ctx.strokeStyle = axisColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(20, cy);
    ctx.lineTo(w - 20, cy);
    ctx.stroke();

    // Draw Mirror arc
    const mirrorH = Math.min(h * 0.36, 110);
    const bulge = this.config.elementKind === 'concave' ? 18 : -18;
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx - bulge * 0.4, cy - mirrorH);
    ctx.quadraticCurveTo(cx + bulge, cy, cx - bulge * 0.4, cy + mirrorH);
    ctx.stroke();

    // Mark F and C
    const fx = cx + f * pxPerCm;
    const cxPt = cx + 2 * f * pxPerCm;
    for (const [ptX, lbl] of [[fx, 'F'], [cxPt, 'C'], [cx, 'P']] as [number, string][]) {
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.arc(ptX, cy, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = textColor;
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(lbl, ptX, cy + 16);
    }

    // Object arrow
    const ox = cx + u * pxPerCm;
    const oh = this.config.objectHeight * pxPerCm;
    this.drawObjectArrow(ctx, ox, cy, oh, '#10b981', 'Object');

    // Image arrow & principal rays
    if (isFinite(v)) {
      const ix = cx + v * pxPerCm;
      const ih = oh * m;
      const isVirtual = v > 0;
      this.drawObjectArrow(ctx, ix, cy, ih, '#f59e0b', isVirtual ? 'Virtual Image' : 'Real Image', isVirtual);

      // Ray 1: Parallel to axis -> through F (or appears from F)
      this.drawRayArrow(ctx, ox, cy - oh, cx, cy - oh, '#38bdf8');
      if (isVirtual) {
        this.drawRayArrow(ctx, cx, cy - oh, ix, cy - ih, '#38bdf8', true);
        // Reflected ray going left
        const dx = cx - ix;
        const dy = (cy - oh) - (cy - ih);
        const len = Math.hypot(dx, dy) || 1;
        this.drawRayArrow(ctx, cx, cy - oh, cx + (dx / len) * 200, cy - oh + (dy / len) * 200, '#38bdf8');
      } else {
        this.drawRayArrow(ctx, cx, cy - oh, ix, cy - ih, '#38bdf8');
      }

      // Ray 2: To pole P -> reflects symmetrically
      this.drawRayArrow(ctx, ox, cy - oh, cx, cy, '#f43f5e');
      if (isVirtual) {
        this.drawRayArrow(ctx, cx, cy, ix, cy - ih, '#f43f5e', true);
        const dx = cx - ix;
        const dy = cy - (cy - ih);
        const len = Math.hypot(dx, dy) || 1;
        this.drawRayArrow(ctx, cx, cy, cx + (dx / len) * 180, cy + (dy / len) * 180, '#f43f5e');
      } else {
        this.drawRayArrow(ctx, cx, cy, ix, cy - ih, '#f43f5e');
      }
    } else {
      // Object at focal point of mirror: parallel outgoing reflected rays leftward
      this.drawRayArrow(ctx, ox, cy - oh, cx, cy - oh, '#38bdf8');
      this.drawRayArrow(ctx, cx, cy - oh, cx - 220, cy - oh, '#38bdf8');
      this.drawRayArrow(ctx, ox, cy - oh, cx, cy, '#f43f5e');
      this.drawRayArrow(ctx, cx, cy, cx - 220, cy + (220 * oh) / Math.max(1, Math.abs(u) * pxPerCm), '#f43f5e');
    }
  }

  private drawLens(ctx: CanvasRenderingContext2D, w: number, h: number, isDark: boolean): void {
    const cx = w * 0.5;
    const cy = h * 0.52;
    const pxPerCm = Math.min(w, h) / 80;
    const { f, u, v, m } = this.getLensSolution();
    const axisColor = isDark ? 'rgba(237,237,237,0.22)' : 'rgba(23,23,23,0.22)';
    const textColor = isDark ? '#ededed' : '#171717';

    // Principal axis
    ctx.strokeStyle = axisColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(20, cy);
    ctx.lineTo(w - 20, cy);
    ctx.stroke();

    // Draw Lens
    const lh = Math.min(h * 0.36, 110);
    ctx.fillStyle = 'rgba(14, 165, 233, 0.16)';
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (this.config.elementKind === 'convex') {
      ctx.moveTo(cx, cy - lh);
      ctx.quadraticCurveTo(cx + 22, cy, cx, cy + lh);
      ctx.quadraticCurveTo(cx - 22, cy, cx, cy - lh);
    } else {
      ctx.moveTo(cx - 14, cy - lh);
      ctx.lineTo(cx + 14, cy - lh);
      ctx.quadraticCurveTo(cx + 3, cy, cx + 14, cy + lh);
      ctx.lineTo(cx - 14, cy + lh);
      ctx.quadraticCurveTo(cx - 3, cy, cx - 14, cy - lh);
    }
    ctx.fill();
    ctx.stroke();

    // Mark F1, F2, 2F1, 2F2
    const absF = Math.abs(f) * pxPerCm;
    for (const [ptX, lbl] of [[cx - absF, 'F₁'], [cx + absF, 'F₂'], [cx - 2 * absF, '2F₁'], [cx + 2 * absF, '2F₂']] as [number, string][]) {
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.arc(ptX, cy, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = textColor;
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(lbl, ptX, cy + 16);
    }

    const ox = cx + u * pxPerCm;
    const oh = this.config.objectHeight * pxPerCm;
    this.drawObjectArrow(ctx, ox, cy, oh, '#10b981', 'Object');

    if (isFinite(v)) {
      const ix = cx + v * pxPerCm;
      const ih = oh * m;
      const isVirtual = v < 0;
      this.drawObjectArrow(ctx, ix, cy, ih, '#f59e0b', isVirtual ? 'Virtual Image' : 'Real Image', isVirtual);

      // Ray 1: Parallel -> refracts through F2 (or appears from F1)
      this.drawRayArrow(ctx, ox, cy - oh, cx, cy - oh, '#38bdf8');
      if (isVirtual) {
        this.drawRayArrow(ctx, cx, cy - oh, ix, cy - ih, '#38bdf8', true);
        const dx = cx - ix;
        const dy = (cy - oh) - (cy - ih);
        const len = Math.hypot(dx, dy) || 1;
        this.drawRayArrow(ctx, cx, cy - oh, cx + (dx / len) * 200, cy - oh + (dy / len) * 200, '#38bdf8');
      } else {
        this.drawRayArrow(ctx, cx, cy - oh, ix, cy - ih, '#38bdf8');
      }

      // Ray 2: Through optical center undeviated
      this.drawRayArrow(ctx, ox, cy - oh, cx, cy, '#f43f5e');
      if (isVirtual) {
        const dx = cx - ox;
        const dy = cy - (cy - oh);
        const len = Math.hypot(dx, dy) || 1;
        this.drawRayArrow(ctx, cx, cy, cx + (dx / len) * 180, cy + (dy / len) * 180, '#f43f5e');
        this.drawRayArrow(ctx, cx, cy, ix, cy - ih, '#f43f5e', true);
      } else {
        this.drawRayArrow(ctx, cx, cy, ix, cy - ih, '#f43f5e');
      }
    } else {
      // Object at focal point of lens: parallel outgoing refracted rays rightward
      this.drawRayArrow(ctx, ox, cy - oh, cx, cy - oh, '#38bdf8');
      this.drawRayArrow(ctx, cx, cy - oh, cx + 220, cy - oh, '#38bdf8');
      this.drawRayArrow(ctx, ox, cy - oh, cx, cy, '#f43f5e');
      this.drawRayArrow(ctx, cx, cy, cx + 220, cy + (220 * oh) / Math.max(1, Math.abs(u) * pxPerCm), '#f43f5e');
    }
  }

  private drawObjectArrow(ctx: CanvasRenderingContext2D, x: number, yBase: number, height: number, color: string, label: string, dashed = false): void {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.5;
    if (dashed) ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(x, yBase);
    ctx.lineTo(x, yBase - height);
    ctx.stroke();
    ctx.setLineDash([]);

    const dir = height >= 0 ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(x, yBase - height);
    ctx.lineTo(x - 5, yBase - height - dir * 9);
    ctx.lineTo(x + 5, yBase - height - dir * 9);
    ctx.closePath();
    ctx.fill();

    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, yBase - height + dir * 14);
    ctx.restore();
  }

  private drawTir(ctx: CanvasRenderingContext2D, w: number, h: number, isDark: boolean): void {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const { n1, n2, incidentAngle } = this.config;
    const textColor = isDark ? '#ededed' : '#171717';

    // Medium 1 (bottom) and Medium 2 (top)
    ctx.fillStyle = isDark ? 'rgba(14, 165, 233, 0.14)' : 'rgba(14, 165, 233, 0.12)';
    ctx.fillRect(0, cy, w, h - cy);

    // Interface & Normal
    ctx.strokeStyle = isDark ? 'rgba(237,237,237,0.3)' : 'rgba(23,23,23,0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.stroke();

    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(cx, 24);
    ctx.lineTo(cx, h - 24);
    ctx.stroke();
    ctx.setLineDash([]);

    // Labels
    ctx.fillStyle = textColor;
    ctx.font = '12px JetBrains Mono, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Medium 2 (n₂ = ${n2.toFixed(2)})`, 20, 28);
    ctx.fillText(`Medium 1 (n₁ = ${n1.toFixed(2)})`, 20, cy + 24);

    // Critical angle cone if n1 > n2
    const rayLen = Math.min(w, h) * 0.42;
    if (n1 > n2) {
      const critRad = Math.asin(n2 / n1);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - rayLen * Math.sin(critRad), cy + rayLen * Math.cos(critRad));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#f59e0b';
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText(`θc = ${((critRad * 180) / Math.PI).toFixed(1)}°`, cx - rayLen * Math.sin(critRad) - 42, cy + rayLen * Math.cos(critRad));
    }

    const iRad = (incidentAngle * Math.PI) / 180;
    const sx = cx - rayLen * Math.sin(iRad);
    const sy = cy + rayLen * Math.cos(iRad);
    this.drawRayArrow(ctx, sx, sy, cx, cy, '#38bdf8');

    const sinR = (n1 * Math.sin(iRad)) / n2;
    if (sinR >= 1) {
      // Total Internal Reflection
      const rx = cx + rayLen * Math.sin(iRad);
      const ry = cy + rayLen * Math.cos(iRad);
      this.drawRayArrow(ctx, cx, cy, rx, ry, '#f43f5e');
      ctx.fillStyle = '#f43f5e';
      ctx.font = '500 12px Inter, sans-serif';
      ctx.fillText('Total Internal Reflection (i > θc)', cx + 16, cy - 16);
    } else {
      const rRad = Math.asin(sinR);
      const tx = cx + rayLen * Math.sin(rRad);
      const ty = cy - rayLen * Math.cos(rRad);
      this.drawRayArrow(ctx, cx, cy, tx, ty, '#10b981');
      // Faint partial reflection
      const rx = cx + rayLen * 0.7 * Math.sin(iRad);
      const ry = cy + rayLen * 0.7 * Math.cos(iRad);
      this.drawRayArrow(ctx, cx, cy, rx, ry, 'rgba(56, 189, 248, 0.3)', true);
    }
  }

  private drawPrism(ctx: CanvasRenderingContext2D, w: number, h: number, isDark: boolean): void {
    const cx = w * 0.5;
    const cy = h * 0.58;
    const size = Math.min(w, h) * 0.38;
    const A = (this.config.prismAngle * Math.PI) / 180;
    const halfBase = size * Math.tan(A / 2);

    const apex = { x: cx, y: cy - size * 0.65 };
    const leftBase = { x: cx - halfBase, y: cy + size * 0.35 };
    const rightBase = { x: cx + halfBase, y: cy + size * 0.35 };

    // Draw Glass Prism
    ctx.fillStyle = isDark ? 'rgba(14, 165, 233, 0.14)' : 'rgba(14, 165, 233, 0.12)';
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(apex.x, apex.y);
    ctx.lineTo(rightBase.x, rightBase.y);
    ctx.lineTo(leftBase.x, leftBase.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Entry point halfway down left face
    const p1 = { x: (apex.x + leftBase.x) / 2, y: (apex.y + leftBase.y) / 2 };
    const leftNormalAngle = Math.PI + A / 2; // pointing outward-left from left face
    const iRad = (this.config.incidentAngle * Math.PI) / 180;
    const incDir = leftNormalAngle - iRad;
    const rayStart = { x: p1.x + Math.cos(incDir) * 140, y: p1.y + Math.sin(incDir) * 140 };
    this.drawRayArrow(ctx, rayStart.x, rayStart.y, p1.x, p1.y, isDark ? '#ededed' : '#171717');

    // Rays through prism (single or VIBGYOR dispersion)
    const spectra = this.config.showDispersion
      ? [
          { dn: -0.025, color: '#ef4444' },
          { dn: -0.01, color: '#f59e0b' },
          { dn: 0.0, color: '#10b981' },
          { dn: 0.015, color: '#38bdf8' },
          { dn: 0.032, color: '#8b5cf6' },
        ]
      : [{ dn: 0, color: '#38bdf8' }];

    for (const s of spectra) {
      const n = this.config.prismN + s.dn;
      const sol = this.getPrismDeviation(this.config.incidentAngle, this.config.prismAngle, n);
      const r1Rad = (sol.r1 * Math.PI) / 180;
      const insideDir = A / 2 - r1Rad; // pointing rightward inside prism
      const dxIn = Math.cos(insideDir);
      const dyIn = Math.sin(insideDir);
      const tanHalfA = Math.tan(A / 2);
      // Intersect internal ray with the right face: x = cx + (y - apex.y) * tan(A/2)
      const denomR = dxIn - dyIn * tanHalfA;
      let tExit = Math.abs(denomR) > 1e-5
        ? (cx + (p1.y - apex.y) * tanHalfA - p1.x) / denomR
        : 2 * (cx - p1.x);
      let hitBase = false;
      if (dyIn > 1e-5) {
        const tBase = (rightBase.y - p1.y) / dyIn;
        if (tBase > 0 && (tExit <= 0 || tBase < tExit)) {
          tExit = tBase;
          hitBase = true;
        }
      }
      tExit = Math.max(1, tExit);
      const p2 = { x: p1.x + tExit * dxIn, y: p1.y + tExit * dyIn };

      this.drawRayArrow(ctx, p1.x, p1.y, p2.x, p2.y, s.color);
      if (!sol.tir && !hitBase) {
        const rightNormalAngle = -A / 2;
        const eRad = (sol.e * Math.PI) / 180;
        const outDir = rightNormalAngle + eRad;
        this.drawRayArrow(ctx, p2.x, p2.y, p2.x + Math.cos(outDir) * 160, p2.y + Math.sin(outDir) * 160, s.color);
      }
    }
  }

  public drawGraph(ctx: CanvasRenderingContext2D, w: number, h: number, theme: 'dark' | 'light'): void {
    const isDark = theme === 'dark';
    const text = isDark ? '#a1a1a6' : '#525252';
    const grid = isDark ? 'rgba(237,237,237,0.08)' : 'rgba(23,23,23,0.08)';
    ctx.clearRect(0, 0, w, h);

    const padL = 44;
    const padB = 24;
    const pw = w - padL - 18;
    const ph = h - padB - 14;
    ctx.strokeStyle = grid;
    ctx.strokeRect(padL, 10, pw, ph);

    if (this.config.mode === 'prism') {
      // Plot Deviation delta vs Angle of Incidence i
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      let started = false;
      for (let iDeg = 15; iDeg <= 85; iDeg += 1) {
        const sol = this.getPrismDeviation(iDeg, this.config.prismAngle, this.config.prismN);
        if (sol.tir) continue;
        const x = padL + ((iDeg - 15) / 70) * pw;
        const y = 10 + ph - (Math.min(80, Math.max(0, sol.delta)) / 80) * ph;
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Current point
      const cur = this.getPrismDeviation(this.config.incidentAngle, this.config.prismAngle, this.config.prismN);
      if (!cur.tir) {
        const cx = padL + ((this.config.incidentAngle - 15) / 70) * pw;
        const cy = 10 + ph - (Math.min(80, Math.max(0, cur.delta)) / 80) * ph;
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = text;
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText('Deviation δ(i) vs Incidence Angle i (U-curve with δ_min)', padL + 8, 22);
    } else if (this.config.mode === 'tir') {
      // Plot sin(r) vs incident angle i
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let iDeg = 0; iDeg <= 89; iDeg++) {
        const sinR = Math.min(1, (this.config.n1 * Math.sin((iDeg * Math.PI) / 180)) / this.config.n2);
        const rDeg = (Math.asin(sinR) * 180) / Math.PI;
        const x = padL + (iDeg / 90) * pw;
        const y = 10 + ph - (rDeg / 90) * ph;
        if (iDeg === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      const ix = padL + (this.config.incidentAngle / 90) * pw;
      const sinR = Math.min(1, (this.config.n1 * Math.sin((this.config.incidentAngle * Math.PI) / 180)) / this.config.n2);
      const iy = 10 + ph - ((Math.asin(sinR) * 180) / Math.PI / 90) * ph;
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(ix, iy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = text;
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText('Refraction angle r vs Incidence angle i (clamps at 90° for TIR)', padL + 8, 22);
    } else {
      // Plot v vs |u| hyperbola for mirror/lens
      const f = this.config.mode === 'mirror'
        ? (this.config.elementKind === 'concave' ? -Math.abs(this.config.focalLength) : Math.abs(this.config.focalLength))
        : (this.config.elementKind === 'convex' ? Math.abs(this.config.focalLength) : -Math.abs(this.config.focalLength));
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      let prevY: number | null = null;
      for (let uAbs = 2; uAbs <= 60; uAbs += 0.5) {
        const u = -uAbs;
        const invV = this.config.mode === 'mirror' ? 1 / f - 1 / u : 1 / f + 1 / u;
        if (Math.abs(invV) < 0.008) {
          prevY = null;
          continue;
        }
        const v = 1 / invV;
        if (Math.abs(v) > 80) {
          prevY = null;
          continue;
        }
        const x = padL + (uAbs / 60) * pw;
        const y = 10 + ph / 2 - (v / 80) * (ph / 2);
        if (prevY === null) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        prevY = y;
      }
      ctx.stroke();
      // Active (|u|, v) operating point marker
      const uCur = Math.abs(this.config.objectDistance);
      const invVCur = this.config.mode === 'mirror' ? 1 / f - 1 / (-uCur) : 1 / f + 1 / (-uCur);
      if (Math.abs(invVCur) >= 0.008) {
        const vCur = 1 / invVCur;
        if (Math.abs(vCur) <= 80 && uCur >= 2 && uCur <= 60) {
          const mx = padL + (uCur / 60) * pw;
          const my = 10 + ph / 2 - (vCur / 80) * (ph / 2);
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.arc(mx, my, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = text;
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText(`Image distance v vs Object distance |u| (f = ${f.toFixed(0)} cm)`, padL + 8, 22);
    }
  }
}
