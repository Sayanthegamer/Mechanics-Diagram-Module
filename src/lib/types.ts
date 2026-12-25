export type DiagramType =
  | 'fbd'
  | 'vector'
  | 'shm'
  | 'wave'
  | 'mechanics'
  | 'fluids'
  | 'gravity'
  | 'thermo'
  | 'em'
  | 'circuit'
  | 'emi'
  | 'semiconductor'
  | 'semi-logic'
  | 'rotation'
  | 'optics'
  | 'wave-optics'
  | 'modern'
  | 'magnetism'
  | 'ac-phasor'
  | 'solids-thermal';

export interface BaseConfig {
  type: DiagramType;
}

// ------------------ FREE BODY DIAGRAM (FBD) ------------------
export interface ForceVector {
  name: string;
  magnitude: number;
  angle: number;
  color?: string;
  isComponent?: boolean;
}

export interface FbdConfig extends BaseConfig {
  type: 'fbd';
  surfaceType: 'horizontal' | 'inclined' | 'suspended';
  inclineAngle: number;
  blockMass: number;
  mu: number;
  gravity: number;
  appliedForce: {
    magnitude: number;
    angle: number;
  };
  showComponents: boolean;
  showGrid: boolean;
}

// ------------------ VECTORS ------------------
export interface VectorItem {
  id: string;
  x: number;
  y: number;
  z?: number;
  color: string;
  label: string;
}

export interface VectorConfig extends BaseConfig {
  type: 'vector';
  vectors: VectorItem[];
  operation: 'none' | 'add' | 'subtract' | 'dot' | 'cross';
  showComponents: boolean;
  showGrid: boolean;
  coordinateMode: 'cartesian' | 'polar';
}

// ------------------ SHM (SIMPLE HARMONIC MOTION) ------------------
export interface ShmConfig extends BaseConfig {
  type: 'shm';
  systemType: 'spring-mass-horizontal' | 'spring-mass-vertical' | 'simple-pendulum';
  mass: number;
  springK: number;
  length: number;
  gravity: number;
  damping: number;
  initialDisplacement: number;
  initialVelocity: number;
  drivingForce: number;
  drivingFreq: number;
  showEnergyGraph: boolean;
  showPhaseSpace: boolean;
  integrator?: 'euler' | 'rk4';
}

// ------------------ WAVES ------------------
export interface WaveConfig extends BaseConfig {
  type: 'wave';
  waveType: 'transverse' | 'longitudinal' | 'superposition' | 'standing';
  amplitude: number;
  frequency: number;
  wavelength: number;
  damping: number;
  superposition: {
    pulseA: { amplitude: number; width: number; speed: number; direction: 1 | -1 };
    pulseB: { amplitude: number; width: number; speed: number; direction: 1 | -1 };
  };
}

// ------------------ MECHANICS (PROJECTILES, PULLEYS, COLLISIONS) ------------------
export interface ProjectileParams {
  velocity: number;
  angle: number;
  mass: number;
  gravity: number;
  dragCoeff: number;
}

export interface PulleyParams {
  type: 'atwood' | 'inclined';
  massA: number;
  massB: number;
  angle: number;
  mu: number;
  gravity: number;
}

export interface CollisionParams {
  dimension: '1d' | '2d';
  massA: number;
  massB: number;
  velocityA: number;
  velocityB: number;
  angleA: number;
  angleB: number;
  restitution: number;
}

export interface CircularParams {
  radius: number;
  speed: number;
  mass: number;
  gravity: number;
  isVertical: boolean;
}

export interface MechanicsConfig extends BaseConfig {
  type: 'mechanics';
  mode: 'projectile' | 'pulley' | 'collision' | 'circular';
  projectile: ProjectileParams;
  pulley: PulleyParams;
  collision: CollisionParams;
  circular?: CircularParams;
}

// ------------------ FLUIDS ------------------
export interface BuoyancyParams {
  fluidDensity: number;
  blockMass: number;
  blockVolume: number;
  gravity: number;
  showVectors: boolean;
}

export interface PascalParams {
  area1: number;
  area2: number;
  force1: number;
  displacement1: number;
  gravity: number;
}

export interface FluidsConfig extends BaseConfig {
  type: 'fluids';
  mode: 'buoyancy' | 'pascal' | 'bernoulli' | 'viscosity';
  buoyancy: BuoyancyParams;
  pascal: PascalParams;
  bernoulli: {
    fluidDensity: number;
    flowRate: number;
    diameter1: number;
    diameter2: number;
  };
  viscosity: {
    fluidDensity: number;
    viscosity: number;
    sphereRadius: number;
    sphereDensity: number;
    gravity: number;
  };
}

