import type { EmiConfig } from '../types';
import { PhysicsCanvas } from '../PhysicsCanvas';

export interface EmiState {
  t: number;
  x: number;
  v: number;
  current: number;
  flux: number;
  emf: number;
  pMech: number;
  pHeat: number;
}

export class EmiDiagram {
  private pc: PhysicsCanvas;
  private config!: EmiConfig;

  // State Variables
  public x: number = 0; // Conductor bar X (rails) or Magnet X (solenoid)
  public v: number = 0; // Velocity
  public t: number = 0; // Time
  public current: number = 0;
  public flux: number = 0;
  public emf: number = 0;
  public pMech: number = 0;
  public pHeat: number = 0;

  // History for telemetry
  public history: EmiState[] = [];
  private readonly maxHistory = 500;

  // Interaction / Dragging
  public isDraggingMagnet: boolean = false;
  private dragStartX: number = 0;

  // Electron animation phase
  private electronPhase: number = 0;

  constructor(pc: PhysicsCanvas) {
    this.pc = pc;
  }

  public setConfig(config: EmiConfig): void {
    const isNewMode = !this.config || this.config.mode !== config.mode;
    this.config = config;
    if (isNewMode) {
      this.resetState();
    }
  }

  public resetState(): void {
    this.t = 0;
    this.v = 0;
    this.current = 0;
    this.flux = 0;
    this.emf = 0;
    this.pMech = 0;
    this.pHeat = 0;
    this.history = [];
    this.isDraggingMagnet = false;
    this.electronPhase = 0;

    if (this.config) {
      if (this.config.mode === 'rails') {
        this.x = -3.0; // Start conducting bar on the left side
      } else {
        this.x = -4.0; // Start magnet shifted to the left of solenoid
      }
    } else {
      this.x = 0;
    }
  }

  public step(dt: number): void {
    if (!this.config) return;
    this.t += dt;

    if (this.config.mode === 'rails') {
      this.stepRails(dt);
    } else {
      this.stepSolenoid(dt);
    }

    // Keep history logs within the ceiling
    this.history.push({
      t: this.t,
      x: this.x,
      v: this.v,
      current: this.current,
      flux: this.flux,
      emf: this.emf,
      pMech: this.pMech,
      pHeat: this.pHeat,
    });
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }

