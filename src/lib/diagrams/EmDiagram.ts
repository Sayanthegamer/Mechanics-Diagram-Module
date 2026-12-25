import type { EmConfig, EmCharge, EmParticle } from '../types';
import { PhysicsCanvas } from '../PhysicsCanvas';
import type { EnergyStatePoint } from './GraphModule';

interface CageFace {
  constantAxis: 'x' | 'y' | 'z';
  constantVal: number;
  uAxis: 'x' | 'y' | 'z';
  uMin: number;
  uMax: number;
  vAxis: 'x' | 'y' | 'z';
  vMin: number;
  vMax: number;
}

export class EmDiagram {
  public pc: PhysicsCanvas;
  public config!: EmConfig;

  // State variables
  public charges: EmCharge[] = [];
  public particles: EmParticle[] = [];
  public history: EnergyStatePoint[] = [];
  public t: number = 0;

  // Camera control fields
  public cameraPitch: number = -20;
  public cameraYaw: number = 45;
  public cameraDistance: number = 15;

  /**
   * Projects a 3D physics coordinate (x, y, z) into 2D canvas coordinates
   */
  public project(x: number, y: number, z: number): { x: number; y: number; zRot: number; scale3d: number } {
    const yawRad = (this.cameraYaw * Math.PI) / 180;
    const pitchRad = (this.cameraPitch * Math.PI) / 180;

    // 1. Rotate around Y axis (Yaw)
    const x1 = x * Math.cos(yawRad) - z * Math.sin(yawRad);
    const z1 = x * Math.sin(yawRad) + z * Math.cos(yawRad);
    const y1 = y;

    // 2. Rotate around X axis (Pitch)
    const xRot = x1;
    const yRot = y1 * Math.cos(pitchRad) - z1 * Math.sin(pitchRad);
    const zRot = y1 * Math.sin(pitchRad) + z1 * Math.cos(pitchRad);

    // 3. Perspective Division (D_cam = cameraDistance)
    // Clamp depth to avoid division by zero/negative scale
    const denominator = Math.max(0.1, this.cameraDistance + zRot);
    const scale3d = this.cameraDistance / denominator;

    const xProj = xRot * scale3d;
    const yProj = yRot * scale3d;

    // 4. Map to Screen Coordinates (center-relative)
    const screenPos = this.pc.toScreen(xProj, yProj);

    return {
      x: screenPos.x,
      y: screenPos.y,
      zRot,
      scale3d
    };
  }

  /**
   * Unprojects 2D screen coordinates to 3D physics coordinates on the Z=0 plane
   */
  public unprojectToZ0(sx: number, sy: number): { x: number; y: number } {
    const yawRad = (this.cameraYaw * Math.PI) / 180;
    const pitchRad = (this.cameraPitch * Math.PI) / 180;

    const xProj = (sx - this.pc.originX) / this.pc.scale;
    const yProj = (this.pc.originY - sy) / this.pc.scale;

    const tanPitch = Math.tan(pitchRad);
    const cosPitch = Math.cos(pitchRad);
    const tanYaw = Math.tan(yawRad);

    const A = yProj * tanPitch + (xProj * tanYaw) / (Math.abs(cosPitch) < 1e-4 ? 1e-4 : cosPitch);
    const scale3d = 1.0 - A / this.cameraDistance;

    // Safety: clamp scale3d to avoid division by zero
    const k = Math.max(0.1, scale3d);

    const xRot = xProj / k;
    const yRot = yProj / k;

    const cosYaw = Math.cos(yawRad);
    const x = xRot / (Math.abs(cosYaw) < 1e-4 ? 1e-4 : cosYaw);
    const y = (yRot + x * Math.sin(yawRad) * Math.sin(pitchRad)) / (Math.abs(cosPitch) < 1e-4 ? 1e-4 : cosPitch);

    return { x, y };
  }

  // Constants
  private readonly ke: number = 10.0; // Coulomb's constant
  private readonly epsilonSq: number = 0.04; // Softening factor (eps = 0.2)

  constructor(pc: PhysicsCanvas) {
    this.pc = pc;
  }

  public setConfig(config: EmConfig): void {
    const modeChanged = !this.config || this.config.charges.length !== config.charges.length || this.config.bField !== config.bField || this.config.slicePlane !== config.slicePlane;
    this.config = config;
    if (modeChanged && this.particles.length === 0) {
      this.resetState();
    } else {
      // Reflect charge coordinate updates without wiping active particle trails
      this.charges = this.config.charges.map(c => ({ ...c }));
    }
  }

  public resetState(): void {
    if (!this.config) return;
    // Deep clone charges to avoid mutating the original config array
    this.charges = this.config.charges.map(c => ({ ...c }));
    this.particles = [];
    this.history = [];
    this.t = 0;
  }

  private getDerivatives3D(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    q: number,
    m: number
  ): [number, number, number, number, number, number] {
    const E = this.getFieldAt3D(x, y, z);
    const B = this.config ? this.config.bField : 0;
    const ax = (q / m) * (E.ex + vy * B);
    const ay = (q / m) * (E.ey - vx * B);
    const az = (q / m) * E.ez;
    return [vx, vy, vz, ax, ay, az];
  }