// ------------------ GRAVITY & ORBITS ------------------
export interface KeplerianParams {
  eccentricity: number;
  semiMajorAxis: number;
  showSectors: boolean;
  simulationSpeed: number;
}

export interface TwoBodyParams {
  massRatio: number;
  initialDistance: number;
  initialVelocity: number;
}

export interface EscapeVelocityParams {
  launchVelocity: number;
  planetMass: number;
  planetRadius: number;
  launchAltitude: number;
  launchAngle: number;
}

export interface GravityConfig extends BaseConfig {
  type: 'gravity';
  mode: 'kepler' | 'twobody' | 'escape';
  kepler: KeplerianParams;
  twobody: TwoBodyParams;
  escape: EscapeVelocityParams;
}

// ------------------ THERMODYNAMICS & KTG ------------------
export interface ThermoConfig extends BaseConfig {
  type: 'thermo';
  mode: 'kinetic-theory' | 'piston-engine' | 'diffusion';
  temperature: number;
  particleCount: number;
  volume: number;
  heatInput: number;
  showDistribution: boolean;
  showEntropy: boolean;
  autoCycle: boolean;
}

// ------------------ ELECTROSTATICS (EM) ------------------
export interface EmCharge {
  id: string;
  x: number;
  y: number;
  z: number;
  q: number;
}

export interface EmParticle {
  id: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  q: number;
  m: number;
  trail: { x: number; y: number; z: number }[];
}

export interface EmConfig extends BaseConfig {
  type: 'em';
  charges: EmCharge[];
  bField: number;
  bFieldMode: 'symbols' | 'lines';
  gunX: number;
  gunY: number;
  gunZ: number;
  gunAngle: number;
  gunSpeed: number;
  launchYaw: number;
  launchPitch: number;
  particleCharge: number;
  particleMass: number;
  slicePlane: 'xy' | 'yz' | 'xz';
  sliceOffset: number;
}

// ------------------ CIRCUITS ------------------
export interface CircuitConfig extends BaseConfig {
  type: 'circuit';
  elements: any[];
}

// ------------------ ELECTROMAGNETIC INDUCTION (EMI) ------------------
export interface EmiConfig extends BaseConfig {
  type: 'emi';
  mode: 'rails' | 'solenoid' | 'generator' | 'transformer';
  barMass: number;
  barLength: number;
  resistance: number;
  bField: number;
  appliedForce: number;
  springK: number;
  magnetStrength: number;
  coilTurns: number;
  solenoidRadius: number;
  enableEmDamping: boolean;
  springMode: boolean;
  generatorSpeed: number;
  acFrequency: number;
  couplingEfficiency: number;
  primaryTurns: number;
  secondaryTurns: number;
}

// ------------------ SEMICONDUCTORS ------------------
export interface SemiConfig extends BaseConfig {
  type: 'semiconductor';
  mode: 'diode' | 'half-wave' | 'full-wave' | 'zener' | 'led' | 'solar' | 'bjt';
  biasVoltage: number;
  dopingLevel: number;
  acFrequency: number;
  loadResistance: number;
  filterCapacitance: number;
  showGrid: boolean;
  zenerVoltage?: number;
  zenerInputSourceType?: 'dc' | 'ac';
  zenerBiasDC?: number;
  ledColor?: 'red' | 'green' | 'blue';
  solarLightIntensity?: number;
  solarWavelength?: number;
  bjtType?: 'npn' | 'pnp';
  bjtViewMode?: 'lab' | 'schematic';
  bjtGraphTab?: 'input' | 'output';
  bjtVBB?: number;
  bjtVCC?: number;
  bjtBeta?: number;
}

// ------------------ SEMI-LOGIC SANDBOX ------------------
export interface SemiLogicConfig extends BaseConfig {
  type: 'semi-logic';
  clockFrequency: number;
  mode: string;
  showGrid: boolean;
  nodes?: { id: string; type: string; x: number; y: number; label?: string; output?: boolean }[];
  wires?: { sourceNodeId: string; targetNodeId: string; targetPinIndex: number }[];
}

// =========================================================================
// NEW JEE CLASS 11 & 12 SIMULATION CONFIGS
// =========================================================================

// ------------------ ROTATIONAL MOTION (CLASS 11) ------------------
export interface RotationConfig extends BaseConfig {
  type: 'rotation';
  mode: 'rolling-race' | 'torque-angular' | 'toppling';
  inclineAngle: number; // degrees
  gravity: number; // m/s^2
  mass: number; // kg
  radius: number; // m
  armRadius: number; // m (for angular momentum conservation)
  appliedTorque: number; // N m
  initialOmega: number; // rad/s
  blockWidth: number; // m (for toppling)
  blockHeight: number; // m (for toppling)
  mu: number; // static friction for toppling
  showVelocityVectors: boolean;
}

