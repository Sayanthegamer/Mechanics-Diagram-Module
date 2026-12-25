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

interface Photon {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
}

interface SolarRay {
  x: number;
  y: number;
  speed: number;
}

export class SemiDiagram {
  private pc: PhysicsCanvas;
  private config!: SemiConfig;

  // BJT State
  public bjtIB: number = 0;
  public bjtIC: number = 0;
  public bjtIE: number = 0;
  public bjtVBE: number = 0;
  public bjtVCE: number = 0;
  public bjtBasePhase: number = 0;
  public bjtCollectorPhase: number = 0;
  public bjtEmitterPhase: number = 0;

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

  // Optoelectronics State
  public photons: Photon[] = [];
  public solarRays: SolarRay[] = [];
  public solarRaySpawnTimer: number = 0;

  // Zener State
  public zenerIS: number = 0;
  public zenerIZ: number = 0;
  public zenerIL: number = 0;
  public zenerSourcePhase: number = 0;
  public zenerDiodePhase: number = 0;
  public zenerLoadPhase: number = 0;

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
    const carrierChanged =
      !isNewMode &&
      (this.config.dopingLevel !== config.dopingLevel ||
        this.config.bjtType !== config.bjtType);
    this.config = config;
    if (isNewMode) {
      this.resetState();
    } else if (carrierChanged) {
      this.initializeParticles();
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

    this.photons = [];
    this.solarRays = [];
    this.solarRaySpawnTimer = 0;

    this.zenerIS = 0;
    this.zenerIZ = 0;
    this.zenerIL = 0;
    this.zenerSourcePhase = 0;
    this.zenerDiodePhase = 0;
    this.zenerLoadPhase = 0;

    this.bjtIB = 0;
    this.bjtIC = 0;
    this.bjtIE = 0;
    this.bjtVBE = 0;
    this.bjtVCE = 0;
    this.bjtBasePhase = 0;
    this.bjtCollectorPhase = 0;
    this.bjtEmitterPhase = 0;

    this.initializeParticles();
  }