  public step(dt: number): void {
    if (!this.config) return;

    const remainingParticles: EmParticle[] = [];

    for (const p of this.particles) {
      // Runge-Kutta 4th Order (RK4) integration step in 3D
      const [dx1, dy1, dz1, dvx1, dvy1, dvz1] = this.getDerivatives3D(p.x, p.y, p.z, p.vx, p.vy, p.vz, p.q, p.m);

      const x2 = p.x + (dx1 * dt) / 2;
      const y2 = p.y + (dy1 * dt) / 2;
      const z2 = p.z + (dz1 * dt) / 2;
      const vx2 = p.vx + (dvx1 * dt) / 2;
      const vy2 = p.vy + (dvy1 * dt) / 2;
      const vz2 = p.vz + (dvz1 * dt) / 2;
      const [dx2, dy2, dz2, dvx2, dvy2, dvz2] = this.getDerivatives3D(x2, y2, z2, vx2, vy2, vz2, p.q, p.m);

      const x3 = p.x + (dx2 * dt) / 2;
      const y3 = p.y + (dy2 * dt) / 2;
      const z3 = p.z + (dz2 * dt) / 2;
      const vx3 = p.vx + (dvx2 * dt) / 2;
      const vy3 = p.vy + (dvy2 * dt) / 2;
      const vz3 = p.vz + (dvz2 * dt) / 2;
      const [dx3, dy3, dz3, dvx3, dvy3, dvz3] = this.getDerivatives3D(x3, y3, z3, vx3, vy3, vz3, p.q, p.m);

      const x4 = p.x + dx3 * dt;
      const y4 = p.y + dy3 * dt;
      const z4 = p.z + dz3 * dt;
      const vx4 = p.vx + dvx3 * dt;
      const vy4 = p.vy + dvy3 * dt;
      const vz4 = p.vz + dvz3 * dt;
      const [dx4, dy4, dz4, dvx4, dvy4, dvz4] = this.getDerivatives3D(x4, y4, z4, vx4, vy4, vz4, p.q, p.m);

      p.x += (dt / 6) * (dx1 + 2 * dx2 + 2 * dx3 + dx4);
      p.y += (dt / 6) * (dy1 + 2 * dy2 + 2 * dy3 + dy4);
      p.z += (dt / 6) * (dz1 + 2 * dz2 + 2 * dz3 + dz4);
      p.vx += (dt / 6) * (dvx1 + 2 * dvx2 + 2 * dvx3 + dvx4);
      p.vy += (dt / 6) * (dvy1 + 2 * dvy2 + 2 * dvy3 + dvy4);
      p.vz += (dt / 6) * (dvz1 + 2 * dvz2 + 2 * dvz3 + dvz4);

      // Append new position to trail and limit history size
      p.trail.push({ x: p.x, y: p.y, z: p.z });
      if (p.trail.length > 500) {
        p.trail.shift();
      }

      // Contact absorption check with static charges (14px collision radius in screen space)
      const collisionRadius = 14 / this.pc.scale;
      let absorbed = false;
      for (const c of this.charges) {
        const dx = p.x - c.x;
        const dy = p.y - c.y;
        const dz = p.z - (c.z || 0);
        if (dx * dx + dy * dy + dz * dz < collisionRadius * collisionRadius) {
          absorbed = true;
          break;
        }
      }

      // Threat mitigation: automatic annihilation if particle leaves boundaries
      if (p.x < -8 || p.x > 8 || p.y < -6 || p.y > 6 || p.z < -5 || p.z > 5) {
        absorbed = true;
      }

      if (!absorbed) {
        remainingParticles.push(p);
      }
    }

    this.particles = remainingParticles;

    // Record telemetry history for the active particle
    this.t += dt;
    if (this.particles.length > 0) {
      const p = this.particles[0];
      const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy + p.vz * p.vz);
      const ke = 0.5 * p.m * speed * speed;
      const pe = p.q * this.getPotentialAt3D(p.x, p.y, p.z);
      this.history.push({
        t: this.t,
        kineticEnergy: ke,
        potentialEnergy: pe,
        totalEnergy: ke + pe,
        x: p.x,
        v: speed
      });
      if (this.history.length > 200) {
        this.history.shift();
      }
    }
  }

  /**
   * Calculates the electric potential V at point (x, y, z)
   */
  public getPotentialAt3D(x: number, y: number, z: number): number {
    let totalPotential = 0;
    for (const c of this.charges) {
      const dx = x - c.x;
      const dy = y - c.y;
      const dz = z - (c.z || 0);
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz + this.epsilonSq);
      totalPotential += (this.ke * c.q) / dist;
    }
    return totalPotential;
  }

  public getFieldAt3D(x: number, y: number, z: number): { ex: number; ey: number; ez: number } {
    let ex = 0;
    let ey = 0;
    let ez = 0;
    for (const c of this.charges) {
      const dx = x - c.x;
      const dy = y - c.y;
      const dz = z - (c.z || 0);
      const distSq = dx * dx + dy * dy + dz * dz + this.epsilonSq;
      const distCube = Math.pow(distSq, 1.5);
      const mag = (this.ke * c.q) / distCube;
      ex += mag * dx;
      ey += mag * dy;
      ez += mag * dz;
    }
    return { ex, ey, ez };
  }

  /**
   * Calculates the electric potential V at point (x, y)
   */
  public getPotentialAt(x: number, y: number): number {
    return this.getPotentialAt3D(x, y, 0);
  }

  /**
   * Calculates the electric field vector E = (ex, ey) at point (x, y)
   */
  public getFieldAt(x: number, y: number): { ex: number; ey: number } {
    const f = this.getFieldAt3D(x, y, 0);
    return { ex: f.ex, ey: f.ey };
  }

  private drawEquipotentials(canvas: PhysicsCanvas): void {
    const ctx = canvas.ctx;

    // 1. Grid parameters in physics space depending on active slice plane
    const slicePlaneVal = this.config ? (this.config.slicePlane || 'xy') : 'xy';
    const offset = this.config ? (this.config.sliceOffset || 0) : 0;

    let uMin = -8, uMax = 8;
    let vMin = -6, vMax = 6;
    if (slicePlaneVal === 'yz') {
      uMin = -6; uMax = 6;
      vMin = -5; vMax = 5;
    } else if (slicePlaneVal === 'xz') {
      uMin = -8; uMax = 8;
      vMin = -5; vMax = 5;
    }

    const cols = 50;
    const rows = 40;
    const du = (uMax - uMin) / cols;
    const dv = (vMax - vMin) / rows;

    const get3DCoords = (u: number, v: number): { x: number; y: number; z: number } => {
      if (slicePlaneVal === 'yz') {
        return { x: offset, y: u, z: v };
      } else if (slicePlaneVal === 'xz') {
        return { x: u, y: offset, z: v };
      } else {
        return { x: u, y: v, z: offset };
      }
    };

    // 2. Precompute potential grid
    const grid: number[][] = [];
    for (let c = 0; c <= cols; c++) {
      grid[c] = [];
      for (let r = 0; r <= rows; r++) {
        const u = uMin + c * du;
        const v = vMin + r * dv;
        const pt3d = get3DCoords(u, v);
        grid[c][r] = this.getPotentialAt3D(pt3d.x, pt3d.y, pt3d.z);
      }
    }

    // 3. Define target potential values to trace
    const V_targets = [
      -150, -100, -70, -50, -40, -30, -20, -15, -10, -5, -2,
      2, 5, 10, 15, 20, 30, 40, 50, 70, 100, 150
    ];

    ctx.save();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)'; // Amber semi-transparent contours
    ctx.lineWidth = 1.0;

    const lerp = (xa: number, ya: number, xb: number, yb: number, va: number, vb: number, target: number) => {
      if (Math.abs(vb - va) < 1e-6) return { x: xa, y: ya };
      const t = (target - va) / (vb - va);
      return { x: xa + t * (xb - xa), y: ya + t * (yb - ya) };
    };

    // 4. Marching Squares algorithm cell-by-cell
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const v_tl = grid[c][r];
        const v_tr = grid[c + 1][r];
        const v_br = grid[c + 1][r + 1];
        const v_bl = grid[c][r + 1];

        const minV = Math.min(v_tl, v_tr, v_br, v_bl);
        const maxV = Math.max(v_tl, v_tr, v_br, v_bl);

        const u0 = uMin + c * du;
        const v0 = vMin + r * dv;
        const u1 = uMin + (c + 1) * du;
        const v1 = vMin + (r + 1) * dv;

        for (const V_target of V_targets) {
          // Optimization: check if contour target is within the range of cell corners
          if (V_target < minV || V_target > maxV) continue;

          const t_tl = v_tl >= V_target;
          const t_tr = v_tr >= V_target;
          const t_br = v_br >= V_target;
          const t_bl = v_bl >= V_target;

          const points: { x: number; y: number }[] = [];

          if (t_tl !== t_tr) points.push(lerp(u0, v0, u1, v0, v_tl, v_tr, V_target));
          if (t_tr !== t_br) points.push(lerp(u1, v0, u1, v1, v_tr, v_br, V_target));
          if (t_bl !== t_br) points.push(lerp(u0, v1, u1, v1, v_bl, v_br, V_target));
          if (t_tl !== t_bl) points.push(lerp(u0, v0, u0, v1, v_tl, v_bl, V_target));

          if (points.length === 2) {
            const pt3d0 = get3DCoords(points[0].x, points[0].y);
            const pt3d1 = get3DCoords(points[1].x, points[1].y);
            const p1 = this.project(pt3d0.x, pt3d0.y, pt3d0.z);
            const p2 = this.project(pt3d1.x, pt3d1.y, pt3d1.z);
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          } else if (points.length === 4) {
            const v_center = (v_tl + v_tr + v_br + v_bl) / 4;
            const pt3d0 = get3DCoords(points[0].x, points[0].y);
            const pt3d1 = get3DCoords(points[1].x, points[1].y);
            const pt3d2 = get3DCoords(points[2].x, points[2].y);
            const pt3d3 = get3DCoords(points[3].x, points[3].y);
            const p1 = this.project(pt3d0.x, pt3d0.y, pt3d0.z);
            const p2 = this.project(pt3d1.x, pt3d1.y, pt3d1.z);
            const p3 = this.project(pt3d2.x, pt3d2.y, pt3d2.z);
            const p4 = this.project(pt3d3.x, pt3d3.y, pt3d3.z);
            ctx.beginPath();
            if (v_center >= V_target) {
              // Connect Top (0) to Left (3), and Right (1) to Bottom (2)
              ctx.moveTo(p1.x, p1.y);
              ctx.lineTo(p4.x, p4.y);
              ctx.moveTo(p2.x, p2.y);
              ctx.lineTo(p3.x, p3.y);
            } else {
              // Connect Top (0) to Right (1), and Bottom (2) to Left (3)
              ctx.moveTo(p1.x, p1.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.moveTo(p3.x, p3.y);
              ctx.lineTo(p4.x, p4.y);
            }
            ctx.stroke();
          }
        }
      }
    }

    ctx.restore();
  }

  private drawFieldGrid(canvas: PhysicsCanvas): void {
    const isDark = canvas.theme === 'dark';
    const baseColorPrefix = isDark ? 'rgba(255, 255, 255,' : 'rgba(0, 0, 0,';

    const slicePlaneVal = this.config ? (this.config.slicePlane || 'xy') : 'xy';
    const offset = this.config ? (this.config.sliceOffset || 0) : 0;

    // Min distance from charge to avoid arrow overlap
    const minDistanceSq = 0.5 * 0.5; // 0.5 physics units

    // Define grid ranges based on the active slice plane
    let uMin = -8, uMax = 8, uStep = 1.0;
    let vMin = -6, vMax = 6, vStep = 1.0;

    if (slicePlaneVal === 'yz') {
      uMin = -6; uMax = 6; uStep = 1.0; // Y axis
      vMin = -5; vMax = 5; vStep = 1.0; // Z axis
    } else if (slicePlaneVal === 'xz') {
      uMin = -8; uMax = 8; uStep = 1.0; // X axis
      vMin = -5; vMax = 5; vStep = 1.0; // Z axis
    }

    const get3DCoords = (u: number, v: number): { x: number; y: number; z: number } => {
      if (slicePlaneVal === 'yz') {
        return { x: offset, y: u, z: v };
      } else if (slicePlaneVal === 'xz') {
        return { x: u, y: offset, z: v };
      } else {
        return { x: u, y: v, z: offset };
      }
    };

    for (let u = uMin; u <= uMax; u += uStep) {
      for (let v = vMin; v <= vMax; v += vStep) {
        const pt = get3DCoords(u, v);

        // Singularity/overlap check: do not draw arrow if inside or too close to any charge center
        let tooClose = false;
        for (const c of this.charges) {
          const dx = pt.x - c.x;
          const dy = pt.y - c.y;
          const dz = pt.z - (c.z || 0);
          if (dx * dx + dy * dy + dz * dz < minDistanceSq) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;

        const E = this.getFieldAt3D(pt.x, pt.y, pt.z);
        const mag = Math.sqrt(E.ex * E.ex + E.ey * E.ey + E.ez * E.ez);
        if (mag < 1e-4) continue;

        // Non-linear arrow length scaling using clamped arctan
        const maxLength = 0.6; // physics units
        const scaledLength = maxLength * (2 / Math.PI) * Math.atan(mag * 0.05);
        if (scaledLength < 0.05) continue;

        // Fade arrow opacity in weak fields
        const opacity = Math.min(1.0, mag * 0.1) * 0.45;
        if (opacity < 0.02) continue;

        const ux = E.ex / mag;
        const uy = E.ey / mag;
        const uz = E.ez / mag;

        const fx = pt.x - ux * (scaledLength / 2);
        const fy = pt.y - uy * (scaledLength / 2);
        const fz = pt.z - uz * (scaledLength / 2);
        const tx = pt.x + ux * (scaledLength / 2);
        const ty = pt.y + uy * (scaledLength / 2);
        const tz = pt.z + uz * (scaledLength / 2);

        const color = `${baseColorPrefix} ${opacity})`;
        const headSize = Math.max(3, scaledLength * canvas.scale * 0.35);

        this.drawArrow3D(fx, fy, fz, tx, ty, tz, color, {
          lineWidth: 1.2,
          headSize: headSize
        });
      }
    }
  }

  private getNextPointRK2(
    x: number,
    y: number,
    z: number,
    ds: number,
    forward: boolean
  ): { x: number; y: number; z: number } | null {
    const E1 = this.getFieldAt3D(x, y, z);
    const mag1 = Math.sqrt(E1.ex * E1.ex + E1.ey * E1.ey + E1.ez * E1.ez);
    if (mag1 < 1e-4) return null;

    const dir1x = (E1.ex / mag1) * (forward ? 1 : -1);
    const dir1y = (E1.ey / mag1) * (forward ? 1 : -1);
    const dir1z = (E1.ez / mag1) * (forward ? 1 : -1);

    const midX = x + dir1x * (ds / 2);
    const midY = y + dir1y * (ds / 2);
    const midZ = z + dir1z * (ds / 2);

    const E2 = this.getFieldAt3D(midX, midY, midZ);
    const mag2 = Math.sqrt(E2.ex * E2.ex + E2.ey * E2.ey + E2.ez * E2.ez);
    if (mag2 < 1e-4) return null;

    const dir2x = (E2.ex / mag2) * (forward ? 1 : -1);
    const dir2y = (E2.ey / mag2) * (forward ? 1 : -1);
    const dir2z = (E2.ez / mag2) * (forward ? 1 : -1);

    return {
      x: x + dir2x * ds,
      y: y + dir2y * ds,
      z: z + dir2z * ds
    };
  }

  private drawFieldLines(canvas: PhysicsCanvas): void {
    const ctx = canvas.ctx;
    const isDark = canvas.theme === 'dark';

    ctx.save();

    const hasPositive = this.charges.some(c => c.q > 0);
    const startCharges = hasPositive
      ? this.charges.filter(c => c.q > 0)
      : this.charges.filter(c => c.q < 0);
    const forward = hasPositive;

    const rStart = 0.315; // slightly outside physical charge radius (0.3)
    const hitRadiusSq = 0.3 * 0.3;

    for (const c of startCharges) {
      const numLines = Math.round(Math.abs(c.q) * 8);
      if (numLines === 0) continue;

      for (let i = 0; i < numLines; i++) {
        // Fibonacci sphere algorithm to distribute starting directions in 3D
        const goldenAngle = Math.PI * (3 - Math.sqrt(5));
        const y = 1 - (2 * i + 1) / numLines;
        const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = i * goldenAngle;

        const dx = Math.cos(theta) * radiusAtY;
        const dy = Math.sin(theta) * radiusAtY;
        const dz = y;

        let px = c.x + rStart * dx;
        let py = c.y + rStart * dy;
        let pz = (c.z || 0) + rStart * dz;

        const path: { x: number; y: number; z: number }[] = [{ x: px, y: py, z: pz }];
        let stepCount = 0;
        const maxSteps = 300;
        const ds = 0.08;

        while (stepCount < maxSteps) {
          const next = this.getNextPointRK2(px, py, pz, ds, forward);
          if (!next) break;

          px = next.x;
          py = next.y;
          pz = next.z;
          path.push({ x: px, y: py, z: pz });

          // 1. Off-screen boundary termination check
          if (
            px < -20 || px > 20 ||
            py < -15 || py > 15 ||
            pz < -15 || pz > 15
          ) {
            break;
          }

          // 2. Collision with other charges check
          let hitOther = false;
          for (const other of this.charges) {
            if (other.id === c.id && path.length < 5) continue;

            const dx = px - other.x;
            const dy = py - other.y;
            const dz = pz - (other.z || 0);
            if (dx * dx + dy * dy + dz * dz < hitRadiusSq) {
              path.push({ x: other.x, y: other.y, z: (other.z || 0) });
              hitOther = true;
              break;
            }
          }
          if (hitOther) break;

          stepCount++;
        }

        // Draw the path segment-by-segment with depth fading
        if (path.length >= 2) {
          let lastPt = this.project(path[0].x, path[0].y, path[0].z);
          for (let j = 1; j < path.length; j++) {
            const pt = this.project(path[j].x, path[j].y, path[j].z);
            
            // Average zRot of the segment's endpoints
            const avgZRot = (lastPt.zRot + pt.zRot) / 2;
            
            // Map avgZRot from [-8, 8] to [0, 1]
            const t = Math.max(0, Math.min(1, (avgZRot + 8) / 16));
            
            // Map t to stroke width [3px (closest) down to 1px (furthest)]
            const strokeWidth = 3.0 - t * 2.0;
            // Map t to opacity [100% (closest) down to 20% (furthest)]
            const opacity = 1.0 - t * 0.8;
            
            ctx.beginPath();
            ctx.moveTo(lastPt.x, lastPt.y);
            ctx.lineTo(pt.x, pt.y);
            ctx.strokeStyle = isDark ? `rgba(255, 255, 255, ${opacity})` : `rgba(0, 0, 0, ${opacity})`;
            ctx.lineWidth = strokeWidth;
            ctx.stroke();
            
            lastPt = pt;
          }
        }
      }
    }

    ctx.restore();
  }

  public fireParticle(): void {
    if (!this.config) return;
    const yaw = this.config.gunAngle !== undefined ? this.config.gunAngle : (this.config.launchYaw ?? 0);
    const pitch = this.config.launchPitch !== undefined ? this.config.launchPitch : 0;
    const yawRad = yaw * Math.PI / 180;
    const pitchRad = pitch * Math.PI / 180;

    const vx = this.config.gunSpeed * Math.cos(pitchRad) * Math.cos(yawRad);
    const vy = this.config.gunSpeed * Math.cos(pitchRad) * Math.sin(yawRad);
    const vz = this.config.gunSpeed * Math.sin(pitchRad);

    const gunZVal = this.config.gunZ !== undefined ? this.config.gunZ : 0;

    const newParticle: EmParticle = {
      id: 'p_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
      x: this.config.gunX,
      y: this.config.gunY,
      z: gunZVal,
      vx: vx,
      vy: vy,
      vz: vz,
      q: this.config.particleCharge,
      m: this.config.particleMass,
      trail: [{ x: this.config.gunX, y: this.config.gunY, z: gunZVal }]
    };

    if (this.particles.length >= 20) {
      this.particles.shift();
    }
    this.particles.push(newParticle);
  }

  public getGunDragTarget(p: { x: number; y: number }): 'gun-base' | 'gun-barrel' | null {
    if (!this.config) return null;
    const angleRad = this.config.gunAngle * Math.PI / 180;
    const barrelLen = 0.8;
    const tipX = this.config.gunX + Math.cos(angleRad) * barrelLen;
    const tipY = this.config.gunY + Math.sin(angleRad) * barrelLen;

    const distToTip = Math.sqrt((p.x - tipX) ** 2 + (p.y - tipY) ** 2);
    if (distToTip < 0.4) {
      return 'gun-barrel';
    }

    const distToBase = Math.sqrt((p.x - this.config.gunX) ** 2 + (p.y - this.config.gunY) ** 2);
    if (distToBase < 0.4) {
      return 'gun-base';
    }

    return null;
  }

  private drawBField(canvas: PhysicsCanvas): void {
    if (!this.config || Math.abs(this.config.bField) < 1e-4) return;
    const ctx = canvas.ctx;
    const isDark = canvas.theme === 'dark';
    const B = this.config.bField;
    const mode = this.config.bFieldMode;

    const absB = Math.abs(B);
    const intensity = Math.max(0.1, Math.min(1.0, absB / 5.0)); // scale from 0.1 to 1.0 (range 0 to 5)

    if (mode === 'lines') {
      const purpleColor = `rgba(168, 85, 247, ${0.15 + intensity * 0.45})`; // scale opacity [0.15, 0.6]
      const lineWidth = 0.5 + intensity * 2.0; // scale line width [0.5, 2.5]
      const headSize = 5 + intensity * 6; // scale head size [5, 11]

      // Grid points in XY plane for parallel lines
      for (let px = -6; px <= 6; px += 3.0) {
        for (let py = -4.5; py <= 4.5; py += 3.0) {
          const zStart = B > 0 ? -5 : 5;
          const zEnd = B > 0 ? 5 : -5;
          this.drawArrow3D(px, py, zStart, px, py, zEnd, purpleColor, {
            lineWidth: lineWidth,
            headSize: headSize
          });
        }
      }
    } else if (mode === 'symbols') {
      const bColor = isDark 
        ? `rgba(255, 255, 255, ${0.05 + intensity * 0.25})` // scale white opacity [0.05, 0.3]
        : `rgba(0, 0, 0, ${0.05 + intensity * 0.25})`; // scale black opacity [0.05, 0.3]
      const gridPoints: { x: number; y: number }[] = [];
      for (let px = -6; px <= 6; px += 2.0) {
        for (let py = -4.5; py <= 4.5; py += 2.0) {
          gridPoints.push({ x: px, y: py });
        }
      }

      // Draw symbols on Z = -5 and Z = 5
      const facesZ = [-5, 5];
      for (const fz of facesZ) {
        for (const pt of gridPoints) {
          const proj = this.project(pt.x, pt.y, fz);
          const r = (3.0 + intensity * 3.0) * proj.scale3d; // scale radius [3.0, 6.0]
          if (r < 1.0) continue;

          const isExit = (fz === 5 && B > 0) || (fz === -5 && B < 0);

          ctx.save();
          ctx.strokeStyle = bColor;
          ctx.fillStyle = bColor;
          ctx.lineWidth = (0.5 + intensity * 1.0) * proj.scale3d; // scale line width [0.5, 1.5]

          ctx.beginPath();
          ctx.arc(proj.x, proj.y, r, 0, 2 * Math.PI);
          ctx.stroke();

          if (isExit) {
            // Out of page: dot
            ctx.beginPath();
            ctx.arc(proj.x, proj.y, (0.8 + intensity * 1.2) * proj.scale3d, 0, 2 * Math.PI);
            ctx.fill();
          } else {
            // Into page: cross
            const size = r * 0.7;
            ctx.beginPath();
            ctx.moveTo(proj.x - size, proj.y - size);
            ctx.lineTo(proj.x + size, proj.y + size);
            ctx.moveTo(proj.x + size, proj.y - size);
            ctx.lineTo(proj.x - size, proj.y + size);
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }
  }

  private getFacePointCoords(face: CageFace, u: number, v: number): [number, number, number] {
    const coords: [number, number, number] = [0, 0, 0];
    const axisIndex = { x: 0, y: 1, z: 2 };
    coords[axisIndex[face.constantAxis]] = face.constantVal;
    coords[axisIndex[face.uAxis]] = u;
    coords[axisIndex[face.vAxis]] = v;
    return coords;
  }

  private drawFace(canvas: PhysicsCanvas, face: CageFace, gridColor: string, borderColor: string): void {
    const ctx = canvas.ctx;

    // 1. Draw internal gridlines at multiples of 2.0
    ctx.save();
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1.0;

    // Internal u grid lines (lines along constant v)
    for (let v = Math.ceil(face.vMin / 2) * 2; v <= Math.floor(face.vMax / 2) * 2; v += 2) {
      if (v === face.vMin || v === face.vMax) continue; // skip boundaries
      const p1 = this.project(...this.getFacePointCoords(face, face.uMin, v));
      const p2 = this.project(...this.getFacePointCoords(face, face.uMax, v));
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    // Internal v grid lines (lines along constant u)
    for (let u = Math.ceil(face.uMin / 2) * 2; u <= Math.floor(face.uMax / 2) * 2; u += 2) {
      if (u === face.uMin || u === face.uMax) continue; // skip boundaries
      const p1 = this.project(...this.getFacePointCoords(face, u, face.vMin));
      const p2 = this.project(...this.getFacePointCoords(face, u, face.vMax));
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Draw border perimeters
    ctx.save();
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.2;
    const corners = [
      this.project(...this.getFacePointCoords(face, face.uMin, face.vMin)),
      this.project(...this.getFacePointCoords(face, face.uMax, face.vMin)),
      this.project(...this.getFacePointCoords(face, face.uMax, face.vMax)),
      this.project(...this.getFacePointCoords(face, face.uMin, face.vMax))
    ];
    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    for (let i = 1; i < corners.length; i++) {
      ctx.lineTo(corners[i].x, corners[i].y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  private drawCentralAxes(): void {
    const ctx = this.pc.ctx;
    
    // X axis (Red)
    ctx.save();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.0;
    const xStart = this.project(-8, 0, 0);
    const xEnd = this.project(8, 0, 0);
    ctx.beginPath();
    ctx.moveTo(xStart.x, xStart.y);
    ctx.lineTo(xEnd.x, xEnd.y);
    ctx.stroke();
    ctx.restore();

    // Y axis (Green)
    ctx.save();
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.0;
    const yStart = this.project(0, -6, 0);
    const yEnd = this.project(0, 6, 0);
    ctx.beginPath();
    ctx.moveTo(yStart.x, yStart.y);
    ctx.lineTo(yEnd.x, yEnd.y);
    ctx.stroke();
    ctx.restore();

    // Z axis (Blue)
    ctx.save();
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2.0;
    const zStart = this.project(0, 0, -5);
    const zEnd = this.project(0, 0, 5);
    ctx.beginPath();
    ctx.moveTo(zStart.x, zStart.y);
    ctx.lineTo(zEnd.x, zEnd.y);
    ctx.stroke();
    ctx.restore();
  }

  private drawSlicePlaneBoundary(canvas: PhysicsCanvas): void {
    if (!this.config) return;
    const ctx = canvas.ctx;
    const slicePlaneVal = this.config.slicePlane || 'xy';
    const offset = this.config.sliceOffset || 0;

    let corners: [number, number, number][] = [];

    if (slicePlaneVal === 'yz') {
      corners = [
        [offset, -6, -5],
        [offset, 6, -5],
        [offset, 6, 5],
        [offset, -6, 5]
      ];
    } else if (slicePlaneVal === 'xz') {
      corners = [
        [-8, offset, -5],
        [8, offset, -5],
        [8, offset, 5],
        [-8, offset, 5]
      ];
    } else {
      corners = [
        [-8, -6, offset],
        [8, -6, offset],
        [8, 6, offset],
        [-8, 6, offset]
      ];
    }

    const projected = corners.map(c => this.project(c[0], c[1], c[2]));

    ctx.save();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)'; // Amber outline
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(projected[0].x, projected[0].y);
    for (let i = 1; i < projected.length; i++) {
      ctx.lineTo(projected[i].x, projected[i].y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  private drawArrow3D(
    fx: number, fy: number, fz: number,
    tx: number, ty: number, tz: number,
    color: string,
    options: { lineWidth?: number; headSize?: number; dashed?: boolean } = {}
  ): void {
    const from = this.project(fx, fy, fz);
    const to = this.project(tx, ty, tz);

    const lw = options.lineWidth || 2;
    const hs = options.headSize || 12;
    const isDashed = options.dashed || false;

    const ctx = this.pc.ctx;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw;

    if (isDashed) {
      ctx.setLineDash([4, 4]);
    } else {
      ctx.setLineDash([]);
    }

    // Draw stem
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    // Draw arrowhead
    ctx.setLineDash([]);
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const angle = Math.atan2(dy, dx);

    ctx.beginPath();
    ctx.moveTo(to.x, to.y);
    ctx.lineTo(
      to.x - hs * Math.cos(angle - Math.PI / 6),
      to.y - hs * Math.sin(angle - Math.PI / 6)
    );
    ctx.lineTo(
      to.x - hs * Math.cos(angle + Math.PI / 6),
      to.y - hs * Math.sin(angle + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  public draw(canvas: PhysicsCanvas, selectedChargeId: string | null = null): void {
    const ctx = canvas.ctx;
    canvas.clear();
    canvas.resetOrigin();

    // 1. Define the 6 faces of the cage
    const faces: CageFace[] = [
      { constantAxis: 'x', constantVal: -8, uAxis: 'y', uMin: -6, uMax: 6, vAxis: 'z', vMin: -5, vMax: 5 },
      { constantAxis: 'x', constantVal: 8, uAxis: 'y', uMin: -6, uMax: 6, vAxis: 'z', vMin: -5, vMax: 5 },
      { constantAxis: 'y', constantVal: -6, uAxis: 'x', uMin: -8, uMax: 8, vAxis: 'z', vMin: -5, vMax: 5 },
      { constantAxis: 'y', constantVal: 6, uAxis: 'x', uMin: -8, uMax: 8, vAxis: 'z', vMin: -5, vMax: 5 },
      { constantAxis: 'z', constantVal: -5, uAxis: 'x', uMin: -8, uMax: 8, vAxis: 'y', vMin: -6, vMax: 6 },
      { constantAxis: 'z', constantVal: 5, uAxis: 'x', uMin: -8, uMax: 8, vAxis: 'y', vMin: -6, vMax: 6 }
    ];

    // 2. Compute face depths and sort descending (furthest first)
    const faceDepths = faces.map(face => {
      const coords = this.getFacePointCoords(face, 0, 0);
      const projected = this.project(coords[0], coords[1], coords[2]);
      return { face, depth: projected.zRot };
    });

    faceDepths.sort((a, b) => b.depth - a.depth);

    const isDark = canvas.theme === 'dark';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)';
    const borderColor = isDark ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.25)';

    // Pass 1: Render back faces (first 3 sorted faces)
    for (let i = 0; i < 3; i++) {
      this.drawFace(canvas, faceDepths[i].face, gridColor, borderColor);
    }

    // Pass 2: Render central X (Red), Y (Green), and Z (Blue) axes
    this.drawCentralAxes();

    // Pass 3: Render equipotentials, field grid, field lines, B-field, and particles projected at Z=0
    this.drawEquipotentials(canvas);
    this.drawSlicePlaneBoundary(canvas);
    this.drawFieldGrid(canvas);
    this.drawFieldLines(canvas);
    this.drawBField(canvas);

    // Draw particle trails with depth-faded stroke widths and opacities
    ctx.save();
    for (const p of this.particles) {
      if (p.trail.length < 2) continue;
      
      let lastProj = this.project(p.trail[0].x, p.trail[0].y, p.trail[0].z);
      
      for (let i = 1; i < p.trail.length; i++) {
        const pt = p.trail[i];
        const proj = this.project(pt.x, pt.y, pt.z);
        
        // Depth scale based on perspective projection
        const scale = Math.max(0.2, Math.min(2.0, proj.scale3d));
        const lineWidth = 1.0 + (scale - 0.2) * 1.11; // maps [0.2, 2.0] to [1.0, 3.0]
        const opacity = 0.2 + (scale - 0.2) * 0.44; // maps [0.2, 2.0] to [0.2, 1.0]
        
        ctx.beginPath();
        ctx.moveTo(lastProj.x, lastProj.y);
        ctx.lineTo(proj.x, proj.y);
        ctx.strokeStyle = `rgba(16, 185, 129, ${opacity})`; // Glowing green trail
        ctx.lineWidth = lineWidth;
        ctx.stroke();
        
        lastProj = proj;
      }
    }
    ctx.restore();

    // Draw charges
    ctx.save();
    const projectedCharges = this.charges.map(c => {
      const proj = this.project(c.x, c.y, c.z || 0);
      return { charge: c, proj };
    });
    projectedCharges.sort((a, b) => b.proj.zRot - a.proj.zRot);

    for (const { charge: c, proj: screenPos } of projectedCharges) {
      const isSelected = c.id === selectedChargeId;

      // Draw dashed selection outline if selected
      if (isSelected) {
        ctx.save();
        ctx.strokeStyle = '#6366f1'; // Accent color
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.shadowBlur = 8;
        ctx.shadowColor = '#6366f1';
        ctx.beginPath();
        ctx.arc(screenPos.x, screenPos.y, 20 * screenPos.scale3d, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.restore();
      }

      // Draw outer glowing circle with glossy radial gradient
      ctx.save();
      const baseColor = c.q >= 0 ? '#ef4444' : '#3b82f6';
      const radius = 14 * screenPos.scale3d;
      const gradCx = screenPos.x - radius * 0.3;
      const gradCy = screenPos.y - radius * 0.3;
      
      const grad = ctx.createRadialGradient(
        gradCx, gradCy, 0,
        screenPos.x, screenPos.y, radius
      );

      if (c.q >= 0) {
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.2, '#fca5a5');
        grad.addColorStop(0.6, '#ef4444');
        grad.addColorStop(1, '#7f1d1d');
      } else {
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.2, '#93c5fd');
        grad.addColorStop(0.6, '#3b82f6');
        grad.addColorStop(1, '#1e3a8a');
      }

      ctx.fillStyle = grad;
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 2;
      ctx.shadowBlur = 6;
      ctx.shadowColor = baseColor;

      // Draw charge circle
      ctx.beginPath();
      ctx.arc(screenPos.x, screenPos.y, radius, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Draw sign / label (+ or -) overlay centered at the screen coordinates
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.round(16 * screenPos.scale3d)}px Outfit, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = c.q >= 0 ? '+' : '-';
      ctx.fillText(label, screenPos.x, screenPos.y);
      ctx.restore();
    }
    ctx.restore();

    // Draw active particles using their actual 3D coordinates
    ctx.save();
    for (const p of this.particles) {
      const screenPos = this.project(p.x, p.y, p.z);
      ctx.beginPath();
      ctx.arc(screenPos.x, screenPos.y, 6 * screenPos.scale3d, 0, 2 * Math.PI);
      ctx.fillStyle = p.q >= 0 ? '#ef4444' : '#3b82f6';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Draw particle gun turret in 3D
    if (this.config) {
      const yaw = this.config.gunAngle !== undefined ? this.config.gunAngle : (this.config.launchYaw ?? 0);
      const pitch = this.config.launchPitch !== undefined ? this.config.launchPitch : 0;
      const yawRad = yaw * Math.PI / 180;
      const pitchRad = pitch * Math.PI / 180;
      const barrelLen = 0.8; // physics units
      
      const gunZVal = this.config.gunZ !== undefined ? this.config.gunZ : 0;

      const barrelTipX = this.config.gunX + Math.cos(pitchRad) * Math.cos(yawRad) * barrelLen;
      const barrelTipY = this.config.gunY + Math.cos(pitchRad) * Math.sin(yawRad) * barrelLen;
      const barrelTipZ = gunZVal + Math.sin(pitchRad) * barrelLen;

      const gunScreen = this.project(this.config.gunX, this.config.gunY, gunZVal);
      const tipScreen = this.project(barrelTipX, barrelTipY, barrelTipZ);

      // 1. Draw dashed initial velocity direction arrow
      const arrowLen = this.config.gunSpeed * 0.08;
      const arrowEndX = barrelTipX + Math.cos(pitchRad) * Math.cos(yawRad) * arrowLen;
      const arrowEndY = barrelTipY + Math.cos(pitchRad) * Math.sin(yawRad) * arrowLen;
      const arrowEndZ = barrelTipZ + Math.sin(pitchRad) * arrowLen;
      this.drawArrow3D(barrelTipX, barrelTipY, barrelTipZ, arrowEndX, arrowEndY, arrowEndZ, 'rgba(168, 85, 247, 0.6)', { dashed: true, headSize: 8 * gunScreen.scale3d });

      // 2. Draw turret base outer circle
      ctx.save();
      ctx.strokeStyle = '#a855f7';
      ctx.fillStyle = canvas.theme === 'dark' ? 'rgba(168, 85, 247, 0.2)' : 'rgba(168, 85, 247, 0.1)';
      ctx.lineWidth = 2.5 * gunScreen.scale3d;
      ctx.beginPath();
      ctx.arc(gunScreen.x, gunScreen.y, 18 * gunScreen.scale3d, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 3. Draw thick barrel pointing at aiming angles
      ctx.save();
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 6 * gunScreen.scale3d;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(gunScreen.x, gunScreen.y);
      ctx.lineTo(tipScreen.x, tipScreen.y);
      ctx.stroke();
      ctx.restore();

      // 4. Draw turret base inner core
      ctx.save();
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(gunScreen.x, gunScreen.y, 10 * gunScreen.scale3d, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();
    }

    // Pass 5: Render front faces (last 3 sorted faces)
    for (let i = 3; i < 6; i++) {
      this.drawFace(canvas, faceDepths[i].face, gridColor, borderColor);
    }
  }
}
