import type { SemiConfig } from '../types';
import { PhysicsCanvas } from '../PhysicsCanvas';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: 'electron' | 'hole';
}

interface Recombination {
  x: number;
  y: number;
  life: number; // starts at 0.5s and decays to 0
}

interface StaticIon {
  x: number;
  y: number;
}

export class SemiDiagram {
  private pc: PhysicsCanvas;
  private config!: SemiConfig;

  // Diode Lab State
  public particles: Particle[] = [];
  public recombinations: Recombination[] = [];
  private positiveIons: StaticIon[] = [];
  private negativeIons: StaticIon[] = [];
  
  // Dragging State
  private isDraggingJunction: boolean = false;

  // Rectifier State
  public t: number = 0;
  public vOut: number = 0;
  public activeDiodes: boolean[] = [false, false, false, false];
  public generatorPhase: number = 0;
  public loadPhase: number = 0;
  public isConducting: boolean = false;

  // History buffer for oscilloscope YT plot
  public history: { t: number; vIn: number; vOut: number }[] = [];
  private readonly maxHistory = 500;

  constructor(pc: PhysicsCanvas) {
    this.pc = pc;
    this.initializeStaticIons();
  }

  private initializeStaticIons() {
    this.positiveIons = [];
    this.negativeIons = [];
    
    // Create a 6x6 grid of donor/acceptor atoms on each side
    // They are "uncovered" as the depletion zone reaches their x coordinate.
    const rows = 6;
    const cols = 6;
    for (let r = 0; r < rows; r++) {
      const y = -1.6 + (r / (rows - 1)) * 3.2;
      for (let c = 0; c < cols; c++) {
        // P-side negative acceptor ions: x from -3.8 to -0.2
        const px = -3.8 + (c / (cols - 1)) * 3.6;
        this.negativeIons.push({ x: px, y });

        // N-side positive donor ions: x from 0.2 to 3.8
        const nx = 0.2 + (c / (cols - 1)) * 3.6;
        this.positiveIons.push({ x: nx, y });
      }
    }
  }

  public setConfig(config: SemiConfig): void {
    const isNewMode = !this.config || this.config.mode !== config.mode;
    this.config = config;
    if (isNewMode) {
      this.resetState();
    }
  }

  public resetState(): void {
    this.t = 0;
    this.vOut = 0;
    this.activeDiodes = [false, false, false, false];
    this.generatorPhase = 0;
    this.loadPhase = 0;
    this.isConducting = false;
    this.history = [];
    this.recombinations = [];
    this.isDraggingJunction = false;

    this.initializeParticles();
  }

  private initializeParticles() {
    this.particles = [];
    const doping = this.config ? this.config.dopingLevel : 5;
    
    // Determine carrier density based on doping
    const majorityCount = 40 + doping * 8; // e.g. 48 to 120
    const minorityCount = 6;

    // P-side: Majority Holes, Minority Electrons
    for (let i = 0; i < majorityCount; i++) {
      this.particles.push({
        x: -4.0 + Math.random() * 3.8,
        y: -1.9 + Math.random() * 3.8,
        vx: (Math.random() - 0.5) * 1.5,
        vy: (Math.random() - 0.5) * 1.5,
        type: 'hole'
      });
    }
    for (let i = 0; i < minorityCount; i++) {
      this.particles.push({
        x: -4.0 + Math.random() * 3.8,
        y: -1.9 + Math.random() * 3.8,
        vx: (Math.random() - 0.5) * 1.5,
        vy: (Math.random() - 0.5) * 1.5,
        type: 'electron'
      });
    }

    // N-side: Majority Electrons, Minority Holes
    for (let i = 0; i < majorityCount; i++) {
      this.particles.push({
        x: 0.2 + Math.random() * 3.8,
        y: -1.9 + Math.random() * 3.8,
        vx: (Math.random() - 0.5) * 1.5,
        vy: (Math.random() - 0.5) * 1.5,
        type: 'electron'
      });
    }
    for (let i = 0; i < minorityCount; i++) {
      this.particles.push({
        x: 0.2 + Math.random() * 3.8,
        y: -1.9 + Math.random() * 3.8,
        vx: (Math.random() - 0.5) * 1.5,
        vy: (Math.random() - 0.5) * 1.5,
        type: 'hole'
      });
    }
  }