  private initializeParticles() {
    this.particles = [];
    const doping = this.config ? this.config.dopingLevel : 5;

    if (this.config && this.config.mode === 'bjt') {
      const isNPN = (this.config.bjtType ?? 'npn') === 'npn';
      const emitterMajCount = 60 + doping * 10;
      const baseMajCount = 15 + doping * 2;
      const collectorMajCount = 35 + doping * 6;
      const minCount = 4;

      // Emitter: x in [-4.0, -1.5]
      // NPN Emitter (N-type): Majority Electrons, Minority Holes
      // PNP Emitter (P-type): Majority Holes, Minority Electrons
      const emitterMajType = isNPN ? 'electron' : 'hole';
      const emitterMinType = isNPN ? 'hole' : 'electron';
      for (let i = 0; i < emitterMajCount; i++) {
        this.particles.push({
          x: -4.0 + Math.random() * 2.5,
          y: -1.9 + Math.random() * 3.8,
          vx: (Math.random() - 0.5) * 1.5,
          vy: (Math.random() - 0.5) * 1.5,
          type: emitterMajType
        });
      }
      for (let i = 0; i < minCount; i++) {
        this.particles.push({
          x: -4.0 + Math.random() * 2.5,
          y: -1.9 + Math.random() * 3.8,
          vx: (Math.random() - 0.5) * 1.5,
          vy: (Math.random() - 0.5) * 1.5,
          type: emitterMinType
        });
      }

      // Base: x in [-1.5, -0.5]
      // NPN Base (P-type): Majority Holes, Minority Electrons
      // PNP Base (N-type): Majority Electrons, Minority Holes
      const baseMajType = isNPN ? 'hole' : 'electron';
      const baseMinType = isNPN ? 'electron' : 'hole';
      for (let i = 0; i < baseMajCount; i++) {
        this.particles.push({
          x: -1.5 + Math.random() * 1.0,
          y: -1.9 + Math.random() * 3.8,
          vx: (Math.random() - 0.5) * 1.5,
          vy: (Math.random() - 0.5) * 1.5,
          type: baseMajType
        });
      }
      for (let i = 0; i < minCount; i++) {
        this.particles.push({
          x: -1.5 + Math.random() * 1.0,
          y: -1.9 + Math.random() * 3.8,
          vx: (Math.random() - 0.5) * 1.5,
          vy: (Math.random() - 0.5) * 1.5,
          type: baseMinType
        });
      }

      // Collector: x in [-0.5, 4.0]
      // NPN Collector (N-type): Majority Electrons, Minority Holes
      // PNP Collector (P-type): Majority Holes, Minority Electrons
      const collectorMajType = isNPN ? 'electron' : 'hole';
      const collectorMinType = isNPN ? 'hole' : 'electron';
      for (let i = 0; i < collectorMajCount; i++) {
        this.particles.push({
          x: -0.5 + Math.random() * 4.5,
          y: -1.9 + Math.random() * 3.8,
          vx: (Math.random() - 0.5) * 1.5,
          vy: (Math.random() - 0.5) * 1.5,
          type: collectorMajType
        });
      }
      for (let i = 0; i < minCount; i++) {
        this.particles.push({
          x: -0.5 + Math.random() * 4.5,
          y: -1.9 + Math.random() * 3.8,
          vx: (Math.random() - 0.5) * 1.5,
          vy: (Math.random() - 0.5) * 1.5,
          type: collectorMinType
        });
      }
      return;
    }
    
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
    } else if (this.config.mode === 'zener') {
      this.stepZener(finalDt);
    } else if (this.config.mode === 'led') {
      this.stepLed(finalDt);
    } else if (this.config.mode === 'solar') {
      this.stepSolar(finalDt);
    } else if (this.config.mode === 'bjt') {
      this.stepBjt(finalDt);
    } else {
      this.stepRectifiers(finalDt);
    }
  }

  private stepZener(dt: number): void {
    const freq = this.config.acFrequency ?? 50;
    const R_L = this.config.loadResistance ?? 1000;
    const R_S = 220; // Ohms
    const V_Z = this.config.zenerVoltage ?? 5.0;

    let vIn = 0;
    if (this.config.zenerInputSourceType === 'ac') {
      // Scale AC visual phase so 50 Hz renders smoothly without Nyquist aliasing at 60 FPS
      const visualPhaseRate = Math.min(2 * Math.PI * freq, 2 * Math.PI * 1.2 * (freq / 50));
      vIn = 12.0 * Math.sin(visualPhaseRate * this.t);
    } else {
      // DC source
      vIn = this.config.zenerBiasDC ?? 0.0;
    }

    // Solve currents with Zener cathode connected to the top rail:
    // If vIn > 0: Zener clamps to +V_Z in reverse bias if vIn * RL/(RS+RL) > V_Z.
    // If vIn < 0: Zener clamps to -0.7V in forward bias if vIn * RL/(RS+RL) < -0.7.
    let vOut = 0;
    let iS = 0; // source current
    let iZ = 0; // Zener current
    let iL = 0; // load current

    const divider = R_L / (R_S + R_L);
    if (vIn >= 0) {
      if (vIn * divider > V_Z) {
        vOut = V_Z;
        iL = V_Z / R_L;
        iS = (vIn - V_Z) / R_S;
        iZ = iS - iL;
      } else {
        vOut = vIn * divider;
        iS = vOut / R_L;
        iL = iS;
        iZ = 0;
      }
    } else {
      if (vIn * divider < -0.7) {
        vOut = -0.7;
        iL = -0.7 / R_L;
        iS = (vIn + 0.7) / R_S;
        iZ = iS - iL;
      } else {
        vOut = vIn * divider;
        iS = vOut / R_L;
        iL = iS;
        iZ = 0;
      }
    }

    this.vOut = vOut;
    this.zenerIS = iS;
    this.zenerIZ = iZ;
    this.zenerIL = iL;

    // Convert currents to mA for visualization & phase speed
    const iS_mA = iS * 1000;
    const iZ_mA = iZ * 1000;
    const iL_mA = iL * 1000;

    // Phase spacing is 22. Adjust speeds.
    const speedScale = 12.0;
    this.zenerSourcePhase = (this.zenerSourcePhase + iS_mA * speedScale * dt) % 22;
    if (this.zenerSourcePhase < 0) this.zenerSourcePhase += 22;

    this.zenerDiodePhase = (this.zenerDiodePhase + iZ_mA * speedScale * dt) % 22;
    if (this.zenerDiodePhase < 0) this.zenerDiodePhase += 22;

    this.zenerLoadPhase = (this.zenerLoadPhase + iL_mA * speedScale * dt) % 22;
    if (this.zenerLoadPhase < 0) this.zenerLoadPhase += 22;

    // Save history
    this.history.push({
      t: this.t,
      vIn,
      vOut
    });
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }
  }

  private stepLed(dt: number): void {
    // 1. Update fading recombinations
    this.recombinations = this.recombinations.filter(r => {
      r.life -= dt;
      return r.life > 0;
    });

    // 2. Update emitted photons
    this.photons = this.photons.filter(p => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      return p.life > 0;
    });

    const ledColor = this.config.ledColor || 'red';
    const vKnee = ledColor === 'blue' ? 3.2 : ledColor === 'green' ? 2.2 : 1.8;
    const bias = this.config.biasVoltage;

    // Depletion width W
    const diff = Math.max(0.01, vKnee - bias);
    const W = Math.max(0.1, Math.min(4.0, 0.9 * Math.sqrt(diff)));

    const doping = this.config.dopingLevel;
    const recombinationRadius = 0.2;

    // 3. Update carrier particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];

      // Thermal diffusion
      const thermalScale = Math.max(1.0, 3.5 - doping * 0.15);
      p.vx += (Math.random() - 0.5) * thermalScale * dt;
      p.vy += (Math.random() - 0.5) * thermalScale * dt;

      // Drift in depletion zone [-W/2, W/2]
      if (p.x >= -W / 2 && p.x <= W / 2) {
        const fieldStrength = -3.5 * (vKnee - bias);
        const accX = p.type === 'hole' ? fieldStrength : -fieldStrength;
        p.vx += accX * dt;
      }

      // Cap speed
      const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      const maxSpeed = 3.5;
      if (speed > maxSpeed) {
        p.vx = (p.vx / speed) * maxSpeed;
        p.vy = (p.vy / speed) * maxSpeed;
      }

      // Move
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Boundary collisions
      if (p.y < -1.95) { p.y = -1.95; p.vy = -p.vy; }
      if (p.y > 1.95) { p.y = 1.95; p.vy = -p.vy; }

      // Terminal injection (re-injection at boundaries when forward biased)
      if (p.x < -3.95) {
        if (bias > 0 && p.type === 'electron') {
          p.x = 3.95;
          p.y = -1.9 + Math.random() * 3.8;
          p.vx = -Math.abs(p.vx);
        } else {
          p.x = -3.95;
          p.vx = -p.vx;
        }
      } else if (p.x > 3.95) {
        if (bias > 0 && p.type === 'hole') {
          p.x = -3.95;
          p.y = -1.9 + Math.random() * 3.8;
          p.vx = Math.abs(p.vx);
        } else {
          p.x = 3.95;
          p.vx = -p.vx;
        }
      }
    }

    // 4. Recombination and Photon emission
    const photonColor = ledColor === 'blue' ? '59, 130, 246' : ledColor === 'green' ? '16, 185, 129' : '239, 68, 68';
    
    for (let i = 0; i < this.particles.length; i++) {
      const p1 = this.particles[i];
      if (!p1) continue;

      for (let j = i + 1; j < this.particles.length; j++) {
        const p2 = this.particles[j];
        if (!p2 || p1.type === p2.type) continue;

        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < recombinationRadius) {
          const rx = (p1.x + p2.x) / 2;
          const ry = (p1.y + p2.y) / 2;

          // Add flash
          this.recombinations.push({
            x: rx,
            y: ry,
            life: 0.5
          });

          // Shoot outward flying photon particles!
          const numPhotons = 4;
          for (let k = 0; k < numPhotons; k++) {
            const angle = Math.random() * 2 * Math.PI;
            const speed = 2.0 + Math.random() * 1.5;
            this.photons.push({
              x: rx,
              y: ry,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              color: photonColor,
              life: 0.8 + Math.random() * 0.4
            });
          }

          // Regenerate carriers at contacts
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

  private stepSolar(dt: number): void {
    const intensity = this.config.solarLightIntensity ?? 50;
    const lambda = this.config.solarWavelength ?? 550;
    const R_load = this.config.loadResistance ?? 1000;

    // 1. Solve solar cell IV
    const isEHPAllowed = lambda <= 620;
    const I_sc = isEHPAllowed ? (intensity * 1.0) : 0.0;
    const I_0 = 1e-4; // mA
    const V_T = 0.05; // thermal voltage scale
    const V_oc = I_sc > 0 ? V_T * Math.log(I_sc / I_0 + 1) : 0;

    let V = 0;
    if (I_sc > 0 && R_load > 0) {
      let low = 0;
      let high = V_oc;
      for (let iter = 0; iter < 15; iter++) {
        V = (low + high) / 2;
        const f = I_sc - I_0 * (Math.exp(V / V_T) - 1) - (V / R_load) * 1000;
        if (f > 0) {
          low = V;
        } else {
          high = V;
        }
      }
    }
    this.vOut = V; // Save terminal voltage

    // Depletion width W
    const V_bi = 0.7;
    const W = Math.max(0.1, Math.min(4.0, 0.9 * Math.sqrt(Math.max(0.01, V_bi - V))));

    // 2. Animate incoming light rays (photons)
    this.solarRaySpawnTimer += dt;
    const spawnRate = 0.1 / ((intensity + 10) / 110);
    if (this.solarRaySpawnTimer > spawnRate) {
      this.solarRaySpawnTimer = 0;
      this.solarRays.push({
        x: -4.0 + Math.random() * 8.0,
        y: 2.2, // Spawn above junction box
        speed: 3.5 + Math.random() * 2.0
      });
    }

    // Move rays and check for EHP generation at interface (y = 0)
    this.solarRays = this.solarRays.filter(ray => {
      const nextY = ray.y - ray.speed * dt;
      // Interface crossing check (crossing y = 0)
      if (ray.y >= 0 && nextY < 0) {
        if (isEHPAllowed && Math.abs(ray.x) < 3.8 && Math.random() < 0.75) {
          // Spawn EHP within depletion region or nearby
          const spawnX = ray.x;
          const spawnY = -0.5 + Math.random() * 1.0;
          this.particles.push({
            x: spawnX,
            y: spawnY,
            vx: (Math.random() - 0.5) * 0.5,
            vy: (Math.random() - 0.5) * 0.5,
            type: 'hole'
          });
          this.particles.push({
            x: spawnX,
            y: spawnY,
            vx: (Math.random() - 0.5) * 0.5,
            vy: (Math.random() - 0.5) * 0.5,
            type: 'electron'
          });
          // Visual recombination flash at spawning spot representing generation flash
          this.recombinations.push({
            x: spawnX,
            y: spawnY,
            life: 0.25
          });
        }
      }
      ray.y = nextY;
      return ray.y > -2.2;
    });

    // 3. Update recombinations
    this.recombinations = this.recombinations.filter(r => {
      r.life -= dt;
      return r.life > 0;
    });

    // 4. Update carrier particles
    // Built-in electric field points left (-x direction)
    const fieldStrength = 4.0;
    const doping = this.config.dopingLevel;
    const recombinationRadius = 0.2;

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];

      // Diffusion
      const thermalScale = Math.max(1.0, 3.5 - doping * 0.15);
      p.vx += (Math.random() - 0.5) * thermalScale * dt;
      p.vy += (Math.random() - 0.5) * thermalScale * dt;

      // Drift under electric field in depletion zone [-W/2, W/2]
      if (p.x >= -W / 2 && p.x <= W / 2) {
        const accX = p.type === 'hole' ? -fieldStrength : fieldStrength;
        p.vx += accX * dt;
      }

      // Cap speed
      const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      const maxSpeed = 3.5;
      if (speed > maxSpeed) {
        p.vx = (p.vx / speed) * maxSpeed;
        p.vy = (p.vy / speed) * maxSpeed;
      }

      // Move
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Boundary collisions
      if (p.y < -1.95) { p.y = -1.95; p.vy = -p.vy; }
      if (p.y > 1.95) { p.y = 1.95; p.vy = -p.vy; }

      // Collection at contacts
      if (p.x < -3.95) {
        if (p.type === 'hole') {
          this.particles.splice(i, 1);
          i--;
          continue;
        } else {
          p.x = -3.95;
          p.vx = -p.vx;
        }
      } else if (p.x > 3.95) {
        if (p.type === 'electron') {
          this.particles.splice(i, 1);
          i--;
          continue;
        } else {
          p.x = 3.95;
          p.vx = -p.vx;
        }
      }
    }

    // Stabilize carrier numbers
    const baseline = 25 + doping * 4;
    let holesCount = 0;
    let electronsCount = 0;
    this.particles.forEach(p => {
      if (p.type === 'hole' && p.x < 0) holesCount++;
      if (p.type === 'electron' && p.x > 0) electronsCount++;
    });

    if (holesCount < baseline) {
      this.particles.push({
        x: -4.0 + Math.random() * 3.5,
        y: -1.9 + Math.random() * 3.8,
        vx: (Math.random() - 0.5) * 1.5,
        vy: (Math.random() - 0.5) * 1.5,
        type: 'hole'
      });
    }
    if (electronsCount < baseline) {
      this.particles.push({
        x: 0.5 + Math.random() * 3.5,
        y: -1.9 + Math.random() * 3.8,
        vx: (Math.random() - 0.5) * 1.5,
        vy: (Math.random() - 0.5) * 1.5,
        type: 'electron'
      });
    }

    // Recombinations
    for (let i = 0; i < this.particles.length; i++) {
      const p1 = this.particles[i];
      if (!p1) continue;

      for (let j = i + 1; j < this.particles.length; j++) {
        const p2 = this.particles[j];
        if (!p2 || p1.type === p2.type) continue;

        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < recombinationRadius) {
          this.recombinations.push({
            x: (p1.x + p2.x) / 2,
            y: (p1.y + p2.y) / 2,
            life: 0.5
          });
          this.particles.splice(j, 1);
          this.particles.splice(i, 1);
          i--;
          break;
        }
      }
    }
  }

  public solveBJT(V_BB: number, V_CC: number, beta: number) {
    const R_B = 10000;  // 10 kΩ Base Resistor
    const R_C = 1000;   // 1 kΩ Collector Resistor
    const I_B0 = 1e-10; // Saturation current (A)
    const V_T = 0.026;  // Thermal voltage (V)
    const V_A = 100.0;  // Early Voltage (V)
    const V_sat = 0.1;  // Saturation voltage scale (V)

    // 1. Solve Base circuit: V_BB - I_B * R_B - V_BE = 0
    let low_vbe = 0;
    let high_vbe = Math.min(V_BB, 1.2);
    let V_BE = 0;

    if (V_BB > 0.01) {
      for (let i = 0; i < 24; i++) {
        V_BE = (low_vbe + high_vbe) / 2;
        const I_diode = I_B0 * (Math.exp(V_BE / V_T) - 1);
        const I_res = (V_BB - V_BE) / R_B;
        if (I_diode < I_res) {
          low_vbe = V_BE;
        } else {
          high_vbe = V_BE;
        }
      }
    } else {
      V_BE = V_BB;
    }

    const I_B_A = (V_BB - V_BE) / R_B;
    const I_B_mA = I_B_A * 1000;

    // 2. Solve Collector circuit: V_CE = V_CC - I_C * R_C
    let low_ic = 0;
    const max_ic = V_CC / R_C;
    let high_ic = max_ic;
    let I_C_A = 0;

    if (I_B_mA > 1e-6 && V_CC > 0.01) {
      for (let i = 0; i < 24; i++) {
        I_C_A = (low_ic + high_ic) / 2;
        const V_CE = Math.max(0, V_CC - I_C_A * R_C);
        const I_model = beta * I_B_A * (1 + V_CE / V_A) * Math.tanh(V_CE / V_sat);
        if (I_model > I_C_A) {
          low_ic = I_C_A;
        } else {
          high_ic = I_C_A;
        }
      }
    } else {
      I_C_A = 0;
    }

    const I_C_mA = I_C_A * 1000;
    const V_CE = Math.max(0, V_CC - I_C_A * R_C);

    return {
      I_B: I_B_mA,
      I_C: I_C_mA,
      I_E: I_B_mA + I_C_mA,
      V_BE,
      V_CE
    };
  }

  private stepBjt(dt: number): void {
    const isNPN = (this.config.bjtType ?? 'npn') === 'npn';
    const doping = this.config.dopingLevel ?? 5;

    // 1. Solve DC Operating Point
    const state = this.solveBJT(
      this.config.bjtVBB ?? 1.5,
      this.config.bjtVCC ?? 10.0,
      this.config.bjtBeta ?? 100
    );
    this.bjtIB = state.I_B;
    this.bjtIC = state.I_C;
    this.bjtIE = state.I_E;
    this.bjtVBE = state.V_BE;
    this.bjtVCE = state.V_CE;

    // Scale phases by currents (in mA) for schematic wire animation
    this.bjtBasePhase += this.bjtIB * 15 * dt;
    this.bjtCollectorPhase += this.bjtIC * 15 * dt;
    this.bjtEmitterPhase += this.bjtIE * 15 * dt;

    // 2. Depletion widths
    const V_bi = 0.7;
    const W_BE = Math.max(0.05, Math.min(0.4, 0.3 * Math.sqrt(Math.max(0.01, V_bi - this.bjtVBE))));
    const V_BC = this.bjtVBE - this.bjtVCE;
    const W_BC = Math.max(0.05, Math.min(1.2, 0.4 * Math.sqrt(Math.max(0.01, V_bi - V_BC))));

    // 3. Recombinations decay
    this.recombinations = this.recombinations.filter(r => {
      r.life -= dt;
      return r.life > 0;
    });

    // 4. Update carrier particles
    const recombinationRadius = 0.25;

    // Drift field strengths
    const fieldBE = this.bjtVBE > 0.1 ? (this.bjtVBE * 3.0) : 0.0;
    const fieldBC = Math.max(0.1, 1.0 + (this.bjtVCE - this.bjtVBE) * 0.8);

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];

      // Diffusion random walk
      const thermalScale = Math.max(0.5, 2.5 - doping * 0.1);
      p.vx += (Math.random() - 0.5) * thermalScale * dt;
      p.vy += (Math.random() - 0.5) * thermalScale * dt;

      // Drift in BE depletion zone: centered at -1.5, width W_BE
      if (p.x >= -1.5 - W_BE / 2 && p.x <= -1.5 + W_BE / 2) {
        if (isNPN) {
          const accX = p.type === 'electron' ? fieldBE : -fieldBE;
          p.vx += accX * dt;
        } else {
          const accX = p.type === 'hole' ? fieldBE : -fieldBE;
          p.vx += accX * dt;
        }
      }

      // Drift in BC depletion zone: centered at -0.5, width W_BC
      if (p.x >= -0.5 - W_BC / 2 && p.x <= -0.5 + W_BC / 2) {
        if (isNPN) {
          if (p.type === 'electron') {
            p.vx += fieldBC * dt;
          }
        } else {
          if (p.type === 'hole') {
            p.vx += fieldBC * dt;
          }
        }
      }

      // Cap speed
      const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      const maxSpeed = 4.0;
      if (speed > maxSpeed) {
        p.vx = (p.vx / speed) * maxSpeed;
        p.vy = (p.vy / speed) * maxSpeed;
      }

      // Move particle
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Boundary collisions (y-axis limits)
      if (p.y < -1.95) { p.y = -1.95; p.vy = -p.vy; }
      if (p.y > 1.95) { p.y = 1.95; p.vy = -p.vy; }

      // Contact collection / boundary checking on x-axis
      if (p.x < -3.95) {
        const allowedExitType = isNPN ? 'electron' : 'hole';
        if (p.type === allowedExitType) {
          p.x = -3.95;
          p.vx = Math.abs(p.vx) * 0.5; // push right
        } else {
          p.x = -3.95;
          p.vx = -p.vx;
        }
      } else if (p.x > 3.95) {
        const allowedExitType = isNPN ? 'electron' : 'hole';
        if (p.type === allowedExitType) {
          // Recycle to emitter contact!
          p.x = -3.95;
          p.y = -1.9 + Math.random() * 3.8;
          p.vx = 1.0 + Math.random();
          p.vy = (Math.random() - 0.5) * 1.5;
        } else {
          p.x = 3.95;
          p.vx = -p.vx;
        }
      }
    }

    // 5. Recombinations inside the Base layer (-1.5 <= x <= -0.5)
    for (let i = 0; i < this.particles.length; i++) {
      const p1 = this.particles[i];
      if (!p1 || p1.x < -1.5 || p1.x > -0.5) continue;

      for (let j = i + 1; j < this.particles.length; j++) {
        const p2 = this.particles[j];
        if (!p2 || p2.type === p1.type || p2.x < -1.5 || p2.x > -0.5) continue;

        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < recombinationRadius) {
          this.recombinations.push({
            x: (p1.x + p2.x) / 2,
            y: (p1.y + p2.y) / 2,
            life: 0.4
          });

          this.particles.splice(j, 1);
          this.particles.splice(i, 1);
          i--;

          if (isNPN) {
            this.particles.push({
              x: -1.5 + Math.random() * 1.0,
              y: -1.9 + Math.random() * 3.8,
              vx: (Math.random() - 0.5) * 1.5,
              vy: (Math.random() - 0.5) * 1.5,
              type: 'hole'
            });
            this.particles.push({
              x: -4.0 + Math.random() * 2.5,
              y: -1.9 + Math.random() * 3.8,
              vx: (Math.random() - 0.5) * 1.5,
              vy: (Math.random() - 0.5) * 1.5,
              type: 'electron'
            });
          } else {
            this.particles.push({
              x: -1.5 + Math.random() * 1.0,
              y: -1.9 + Math.random() * 3.8,
              vx: (Math.random() - 0.5) * 1.5,
              vy: (Math.random() - 0.5) * 1.5,
              type: 'electron'
            });
            this.particles.push({
              x: -4.0 + Math.random() * 2.5,
              y: -1.9 + Math.random() * 3.8,
              vx: (Math.random() - 0.5) * 1.5,
              vy: (Math.random() - 0.5) * 1.5,
              type: 'hole'
            });
          }
          break;
        }
      }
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

    // AC input: amplitude 10V, time-scaled for alias-free oscilloscope waveforms
    const vAmplitude = 10.0;
    const visualPhaseRate = Math.min(2 * Math.PI * freq, 2 * Math.PI * 1.2 * (freq / 50));
    const vIn = vAmplitude * Math.sin(visualPhaseRate * this.t);

    const isFullWave = this.config.mode === 'full-wave';
    const diodeThreshold = 0.7;

    // Capacitive load differential solver
    let vRect = isFullWave ? Math.abs(vIn) : vIn;
    if (vRect < 0) vRect = 0;

    const drop = isFullWave ? 2 * diodeThreshold : diodeThreshold;
    
    // Match effective decay time constant to visual AC period (freq / 1.2x slowdown)
    const tau = R * C;
    const visualDt = freq > 1.2 ? dt * (1.2 / 50) : dt;
    const vOutDecayed = tau > 0 ? this.vOut * Math.exp(-visualDt / tau) : 0;
    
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
    } else if (this.config.mode === 'zener') {
      this.drawZenerCircuit();
    } else if (this.config.mode === 'led') {
      this.drawLedLab();
    } else if (this.config.mode === 'solar') {
      this.drawSolarLab();
    } else if (this.config.mode === 'bjt') {
      if ((this.config.bjtViewMode ?? 'lab') === 'lab') {
        this.drawBjtLab();
      } else {
        this.drawBjtSchematic();
      }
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
    const visualPhaseRate = Math.min(2 * Math.PI * freq, 2 * Math.PI * 1.2 * (freq / 50));
    const vIn = 10.0 * Math.sin(visualPhaseRate * this.t);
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

  private drawZenerCircuit(): void {
    const ctx = this.pc.ctx;
    const isAC = this.config.zenerInputSourceType === 'ac';

    const sSource = this.pc.toScreen(-3, 0);
    const sTopLeft = this.pc.toScreen(-3, 1.5);
    const sTopMid1 = this.pc.toScreen(-2.2, 1.5);
    const sTopMid2 = this.pc.toScreen(-0.8, 1.5);
    const sTopZener = this.pc.toScreen(0, 1.5);
    const sTopRight = this.pc.toScreen(3, 1.5);
    
    const sBottomLeft = this.pc.toScreen(-3, -1.5);
    const sBottomZener = this.pc.toScreen(0, -1.5);
    const sBottomRight = this.pc.toScreen(3, -1.5);

    // 1. Draw Wires
    ctx.strokeStyle = this.pc.theme === 'dark' ? '#6b7280' : '#9ca3af';
    ctx.lineWidth = 2;

    ctx.beginPath();
    // Source left rail
    ctx.moveTo(sSource.x, sSource.y - 20);
    ctx.lineTo(sTopLeft.x, sTopLeft.y);
    ctx.lineTo(sTopMid1.x, sTopMid1.y);
    
    // Resistor to Zener top
    ctx.moveTo(sTopMid2.x, sTopMid2.y);
    ctx.lineTo(sTopRight.x, sTopRight.y);

    // Bottom rail
    ctx.moveTo(sSource.x, sSource.y + 20);
    ctx.lineTo(sBottomLeft.x, sBottomLeft.y);
    ctx.lineTo(sBottomRight.x, sBottomRight.y);
    ctx.stroke();

    // Vertical connections
    ctx.beginPath();
    ctx.moveTo(sTopZener.x, sTopZener.y);
    ctx.lineTo(sTopZener.x, sTopZener.y + 10);
    ctx.moveTo(sBottomZener.x, sBottomZener.y);
    ctx.lineTo(sBottomZener.x, sBottomZener.y - 10);
    
    ctx.moveTo(sTopRight.x, sTopRight.y);
    ctx.lineTo(sTopRight.x, sTopRight.y + 15);
    ctx.moveTo(sBottomRight.x, sBottomRight.y);
    ctx.lineTo(sBottomRight.x, sBottomRight.y - 15);
    ctx.stroke();

    // 2. Draw Source
    if (isAC) {
      this.drawACSource(sSource.x, sSource.y, 20);
    } else {
      // Draw DC battery circle
      ctx.fillStyle = this.pc.theme === 'dark' ? '#1f2937' : '#e5e7eb';
      ctx.strokeStyle = this.pc.theme === 'dark' ? '#fff' : '#000';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sSource.x, sSource.y, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = this.pc.theme === 'dark' ? '#fff' : '#000';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+', sSource.x, sSource.y - 8);
      ctx.fillText('-', sSource.x, sSource.y + 8);
      
      ctx.fillStyle = this.pc.theme === 'dark' ? '#9ca3af' : '#4b5563';
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText('DC', sSource.x, sSource.y - 25);
    }

    // 3. Draw Source Resistor Rs
    this.drawResistor(sTopMid1.x, sTopMid1.y, sTopMid2.x, sTopMid2.y);
    
    // Labels for Rs
    ctx.fillStyle = this.pc.theme === 'dark' ? '#eee' : '#111';
    ctx.font = '11px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Rs = 220 Ω', (sTopMid1.x + sTopMid2.x) / 2, sTopMid1.y - 15);

    // 4. Draw Zener Diode
    const isZenerActive = Math.abs(this.zenerIZ) > 1e-4;
    this.drawVerticalZener(sTopZener, sBottomZener, isZenerActive);
    ctx.fillStyle = this.pc.theme === 'dark' ? '#eee' : '#111';
    ctx.font = '11px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Vz = ${(this.config.zenerVoltage ?? 5.0).toFixed(1)}V`, sTopZener.x + 35, sTopZener.y + 25);

    // 5. Draw Load Resistor RL
    this.drawResistor(sTopRight.x, sTopRight.y + 15, sBottomRight.x, sBottomRight.y - 15);
    ctx.fillText(`RL = ${this.config.loadResistance} Ω`, sTopRight.x + 40, (sTopRight.y + sBottomRight.y) / 2);

    // 6. Draw Moving Current Dots
    const pathSource: { x: number; y: number }[] = [
      sSource,
      sTopLeft,
      sTopMid1,
      sTopMid2,
      sTopZener
    ];
    const pathZener: { x: number; y: number }[] = [
      sTopZener,
      sBottomZener
    ];
    const pathLoad: { x: number; y: number }[] = [
      sTopZener,
      sTopRight,
      sBottomRight,
      sBottomZener
    ];
    const pathReturn: { x: number; y: number }[] = [
      sBottomZener,
      sBottomLeft,
      sSource
    ];

    this.drawDotsAlongPath(ctx, pathSource, this.zenerSourcePhase);
    this.drawDotsAlongPath(ctx, pathZener, this.zenerDiodePhase);
    this.drawDotsAlongPath(ctx, pathLoad, this.zenerLoadPhase);
    this.drawDotsAlongPath(ctx, pathReturn, this.zenerSourcePhase);

    // 7. Text Overlay with branch currents
    ctx.fillStyle = this.pc.theme === 'dark' ? '#9ca3af' : '#4b5563';
    ctx.font = '12px Outfit, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Source Current Is: ${(this.zenerIS * 1000).toFixed(1)} mA`, sSource.x - 40, sBottomLeft.y + 40);
    ctx.fillText(`Zener Current Iz: ${(this.zenerIZ * 1000).toFixed(1)} mA`, sTopZener.x - 60, sBottomLeft.y + 40);
    ctx.fillText(`Load Current IL: ${(this.zenerIL * 1000).toFixed(1)} mA`, sTopRight.x - 60, sBottomLeft.y + 40);
  }

  private drawVerticalZener(sTop: { x: number; y: number }, sBot: { x: number; y: number }, active: boolean) {
    const ctx = this.pc.ctx;
    const cy = (sTop.y + sBot.y) / 2;
    const cx = sTop.x;

    ctx.strokeStyle = active ? '#10b981' : '#6b7280';
    ctx.lineWidth = active ? 3 : 2;

    // Draw leads
    ctx.beginPath();
    ctx.moveTo(sTop.x, sTop.y);
    ctx.lineTo(cx, cy - 10);
    ctx.moveTo(cx, cy + 10);
    ctx.lineTo(sBot.x, sBot.y);
    ctx.stroke();

    // Triangle pointing up (tip at top, base at bottom)
    const tyTip = cy - 8;
    const tyBase = cy + 8;
    ctx.beginPath();
    ctx.moveTo(cx - 10, tyBase);
    ctx.lineTo(cx + 10, tyBase);
    ctx.lineTo(cx, tyTip);
    ctx.closePath();
    ctx.fillStyle = active ? 'rgba(16, 185, 129, 0.25)' : 'rgba(107, 114, 128, 0.1)';
    ctx.fill();
    ctx.stroke();

    // Cathode Bar at tyTip (top) with bent wings
    ctx.beginPath();
    ctx.moveTo(cx - 10, tyTip);
    ctx.lineTo(cx + 10, tyTip);
    ctx.moveTo(cx - 10, tyTip);
    ctx.lineTo(cx - 10, tyTip + 5);
    ctx.moveTo(cx + 10, tyTip);
    ctx.lineTo(cx + 10, tyTip - 5);
    ctx.stroke();
  }

  private drawLedLab(): void {
    const ctx = this.pc.ctx;
    
    // Draw the large PN Junction Lab background
    this.drawDiodeLab();

    // Dome cover dimensions
    const pTL = this.pc.toScreen(-4.3, 2.2);
    const pBR = this.pc.toScreen(4.3, -2.2);
    const width = pBR.x - pTL.x;
    
    const ledColor = this.config.ledColor || 'red';
    const ledStroke = ledColor === 'blue' ? 'rgba(59, 130, 246, 0.4)' : ledColor === 'green' ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)';
    const ledFill = ledColor === 'blue' ? 'rgba(59, 130, 246, 0.05)' : ledColor === 'green' ? 'rgba(16, 185, 129, 0.05)' : 'rgba(239, 68, 68, 0.05)';

    const cx = (pTL.x + pBR.x) / 2;
    const radius = width / 2;

    ctx.save();
    ctx.strokeStyle = ledStroke;
    ctx.fillStyle = ledFill;
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.moveTo(cx - radius, pBR.y);
    ctx.lineTo(cx - radius, pTL.y + radius);
    ctx.arc(cx, pTL.y + radius, radius, Math.PI, 0, false);
    ctx.lineTo(cx + radius, pBR.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Draw photon particles
    this.photons.forEach(p => {
      const s = this.pc.toScreen(p.x, p.y);
      const alpha = Math.max(0, Math.min(1.0, p.life / 1.2));
      
      const grad = ctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, 8);
      grad.addColorStop(0, `rgba(${p.color}, ${alpha})`);
      grad.addColorStop(0.5, `rgba(${p.color}, ${alpha * 0.25})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  private drawSolarLab(): void {
    const ctx = this.pc.ctx;
    
    // Draw the P-N junction base lab
    this.drawDiodeLab();

    // 1. Draw light rays hitting from the top
    this.solarRays.forEach(ray => {
      const s = this.pc.toScreen(ray.x, ray.y);
      const len = 30;

      ctx.save();
      ctx.strokeStyle = '#fbbf24'; // Yellow rays
      ctx.lineWidth = 1.5;
      
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      for (let i = 0; i <= 15; i++) {
        const rx = s.x + Math.sin(i * 0.8) * 3;
        const ry = s.y + (i / 15) * len;
        ctx.lineTo(rx, ry);
      }
      ctx.stroke();
      ctx.restore();
    });

    // 2. Draw external circuit wires extending downwards to a load resistor
    const pTL = this.pc.toScreen(-4, 2);
    const sLeftContact = this.pc.toScreen(-4, 0);
    const sRightContact = this.pc.toScreen(4, 0);
    
    const sWireL1 = this.pc.toScreen(-4, -2.6);
    const sResL = this.pc.toScreen(-1.2, -2.6);
    const sResR = this.pc.toScreen(1.2, -2.6);
    const sWireR1 = this.pc.toScreen(4, -2.6);

    ctx.strokeStyle = this.pc.theme === 'dark' ? '#6b7280' : '#9ca3af';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(sLeftContact.x, sLeftContact.y);
    ctx.lineTo(sWireL1.x, sWireL1.y);
    ctx.lineTo(sResL.x, sResL.y);

    ctx.moveTo(sRightContact.x, sRightContact.y);
    ctx.lineTo(sWireR1.x, sWireR1.y);
    ctx.lineTo(sResR.x, sResR.y);
    ctx.stroke();

    // Draw external load resistor
    this.drawResistor(sResL.x, sResL.y, sResR.x, sResR.y);
    
    // Labels
    ctx.fillStyle = this.pc.theme === 'dark' ? '#eee' : '#111';
    ctx.font = '11px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Load Resistor RL = ${this.config.loadResistance} Ω`, (sResL.x + sResR.x) / 2, sResL.y + 20);

    // Draw current dots in external circuit
    const R_load = this.config.loadResistance ?? 1000;
    const I = R_load > 0 ? this.vOut / R_load : 0;
    
    // External current phase
    const extCurrentPhase = (this.t * I * 250000) % 22;
    const pathExt: { x: number; y: number }[] = [
      sLeftContact,
      sWireL1,
      sResL,
      sResR,
      sWireR1,
      sRightContact
    ];
    if (I > 1e-4) {
      this.drawDotsAlongPath(ctx, pathExt, extCurrentPhase);
    }

    // 3. Draw Solar Cell status readouts at the top
    ctx.fillStyle = this.pc.theme === 'dark' ? '#fbbf24' : '#d97706';
    ctx.font = 'bold 12px Outfit, sans-serif';
    ctx.textAlign = 'center';
    
    const lambda = this.config.solarWavelength ?? 550;
    const isEHPAllowed = lambda <= 620;
    const statusStr = isEHPAllowed 
      ? `Light active: Carrier generation OK (λ = ${lambda}nm)` 
      : `Blocked: Photon energy < Bandgap (λ = ${lambda}nm > 620nm)`;
    
    const cx = (pTL.x + this.pc.toScreen(4, 2).x) / 2;
    ctx.fillText(statusStr, cx, pTL.y - 45);
  }

  private drawBjtLab(): void {
    const ctx = this.pc.ctx;
    const isNPN = (this.config.bjtType ?? 'npn') === 'npn';

    // 1. Calculate depletion widths
    const V_bi = 0.7;
    const W_BE = Math.max(0.05, Math.min(0.4, 0.3 * Math.sqrt(Math.max(0.01, V_bi - this.bjtVBE))));
    const V_BC = this.bjtVBE - this.bjtVCE;
    const W_BC = Math.max(0.05, Math.min(1.2, 0.4 * Math.sqrt(Math.max(0.01, V_bi - V_BC))));

    // 2. Setup screen coordinates
    const pTopLeft = this.pc.toScreen(-4, 2);
    const pBottomRight = this.pc.toScreen(4, -2);
    const boxW = pBottomRight.x - pTopLeft.x;
    const boxH = pBottomRight.y - pTopLeft.y;

    const xEmitterRight = this.pc.toScreen(-1.5, 0).x;
    const xBaseRight = this.pc.toScreen(-0.5, 0).x;

    // Region fills
    // Emitter (left: -4.0 to -1.5)
    ctx.fillStyle = isNPN ? 'rgba(6, 182, 212, 0.12)' : 'rgba(249, 115, 22, 0.12)';
    ctx.fillRect(pTopLeft.x, pTopLeft.y, xEmitterRight - pTopLeft.x, boxH);

    // Base (middle: -1.5 to -0.5)
    ctx.fillStyle = isNPN ? 'rgba(249, 115, 22, 0.12)' : 'rgba(6, 182, 212, 0.12)';
    ctx.fillRect(xEmitterRight, pTopLeft.y, xBaseRight - xEmitterRight, boxH);

    // Collector (right: -0.5 to 4.0)
    ctx.fillStyle = isNPN ? 'rgba(6, 182, 212, 0.12)' : 'rgba(249, 115, 22, 0.12)';
    ctx.fillRect(xBaseRight, pTopLeft.y, pBottomRight.x - xBaseRight, boxH);

    // Depletion regions overlays
    // BE depletion zone centered at -1.5
    const xBEL = this.pc.toScreen(-1.5 - W_BE / 2, 0).x;
    const xBER = this.pc.toScreen(-1.5 + W_BE / 2, 0).x;
    ctx.fillStyle = 'rgba(107, 114, 128, 0.28)';
    ctx.fillRect(xBEL, pTopLeft.y, xBER - xBEL, boxH);

    // BC depletion zone centered at -0.5
    const xBCL = this.pc.toScreen(-0.5 - W_BC / 2, 0).x;
    const xBCR = this.pc.toScreen(-0.5 + W_BC / 2, 0).x;
    ctx.fillRect(xBCL, pTopLeft.y, xBCR - xBCL, boxH);

    // Draw region interface lines and boundaries
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(xBEL, pTopLeft.y); ctx.lineTo(xBEL, pBottomRight.y);
    ctx.moveTo(xBER, pTopLeft.y); ctx.lineTo(xBER, pBottomRight.y);
    ctx.moveTo(xBCL, pTopLeft.y); ctx.lineTo(xBCL, pBottomRight.y);
    ctx.moveTo(xBCR, pTopLeft.y); ctx.lineTo(xBCR, pBottomRight.y);
    ctx.stroke();

    // Interface midlines (junctions)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(xEmitterRight, pTopLeft.y); ctx.lineTo(xEmitterRight, pBottomRight.y);
    ctx.moveTo(xBaseRight, pTopLeft.y); ctx.lineTo(xBaseRight, pBottomRight.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // 3. Draw Mobile Charge Carriers (Particles)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    this.particles.forEach(p => {
      const s = this.pc.toScreen(p.x, p.y);
      ctx.fillStyle = p.type === 'hole' ? '#f97316' : '#06b6d4'; // Holes orange-red, Electrons cyan-blue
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
      const alpha = r.life / 0.4;
      const grad = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, 16);
      grad.addColorStop(0, `rgba(254, 240, 138, ${alpha})`); // Soft yellow
      grad.addColorStop(0.5, `rgba(234, 179, 8, ${alpha * 0.4})`); // Amber
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 16, 0, Math.PI * 2);
      ctx.fill();
    });

    // 5. Outer border
    ctx.strokeStyle = this.pc.theme === 'dark' ? '#fff' : '#000';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(pTopLeft.x, pTopLeft.y, boxW, boxH);

    // 6. Draw terminals
    ctx.strokeStyle = this.pc.theme === 'dark' ? '#eee' : '#333';
    ctx.lineWidth = 2.5;
    
    // Left Emitter terminal
    ctx.beginPath();
    ctx.moveTo(pTopLeft.x, (pTopLeft.y + pBottomRight.y) / 2);
    ctx.lineTo(pTopLeft.x - 40, (pTopLeft.y + pBottomRight.y) / 2);
    // Right Collector terminal
    ctx.moveTo(pBottomRight.x, (pTopLeft.y + pBottomRight.y) / 2);
    ctx.lineTo(pBottomRight.x + 40, (pTopLeft.y + pBottomRight.y) / 2);
    // Bottom Base terminal (at x = -1.0)
    const xBaseMid = this.pc.toScreen(-1.0, 0).x;
    ctx.moveTo(xBaseMid, pBottomRight.y);
    ctx.lineTo(xBaseMid, pBottomRight.y + 40);
    ctx.stroke();

    // Labels
    ctx.fillStyle = this.pc.theme === 'dark' ? '#fff' : '#000';
    ctx.font = 'bold 13px Outfit, sans-serif';
    ctx.fillText('EMITTER (' + (isNPN ? 'N' : 'P') + ')', pTopLeft.x + 50, pTopLeft.y - 15);
    ctx.fillText('BASE (' + (isNPN ? 'P' : 'N') + ')', xBaseMid, pTopLeft.y - 15);
    ctx.fillText('COLLECTOR (' + (isNPN ? 'N' : 'P') + ')', pBottomRight.x - 50, pTopLeft.y - 15);

    // 7. Telemetry overlay text on screen
    ctx.fillStyle = this.pc.theme === 'dark' ? '#38bdf8' : '#0284c7';
    ctx.font = 'bold 12px Outfit, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Ib = ${this.bjtIB.toFixed(4)} mA`, pTopLeft.x - 35, (pTopLeft.y + pBottomRight.y) / 2 - 12);
    ctx.fillText(`Ic = ${this.bjtIC.toFixed(2)} mA`, pBottomRight.x + 5, (pTopLeft.y + pBottomRight.y) / 2 - 12);
    
    ctx.textAlign = 'center';
    ctx.fillText(`Ie = ${this.bjtIE.toFixed(2)} mA`, xBaseMid, pBottomRight.y + 55);

    // Add status text or configuration info below
    ctx.fillStyle = this.pc.theme === 'dark' ? '#9ca3af' : '#4b5563';
    ctx.font = '13px Outfit, sans-serif';
    ctx.fillText(
      `${isNPN ? 'NPN' : 'PNP'} BJT in Common Emitter (Vbe = ${this.bjtVBE.toFixed(3)}V, Vce = ${this.bjtVCE.toFixed(2)}V)`,
      (pTopLeft.x + pBottomRight.x) / 2,
      pBottomRight.y + 80
    );
  }

  private drawBjtSchematic(): void {
    const ctx = this.pc.ctx;
    const isNPN = (this.config.bjtType ?? 'npn') === 'npn';

    // Transistor center
    const sCenter = this.pc.toScreen(0.0, 0.4);
    
    // Wire corners & connection endpoints
    const sGndL = this.pc.toScreen(-2.6, -1.5);
    const sGndR = this.pc.toScreen(1.8, -1.5);
    const sGndMid = this.pc.toScreen(0.5, -1.5);

    const sVbbPos = this.pc.toScreen(-2.6, -0.5);
    const sVbbNeg = this.pc.toScreen(-2.6, -1.1);
    const sVbbMid = this.pc.toScreen(-2.6, -0.8);
    const sBaseCorner = this.pc.toScreen(-2.6, 0.4);
    const sRbLeft = this.pc.toScreen(-2.5, 0.4);
    const sRbRight = this.pc.toScreen(-1.3, 0.4);

    const sVccPos = this.pc.toScreen(1.8, -0.5);
    const sVccNeg = this.pc.toScreen(1.8, -1.1);
    const sVccMid = this.pc.toScreen(1.8, -0.8);
    const sRcTop = this.pc.toScreen(1.8, 1.5);
    const sRcBottom = this.pc.toScreen(1.8, 0.7);
    const sRcTopCorner = this.pc.toScreen(1.8, 1.8);
    
    const ex = sCenter.x + 12;
    const cyTop = sCenter.y - 36;
    const eyBottom = sCenter.y + 36;

    // 1. Draw Wires
    ctx.strokeStyle = this.pc.theme === 'dark' ? '#6b7280' : '#9ca3af';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    
    // Base loop wires
    ctx.moveTo(sCenter.x - 36, sCenter.y);
    ctx.lineTo(sRbRight.x, sRbRight.y);
    ctx.moveTo(sRbLeft.x, sRbLeft.y);
    ctx.lineTo(sBaseCorner.x, sBaseCorner.y);
    ctx.lineTo(sVbbPos.x, sVbbPos.y);
    ctx.moveTo(sVbbNeg.x, sVbbNeg.y);
    ctx.lineTo(sGndL.x, sGndL.y);
    
    // Collector loop wires
    ctx.moveTo(ex, cyTop);
    ctx.lineTo(ex, sRcTopCorner.y);
    ctx.lineTo(sRcTopCorner.x, sRcTopCorner.y);
    ctx.lineTo(sRcTop.x, sRcTop.y);
    
    ctx.moveTo(sRcBottom.x, sRcBottom.y);
    ctx.lineTo(sVccPos.x, sVccPos.y);
    ctx.moveTo(sVccNeg.x, sVccNeg.y);
    ctx.lineTo(sGndR.x, sGndR.y);
    
    // Emitter loop wires
    ctx.moveTo(ex, eyBottom);
    ctx.lineTo(ex, sGndMid.y);
    
    // Ground horizontal rail
    ctx.moveTo(sGndL.x, sGndL.y);
    ctx.lineTo(sGndR.x, sGndR.y);
    ctx.stroke();

    // 2. Draw ground symbol at sGndMid
    ctx.strokeStyle = this.pc.theme === 'dark' ? '#fff' : '#000';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(sGndMid.x - 12, sGndMid.y);
    ctx.lineTo(sGndMid.x + 12, sGndMid.y);
    ctx.moveTo(sGndMid.x - 8, sGndMid.y + 4);
    ctx.lineTo(sGndMid.x + 8, sGndMid.y + 4);
    ctx.moveTo(sGndMid.x - 4, sGndMid.y + 8);
    ctx.lineTo(sGndMid.x + 4, sGndMid.y + 8);
    ctx.stroke();

    // 3. Draw Resistors
    this.drawResistor(sRbLeft.x, sRbLeft.y, sRbRight.x, sRbRight.y);
    this.drawResistor(sRcTop.x, sRcTop.y, sRcBottom.x, sRcBottom.y);

    // Labels for Resistors
    ctx.fillStyle = this.pc.theme === 'dark' ? '#9ca3af' : '#4b5563';
    ctx.font = '12px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RB = 10 kΩ', (sRbLeft.x + sRbRight.x) / 2, sRbLeft.y - 12);
    ctx.fillText('RC = 1 kΩ', sRcTop.x + 40, (sRcTop.y + sRcBottom.y) / 2);

    // 4. Draw Batteries
    this.drawDCDatSource(sVbbMid.x, sVbbMid.y, `VBB = ${(this.config.bjtVBB ?? 1.5).toFixed(1)} V`);
    this.drawDCDatSource(sVccMid.x, sVccMid.y, `VCC = ${(this.config.bjtVCC ?? 10.0).toFixed(1)} V`);

    // 5. Draw BJT Transistor Symbol
    this.drawBjtSymbol(0.0, 0.4, isNPN);

    // 6. Draw conventional current dots on wires
    let pathBase = [ sVbbPos, sBaseCorner, sRbLeft, sRbRight, { x: sCenter.x - 36, y: sCenter.y } ];
    let pathColl = [ sVccPos, sRcBottom, sRcTop, sRcTopCorner, { x: ex, y: sRcTopCorner.y }, { x: ex, y: cyTop } ];
    let pathEmit = [ { x: ex, y: eyBottom }, sGndMid ];
    let pathBaseReturn = [ sGndMid, sGndL, sVbbNeg ];
    let pathCollReturn = [ sGndMid, sGndR, sVccNeg ];

    if (!isNPN) {
      pathBase.reverse();
      pathColl.reverse();
      pathEmit.reverse();
      pathBaseReturn.reverse();
      pathCollReturn.reverse();
    }

    const yellowColor = '#eab308';
    this.drawCurrentDots(pathBase, this.bjtBasePhase, this.bjtIB, yellowColor);
    this.drawCurrentDots(pathColl, this.bjtCollectorPhase, this.bjtIC, yellowColor);
    this.drawCurrentDots(pathEmit, this.bjtEmitterPhase, this.bjtIE, yellowColor);
    this.drawCurrentDots(pathBaseReturn, this.bjtBasePhase, this.bjtIB, yellowColor);
    this.drawCurrentDots(pathCollReturn, this.bjtCollectorPhase, this.bjtIC, yellowColor);

    // 7. Telemetry overlay text on screen
    ctx.fillStyle = this.pc.theme === 'dark' ? '#38bdf8' : '#0284c7';
    ctx.font = 'bold 12px Outfit, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Ib = ${this.bjtIB.toFixed(4)} mA`, sCenter.x - 120, sCenter.y - 12);
    ctx.fillText(`Ic = ${this.bjtIC.toFixed(2)} mA`, sCenter.x + 60, sCenter.y - 65);
    ctx.fillText(`Ie = ${this.bjtIE.toFixed(2)} mA`, sCenter.x + 60, sCenter.y + 65);

    // Status / Labels
    ctx.fillStyle = this.pc.theme === 'dark' ? '#9ca3af' : '#4b5563';
    ctx.font = '13px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `Common Emitter Schematic View (${isNPN ? 'NPN' : 'PNP'})`,
      sCenter.x,
      sGndMid.y + 50
    );
  }

  private drawBjtSymbol(x: number, y: number, isNPN: boolean): void {
    const ctx = this.pc.ctx;
    const center = this.pc.toScreen(x, y);
    const r = 36; // Circle radius in pixels
    
    // Draw transistor circle
    ctx.strokeStyle = this.pc.theme === 'dark' ? '#fff' : '#000';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(center.x, center.y, r, 0, Math.PI * 2);
    ctx.stroke();
    
    // Base bar
    const bx = center.x - 10;
    ctx.beginPath();
    ctx.moveTo(bx, center.y - 18);
    ctx.lineTo(bx, center.y + 18);
    ctx.stroke();
    
    // Base contact wire
    ctx.beginPath();
    ctx.moveTo(bx, center.y);
    ctx.lineTo(center.x - r, center.y);
    ctx.stroke();
    
    // Collector diagonal
    const cy = center.y - 8;
    const cEndX = center.x + 12;
    const cEndY = center.y - 20;
    ctx.beginPath();
    ctx.moveTo(bx, cy);
    ctx.lineTo(cEndX, cEndY);
    ctx.lineTo(cEndX, center.y - r);
    ctx.stroke();
    
    // Emitter diagonal
    const ey = center.y + 8;
    const eEndX = center.x + 12;
    const eEndY = center.y + 20;
    ctx.beginPath();
    ctx.moveTo(bx, ey);
    ctx.lineTo(eEndX, eEndY);
    ctx.lineTo(eEndX, center.y + r);
    ctx.stroke();
    
    // Draw Emitter arrow
    ctx.fillStyle = this.pc.theme === 'dark' ? '#fff' : '#000';
    const arrowLen = 8;
    const dx = eEndX - bx;
    const dy = eEndY - ey;
    const angle = Math.atan2(dy, dx);
    
    if (isNPN) {
      ctx.save();
      ctx.translate(eEndX - dx * 0.2, eEndY - dy * 0.2);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-arrowLen, -4);
      ctx.lineTo(-arrowLen, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(bx + dx * 0.4, ey + dy * 0.4);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(arrowLen, -4);
      ctx.lineTo(arrowLen, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  private drawDCDatSource(x: number, y: number, label: string): void {
    const ctx = this.pc.ctx;
    ctx.fillStyle = this.pc.theme === 'dark' ? '#1f2937' : '#e5e7eb';
    ctx.strokeStyle = this.pc.theme === 'dark' ? '#fff' : '#000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = this.pc.theme === 'dark' ? '#fff' : '#000';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+', x, y - 6);
    ctx.fillText('-', x, y + 6);
    
    ctx.font = '11px Outfit, sans-serif';
    ctx.fillStyle = this.pc.theme === 'dark' ? '#9ca3af' : '#4b5563';
    ctx.fillText(label, x - 40, y);
  }

  private drawCurrentDots(path: { x: number; y: number }[], phase: number, current: number, color: string): void {
    const ctx = this.pc.ctx;
    if (current < 1e-4) return;

    // Build segments
    let totalLength = 0;
    const segments: { p1: { x: number; y: number }, p2: { x: number; y: number }, length: number }[] = [];
    for (let i = 0; i < path.length - 1; i++) {
      const p1 = path[i];
      const p2 = path[i + 1];
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.sqrt(dx * dx + dy * dy);
      segments.push({ p1, p2, length: len });
      totalLength += len;
    }

    const dotSpacing = 28;
    const dotCount = Math.floor(totalLength / dotSpacing);
    ctx.fillStyle = color;
    
    const p = (isNaN(phase) || !isFinite(phase)) ? 0 : phase;

    for (let i = 0; i < dotCount; i++) {
      const offset = (i * dotSpacing + p) % totalLength;
      
      let accumulated = 0;
      for (const seg of segments) {
        if (offset >= accumulated && offset <= accumulated + seg.length) {
          const t = (offset - accumulated) / seg.length;
          const x = seg.p1.x + t * (seg.p2.x - seg.p1.x);
          const y = seg.p1.y + t * (seg.p2.y - seg.p1.y);
          
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        accumulated += seg.length;
      }
    }
  }
}