    // Update electron flows
    this.electronPhase += this.current * dt * 5.0;
  }

  private stepRails(dt: number): void {
    const { barMass, barLength, resistance, bField, appliedForce } = this.config;
    const m = barMass;
    const R = resistance;
    const B = bField;
    const L = barLength;

    // Numerical integration via RK4
    const getAccel = (currV: number): number => {
      // Lorentz braking force F_B = I * L * B = (B * v * L / R) * L * B = B^2 * L^2 * v / R
      const fB = (B * B * L * L * currV) / R;
      return (appliedForce - fB) / m;
    };

    const k1_v = getAccel(this.v);
    const k1_x = this.v;

    const k2_v = getAccel(this.v + 0.5 * dt * k1_v);
    const k2_x = this.v + 0.5 * dt * k1_v;

    const k3_v = getAccel(this.v + 0.5 * dt * k2_v);
    const k3_x = this.v + 0.5 * dt * k2_v;

    const k4_v = getAccel(this.v + dt * k3_v);
    const k4_x = this.v + dt * k3_v;

    this.v += (dt / 6) * (k1_v + 2 * k2_v + 2 * k3_v + k4_v);
    this.x += (dt / 6) * (k1_x + 2 * k2_x + 2 * k3_x + k4_x);

    // Clamp rails visual boundary
    const limit = 5.0;
    if (this.x > limit) {
      this.x = limit;
      this.v = 0;
    } else if (this.x < -limit) {
      this.x = -limit;
      this.v = 0;
    }

    // Calculate induced outputs
    this.emf = B * L * this.v;
    this.current = this.emf / R;
    this.pMech = appliedForce * this.v;
    this.pHeat = this.current * this.current * R;
    this.flux = B * (this.x + limit) * L; // Area is (x - (-limit)) * L
  }

  private stepSolenoid(dt: number): void {
    const { springK, magnetStrength, coilTurns, solenoidRadius, enableEmDamping, springMode } = this.config;
    const Rc = solenoidRadius;
    const N = coilTurns;
    const m = 0.5; // Fixed mass of magnet for oscillation dynamics
    const C = magnetStrength * N * 0.2; // Scale constant for magnetic dipole flux factor

    // Solenoid flux derivative w.r.t x: dPhi/dx = -3 * C * x / (Rc^2 + x^2)^2.5
    const getDPhiDx = (posX: number): number => {
      const denom = Math.pow(Rc * Rc + posX * posX, 2.5);
      return denom === 0 ? 0 : (-3 * C * posX) / denom;
    };

    if (springMode) {
      if (this.isDraggingMagnet) {
        this.isDraggingMagnet = false;
      }

      const getAccel = (posX: number, velV: number): number => {
        const fSpring = -springK * posX;
        const fAir = -0.15 * velV; // Mechanical air resistance
        
        let fEm = 0;
        if (enableEmDamping) {
          const dPhiDx = getDPhiDx(posX);
          // F_damping = - (dPhi/dx)^2 * v / R_coil (assume R_coil = 1.0)
          fEm = -dPhiDx * dPhiDx * velV * 50.0;
        }

        return (fSpring + fAir + fEm) / m;
      };

      // RK4 solver steps
      const k1_v = getAccel(this.x, this.v);
      const k1_x = this.v;

      const k2_v = getAccel(this.x + 0.5 * dt * k1_x, this.v + 0.5 * dt * k1_v);
      const k2_x = this.v + 0.5 * dt * k1_v;

      const k3_v = getAccel(this.x + 0.5 * dt * k2_x, this.v + 0.5 * dt * k2_v);
      const k3_x = this.v + 0.5 * dt * k2_v;

      const k4_v = getAccel(this.x + dt * k3_x, this.v + dt * k3_v);
      const k4_x = this.v + dt * k3_v;

      this.x += (dt / 6) * (k1_x + 2 * k2_x + 2 * k3_x + k4_x);
      this.v += (dt / 6) * (k1_v + 2 * k2_v + 2 * k3_v + k4_v);
    } else {
      // Manual drag mode - velocity calculated on frames
      if (!this.isDraggingMagnet) {
        // Slowly return/slide magnet to rest if let go
        this.v *= 0.9;
        this.x += this.v * dt;
      }
    }

    // Dynamic Faraday/Lenz Induction output
    const dPhiDx = getDPhiDx(this.x);
    this.flux = C / Math.pow(Rc * Rc + this.x * this.x, 1.5);
    this.emf = -dPhiDx * this.v * 5.0; // scale factor for UI visuals
    this.current = this.emf / 1.0; // Resistance is 1.0 Ohm
    this.pMech = 0;
    this.pHeat = this.current * this.current;
  }

  public handleDragStart(physicsX: number, physicsY: number): boolean {
    if (!this.config || this.config.mode !== 'solenoid' || this.config.springMode) return false;
    
    // Check click hit on magnet. Magnet is visually drawn as a bar centered at this.x, width 1.8, height 0.6
    if (Math.abs(physicsX - this.x) < 0.9 && Math.abs(physicsY) < 0.3) {
      this.isDraggingMagnet = true;
      this.dragStartX = physicsX - this.x;
      this.v = 0;
      return true;
    }
    return false;
  }

  public handleDragMove(physicsX: number, _physicsY: number, dt: number): void {
    if (this.isDraggingMagnet) {
      const targetX = physicsX - this.dragStartX;
      // Calculate velocity based on movement steps
      if (dt > 0) {
        this.v = (targetX - this.x) / dt;
      }
      this.x = targetX;
      // Clamp to visual range
      if (this.x > 5.5) { this.x = 5.5; this.v = 0; }
      if (this.x < -5.5) { this.x = -5.5; this.v = 0; }
    }
  }

  public handleDragEnd(): void {
    this.isDraggingMagnet = false;
  }

  public draw(): void {
    this.pc.clear();
    this.pc.drawGrid(1);

    if (this.config.mode === 'rails') {
      this.drawRails();
    } else {
      this.drawSolenoid();
    }
  }

  private drawRails(): void {
    const ctx = this.pc.ctx;
    const { barLength, bField, appliedForce, resistance } = this.config;
    const isDark = this.pc.theme === 'dark';

    // Draw rails boundaries (horizontal tracks at Y = L/2 and Y = -L/2)
    const yTop = barLength / 2;
    const yBottom = -barLength / 2;
    const railLeft = -5.2;
    const railRight = 5.2;

    const screenTopLeft = this.pc.toScreen(railLeft, yTop);
    const screenTopRight = this.pc.toScreen(railRight, yTop);
    const screenBottomLeft = this.pc.toScreen(railLeft, yBottom);
    const screenBottomRight = this.pc.toScreen(railRight, yBottom);

    ctx.save();
    
    // Draw B-field indicator symbols inside rails area
    const bColor = isDark ? 'rgba(99, 102, 241, 0.15)' : 'rgba(99, 102, 241, 0.08)';
    ctx.strokeStyle = bColor;
    ctx.lineWidth = 1.5;
    const step = 0.8;
    for (let x = -4.8; x <= 4.8; x += step) {
      for (let y = yBottom + 0.3; y <= yTop - 0.3; y += step) {
        const p = this.pc.toScreen(x, y);
        if (bField > 0) {
          // Into page (crosses)
          ctx.beginPath();
          ctx.moveTo(p.x - 4, p.y - 4);
          ctx.lineTo(p.x + 4, p.y + 4);
          ctx.moveTo(p.x + 4, p.y - 4);
          ctx.lineTo(p.x - 4, p.y + 4);
          ctx.stroke();
        } else if (bField < 0) {
          // Out of page (dots)
          ctx.fillStyle = bColor;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Draw copper rails tracks
    const railColor = isDark ? '#c27d38' : '#8c5019';
    ctx.strokeStyle = railColor;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(screenTopLeft.x, screenTopLeft.y);
    ctx.lineTo(screenTopRight.x, screenTopRight.y);
    ctx.moveTo(screenBottomLeft.x, screenBottomLeft.y);
    ctx.lineTo(screenBottomRight.x, screenBottomRight.y);
    ctx.stroke();

    // Draw left-side load connecting wire (closing loop on left side)
    const wireColor = isDark ? '#4b5563' : '#9ca3af';
    ctx.strokeStyle = wireColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(screenTopLeft.x + 4, screenTopLeft.y);
    ctx.lineTo(screenTopLeft.x + 4, screenBottomLeft.y);
    ctx.stroke();

    // Draw resistor bulb in the middle of load connector wire
    const bulbCenter = this.pc.toScreen(railLeft + 0.08, 0);
    ctx.fillStyle = isDark ? '#1f2937' : '#e5e7eb';
    ctx.strokeStyle = wireColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bulbCenter.x, bulbCenter.y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Resistor zigzag lines inside
    ctx.strokeStyle = isDark ? '#fbbf24' : '#d97706';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bulbCenter.x, bulbCenter.y - 10);
    ctx.lineTo(bulbCenter.x - 5, bulbCenter.y - 5);
    ctx.lineTo(bulbCenter.x + 5, bulbCenter.y);
    ctx.lineTo(bulbCenter.x - 5, bulbCenter.y + 5);
    ctx.lineTo(bulbCenter.x, bulbCenter.y + 10);
    ctx.stroke();

    // Resistor value text
    ctx.font = '10px JetBrains Mono';
    ctx.fillStyle = isDark ? '#fbbf24' : '#b45309';
    ctx.textAlign = 'center';
    ctx.fillText(`${resistance} Ω`, bulbCenter.x + 30, bulbCenter.y + 4);

    // Draw moving conducting rod bar
    const barColor = isDark ? '#e5e7eb' : '#374151';
    const barTop = this.pc.toScreen(this.x, yTop);
    const barBottom = this.pc.toScreen(this.x, yBottom);

    ctx.strokeStyle = barColor;
    ctx.lineWidth = 10;
    ctx.lineCap = 'square';
    ctx.beginPath();
    ctx.moveTo(barTop.x, barTop.y);
    ctx.lineTo(barBottom.x, barBottom.y);
    ctx.stroke();

    // Draw electron flows in closed loop
    if (Math.abs(this.current) > 0.001) {
      ctx.fillStyle = '#fbbf24';
      const points: {x: number, y: number}[] = [];
      
      // Left load wire points
      for (let y = yBottom; y <= yTop; y += 0.5) {
        points.push({ x: railLeft + 0.08, y });
      }
      // Top rail wire points up to this.x
      for (let x = railLeft + 0.08; x <= this.x; x += 0.5) {
        points.push({ x, y: yTop });
      }
      // Conducting rod bar points
      for (let y = yTop; y >= yBottom; y -= 0.5) {
        points.push({ x: this.x, y });
      }
      // Bottom rail wire points back to left
      for (let x = this.x; x >= railLeft + 0.08; x -= 0.5) {
        points.push({ x, y: yBottom });
      }

      // Draw flowing dots
      const stepIndex = Math.round(this.electronPhase) % points.length;
      ctx.save();
      for (let i = 0; i < points.length; i += 2) {
        const ptIdx = (i + stepIndex + points.length) % points.length;
        const pt = this.pc.toScreen(points[ptIdx].x, points[ptIdx].y);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Render vectors on the sliding conductor bar (at y = 0)
    // Velocity vector arrow (Blue)
    if (Math.abs(this.v) > 0.05) {
      const vScale = 0.6;
      this.pc.drawArrow(
        this.x, 0, 
        this.x + this.v * vScale, 0, 
        '#3b82f6', 
        `v = ${this.v.toFixed(2)} m/s`,
        { lineWidth: 2.5 }
      );
    }

    // Applied Pulling Force vector arrow (Green)
    if (Math.abs(appliedForce) > 0.01) {
      const fScale = 1.0;
      this.pc.drawArrow(
        this.x, yTop - 0.4,
        this.x + appliedForce * fScale, yTop - 0.4,
        '#10b981',
        `F_ext = ${appliedForce.toFixed(2)} N`,
        { lineWidth: 2.5 }
      );
    }

    // Magnetic braking force F_B vector arrow (Red)
    const fB = (bField * bField * barLength * barLength * this.v) / resistance;
    if (Math.abs(fB) > 0.01) {
      const fScale = 1.0;
      this.pc.drawArrow(
        this.x, yBottom + 0.4,
        this.x - fB * fScale, yBottom + 0.4,
        '#ef4444',
        `F_B = ${fB.toFixed(2)} N`,
        { lineWidth: 2.5 }
      );
    }

    ctx.restore();
  }

  private drawSolenoid(): void {
    const ctx = this.pc.ctx;
    const { solenoidRadius, coilTurns, springMode } = this.config;
    const isDark = this.pc.theme === 'dark';

    ctx.save();

    // 1. Draw spring connected to magnet (if springMode is true)
    if (springMode) {
      const anchorX = -5.0;
      const springEndX = this.x - 0.9; // left edge of magnet
      const springAnchorPoint = this.pc.toScreen(anchorX, 0);

      // Support plate at left anchor
      ctx.strokeStyle = isDark ? '#4b5563' : '#9ca3af';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(springAnchorPoint.x, springAnchorPoint.y - 30);
      ctx.lineTo(springAnchorPoint.x, springAnchorPoint.y + 30);
      ctx.stroke();

      // Oscillating spiral spring lines
      ctx.strokeStyle = isDark ? '#9ca3af' : '#4b5563';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(springAnchorPoint.x, springAnchorPoint.y);
      const turns = 18;
      const springLen = springEndX - anchorX;
      for (let i = 0; i <= 100; i++) {
        const t = i / 100;
        const sx = anchorX + t * springLen;
        const sy = 0.25 * Math.sin(t * turns * Math.PI * 2);
        const spt = this.pc.toScreen(sx, sy);
        ctx.lineTo(spt.x, spt.y);
      }
      ctx.stroke();
    }

    // 2. Draw Solenoid Cylinder / Coils at x = 0
    const coilRadius = solenoidRadius;
    const coilWidth = 1.8;
    const topLeft = this.pc.toScreen(-coilWidth / 2, coilRadius);
    const bottomRight = this.pc.toScreen(coilWidth / 2, -coilRadius);

    // Draw cylindrical background cage for Solenoid
    ctx.fillStyle = isDark ? 'rgba(31, 41, 55, 0.4)' : 'rgba(229, 231, 235, 0.4)';
    ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(topLeft.x, topLeft.y, bottomRight.x - topLeft.x, bottomRight.y - topLeft.y, 4);
    ctx.fill();
    ctx.stroke();

    // Draw dynamic Solenoid Glow based on current induced
    if (Math.abs(this.current) > 0.01) {
      const intensity = Math.min(0.6, Math.abs(this.current) * 0.4);
      // Amber glow for positive, cyan/blue for negative
      const glowColor = this.current > 0 
        ? `rgba(245, 158, 11, ${intensity})` 
        : `rgba(59, 130, 246, ${intensity})`;
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 25;
    }

    // Draw wraps of Copper Coil solenoid
    ctx.strokeStyle = isDark ? '#b45309' : '#d97706';
    ctx.lineWidth = 4;
    for (let i = 0; i < coilTurns; i++) {
      const cx = -coilWidth / 2 + (i / (coilTurns - 1)) * coilWidth;
      const screenCoilTop = this.pc.toScreen(cx, coilRadius);
      const screenCoilBottom = this.pc.toScreen(cx, -coilRadius);

      ctx.beginPath();
      // Draw front half of wrap (semi-ellipse)
      ctx.ellipse(
        (screenCoilTop.x + screenCoilBottom.x) / 2,
        (screenCoilTop.y + screenCoilBottom.y) / 2,
        10, // width radius
        (screenCoilBottom.y - screenCoilTop.y) / 2,
        0, 0, Math.PI * 2
      );
      ctx.stroke();
    }
    // Reset shadow blur
    ctx.shadowBlur = 0;

    // Solenoid temporary magnetic polarity labels w.r.t Lenz's Law
    if (Math.abs(this.current) > 0.1) {
      ctx.font = 'bold 12px Outfit';
      ctx.fillStyle = this.current > 0 ? '#fbbf24' : '#3b82f6';
      // Lenz poles labeled N or S on solenoid ends
      const leftLabelPt = this.pc.toScreen(-coilWidth/2 - 0.4, 0);
      const rightLabelPt = this.pc.toScreen(coilWidth/2 + 0.4, 0);
      
      const leftText = this.current > 0 ? 'N' : 'S';
      const rightText = this.current > 0 ? 'S' : 'N';
      
      ctx.fillText(leftText, leftLabelPt.x, leftLabelPt.y + 4);
      ctx.fillText(rightText, rightLabelPt.x, rightLabelPt.y + 4);
    }

    // 3. Draw magnetic field lines of the Dipole Magnet
    ctx.strokeStyle = isDark ? 'rgba(239, 68, 68, 0.15)' : 'rgba(239, 68, 68, 0.08)';
    ctx.lineWidth = 1.2;
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      // Draw loop field lines centered at magnet center (this.x)
      ctx.beginPath();
      const radiusY = Math.abs(i) * 0.7;
      const radiusX = radiusY * 2.2;
      const mCenter = this.pc.toScreen(this.x, 0);
      ctx.ellipse(mCenter.x, mCenter.y, radiusX * this.pc.scale, radiusY * this.pc.scale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 4. Draw Magnet Bar
    const magW = 1.8;
    const magH = 0.6;
    const magLeft = this.pc.toScreen(this.x - magW / 2, magH / 2);
    const magMid = this.pc.toScreen(this.x, -magH / 2);
    const magRight = this.pc.toScreen(this.x + magW / 2, -magH / 2);

    // North Half (Red)
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.roundRect(magLeft.x, magLeft.y, (magMid.x - magLeft.x), (magRight.y - magLeft.y), [4, 0, 0, 4]);
    ctx.fill();

    // South Half (Blue)
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath();
    ctx.roundRect(magMid.x, magLeft.y, (magRight.x - magMid.x), (magRight.y - magLeft.y), [0, 4, 4, 0]);
    ctx.fill();

    // Label text N / S
    ctx.font = 'bold 13px Outfit';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    const textN = this.pc.toScreen(this.x - magW / 4, 0);
    const textS = this.pc.toScreen(this.x + magW / 4, 0);
    ctx.fillText('N', textN.x, textN.y + 4);
    ctx.fillText('S', textS.x, textS.y + 4);

    // Draw magnet velocity arrow
    if (Math.abs(this.v) > 0.05) {
      const vScale = 0.6;
      this.pc.drawArrow(
        this.x, magH / 2 + 0.3,
        this.x + this.v * vScale, magH / 2 + 0.3,
        '#3b82f6',
        `v = ${this.v.toFixed(2)}`,
        { lineWidth: 2.0 }
      );
    }

    ctx.restore();
  }
}
