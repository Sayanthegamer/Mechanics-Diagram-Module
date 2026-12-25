import type { PhysicsConfig } from '../lib/types';

export const ORIGINAL_PRESETS: Record<string, PhysicsConfig> = {
  'fbd-horizontal': {
    type: 'fbd',
    surfaceType: 'horizontal',
    inclineAngle: 0,
    blockMass: 6.0,
    mu: 0.35,
    gravity: 9.8,
    appliedForce: { magnitude: 32.0, angle: 20.0 },
    showComponents: false,
    showGrid: true
  },
  'fbd-inclined': {
    type: 'fbd',
    surfaceType: 'inclined',
    inclineAngle: 30,
    blockMass: 5.0,
    mu: 0.2,
    gravity: 9.8,
    appliedForce: { magnitude: 12.0, angle: 10.0 },
    showComponents: true,
    showGrid: true
  },
  'fbd-suspended': {
    type: 'fbd',
    surfaceType: 'suspended',
    inclineAngle: 0,
    blockMass: 8.0,
    mu: 0,
    gravity: 9.8,
    appliedForce: { magnitude: 20.0, angle: 0 },
    showComponents: false,
    showGrid: false
  },
  'vector-none': {
    type: 'vector',
    vectors: [
      { id: 'A', x: 4.0, y: 3.0, color: '#6366f1', label: 'Vector A' },
      { id: 'B', x: -2.0, y: 3.5, color: '#f59e0b', label: 'Vector B' }
    ],
    operation: 'none',
    showComponents: true,
    showGrid: true,
    coordinateMode: 'cartesian'
  },
  'vector-add': {
    type: 'vector',
    vectors: [
      { id: 'A', x: 3.5, y: 1.5, color: '#6366f1', label: 'A' },
      { id: 'B', x: 1.0, y: 2.5, color: '#f59e0b', label: 'B' }
    ],
    operation: 'add',
    showComponents: false,
    showGrid: true,
    coordinateMode: 'cartesian'
  },
  'vector-subtract': {
    type: 'vector',
    vectors: [
      { id: 'A', x: 3.0, y: 3.5, color: '#6366f1', label: 'A' },
      { id: 'B', x: 4.5, y: 1.0, color: '#f59e0b', label: 'B' }
    ],
    operation: 'subtract',
    showComponents: false,
    showGrid: true,
    coordinateMode: 'cartesian'
  },
  'vector-dot': {
    type: 'vector',
    vectors: [
      { id: 'A', x: 3.5, y: 3.0, color: '#6366f1', label: 'A' },
      { id: 'B', x: 5.0, y: 0.0, color: '#10b981', label: 'B' }
    ],
    operation: 'dot',
    showComponents: false,
    showGrid: true,
    coordinateMode: 'cartesian'
  },
  'vector-cross': {
    type: 'vector',
    vectors: [
      { id: 'A', x: 3.5, y: 1.0, z: 0, color: '#6366f1', label: 'A' },
      { id: 'B', x: 1.0, y: 3.5, z: 0, color: '#f59e0b', label: 'B' }
    ],
    operation: 'cross',
    showComponents: false,
    showGrid: false,
    coordinateMode: 'cartesian'
  },
  'shm-horizontal': {
    type: 'shm',
    systemType: 'spring-mass-horizontal',
    mass: 2.5,
    springK: 15.0,
    length: 2.0,
    gravity: 9.8,
    damping: 0.1,
    initialDisplacement: 1.5,
    initialVelocity: 0.0,
    drivingForce: 0.0,
    drivingFreq: 0.0,
    showEnergyGraph: true,
    showPhaseSpace: false,
    integrator: 'euler'
  },
  'shm-vertical': {
    type: 'shm',
    systemType: 'spring-mass-vertical',
    mass: 3.0,
    springK: 20.0,
    length: 2.0,
    gravity: 9.8,
    damping: 0.15,
    initialDisplacement: -1.0,
    initialVelocity: 0.0,
    drivingForce: 0.0,
    drivingFreq: 0.0,
    showEnergyGraph: true,
    showPhaseSpace: false,
    integrator: 'euler'
  },
  'shm-pendulum': {
    type: 'shm',
    systemType: 'simple-pendulum',
    mass: 2.0,
    springK: 15.0,
    length: 3.0,
    gravity: 9.8,
    damping: 0.05,
    initialDisplacement: 45.0, // degrees
    initialVelocity: 0.0,
    drivingForce: 0.0,
    drivingFreq: 0.0,
    showEnergyGraph: true,
    showPhaseSpace: false,
    integrator: 'euler'
  },
  'shm-damped': {
    type: 'shm',
    systemType: 'spring-mass-horizontal',
    mass: 1.5,
    springK: 12.0,
    length: 2.0,
    gravity: 9.8,
    damping: 0.4,
    initialDisplacement: 2.0,
    initialVelocity: 0.0,
    drivingForce: 4.5,
    drivingFreq: 2.2, // driven resonance
    showEnergyGraph: false,
    showPhaseSpace: true,
    integrator: 'euler'
  },
  'wave-transverse': {
    type: 'wave',
    waveType: 'transverse',
    amplitude: 1.5,
    frequency: 0.8,
    wavelength: 3.0,
    damping: 0.05,
    superposition: {
      pulseA: { amplitude: 1, width: 0.5, speed: 1, direction: 1 },
      pulseB: { amplitude: 1, width: 0.5, speed: 1, direction: -1 }
    }
  },
  'wave-longitudinal': {
    type: 'wave',
    waveType: 'longitudinal',
    amplitude: 1.2,
    frequency: 0.6,
    wavelength: 3.5,
    damping: 0.02,
    superposition: {
      pulseA: { amplitude: 1, width: 0.5, speed: 1, direction: 1 },
      pulseB: { amplitude: 1, width: 0.5, speed: 1, direction: -1 }
    }
  },
  'wave-superposition': {
    type: 'wave',
    waveType: 'superposition',
    amplitude: 1.5,
    frequency: 0.5,
    wavelength: 3.0,
    damping: 0,
    superposition: {
      pulseA: { amplitude: 2.0, width: 0.4, speed: 1.2, direction: 1 },
      pulseB: { amplitude: -2.0, width: 0.4, speed: 1.2, direction: -1 } // destructive packet
    }
  },
  'wave-standing': {
    type: 'wave',
    waveType: 'standing',
    amplitude: 2.0,
    frequency: 0.8,
    wavelength: 3.0,
    damping: 0,
    superposition: {
      pulseA: { amplitude: 1, width: 0.5, speed: 1, direction: 1 },
      pulseB: { amplitude: 1, width: 0.5, speed: 1, direction: -1 }
    }
  },
  'mech-projectile-drag': {
    type: 'mechanics',
    mode: 'projectile',
    projectile: {
      velocity: 18.0,
      angle: 45.0,
      mass: 1.2,
      gravity: 9.8,
      dragCoeff: 0.04 // air resistance
    },
    pulley: { type: 'atwood', massA: 2.0, massB: 3.0, angle: 30, mu: 0.1, gravity: 9.8 },
    collision: { dimension: '1d', massA: 2.0, massB: 3.0, velocityA: 2.0, velocityB: -1.0, angleA: 0, angleB: 0, restitution: 0.8 }
  },
  'mech-pulley-atwood': {
    type: 'mechanics',
    mode: 'pulley',
    projectile: { velocity: 15, angle: 45, mass: 1, gravity: 9.8, dragCoeff: 0 },
    pulley: {
      type: 'atwood',
      massA: 2.5,
      massB: 4.5,
      angle: 30,
      mu: 0.15,
      gravity: 9.8
    },
    collision: { dimension: '1d', massA: 2.0, massB: 3.0, velocityA: 2.0, velocityB: -1.0, angleA: 0, angleB: 0, restitution: 0.8 }
  },
  'mech-pulley-inclined': {
    type: 'mechanics',
    mode: 'pulley',
    projectile: { velocity: 15, angle: 45, mass: 1, gravity: 9.8, dragCoeff: 0 },
    pulley: {
      type: 'inclined',
      massA: 3.5,
      massB: 5.0,
      angle: 30, // 30 deg slope
      mu: 0.2, // incline friction
      gravity: 9.8
    },
    collision: { dimension: '1d', massA: 2.0, massB: 3.0, velocityA: 2.0, velocityB: -1.0, angleA: 0, angleB: 0, restitution: 0.8 }
  },
  'mech-collision-1d': {
    type: 'mechanics',
    mode: 'collision',
    projectile: { velocity: 15, angle: 45, mass: 1, gravity: 9.8, dragCoeff: 0 },
    pulley: { type: 'atwood', massA: 2, massB: 3, angle: 30, mu: 0.1, gravity: 9.8 },
    collision: {
      dimension: '1d',
      massA: 2.0,
      massB: 4.0,
      velocityA: 4.0,
      velocityB: -2.0,
      angleA: 0,
      angleB: 0,
      restitution: 0.9 // elastic bounce
    }
  },
  'mech-collision-2d': {
    type: 'mechanics',
    mode: 'collision',
    projectile: { velocity: 15, angle: 45, mass: 1, gravity: 9.8, dragCoeff: 0 },
    pulley: { type: 'atwood', massA: 2, massB: 3, angle: 30, mu: 0.1, gravity: 9.8 },
    collision: {
      dimension: '2d',
      massA: 2.5,
      massB: 3.5,
      velocityA: 3.5,
      velocityB: 2.0,
      angleA: 30,  // angle of approach A
      angleB: 150, // angle of approach B
      restitution: 0.6 // inelastic bounce
    }
  },
  'mech-circular-horizontal': {
    type: 'mechanics',
    mode: 'circular',
    projectile: { velocity: 15, angle: 45, mass: 1, gravity: 9.8, dragCoeff: 0 },
    pulley: { type: 'atwood', massA: 2, massB: 3, angle: 30, mu: 0.1, gravity: 9.8 },
    collision: { dimension: '1d', massA: 2, massB: 3, velocityA: 2, velocityB: -1, angleA: 0, angleB: 0, restitution: 0.8 },
    circular: {
      radius: 2.2,
      speed: 4.5,
      mass: 1.5,
      gravity: 9.8,
      isVertical: false
    }
  },
  'mech-circular-vertical': {
    type: 'mechanics',
    mode: 'circular',
    projectile: { velocity: 15, angle: 45, mass: 1, gravity: 9.8, dragCoeff: 0 },
    pulley: { type: 'atwood', massA: 2, massB: 3, angle: 30, mu: 0.1, gravity: 9.8 },
    collision: { dimension: '1d', massA: 2, massB: 3, velocityA: 2, velocityB: -1, angleA: 0, angleB: 0, restitution: 0.8 },
    circular: {
      radius: 2.0,
      speed: 7.0,
      mass: 2.0,
      gravity: 9.8,
      isVertical: true
    }
  },
  'fluids-buoyancy': {
    type: 'fluids',
    mode: 'buoyancy',
    buoyancy: {
      fluidDensity: 1000,
      blockMass: 2.0,
      blockVolume: 0.005,
      gravity: 9.8,
      showVectors: true
    },
    pascal: {
      area1: 1.0,
      area2: 3.0,
      force1: 10.0,
      displacement1: 0,
      gravity: 9.8
    },
    bernoulli: {
      fluidDensity: 1000,
      flowRate: 0.015,
      diameter1: 0.2,
      diameter2: 0.1
    },
    viscosity: {
      fluidDensity: 1000,
      viscosity: 0.001,
      sphereRadius: 0.05,
      sphereDensity: 2500,
      gravity: 9.8
    }
  },
  'fluids-pascal': {
    type: 'fluids',
    mode: 'pascal',
    buoyancy: {
      fluidDensity: 1000,
      blockMass: 2.0,
      blockVolume: 0.005,
      gravity: 9.8,
      showVectors: true
    },
    pascal: {
      area1: 1.0,
      area2: 3.0,
      force1: 15.0,
      displacement1: 0,
      gravity: 9.8
    },
    bernoulli: {
      fluidDensity: 1000,
      flowRate: 0.015,
      diameter1: 0.2,
      diameter2: 0.1
    },
    viscosity: {
      fluidDensity: 1000,
      viscosity: 0.001,
      sphereRadius: 0.05,
      sphereDensity: 2500,
      gravity: 9.8
    }
  },
  'fluids-bernoulli': {
    type: 'fluids',
    mode: 'bernoulli',
    buoyancy: {
      fluidDensity: 1000,
      blockMass: 2.0,
      blockVolume: 0.005,
      gravity: 9.8,
      showVectors: true
    },
    pascal: {
      area1: 1.0,
      area2: 3.0,
      force1: 15.0,
      displacement1: 0,
      gravity: 9.8
    },
    bernoulli: {
      fluidDensity: 1000,
      flowRate: 0.015,
      diameter1: 1.2,
      diameter2: 0.5
    },
    viscosity: {
      fluidDensity: 1000,
      viscosity: 0.1,
      sphereRadius: 0.08,
      sphereDensity: 2500,
      gravity: 9.8
    }
  },
  'fluids-viscosity': {
    type: 'fluids',
    mode: 'viscosity',
    buoyancy: {
      fluidDensity: 1000,
      blockMass: 2.0,
      blockVolume: 0.005,
      gravity: 9.8,
      showVectors: true
    },
    pascal: {
      area1: 1.0,
      area2: 3.0,
      force1: 15.0,
      displacement1: 0,
      gravity: 9.8
    },
    bernoulli: {
      fluidDensity: 1000,
      flowRate: 0.015,
      diameter1: 1.2,
      diameter2: 0.5
    },
    viscosity: {
      fluidDensity: 900,
      viscosity: 0.2,
      sphereRadius: 0.1,
      sphereDensity: 2200,
      gravity: 9.8
    }
  },
  'gravity-kepler': {
    type: 'gravity',
    mode: 'kepler',
    kepler: {
      eccentricity: 0.5,
      semiMajorAxis: 3.0,
      showSectors: true,
      simulationSpeed: 1.0
    },
    twobody: {
      massRatio: 1.0,
      initialDistance: 3.0,
      initialVelocity: 1.5
    },
    escape: {
      launchVelocity: 3.5,
      planetMass: 15.0,
      planetRadius: 0.8,
      launchAltitude: 1.2,
      launchAngle: 90.0
    }
  },
  'gravity-twobody': {
    type: 'gravity',
    mode: 'twobody',
    kepler: {
      eccentricity: 0.5,
      semiMajorAxis: 3.0,
      showSectors: true,
      simulationSpeed: 1.0
    },
    twobody: {
      massRatio: 1.0,
      initialDistance: 3.0,
      initialVelocity: 1.5
    },
    escape: {
      launchVelocity: 3.5,
      planetMass: 15.0,
      planetRadius: 0.8,
      launchAltitude: 1.2,
      launchAngle: 90.0
    }
  },
  'gravity-escape': {
    type: 'gravity',
    mode: 'escape',
    kepler: {
      eccentricity: 0.5,
      semiMajorAxis: 3.0,
      showSectors: true,
      simulationSpeed: 1.0
    },
    twobody: {
      massRatio: 1.0,
      initialDistance: 3.0,
      initialVelocity: 1.5
    },
    escape: {
      launchVelocity: 3.5,
      planetMass: 15.0,
      planetRadius: 0.8,
      launchAltitude: 1.2,
      launchAngle: 90.0
    }
  },
  'thermo-kinetic-theory': {
    type: 'thermo',
    mode: 'kinetic-theory',
    temperature: 3.0,
    particleCount: 100,
    volume: 3.0,
    heatInput: 0,
    showDistribution: true,
    showEntropy: false,
    autoCycle: false
  },
  'thermo-piston-engine': {
    type: 'thermo',
    mode: 'piston-engine',
    temperature: 3.0,
    particleCount: 60,
    volume: 3.0,
    heatInput: 0,
    showDistribution: false,
    showEntropy: false,
    autoCycle: false
  },
  'thermo-diffusion': {
    type: 'thermo',
    mode: 'diffusion',
    temperature: 3.0,
    particleCount: 120,
    volume: 3.0,
    heatInput: 0,
    showDistribution: false,
    showEntropy: true,
    autoCycle: false
  },
  'em-single': {
    type: 'em',
    charges: [
      { id: 'q1', x: 0.0, y: 0.0, z: 0.0, q: 2.0 }
    ],
    bField: 2.0,
    bFieldMode: 'symbols',
    gunX: -6.0,
    gunY: 0.0,
    gunZ: -3.0,
    gunAngle: 30.0,
    gunSpeed: 15.0,
    launchYaw: 30.0,
    launchPitch: 15.0,
    particleCharge: 2.0,
    particleMass: 1.0,
    slicePlane: 'xy',
    sliceOffset: 0.0
  },
  'em-dipole': {
    type: 'em',
    charges: [
      { id: 'q1', x: -1.5, y: 0.0, z: 0.0, q: 2.0 },
      { id: 'q2', x: 1.5, y: 0.0, z: 0.0, q: -2.0 }
    ],
    bField: 2.0,
    bFieldMode: 'symbols',
    gunX: -6.0,
    gunY: 0.0,
    gunZ: -3.0,
    gunAngle: 30.0,
    gunSpeed: 15.0,
    launchYaw: 30.0,
    launchPitch: 15.0,
    particleCharge: 2.0,
    particleMass: 1.0,
    slicePlane: 'xy',
    sliceOffset: 0.0
  },
  'em-quadrupole': {
    type: 'em',
    charges: [
      { id: 'q1', x: -1.5, y: 1.5, z: 0.0, q: 2.0 },
      { id: 'q2', x: 1.5, y: 1.5, z: 0.0, q: -2.0 },
      { id: 'q3', x: -1.5, y: -1.5, z: 0.0, q: -2.0 },
      { id: 'q4', x: 1.5, y: -1.5, z: 0.0, q: 2.0 }
    ],
    bField: 2.0,
    bFieldMode: 'symbols',
    gunX: -6.0,
    gunY: 0.0,
    gunZ: -3.0,
    gunAngle: 30.0,
    gunSpeed: 15.0,
    launchYaw: 30.0,
    launchPitch: 15.0,
    particleCharge: 2.0,
    particleMass: 1.0,
    slicePlane: 'xy',
    sliceOffset: 0.0
  },
  'circuit-rc': {
    type: 'circuit',
    elements: [
      { id: 'gnd', type: 'ground', x: 0, y: 100, x2: 0, y2: 100 },
      { id: 'vsrc', type: 'voltage', x: 0, y: 100, x2: 0, y2: 0, maxVoltage: 5.0, waveform: 'SQUARE', frequency: 100 },
      { id: 'r1', type: 'resistor', x: 0, y: 0, x2: 100, y2: 0, resistance: 1000 },
      { id: 'c1', type: 'capacitor', x: 100, y: 0, x2: 100, y2: 100, capacitance: 1e-6, esr: 0.1 },
      { id: 'w1', type: 'wire', x: 100, y: 100, x2: 0, y2: 100 }
    ]
  },
  'circuit-rlc': {
    type: 'circuit',
    elements: [
      { id: 'gnd', type: 'ground', x: 0, y: 100, x2: 0, y2: 100 },
      { id: 'vsrc', type: 'voltage', x: 0, y: 100, x2: 0, y2: 0, maxVoltage: 5.0, waveform: 'SQUARE', frequency: 50 },
      { id: 'r1', type: 'resistor', x: 0, y: 0, x2: 100, y2: 0, resistance: 50 },
      { id: 'l1', type: 'inductor', x: 100, y: 0, x2: 200, y2: 0, inductance: 0.1, seriesResistance: 0.1 },
      { id: 'c1', type: 'capacitor', x: 200, y: 0, x2: 200, y2: 100, capacitance: 1e-5, esr: 0.1 },
      { id: 'w1', type: 'wire', x: 200, y: 100, x2: 0, y2: 100 }
    ]
  },
  'circuit-switch': {
    type: 'circuit',
    elements: [
      { id: 'gnd', type: 'ground', x: 0, y: 100, x2: 0, y2: 100 },
      { id: 'vsrc', type: 'voltage', x: 0, y: 100, x2: 0, y2: 0, maxVoltage: 5.0, waveform: 'DC' },
      { id: 'sw1', type: 'switch', x: 0, y: 0, x2: 100, y2: 0, closed: true },
      { id: 'r1', type: 'resistor', x: 100, y: 0, x2: 200, y2: 0, resistance: 1000 },
      { id: 'c1', type: 'capacitor', x: 200, y: 0, x2: 200, y2: 100, capacitance: 1e-6, esr: 0.1 },
      { id: 'w1', type: 'wire', x: 200, y: 100, x2: 0, y2: 100 }
    ]
  },
  'emi-rails': {
    type: 'emi',
    mode: 'rails',
    barMass: 0.1,
    barLength: 4.0,
    resistance: 1.0,
    bField: 1.5,
    appliedForce: 0.5,
    springK: 15,
    magnetStrength: 1.2,
    coilTurns: 20,
    solenoidRadius: 0.8,
    enableEmDamping: false,
    springMode: false,
    generatorSpeed: 10,
    acFrequency: 2,
    couplingEfficiency: 1,
    primaryTurns: 20,
    secondaryTurns: 20
  },
  'emi-solenoid': {
    type: 'emi',
    mode: 'solenoid',
    barMass: 0.1,
    barLength: 4.0,
    resistance: 1.0,
    bField: 1.5,
    appliedForce: 0.5,
    springK: 15,
    magnetStrength: 1.2,
    coilTurns: 20,
    solenoidRadius: 0.8,
    enableEmDamping: false,
    springMode: true,
    generatorSpeed: 10,
    acFrequency: 2,
    couplingEfficiency: 1,
    primaryTurns: 20,
    secondaryTurns: 20
  },
  'emi-generator': {
    type: 'emi',
    mode: 'generator',
    barMass: 0.1,
    barLength: 4.0,
    resistance: 1.0,
    bField: 1.5,
    appliedForce: 0.5,
    springK: 15,
    magnetStrength: 1.2,
    coilTurns: 20,
    solenoidRadius: 0.8,
    enableEmDamping: false,
    springMode: false,
    generatorSpeed: 5,
    acFrequency: 2,
    couplingEfficiency: 1.0,
    primaryTurns: 20,
    secondaryTurns: 20
  },
  'emi-transformer': {
    type: 'emi',
    mode: 'transformer',
    barMass: 0.1,
    barLength: 4.0,
    resistance: 1.0,
    bField: 1.5,
    appliedForce: 0.5,
    springK: 15,
    magnetStrength: 1.2,
    coilTurns: 20,
    solenoidRadius: 0.8,
    enableEmDamping: false,
    springMode: false,
    generatorSpeed: 5,
    acFrequency: 1.0,
    couplingEfficiency: 0.8,
    primaryTurns: 10,
    secondaryTurns: 20
  },
  'semi-diode': {
    type: 'semiconductor',
    mode: 'diode',
    biasVoltage: 0.0,
    dopingLevel: 5,
    acFrequency: 50,
    loadResistance: 1000,
    filterCapacitance: 100,
    showGrid: true
  },
  'semi-half-wave': {
    type: 'semiconductor',
    mode: 'half-wave',
    biasVoltage: 0.0,
    dopingLevel: 5,
    acFrequency: 50,
    loadResistance: 1000,
    filterCapacitance: 100,
    showGrid: true
  },
  'semi-full-wave': {
    type: 'semiconductor',
    mode: 'full-wave',
    biasVoltage: 0.0,
    dopingLevel: 5,
    acFrequency: 50,
    loadResistance: 1000,
    filterCapacitance: 100,
    showGrid: true
  },
  'semi-zener': {
    type: 'semiconductor',
    mode: 'zener',
    biasVoltage: 0.0,
    dopingLevel: 5,
    acFrequency: 50,
    loadResistance: 1000,
    filterCapacitance: 100,
    showGrid: true,
    zenerVoltage: 5.0,
    zenerInputSourceType: 'ac',
    zenerBiasDC: 8.0
  },
  'semi-led': {
    type: 'semiconductor',
    mode: 'led',
    biasVoltage: 1.5,
    dopingLevel: 5,
    acFrequency: 50,
    loadResistance: 1000,
    filterCapacitance: 100,
    showGrid: true,
    ledColor: 'red'
  },
  'semi-solar': {
    type: 'semiconductor',
    mode: 'solar',
    biasVoltage: 0.0,
    dopingLevel: 5,
    acFrequency: 50,
    loadResistance: 500,
    filterCapacitance: 100,
    showGrid: true,
    solarLightIntensity: 50,
    solarWavelength: 550
  },
  'semi-bjt': {
    type: 'semiconductor',
    mode: 'bjt',
    biasVoltage: 0.0,
    dopingLevel: 5,
    acFrequency: 50,
    loadResistance: 1000,
    filterCapacitance: 100,
    showGrid: true,
    bjtType: 'npn',
    bjtViewMode: 'lab',
    bjtGraphTab: 'input',
    bjtVBB: 1.5,
    bjtVCC: 10.0,
    bjtBeta: 100
  },
  'semi-logic-gates': {
    type: 'semi-logic',
    mode: 'basic-gates',
    clockFrequency: 1.0,
    showGrid: true,
    nodes: [
      { id: 'sw_a', type: 'SWITCH', x: -100, y: -60, label: 'A' },
      { id: 'sw_b', type: 'SWITCH', x: -100, y: 60, label: 'B' },
      { id: 'gate_and', type: 'AND', x: 0, y: -60 },
      { id: 'gate_or', type: 'OR', x: 0, y: 0 },
      { id: 'gate_not', type: 'NOT', x: 0, y: 60 },
      { id: 'bulb_y1', type: 'BULB', x: 100, y: -60, label: 'Y1 (AND)' },
      { id: 'bulb_y2', type: 'BULB', x: 100, y: 0, label: 'Y2 (OR)' },
      { id: 'bulb_y3', type: 'BULB', x: 100, y: 60, label: 'Y3 (NOT)' }
    ],
    wires: [
      { sourceNodeId: 'sw_a', targetNodeId: 'gate_and', targetPinIndex: 0 },
      { sourceNodeId: 'sw_b', targetNodeId: 'gate_and', targetPinIndex: 1 },
      { sourceNodeId: 'sw_a', targetNodeId: 'gate_or', targetPinIndex: 0 },
      { sourceNodeId: 'sw_b', targetNodeId: 'gate_or', targetPinIndex: 1 },
      { sourceNodeId: 'sw_a', targetNodeId: 'gate_not', targetPinIndex: 0 },
      { sourceNodeId: 'gate_and', targetNodeId: 'bulb_y1', targetPinIndex: 0 },
      { sourceNodeId: 'gate_or', targetNodeId: 'bulb_y2', targetPinIndex: 0 },
      { sourceNodeId: 'gate_not', targetNodeId: 'bulb_y3', targetPinIndex: 0 }
    ]
  },
  'semi-logic-adder': {
    type: 'semi-logic',
    mode: 'half-adder',
    clockFrequency: 1.0,
    showGrid: true,
    nodes: [
      { id: 'sw_a', type: 'SWITCH', x: -120, y: -40, label: 'A' },
      { id: 'sw_b', type: 'SWITCH', x: -120, y: 40, label: 'B' },
      { id: 'gate_xor', type: 'XOR', x: 0, y: -40 },
      { id: 'gate_and', type: 'AND', x: 0, y: 40 },
      { id: 'bulb_sum', type: 'BULB', x: 120, y: -40, label: 'SUM' },
      { id: 'bulb_carry', type: 'BULB', x: 120, y: 40, label: 'CARRY' }
    ],
    wires: [
      { sourceNodeId: 'sw_a', targetNodeId: 'gate_xor', targetPinIndex: 0 },
      { sourceNodeId: 'sw_b', targetNodeId: 'gate_xor', targetPinIndex: 1 },
      { sourceNodeId: 'sw_a', targetNodeId: 'gate_and', targetPinIndex: 0 },
      { sourceNodeId: 'sw_b', targetNodeId: 'gate_and', targetPinIndex: 1 },
      { sourceNodeId: 'gate_xor', targetNodeId: 'bulb_sum', targetPinIndex: 0 },
      { sourceNodeId: 'gate_and', targetNodeId: 'bulb_carry', targetPinIndex: 0 }
    ]
  },
  'semi-logic-latch': {
    type: 'semi-logic',
    mode: 'sr-latch',
    clockFrequency: 1.0,
    showGrid: true,
    nodes: [
      { id: 'sw_s', type: 'SWITCH', x: -120, y: -50, label: 'SET' },
      { id: 'sw_r', type: 'SWITCH', x: -120, y: 50, label: 'RESET' },
      { id: 'gate_nor1', type: 'NOR', x: 0, y: -30, output: true },
      { id: 'gate_nor2', type: 'NOR', x: 0, y: 30 },
      { id: 'bulb_q', type: 'BULB', x: 120, y: -30, label: 'Q' },
      { id: 'bulb_qbar', type: 'BULB', x: 120, y: 30, label: 'Q_BAR' }
    ],
    wires: [
      { sourceNodeId: 'sw_r', targetNodeId: 'gate_nor1', targetPinIndex: 0 },
      { sourceNodeId: 'sw_s', targetNodeId: 'gate_nor2', targetPinIndex: 1 },
      { sourceNodeId: 'gate_nor1', targetNodeId: 'gate_nor2', targetPinIndex: 0 },
      { sourceNodeId: 'gate_nor2', targetNodeId: 'gate_nor1', targetPinIndex: 1 },
      { sourceNodeId: 'gate_nor1', targetNodeId: 'bulb_q', targetPinIndex: 0 },
      { sourceNodeId: 'gate_nor2', targetNodeId: 'bulb_qbar', targetPinIndex: 0 }
    ]
  },
  'semi-logic-majority': {
    type: 'semi-logic',
    mode: 'majority-vote',
    clockFrequency: 1.0,
    showGrid: true,
    nodes: [
      { id: 'sw_a', type: 'SWITCH', x: -120, y: -60, label: 'A' },
      { id: 'sw_b', type: 'SWITCH', x: -120, y: 0, label: 'B' },
      { id: 'sw_c', type: 'SWITCH', x: -120, y: 60, label: 'C' },
      { id: 'gate_and1', type: 'AND', x: -20, y: -60 },
      { id: 'gate_and2', type: 'AND', x: -20, y: 0 },
      { id: 'gate_and3', type: 'AND', x: -20, y: 60 },
      { id: 'gate_or1', type: 'OR', x: 60, y: -30 },
      { id: 'gate_or2', type: 'OR', x: 130, y: 0 },
      { id: 'bulb_out', type: 'BULB', x: 200, y: 0, label: 'OUTPUT' }
    ],
    wires: [
      { sourceNodeId: 'sw_a', targetNodeId: 'gate_and1', targetPinIndex: 0 },
      { sourceNodeId: 'sw_b', targetNodeId: 'gate_and1', targetPinIndex: 1 },
      { sourceNodeId: 'sw_b', targetNodeId: 'gate_and2', targetPinIndex: 0 },
      { sourceNodeId: 'sw_c', targetNodeId: 'gate_and2', targetPinIndex: 1 },
      { sourceNodeId: 'sw_a', targetNodeId: 'gate_and3', targetPinIndex: 0 },
      { sourceNodeId: 'sw_c', targetNodeId: 'gate_and3', targetPinIndex: 1 },
      { sourceNodeId: 'gate_and1', targetNodeId: 'gate_or1', targetPinIndex: 0 },
      { sourceNodeId: 'gate_and2', targetNodeId: 'gate_or1', targetPinIndex: 1 },
      { sourceNodeId: 'gate_or1', targetNodeId: 'gate_or2', targetPinIndex: 0 },
      { sourceNodeId: 'gate_and3', targetNodeId: 'gate_or2', targetPinIndex: 1 },
      { sourceNodeId: 'gate_or2', targetNodeId: 'bulb_out', targetPinIndex: 0 }
    ]
  }
};