  public getBiasVoltage(): number {
    return this.config ? this.config.biasVoltage : 0;
  }

  public setBiasVoltage(v: number): void {
    if (this.config) {
      this.config.biasVoltage = v;
    }
  }

  public handleDragStart(x: number, y: number): boolean {
    if (this.config.mode !== 'diode') return false;
    
    // Check if clicked inside the junction box: x in [-4, 4], y in [-2, 2]
    if (x >= -4 && x <= 4 && y >= -2 && y <= 2) {
      this.isDraggingJunction = true;
      this.updateBiasFromDrag(x);
      return true;
    }
    return false;
  }

  public handleDragMove(x: number, _y: number): void {
    if (this.isDraggingJunction) {
      this.updateBiasFromDrag(x);
    }
  }

  public handleDragEnd(): void {
    this.isDraggingJunction = false;
  }

  private updateBiasFromDrag(x: number): void {
    // Map x from [-4, 4] to biasVoltage range [-12.0, 1.5]
    const clampedX = Math.max(-4, Math.min(4, x));
    const ratio = (clampedX + 4) / 8; // 0 to 1
    const newBias = -12.0 + ratio * 13.5; // -12.0V to +1.5V
    this.setBiasVoltage(Math.max(-15, Math.min(5, newBias)));
  }

  public step(dt: number): void {
    if (!this.config) return;
    
    // Cap dt to prevent instability and ignore negative steps
    const finalDt = Math.max(0, Math.min(dt, 0.05));
    this.t += finalDt;

    if (this.config.mode === 'diode') {
      this.stepDiode(finalDt);
    } else {
      this.stepRectifiers(finalDt);
    }
  }

  private stepDiode(dt: number): void {
    // Update recombinations
    this.recombinations = this.recombinations.filter(r => {
      r.life -= dt;
      return r.life > 0;
    });

    const vBuiltIn = 0.7;
    const bias = this.config.biasVoltage;
    
    // Depletion width W (scales dynamically)
    // W = W0 * sqrt(vBuiltIn - bias)
    // Let's cap bias voltage slightly below built-in voltage to avoid square root of negative
    const diff = Math.max(0.01, vBuiltIn - bias);
    const W = Math.max(0.1, Math.min(4.0, 0.9 * Math.sqrt(diff)));

    const doping = this.config.dopingLevel;
    const recombinationRadius = 0.16;

    // Update carriers
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];

      // 1. Random Walk (Diffusion / Thermal motion)
      // Doping decreases mobility (velocity variance)
      const thermalScale = Math.max(1.0, 3.5 - doping * 0.15);
      p.vx += (Math.random() - 0.5) * thermalScale * dt;
      p.vy += (Math.random() - 0.5) * thermalScale * dt;

      // 2. Drift under field inside depletion zone [-W/2, W/2]
      if (p.x >= -W / 2 && p.x <= W / 2) {
        // E_field points opposite to built-in.
        const fieldStrength = -3.5 * (vBuiltIn - bias);
        const accX = p.type === 'hole' ? fieldStrength : -fieldStrength;
        p.vx += accX * dt;
      }

      // Cap speed to avoid runaway particles
      const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      const maxSpeed = 3.5;
      if (speed > maxSpeed) {
        p.vx = (p.vx / speed) * maxSpeed;
        p.vy = (p.vy / speed) * maxSpeed;
      }

      // 3. Move
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // 4. Boundary Collision/Clamp within junction box x in [-4, 4], y in [-1.9, 1.9]
      if (p.y < -1.95) { p.y = -1.95; p.vy = -p.vy; }
      if (p.y > 1.95) { p.y = 1.95; p.vy = -p.vy; }