// ------------------ RAY OPTICS (CLASS 12) ------------------
export interface OpticsConfig extends BaseConfig {
  type: 'optics';
  mode: 'mirror' | 'lens' | 'tir' | 'prism';
  elementKind: 'concave' | 'convex';
  focalLength: number; // cm (magnitude, sign determined by elementKind)
  objectDistance: number; // cm (positive distance left of pole/optical center)
  objectHeight: number; // cm
  n1: number; // refractive index 1
  n2: number; // refractive index 2
  incidentAngle: number; // degrees
  prismAngle: number; // apex angle A in degrees
  prismN: number; // glass refractive index
  showDispersion: boolean;
}

// ------------------ WAVE OPTICS (CLASS 12) ------------------
export interface WaveOpticsConfig extends BaseConfig {
  type: 'wave-optics';
  mode: 'ydse' | 'diffraction' | 'polarization';
  wavelength: number; // nm (380 - 700)
  slitSeparation: number; // mm (d for YDSE)
  slitWidth: number; // mm (a for diffraction)
  screenDistance: number; // m (D)
  slabThickness: number; // micrometers (0 = no slab)
  slabRefractiveIndex: number; // mu
  analyzerAngle: number; // degrees (Malus's law)
  useMiddlePolarizer: boolean;
  middleAngle: number; // degrees
}

// ------------------ MODERN PHYSICS (CLASS 12) ------------------
export interface ModernPhysicsConfig extends BaseConfig {
  type: 'modern';
  mode: 'photoelectric' | 'bohr' | 'radioactivity';
  wavelength: number; // nm (150 - 700)
  intensity: number; // % (10 - 100)
  collectorVoltage: number; // V (-5 to +5)
  metalWorkFunction: number; // eV (Cs=2.14, K=2.3, Na=2.75, Zn=4.3, Cu=4.7)
  nInitial: number; // 2..6
  nFinal: number; // 1..5
  halfLife: number; // seconds
  initialNuclei: number; // count
}

// ------------------ MAGNETISM & MOVING CHARGES (CLASS 12) ------------------
export interface MagnetismConfig extends BaseConfig {
  type: 'magnetism';
  mode: 'cyclotron' | 'velocity-selector' | 'parallel-wires';
  bField: number; // Tesla
  eField: number; // V/m (scaled)
  particleSpeed: number; // m/s (scaled)
  charge: number; // +1 or -1
  mass: number; // relative mass
  deeVoltage: number; // accelerating gap voltage
  current1: number; // A (-20 to +20)
  current2: number; // A (-20 to +20)
  wireSeparation: number; // cm (2 to 15)
}

// ------------------ AC CIRCUITS & PHASORS (CLASS 12) ------------------
export interface AcPhasorConfig extends BaseConfig {
  type: 'ac-phasor';
  mode: 'lcr-phasor' | 'resonance-curve';
  vPeak: number; // V
  frequency: number; // Hz
  resistance: number; // Ohms
  inductance: number; // mH
  capacitance: number; // uF
}

// ------------------ SOLIDS, HEAT TRANSFER, WPE & DOPPLER (CLASS 11) ------------------
export interface SolidsThermalConfig extends BaseConfig {
  type: 'solids-thermal';
  mode: 'stress-strain' | 'conduction' | 'doppler' | 'potential-well';
  // Stress-strain
  appliedLoad: number; // kN
  wireArea: number; // mm^2
  youngsModulus: number; // GPa
  // Conduction
  tHot: number; // C
  tCold: number; // C
  k1: number; // W/mK
  k2: number; // W/mK
  l1: number; // m
  l2: number; // m
  // Doppler
  sourceSpeed: number; // m/s (0 to 420)
  observerSpeed: number; // m/s (-150 to 150)
  waveSpeed: number; // m/s (340)
  sourceFreq: number; // Hz
  // Potential well
  totalEnergy: number; // J
  wellDepth: number; // J
  damping: number;
}

export type PhysicsConfig =
  | FbdConfig
  | VectorConfig
  | ShmConfig
  | WaveConfig
  | MechanicsConfig
  | FluidsConfig
  | GravityConfig
  | ThermoConfig
  | EmConfig
  | CircuitConfig
  | EmiConfig
  | SemiConfig
  | SemiLogicConfig
  | RotationConfig
  | OpticsConfig
  | WaveOpticsConfig
  | ModernPhysicsConfig
  | MagnetismConfig
  | AcPhasorConfig
  | SolidsThermalConfig;