      // If particles reach electrodes, inject them back on the other side if forward bias is active
      if (p.x < -3.95) {
        if (bias > 0 && p.type === 'electron') {
          p.x = 3.9;
          p.y = -1.9 + Math.random() * 3.8;
          p.vx = -Math.abs(p.vx);
        } else {
          p.x = -3.95;
          p.vx = -p.vx;
        }
      } else if (p.x > 3.95) {
        if (bias > 0 && p.type === 'hole') {
          p.x = -3.9;
          p.y = -1.9 + Math.random() * 3.8;
          p.vx = Math.abs(p.vx);
        } else {
          p.x = 3.95;
          p.vx = -p.vx;
        }
      }
    }

    // 5. Recombination near junction interface
    for (let i = 0; i < this.particles.length; i++) {
      const p1 = this.particles[i];
      if (!p1) continue;

      for (let j = i + 1; j < this.particles.length; j++) {
        const p2 = this.particles[j];
        if (!p2 || p1.type === p2.type) continue;

        // Distance check
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < recombinationRadius) {
          // Trigger recombination!
          this.recombinations.push({
            x: (p1.x + p2.x) / 2,
            y: (p1.y + p2.y) / 2,
            life: 0.5
          });

          // Regenerate one hole at P electrode (x = -3.9) and one electron at N electrode (x = 3.9)
          p1.x = -3.9;
          p1.y = -1.9 + Math.random() * 3.8;
          p1.type = 'hole';
          p1.vx = Math.random() * 0.8;
          p1.vy = (Math.random() - 0.5) * 0.8;

          p2.x = 3.9;
          p2.y = -1.9 + Math.random() * 3.8;
          p2.type = 'electron';
          p2.vx = -Math.random() * 0.8;
          p2.vy = (Math.random() - 0.5) * 0.8;
          break;
        }
      }
    }
  }

  private stepRectifiers(dt: number): void {
    const freq = this.config.acFrequency;
    const R = this.config.loadResistance;
    const C = this.config.filterCapacitance * 1e-6; // convert uF to Farads

    // AC input: amplitude 10V
    const vAmplitude = 10.0;
    const vIn = vAmplitude * Math.sin(2 * Math.PI * freq * this.t);

    const isFullWave = this.config.mode === 'full-wave';
    const diodeThreshold = 0.7;

    // Capacitive load differential solver
    let vRect = isFullWave ? Math.abs(vIn) : vIn;
    if (vRect < 0) vRect = 0;

    const drop = isFullWave ? 2 * diodeThreshold : diodeThreshold;
    
    // Calculate what vOut would decay to during this step if the diode did not conduct
    const tau = R * C;
    const vOutDecayed = tau > 0 ? this.vOut * Math.exp(-dt / tau) : 0;
    
    // Diode conducts if source voltage exceeds the decayed capacitor voltage
    const isConducting = (vRect - drop) > vOutDecayed;
    this.isConducting = isConducting;

    if (isConducting) {
      // Direct charging phase
      this.vOut = vRect - drop;
    } else {
      // Exponential discharge phase
      this.vOut = vOutDecayed;
    }
    
    if (this.vOut < 0.0) this.vOut = 0.0;

    // Update animation phases
    const spacing = 22;
    const genSpeed = this.isConducting ? 120 * (Math.abs(vIn) / vAmplitude) : 0;
    this.generatorPhase = (this.generatorPhase + genSpeed * dt) % spacing;

    const loadSpeed = 120 * (this.vOut / vAmplitude);
    this.loadPhase = (this.loadPhase + loadSpeed * dt) % spacing;

    // Determine active diodes
    this.activeDiodes = [false, false, false, false];
    if (isConducting) {
      if (isFullWave) {
        if (vIn > drop) {
          // positive cycle: D3 and D2 conduct
          this.activeDiodes = [false, true, true, false];
        } else if (vIn < -drop) {
          // negative cycle: D4 and D1 conduct
          this.activeDiodes = [true, false, false, true];
        }
      } else {
        // half-wave: single diode conducts on positive cycle
        this.activeDiodes = [vIn > diodeThreshold, false, false, false];
      }
    }

    // Save history for oscilloscope plot
    this.history.push({
      t: this.t,
      vIn,
      vOut: this.vOut
    });

    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }
  }

  public draw(): void {
    this.pc.clear();
    
    // Draw background grid if selected
    if (this.config.showGrid) {
      this.pc.drawGrid();
    }

    if (this.config.mode === 'diode') {
      this.drawDiodeLab();
    } else {
      this.drawRectifierCircuit();
    }
  }

  private drawDiodeLab(): void {
    const ctx = this.pc.ctx;
    const vBuiltIn = 0.7;
    const bias = this.config.biasVoltage;
    const diff = Math.max(0.01, vBuiltIn - bias);
    const W = Math.max(0.1, Math.min(4.0, 0.9 * Math.sqrt(diff)));

    // 1. Draw Large Junction Box centered at (0,0), size 8x4 units
    const pTopLeft = this.pc.toScreen(-4, 2);
    const pBottomRight = this.pc.toScreen(4, -2);
    const boxW = pBottomRight.x - pTopLeft.x;
    const boxH = pBottomRight.y - pTopLeft.y;

    // Draw P-type background (left half)
    const pMid = this.pc.toScreen(0, 0);
    ctx.fillStyle = 'rgba(249, 115, 22, 0.12)'; // Orange-red tint
    ctx.fillRect(pTopLeft.x, pTopLeft.y, pMid.x - pTopLeft.x, boxH);

    // Draw N-type background (right half)
    ctx.fillStyle = 'rgba(6, 182, 212, 0.12)'; // Cyan-blue tint
    ctx.fillRect(pMid.x, pTopLeft.y, pBottomRight.x - pMid.x, boxH);

    // Draw depletion region overlay centered at x=0, width W
    const depLeft = this.pc.toScreen(-W / 2, 0).x;
    const depRight = this.pc.toScreen(W / 2, 0).x;
    ctx.fillStyle = 'rgba(107, 114, 128, 0.28)'; // Gray depletion overlay
    ctx.fillRect(depLeft, pTopLeft.y, depRight - depLeft, boxH);

    // Draw region boundaries
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(depLeft, pTopLeft.y);
    ctx.lineTo(depLeft, pBottomRight.y);
    ctx.moveTo(depRight, pTopLeft.y);
    ctx.lineTo(depRight, pBottomRight.y);
    ctx.stroke();

    // Draw junction interface line at x=0
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(pMid.x, pTopLeft.y);
    ctx.lineTo(pMid.x, pBottomRight.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2. Draw Uncovered Static Ions in Depletion region
    ctx.font = 'bold 12px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Negative acceptor ions on P-side (only if x > -W/2)
    this.negativeIons.forEach(ion => {
      if (ion.x > -W / 2) {
        const s = this.pc.toScreen(ion.x, ion.y);
        ctx.fillStyle = '#f97316'; // Holes color
        ctx.fillText('-', s.x, s.y);
      }
    });

    // Positive donor ions on N-side (only if x < W/2)
    this.positiveIons.forEach(ion => {
      if (ion.x < W / 2) {
        const s = this.pc.toScreen(ion.x, ion.y);
        ctx.fillStyle = '#06b6d4'; // Electrons color
        ctx.fillText('+', s.x, s.y);
      }
    });

    // 3. Draw Mobile Charge Carriers (Particles)
    this.particles.forEach(p => {
      const s = this.pc.toScreen(p.x, p.y);
      ctx.fillStyle = p.type === 'hole' ? '#f97316' : '#06b6d4'; // Holes Orange-red, Electrons Cyan-blue
      ctx.beginPath();
      ctx.arc(s.x, s.y, 4, 0, Math.PI * 2);
      ctx.fill();

      // Add sign inside carriers
      ctx.fillStyle = '#fff';
      ctx.font = '8px monospace';
      ctx.fillText(p.type === 'hole' ? '+' : '-', s.x, s.y);
    });

    // 4. Draw fading recombination flashes
    this.recombinations.forEach(r => {
      const s = this.pc.toScreen(r.x, r.y);
      const alpha = r.life / 0.5;
      
      const grad = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, 16);
      grad.addColorStop(0, `rgba(254, 240, 138, ${alpha})`); // Soft yellow
      grad.addColorStop(0.5, `rgba(234, 179, 8, ${alpha * 0.4})`); // Amber
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 16, 0, Math.PI * 2);
      ctx.fill();
    });

    // 5. Draw Junction Box Outer Border & Contacts
    ctx.strokeStyle = this.pc.theme === 'dark' ? '#fff' : '#000';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(pTopLeft.x, pTopLeft.y, boxW, boxH);

    // Label P-type and N-type regions
    ctx.fillStyle = this.pc.theme === 'dark' ? '#fff' : '#000';
    ctx.font = 'bold 16px Outfit, sans-serif';
    ctx.fillText('P-TYPE (Anode)', pTopLeft.x + 80, pTopLeft.y - 20);
    ctx.fillText('N-TYPE (Cathode)', pBottomRight.x - 80, pTopLeft.y - 20);

    // Draw bias wire terminals and labels
    ctx.strokeStyle = this.pc.theme === 'dark' ? '#eee' : '#333';
    ctx.lineWidth = 2;
    
    // Left terminal wire
    ctx.beginPath();
    ctx.moveTo(pTopLeft.x, pMid.y);
    ctx.lineTo(pTopLeft.x - 40, pMid.y);
    // Right terminal wire
    ctx.moveTo(pBottomRight.x, pMid.y);
    ctx.lineTo(pBottomRight.x + 40, pMid.y);
    ctx.stroke();

    // Draw status text below
    ctx.fillStyle = this.pc.theme === 'dark' ? '#9ca3af' : '#4b5563';
    ctx.font = '13px Outfit, sans-serif';
    ctx.textAlign = 'center';
    
    const statusText = bias > 0.0
      ? `Forward Bias: Depletion zone shrinks, majority current flows.`
      : bias < -12.0
        ? `Breakdown: Depletion zone yields to reverse avalanche current!`
        : `Reverse Bias: Depletion zone widens, current blocked.`;
    ctx.fillText(statusText, pMid.x, pBottomRight.y + 25);
  }

  private drawRectifierCircuit(): void {
    const ctx = this.pc.ctx;
    const isFullWave = this.config.mode === 'full-wave';

    // 1. Draw circuit outline and wires
    ctx.strokeStyle = this.pc.theme === 'dark' ? '#6b7280' : '#9ca3af';
    ctx.lineWidth = 2;

    if (!isFullWave) {
      // HALF WAVE CIRCUIT
      const sSource = this.pc.toScreen(-3, 0);
      const sTopLeft = this.pc.toScreen(-3, 1.5);
      const sTopRight = this.pc.toScreen(3, 1.5);
      const sBottomLeft = this.pc.toScreen(-3, -1.5);
      const sBottomRight = this.pc.toScreen(3, -1.5);

      ctx.beginPath();
      ctx.moveTo(sSource.x, sSource.y - 20);
      ctx.lineTo(sTopLeft.x, sTopLeft.y);
      const sDiodeL = this.pc.toScreen(-1.2, 1.5);
      const sDiodeR = this.pc.toScreen(-0.2, 1.5);
      ctx.lineTo(sDiodeL.x, sDiodeL.y);
      ctx.moveTo(sDiodeR.x, sDiodeR.y);
      ctx.lineTo(sTopRight.x, sTopRight.y);
      
      ctx.moveTo(sSource.x, sSource.y + 20);
      ctx.lineTo(sBottomLeft.x, sBottomLeft.y);
      ctx.lineTo(sBottomRight.x, sBottomRight.y);
      ctx.stroke();

      this.drawACSource(sSource.x, sSource.y, 20);

      const dActive = this.activeDiodes[0];
      this.drawDiode(sDiodeL.x, sDiodeL.y, sDiodeR.x, sDiodeR.y, dActive);

      const sCapT = this.pc.toScreen(1.0, 1.5);
      const sCapB = this.pc.toScreen(1.0, -1.5);
      ctx.beginPath();
      ctx.moveTo(sCapT.x, sCapT.y);
      ctx.lineTo(sCapT.x, sCapT.y + 20);
      ctx.moveTo(sCapB.x, sCapB.y);
      ctx.lineTo(sCapB.x, sCapB.y - 20);
      ctx.stroke();
      this.drawCapacitor(sCapT.x, sCapT.y + 20, sCapB.x, sCapB.y - 20);

      const sResT = this.pc.toScreen(3.0, 1.5);
      const sResB = this.pc.toScreen(3.0, -1.5);
      ctx.beginPath();
      ctx.moveTo(sResT.x, sResT.y);
      ctx.lineTo(sResT.x, sResT.y + 15);
      ctx.moveTo(sResB.x, sResB.y);
      ctx.lineTo(sResB.x, sResB.y - 15);
      ctx.stroke();
      this.drawResistor(sResT.x, sResT.y + 15, sResB.x, sResB.y - 15);

      this.drawCurrentDotsHalfWave(sSource, sTopLeft, sDiodeL, sDiodeR, sCapT, sCapB, sResT, sResB, sBottomLeft);

    } else {
      // FULL WAVE BRIDGE RECTIFIER CIRCUIT
      const sSource = this.pc.toScreen(-4, 0);
      const sACWireT = this.pc.toScreen(-4, 1.0);
      const sACWireB = this.pc.toScreen(-4, -1.0);
      
      const sBridgeL = this.pc.toScreen(-2.0, 0);
      const sBridgeR = this.pc.toScreen(0, 0);
      const sBridgeT = this.pc.toScreen(-1.0, 1.0);
      const sBridgeB = this.pc.toScreen(-1.0, -1.0);

      ctx.beginPath();
      ctx.moveTo(sSource.x, sSource.y - 20);
      ctx.lineTo(sSource.x, sACWireT.y);
      ctx.lineTo(sBridgeL.x, sBridgeL.y);

      ctx.moveTo(sSource.x, sSource.y + 20);
      ctx.lineTo(sSource.x, sACWireB.y);
      ctx.lineTo(sBridgeR.x, sBridgeR.y);
      ctx.stroke();

      this.drawACSource(sSource.x, sSource.y, 20);

      // D1: from Bottom to Left
      this.drawDiode(sBridgeB.x, sBridgeB.y, sBridgeL.x, sBridgeL.y, this.activeDiodes[0]);
      // D2: from Bottom to Right
      this.drawDiode(sBridgeB.x, sBridgeB.y, sBridgeR.x, sBridgeR.y, this.activeDiodes[1]);
      // D3: from Left to Top
      this.drawDiode(sBridgeL.x, sBridgeL.y, sBridgeT.x, sBridgeT.y, this.activeDiodes[2]);
      // D4: from Right to Top
      this.drawDiode(sBridgeR.x, sBridgeR.y, sBridgeT.x, sBridgeT.y, this.activeDiodes[3]);

      const sRailTP1 = this.pc.toScreen(-1.0, 1.5);
      const sRailBP1 = this.pc.toScreen(-1.0, -1.5);
      
      const sRailTP2 = this.pc.toScreen(3.0, 1.5);
      const sRailBP2 = this.pc.toScreen(3.0, -1.5);

      ctx.beginPath();
      ctx.moveTo(sBridgeT.x, sBridgeT.y);
      ctx.lineTo(sRailTP1.x, sRailTP1.y);
      ctx.lineTo(sRailTP2.x, sRailTP2.y);

      ctx.moveTo(sBridgeB.x, sBridgeB.y);
      ctx.lineTo(sRailBP1.x, sRailBP1.y);
      ctx.lineTo(sRailBP2.x, sRailBP2.y);
      ctx.stroke();

      const sCapT = this.pc.toScreen(1.5, 1.5);
      const sCapB = this.pc.toScreen(1.5, -1.5);
      ctx.beginPath();
      ctx.moveTo(sCapT.x, sCapT.y);
      ctx.lineTo(sCapT.x, sCapT.y + 20);
      ctx.moveTo(sCapB.x, sCapB.y);
      ctx.lineTo(sCapB.x, sCapB.y - 20);
      ctx.stroke();
      this.drawCapacitor(sCapT.x, sCapT.y + 20, sCapB.x, sCapB.y - 20);

      const sResT = this.pc.toScreen(3.0, 1.5);
      const sResB = this.pc.toScreen(3.0, -1.5);
      ctx.beginPath();
      ctx.moveTo(sResT.x, sResT.y);
      ctx.lineTo(sResT.x, sResT.y + 15);
      ctx.moveTo(sResB.x, sResB.y);
      ctx.lineTo(sResB.x, sResB.y - 15);
      ctx.stroke();
      this.drawResistor(sResT.x, sResT.y + 15, sResB.x, sResB.y - 15);

      this.drawCurrentDotsFullWave(
        sSource, sBridgeL, sBridgeR, sBridgeT, sBridgeB,
        sRailTP1, sCapT, sResT, sResB, sCapB, sRailBP1
      );
    }
  }

  // --- Core Drawing Components Helpers ---
  private drawACSource(cx: number, cy: number, r: number) {
    const ctx = this.pc.ctx;
    ctx.fillStyle = this.pc.theme === 'dark' ? '#1f2937' : '#e5e7eb';
    ctx.strokeStyle = this.pc.theme === 'dark' ? '#fff' : '#000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    for (let i = -10; i <= 10; i++) {
      const x = cx + i;
      const y = cy + Math.sin((i / 10) * Math.PI * 1.5) * 8;
      if (i === -10) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = this.pc.theme === 'dark' ? '#9ca3af' : '#4b5563';
    ctx.font = '10px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('AC', cx, cy - 25);
  }

  private drawDiode(x1: number, y1: number, x2: number, y2: number, active: boolean) {
    const ctx = this.pc.ctx;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.sqrt(dx * dx + dy * dy);
    const nx = dx / len;
    const ny = dy / len;

    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;

    ctx.strokeStyle = active ? '#10b981' : '#6b7280';
    ctx.lineWidth = active ? 3 : 2;

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(cx - nx * 10, cy - ny * 10);
    ctx.moveTo(cx + nx * 10, cy + ny * 10);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    const tx1 = cx - nx * 8 - ny * 8;
    const ty1 = cy - ny * 8 + nx * 8;
    const tx2 = cx - nx * 8 + ny * 8;
    const ty2 = cy - ny * 8 - nx * 8;
    const tx3 = cx + nx * 8;
    const ty3 = cy + ny * 8;

    ctx.fillStyle = active ? 'rgba(16, 185, 129, 0.25)' : 'rgba(107, 114, 128, 0.1)';
    ctx.beginPath();
    ctx.moveTo(tx1, ty1);
    ctx.lineTo(tx2, ty2);
    ctx.lineTo(tx3, ty3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const bx1 = cx + nx * 8 - ny * 8;
    const by1 = cy + ny * 8 + nx * 8;
    const bx2 = cx + nx * 8 + ny * 8;
    const by2 = cy + ny * 8 - nx * 8;
    ctx.beginPath();
    ctx.moveTo(bx1, by1);
    ctx.lineTo(bx2, by2);
    ctx.stroke();
  }

  private drawCapacitor(x1: number, y1: number, x2: number, y2: number) {
    const ctx = this.pc.ctx;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.sqrt(dx * dx + dy * dy);
    const nx = dx / len;
    const ny = dy / len;

    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;

    ctx.strokeStyle = this.pc.theme === 'dark' ? '#fff' : '#000';
    ctx.lineWidth = 2.5;

    const px1 = cx - nx * 3 - ny * 12;
    const py1 = cy - ny * 3 + nx * 12;
    const px2 = cx - nx * 3 + ny * 12;
    const py2 = cy - ny * 3 - nx * 12;

    ctx.beginPath();
    ctx.moveTo(px1, py1);
    ctx.lineTo(px2, py2);
    ctx.stroke();

    const px3 = cx + nx * 3 - ny * 12;
    const py3 = cy + ny * 3 + nx * 12;
    const px4 = cx + nx * 3 + ny * 12;
    const py4 = cy + ny * 3 - nx * 12;

    ctx.beginPath();
    ctx.moveTo(px3, py3);
    ctx.lineTo(px4, py4);
    ctx.stroke();
  }

  private drawResistor(x1: number, y1: number, x2: number, y2: number) {
    const ctx = this.pc.ctx;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.sqrt(dx * dx + dy * dy);
    const nx = dx / len;
    const ny = dy / len;

    ctx.strokeStyle = this.pc.theme === 'dark' ? '#fff' : '#000';
    ctx.lineWidth = 2;
    
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    
    const numPoints = 6;
    for (let i = 0; i <= numPoints; i++) {
      const t = i / numPoints;
      const rx = x1 + dx * t;
      const ry = y1 + dy * t;
      
      if (i > 0 && i < numPoints) {
        const perpAmp = (i % 2 === 0 ? 1 : -1) * 8;
        ctx.lineTo(rx - ny * perpAmp, ry + nx * perpAmp);
      } else {
        ctx.lineTo(rx, ry);
      }
    }
    ctx.stroke();
  }

  // --- Current Dots Animation ---
  private drawCurrentDotsHalfWave(
    sSource: { x: number; y: number },
    sTopLeft: { x: number; y: number },
    sDiodeL: { x: number; y: number },
    sDiodeR: { x: number; y: number },
    sCapT: { x: number; y: number },
    sCapB: { x: number; y: number },
    sResT: { x: number; y: number },
    sResB: { x: number; y: number },
    sBottomLeft: { x: number; y: number }
  ) {
    const ctx = this.pc.ctx;
    
    // 1. Draw Load Loop (always active, speed proportional to vOut)
    const localLoop: { x: number; y: number }[] = [
      sCapT,
      sResT,
      sResB,
      sCapB,
      sCapT
    ];
    this.drawDotsAlongPath(ctx, localLoop, this.loadPhase);

    // 2. Draw Generator Loop (only active when conducting)
    if (this.isConducting) {
      const pathPoints: { x: number; y: number }[] = [
        sSource,
        sTopLeft,
        sDiodeL,
        sDiodeR,
        sCapT,
        sCapB,
        sBottomLeft,
        sSource
      ];
      this.drawDotsAlongPath(ctx, pathPoints, this.generatorPhase);
    }
  }

  private drawCurrentDotsFullWave(
    sSource: { x: number; y: number },
    sBridgeL: { x: number; y: number },
    sBridgeR: { x: number; y: number },
    sBridgeT: { x: number; y: number },
    sBridgeB: { x: number; y: number },
    sRailTP1: { x: number; y: number },
    sCapT: { x: number; y: number },
    sResT: { x: number; y: number },
    sResB: { x: number; y: number },
    sCapB: { x: number; y: number },
    sRailBP1: { x: number; y: number }
  ) {
    const ctx = this.pc.ctx;
    
    // 1. Draw Load Loop (always active, speed proportional to vOut)
    const localLoop: { x: number; y: number }[] = [
      sCapT,
      sResT,
      sResB,
      sCapB,
      sCapT
    ];
    this.drawDotsAlongPath(ctx, localLoop, this.loadPhase);

    const freq = this.config.acFrequency;
    const vIn = Math.sin(2 * Math.PI * freq * this.t);
    const drop = 1.4;

    // 2. Draw Generator Loop (only active when conducting)
    if (this.isConducting) {
      if (vIn > drop) {
        const pathPoints: { x: number; y: number }[] = [
          sSource,
          { x: sSource.x, y: sBridgeL.y + 10 },
          sBridgeL,
          sBridgeT,
          sRailTP1,
          sCapT,
          sCapB,
          sRailBP1,
          sBridgeB,
          sBridgeR,
          { x: sSource.x, y: sBridgeR.y - 10 },
          sSource
        ];
        this.drawDotsAlongPath(ctx, pathPoints, this.generatorPhase);
      } else if (vIn < -drop) {
        const pathPoints: { x: number; y: number }[] = [
          sSource,
          { x: sSource.x, y: sBridgeR.y - 10 },
          sBridgeR,
          sBridgeT,
          sRailTP1,
          sCapT,
          sCapB,
          sRailBP1,
          sBridgeB,
          sBridgeL,
          { x: sSource.x, y: sBridgeL.y + 10 },
          sSource
        ];
        this.drawDotsAlongPath(ctx, pathPoints, this.generatorPhase);
      }
    }
  }

  private drawDotsAlongPath(ctx: CanvasRenderingContext2D, path: { x: number; y: number }[], phase: number) {
    ctx.save();
    ctx.fillStyle = '#10b981';
    
    const spacing = 22;
    
    // Safety check: ensure starting phase is valid and positive
    let currentDist = (isNaN(phase) || !isFinite(phase)) ? 0 : Math.max(0, phase);

    for (let i = 0; i < path.length - 1; i++) {
      const p1 = path[i];
      const p2 = path[i + 1];
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const segmentLen = Math.sqrt(dx * dx + dy * dy);
      
      // Safety check: skip invalid or zero segments
      if (isNaN(segmentLen) || !isFinite(segmentLen) || segmentLen <= 0) {
        continue;
      }

      let safetyCounter = 200; // Max dots per segment
      while (currentDist < segmentLen && safetyCounter > 0) {
        const ratio = currentDist / segmentLen;
        const x = p1.x + dx * ratio;
        const y = p1.y + dy * ratio;

        ctx.beginPath();
        ctx.arc(x, y, 3.5, 0, Math.PI * 2);
        ctx.fill();

        currentDist += spacing;
        safetyCounter--;
      }
      currentDist -= segmentLen;
    }
    ctx.restore();
  }
}
