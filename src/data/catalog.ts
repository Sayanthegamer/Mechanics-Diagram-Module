import type { PhysicsConfig } from '../lib/types';
import { ORIGINAL_PRESETS } from './originalPresets';

export type ClassLevel = 'Class 11' | 'Class 12';

export interface ChapterMeta {
  id: string;
  title: string;
  classLevel: ClassLevel;
}

export interface SimulationItem {
  id: string;
  title: string;
  chapterId: string;
  classLevel: ClassLevel;
  description: string;
  formulas: string[];
  graphTitle: string;
  hasGraph: boolean;
  isNew?: boolean;
  config: PhysicsConfig;
}

export const CHAPTERS: ChapterMeta[] = [
  // Class 11 (10 chapters)
  { id: 'vectors', title: 'Vectors & Scalars', classLevel: 'Class 11' },
  { id: 'fbd', title: 'Laws of Motion & FBD', classLevel: 'Class 11' },
  { id: 'mechanics', title: 'Kinematics, Pulleys & Collisions', classLevel: 'Class 11' },
  { id: 'wpe', title: 'Work, Power & Energy', classLevel: 'Class 11' },
  { id: 'rotation', title: 'Rotational Motion', classLevel: 'Class 11' },
  { id: 'gravity', title: 'Gravitation & Orbits', classLevel: 'Class 11' },
  { id: 'solids', title: 'Properties of Solids', classLevel: 'Class 11' },
  { id: 'fluids', title: 'Fluid Mechanics', classLevel: 'Class 11' },
  { id: 'thermo', title: 'Thermodynamics & Heat Transfer', classLevel: 'Class 11' },
  { id: 'shm', title: 'Simple Harmonic Motion', classLevel: 'Class 11' },
  { id: 'waves', title: 'Waves & Doppler Effect', classLevel: 'Class 11' },

  // Class 12 (9 chapters)
  { id: 'electrostatics', title: 'Electrostatics & Fields', classLevel: 'Class 12' },
  { id: 'circuits', title: 'Current Electricity & Circuits', classLevel: 'Class 12' },
  { id: 'magnetism', title: 'Moving Charges & Magnetism', classLevel: 'Class 12' },
  { id: 'emi', title: 'Electromagnetic Induction', classLevel: 'Class 12' },
  { id: 'ac', title: 'Alternating Current & Phasors', classLevel: 'Class 12' },
  { id: 'optics', title: 'Ray Optics & Instruments', classLevel: 'Class 12' },
  { id: 'wave-optics', title: 'Wave Optics', classLevel: 'Class 12' },
  { id: 'modern', title: 'Modern Physics & Nuclei', classLevel: 'Class 12' },
  { id: 'semiconductors', title: 'Semiconductors & Rectifiers', classLevel: 'Class 12' },
  { id: 'logic', title: 'Digital Logic Sandbox', classLevel: 'Class 12' },
];

export const NEW_PRESETS: Record<string, PhysicsConfig> = {
  // Rotational Motion
  'rot-rolling-race': {
    type: 'rotation',
    mode: 'rolling-race',
    inclineAngle: 28,
    gravity: 9.8,
    mass: 2.0,
    radius: 0.4,
    armRadius: 1.2,
    appliedTorque: 0,
    initialOmega: 2.5,
    blockWidth: 1.2,
    blockHeight: 2.0,
    mu: 0.65,
    showVelocityVectors: true,
  },
  'rot-torque-angular': {
    type: 'rotation',
    mode: 'torque-angular',
    inclineAngle: 25,
    gravity: 9.8,
    mass: 1.5,
    radius: 0.4,
    armRadius: 1.8,
    appliedTorque: 0,
    initialOmega: 3.0,
    blockWidth: 1.2,
    blockHeight: 2.0,
    mu: 0.65,
    showVelocityVectors: true,
  },
  'rot-toppling': {
    type: 'rotation',
    mode: 'toppling',
    inclineAngle: 26,
    gravity: 9.8,
    mass: 2.0,
    radius: 0.4,
    armRadius: 1.2,
    appliedTorque: 0,
    initialOmega: 2.0,
    blockWidth: 1.1,
    blockHeight: 2.2,
    mu: 0.65,
    showVelocityVectors: true,
  },

  // Ray Optics
  'optics-mirror-concave': {
    type: 'optics',
    mode: 'mirror',
    elementKind: 'concave',
    focalLength: 14,
    objectDistance: 24,
    objectHeight: 8,
    n1: 1.5,
    n2: 1.0,
    incidentAngle: 35,
    prismAngle: 60,
    prismN: 1.52,
    showDispersion: false,
  },
  'optics-lens-convex': {
    type: 'optics',
    mode: 'lens',
    elementKind: 'convex',
    focalLength: 14,
    objectDistance: 24,
    objectHeight: 8,
    n1: 1.5,
    n2: 1.0,
    incidentAngle: 35,
    prismAngle: 60,
    prismN: 1.52,
    showDispersion: false,
  },
  'optics-tir': {
    type: 'optics',
    mode: 'tir',
    elementKind: 'convex',
    focalLength: 14,
    objectDistance: 24,
    objectHeight: 8,
    n1: 1.52,
    n2: 1.0,
    incidentAngle: 36,
    prismAngle: 60,
    prismN: 1.52,
    showDispersion: false,
  },
  'optics-prism': {
    type: 'optics',
    mode: 'prism',
    elementKind: 'convex',
    focalLength: 14,
    objectDistance: 24,
    objectHeight: 8,
    n1: 1.5,
    n2: 1.0,
    incidentAngle: 48,
    prismAngle: 60,
    prismN: 1.52,
    showDispersion: true,
  },

  // Wave Optics
  'waveopt-ydse': {
    type: 'wave-optics',
    mode: 'ydse',
    wavelength: 540,
    slitSeparation: 0.45,
    slitWidth: 0.12,
    screenDistance: 1.5,
    slabThickness: 0,
    slabRefractiveIndex: 1.5,
    analyzerAngle: 45,
    useMiddlePolarizer: false,
    middleAngle: 45,
  },
  'waveopt-diffraction': {
    type: 'wave-optics',
    mode: 'diffraction',
    wavelength: 589,
    slitSeparation: 0.5,
    slitWidth: 0.14,
    screenDistance: 1.5,
    slabThickness: 0,
    slabRefractiveIndex: 1.5,
    analyzerAngle: 45,
    useMiddlePolarizer: false,
    middleAngle: 45,
  },
  'waveopt-polarization': {
    type: 'wave-optics',
    mode: 'polarization',
    wavelength: 540,
    slitSeparation: 0.5,
    slitWidth: 0.14,
    screenDistance: 1.5,
    slabThickness: 0,
    slabRefractiveIndex: 1.5,
    analyzerAngle: 60,
    useMiddlePolarizer: false,
    middleAngle: 30,
  },

  // Modern Physics
  'modern-photoelectric': {
    type: 'modern',
    mode: 'photoelectric',
    wavelength: 320,
    intensity: 75,
    collectorVoltage: 1.5,
    metalWorkFunction: 2.3,
    nInitial: 3,
    nFinal: 2,
    halfLife: 4.0,
    initialNuclei: 144,
  },
  'modern-bohr': {
    type: 'modern',
    mode: 'bohr',
    wavelength: 400,
    intensity: 75,
    collectorVoltage: 0,
    metalWorkFunction: 2.3,
    nInitial: 4,
    nFinal: 2,
    halfLife: 4.0,
    initialNuclei: 144,
  },
  'modern-radioactivity': {
    type: 'modern',
    mode: 'radioactivity',
    wavelength: 400,
    intensity: 75,
    collectorVoltage: 0,
    metalWorkFunction: 2.3,
    nInitial: 3,
    nFinal: 2,
    halfLife: 4.0,
    initialNuclei: 144,
  },

  // Magnetism & Moving Charges
  'mag-cyclotron': {
    type: 'magnetism',
    mode: 'cyclotron',
    bField: 1.4,
    eField: 6.0,
    particleSpeed: 5.0,
    charge: 1,
    mass: 1.0,
    deeVoltage: 14,
    current1: 10,
    current2: 10,
    wireSeparation: 6,
  },
  'mag-velocity-selector': {
    type: 'magnetism',
    mode: 'velocity-selector',
    bField: 1.2,
    eField: 6.0,
    particleSpeed: 5.0,
    charge: 1,
    mass: 1.0,
    deeVoltage: 14,
    current1: 10,
    current2: 10,
    wireSeparation: 6,
  },
  'mag-parallel-wires': {
    type: 'magnetism',
    mode: 'parallel-wires',
    bField: 1.2,
    eField: 6.0,
    particleSpeed: 5.0,
    charge: 1,
    mass: 1.0,
    deeVoltage: 14,
    current1: 12,
    current2: 10,
    wireSeparation: 6,
  },

  // AC Circuits & Phasors
  'ac-lcr-phasor': {
    type: 'ac-phasor',
    mode: 'lcr-phasor',
    vPeak: 120,
    frequency: 50,
    resistance: 40,
    inductance: 200,
    capacitance: 50,
  },
  'ac-resonance-curve': {
    type: 'ac-phasor',
    mode: 'resonance-curve',
    vPeak: 120,
    frequency: 50.3,
    resistance: 25,
    inductance: 200,
    capacitance: 50,
  },

  // Solids, Heat Transfer, Doppler, WPE
  'solids-stress-strain': {
    type: 'solids-thermal',
    mode: 'stress-strain',
    appliedLoad: 2.2,
    wireArea: 12,
    youngsModulus: 200,
    tHot: 100,
    tCold: 20,
    k1: 200,
    k2: 50,
    l1: 1.0,
    l2: 1.0,
    sourceSpeed: 120,
    observerSpeed: 0,
    waveSpeed: 340,
    sourceFreq: 500,
    totalEnergy: 8.5,
    wellDepth: 10,
    damping: 0,
  },
  'thermal-conduction': {
    type: 'solids-thermal',
    mode: 'conduction',
    appliedLoad: 2.2,
    wireArea: 12,
    youngsModulus: 200,
    tHot: 100,
    tCold: 20,
    k1: 240,
    k2: 60,
    l1: 1.0,
    l2: 1.0,
    sourceSpeed: 120,
    observerSpeed: 0,
    waveSpeed: 340,
    sourceFreq: 500,
    totalEnergy: 8.5,
    wellDepth: 10,
    damping: 0,
  },
  'wave-doppler': {
    type: 'solids-thermal',
    mode: 'doppler',
    appliedLoad: 2.2,
    wireArea: 12,
    youngsModulus: 200,
    tHot: 100,
    tCold: 20,
    k1: 240,
    k2: 60,
    l1: 1.0,
    l2: 1.0,
    sourceSpeed: 140,
    observerSpeed: 0,
    waveSpeed: 340,
    sourceFreq: 500,
    totalEnergy: 8.5,
    wellDepth: 10,
    damping: 0,
  },
  'wpe-potential-well': {
    type: 'solids-thermal',
    mode: 'potential-well',
    appliedLoad: 2.2,
    wireArea: 12,
    youngsModulus: 200,
    tHot: 100,
    tCold: 20,
    k1: 240,
    k2: 60,
    l1: 1.0,
    l2: 1.0,
    sourceSpeed: 140,
    observerSpeed: 0,
    waveSpeed: 340,
    sourceFreq: 500,
    totalEnergy: 8.5,
    wellDepth: 10,
    damping: 0,
  },
};

export const ALL_PRESETS: Record<string, PhysicsConfig> = {
  ...ORIGINAL_PRESETS,
  ...NEW_PRESETS,
};

function item(
  id: string,
  title: string,
  chapterId: string,
  classLevel: ClassLevel,
  description: string,
  formulas: string[],
  graphTitle: string,
  hasGraph: boolean,
  isNew = false
): SimulationItem {
  return {
    id,
    title,
    chapterId,
    classLevel,
    description,
    formulas,
    graphTitle,
    hasGraph,
    isNew,
    config: structuredClone(ALL_PRESETS[id]),
  };
}

export const CATALOG: SimulationItem[] = [
  // Vectors
  item('vector-none', '2D Components & Resolution', 'vectors', 'Class 11', 'Resolve 2D vectors into rectangular and polar components.', ['Ax = A cosθ, Ay = A sinθ', '|A| = √(Ax² + Ay²)'], '', false),
  item('vector-add', 'Vector Addition (Tip-to-Tail)', 'vectors', 'Class 11', 'Triangle & parallelogram law of vector addition.', ['R = √(A² + B² + 2AB cosθ)'], '', false),
  item('vector-subtract', 'Vector Subtraction', 'vectors', 'Class 11', 'Relative displacement and vector difference A - B.', ['|A - B| = √(A² + B² - 2AB cosθ)'], '', false),
  item('vector-dot', 'Dot Product & Projection', 'vectors', 'Class 11', 'Scalar projection of one vector onto another.', ['A · B = |A||B| cosθ'], '', false),
  item('vector-cross', '3D Cross Product', 'vectors', 'Class 11', 'Right-hand rule normal vector and parallelogram area.', ['|A × B| = |A||B| sinθ'], '', false),

  // Laws of Motion & FBD
  item('fbd-horizontal', 'Horizontal Friction FBD', 'fbd', 'Class 11', 'Static vs kinetic friction on a horizontal block.', ['f_s ≤ μ_s N', 'a = (F cosθ - f_k) / m'], 'Force & Acceleration', true),
  item('fbd-inclined', 'Inclined Plane Forces', 'fbd', 'Class 11', 'Gravity decomposition along and normal to an incline.', ['N = mg cosθ', 'a = g(sinθ - μ cosθ)'], 'Force & Acceleration', true),
  item('fbd-suspended', 'Suspended Mass Tension', 'fbd', 'Class 11', 'Vertical equilibrium and tension forces.', ['T - mg = ma'], 'Force & Acceleration', true),

  // Kinematics, Pulleys & Collisions
  item('mech-projectile-drag', 'Projectile with Air Drag', 'mechanics', 'Class 11', '2D trajectory with quadratic drag comparison.', ['R = u² sin2θ / g', 'H = u² sin²θ / 2g'], 'Trajectory & Velocity', true),
  item('mech-pulley-atwood', 'Atwood Machine', 'mechanics', 'Class 11', 'Two-mass frictionless pulley dynamics and tension.', ['a = g(m₂ - m₁)/(m₁ + m₂)', 'T = 2m₁m₂g/(m₁ + m₂)'], 'Kinematics', true),
  item('mech-pulley-inclined', 'Pulley on Inclined Plane', 'mechanics', 'Class 11', 'Coupled block on rough incline and hanging mass.', ['T - m₁g(sinθ + μcosθ) = m₁a'], 'Kinematics', true),
  item('mech-collision-1d', '1D Elastic & Inelastic Collision', 'mechanics', 'Class 11', 'Linear momentum conservation and coefficient of restitution e.', ['m₁u₁ + m₂u₂ = m₁v₁ + m₂v₂', 'e = (v₂ - v₁)/(u₁ - u₂)'], 'Momentum & Energy', true),
  item('mech-collision-2d', '2D Oblique Collision', 'mechanics', 'Class 11', '2D impact along line of centers with momentum conservation.', ['p_x = const, p_y = const'], 'Momentum & Energy', true),
  item('mech-circular-horizontal', 'Horizontal Circular Motion', 'mechanics', 'Class 11', 'Uniform circular motion centripetal acceleration.', ['a_c = v²/r = ω²r'], 'Kinematics', true),
  item('mech-circular-vertical', 'Vertical Circular Loop', 'mechanics', 'Class 11', 'Looping the loop critical speeds and string tension.', ['v_min(bottom) = √(5gR)', 'T = mv²/R + mg cosθ'], 'Energy & Tension', true),

  // Work, Power & Energy
  item('wpe-potential-well', 'Potential Energy Well & Equilibria', 'wpe', 'Class 11', 'Double-well U(x) curve, turning points, and stable/unstable equilibria.', ['F = -dU/dx', 'K(x) + U(x) = E'], 'Restoring Force F(x)', true, true),

  // Rotational Motion
  item('rot-rolling-race', 'Rolling Without Slipping Race', 'rotation', 'Class 11', 'Compare solid sphere, cylinder, hollow sphere, and ring down an incline.', ['a = g sinθ / (1 + I/mR²)', 'v_top = 2v_cm, v_contact = 0'], 'Translational vs Rotational KE', true, true),
  item('rot-torque-angular', 'Torque & Angular Momentum', 'rotation', 'Class 11', 'Conserve L = Iω by pulling masses inward or apply external torque.', ['τ = Iα = dL/dt', 'I₁ω₁ = I₂ω₂'], 'Angular Velocity ω(t)', true, true),
  item('rot-toppling', 'Toppling vs Sliding on Incline', 'rotation', 'Class 11', 'Normal force shift and critical condition μ vs b/h.', ['tanθ_topple = b/h', 'tanθ_slide = μ'], 'Toppling vs Sliding Phase Map', true, true),

  // Gravitation
  item('gravity-kepler', 'Keplerian Ellipse & Area Sweeps', 'gravity', 'Class 11', 'Elliptical orbit showing equal areas swept in equal times.', ['T² ∝ a³', 'dA/dt = L / 2m = const'], 'Orbital Speed & Energy', true),
  item('gravity-twobody', 'Two-Body Barycentric Orbit', 'gravity', 'Class 11', 'Mutual gravitation around the shared center of mass.', ['r₁/r₂ = m₂/m₁'], 'Orbital Telemetry', true),
  item('gravity-escape', 'Escape Velocity Launcher', 'gravity', 'Class 11', 'Sub-orbital, circular, elliptical, and hyperbolic escape paths.', ['v_e = √(2GM/R)', 'v_o = √(GM/R)'], 'Energy vs Radius', true),

  // Properties of Solids
  item('solids-stress-strain', 'Stress-Strain & Young’s Modulus', 'solids', 'Class 11', 'Tensile wire loading from Hookean region through yield to fracture.', ['σ = F/A = Yε', 'u = ½ σε'], 'Stress-Strain Curve', true, true),

  // Fluid Mechanics
  item('fluids-buoyancy', 'Buoyancy & Archimedes Lab', 'fluids', 'Class 11', 'Floating, sinking, and submerged fraction equilibrium.', ['F_B = ρ_fluid V_sub g'], 'Force Balance', true),
  item('fluids-pascal', 'Pascal Hydraulic Press', 'fluids', 'Class 11', 'Force multiplication and incompressible fluid displacement.', ['F₁/A₁ = F₂/A₂', 'A₁d₁ = A₂d₂'], 'Hydraulic Ratio', true),
  item('fluids-bernoulli', 'Bernoulli Pipe & Venturi Tube', 'fluids', 'Class 11', 'Continuity equation and pressure drop in a constricted pipe.', ['A₁v₁ = A₂v₂', 'P + ½ρv² + ρgh = const'], 'Pressure & Velocity Profile', true),
  item('fluids-viscosity', 'Viscous Drag & Stokes’ Law', 'fluids', 'Class 11', 'Sphere falling in viscous fluid reaching terminal velocity.', ['F_v = 6πηrv', 'v_t = 2r²(ρ - σ)g / 9η'], 'Velocity vs Time', true),

  // Thermodynamics & Heat Transfer
  item('thermo-kinetic-theory', 'Kinetic Theory of Gases (KTG)', 'thermo', 'Class 11', 'Microscopic ideal gas collisions and Maxwell-Boltzmann speeds.', ['PV = nRT', 'v_rms = √(3RT/M)'], 'Maxwell-Boltzmann / PV', true),
  item('thermo-piston-engine', 'Piston Engine & PV Cycles', 'thermo', 'Class 11', 'Isothermal, adiabatic, and Carnot heat engine cycles.', ['ΔQ = ΔU + W', 'η = 1 - T_C/T_H'], 'PV / TS Diagram', true),
  item('thermo-diffusion', 'Statistical Gas Diffusion', 'thermo', 'Class 11', 'Irreversible mixing and entropy increase across a barrier.', ['ΔS = k_B ln(Ω_f / Ω_i)'], 'Entropy vs Time', true),
  item('thermal-conduction', 'Composite Rod Heat Conduction', 'thermo', 'Class 11', 'Steady-state heat current and junction temperature across two slabs.', ['H = kAΔT / L', 'R_eq = R₁ + R₂'], 'Temperature Gradient T(x)', true, true),

  // SHM
  item('shm-horizontal', 'Horizontal Spring-Mass SHM', 'shm', 'Class 11', 'Hooke’s law oscillator with live kinematics and phase space.', ['ω = √(k/m)', 'T = 2π√(m/k)'], 'Kinematics / Phase Space', true),
  item('shm-vertical', 'Vertical Spring-Mass SHM', 'shm', 'Class 11', 'Gravity-shifted equilibrium with unchanged angular frequency.', ['x_eq = mg/k', 'T = 2π√(m/k)'], 'Kinematics / Energy', true),
  item('shm-pendulum', 'Simple Pendulum', 'shm', 'Class 11', 'Angular oscillation with small and large amplitude behavior.', ['T = 2π√(L/g)'], 'Phase Space & Energy', true),
  item('shm-damped', 'Damped Driven Resonance', 'shm', 'Class 11', 'Underdamped decay and steady-state forced resonance.', ['ẍ + 2γẋ + ω₀²x = (F₀/m)cos(ωt)'], 'Phase Space Spiral', true),

  // Waves & Doppler
  item('wave-transverse', 'Transverse Wave Propagation', 'waves', 'Class 11', 'Traveling sinusoidal wave with particle oscillation markers.', ['y = A sin(kx - ωt)', 'v = fλ'], 'Wave Telemetry', false),
  item('wave-longitudinal', 'Longitudinal Compression Waves', 'waves', 'Class 11', 'Compressions and rarefactions in an acoustic medium.', ['v = √(B/ρ)'], 'Wave Telemetry', false),
  item('wave-superposition', 'Wave Pulse Superposition', 'waves', 'Class 11', 'Constructive and destructive interference of two counter-propagating pulses.', ['y = y₁ + y₂'], 'Wave Telemetry', false),
  item('wave-standing', 'Standing Wave Harmonics', 'waves', 'Class 11', 'Nodes, antinodes, and normal modes on a stretched string.', ['y = 2A sin(kx) cos(ωt)', 'f_n = nv / 2L'], 'Wave Telemetry', false),
  item('wave-doppler', 'Doppler Effect & Sonic Boom', 'waves', 'Class 11', 'Moving source wavefront compression and supersonic Mach cone.', ["f' = f (v ± v_o) / (v ∓ v_s)"], 'Observed Frequency Curve', true, true),

  // Electrostatics
  item('em-single', 'Single Point Charge & Field', 'electrostatics', 'Class 12', 'Radial electric field lines, equipotentials, and test particle gun.', ['E = kq / r²', 'V = kq / r'], '', false),
  item('em-dipole', 'Electric Dipole Sandbox', 'electrostatics', 'Class 12', 'Draggable +q / -q dipole field lines and Lorentz particle trajectories.', ['p = qd', 'E_axial = 2kp / r³'], '', false),
  item('em-quadrupole', 'Electric Quadrupole Field', 'electrostatics', 'Class 12', 'Four-charge symmetry field mapping and 3D slice planes.', ['V ∝ 1/r³'], '', false),

  // Current Electricity & Circuits
  item('circuit-rc', 'Transient RC Charging Circuit', 'circuits', 'Class 12', 'MNA circuit solver showing exponential capacitor charging.', ['q(t) = CV(1 - e^(-t/RC))', 'τ = RC'], 'Circuit Oscilloscope', true),
  item('circuit-rlc', 'Transient RLC Series Circuit', 'circuits', 'Class 12', 'Damped electromagnetic oscillation in a series RLC loop.', ['ω₀ = 1/√(LC)'], 'Circuit Oscilloscope', true),
  item('circuit-switch', 'Dynamic Switch Circuit Lab', 'circuits', 'Class 12', 'Interactive switch toggling with live branch currents and voltages.', ['ΣI = 0, ΣV = 0'], 'Circuit Oscilloscope', true),

  // Moving Charges & Magnetism
  item('mag-cyclotron', 'Cyclotron Particle Accelerator', 'magnetism', 'Class 12', 'Spiraling ion accelerated across oscillating Dee gap in uniform B-field.', ['r = mv / qB', 'f_c = qB / 2πm'], 'Kinetic Energy Staircase K(t)', true, true),
  item('mag-velocity-selector', 'Crossed E×B Velocity Selector', 'magnetism', 'Class 12', 'Balanced electric and magnetic Lorentz forces filtering v = E/B.', ['qE = qvB ⇒ v = E/B'], 'Net Force F_y(v)', true, true),
  item('mag-parallel-wires', 'Force Between Parallel Wires', 'magnetism', 'Class 12', 'Biot-Savart field rings and attractive/repulsive Ampere force.', ['F/L = μ₀ I₁ I₂ / 2πd'], 'Force vs Separation (1/d)', true, true),

  // Electromagnetic Induction
  item('emi-rails', 'Motional EMF Sliding Rod', 'emi', 'Class 12', 'Conducting bar on rails in magnetic field with Lenz braking force.', ['ε = Blv', 'F_mag = B²l²v / R'], 'EMF & Current vs Time', true),
  item('emi-solenoid', 'Moving Magnet & Solenoid', 'emi', 'Class 12', 'Faraday induction and Lenz law eddy damping on an oscillating magnet.', ['ε = -N dΦ_B/dt'], 'Induced EMF vs Time', true),
  item('emi-generator', 'AC Generator Coil', 'emi', 'Class 12', 'Rotating armature coil producing sinusoidal alternating EMF.', ['ε = NBAω sin(ωt)'], 'AC Waveform', true),
  item('emi-transformer', 'Mutual Induction Transformer', 'emi', 'Class 12', 'Step-up / step-down voltage ratio and magnetic flux coupling.', ['V_s / V_p = N_s / N_p'], 'Primary vs Secondary V(t)', true),

  // Alternating Current
  item('ac-lcr-phasor', 'Series LCR Rotating Phasors', 'ac', 'Class 12', 'Live rotating phasor vectors V_R, V_L, V_C, V_net, and phase angle φ.', ['Z = √(R² + (X_L - X_C)²)', 'tan φ = (X_L - X_C)/R'], 'Resonance Curve I(f)', true, true),
  item('ac-resonance-curve', 'LCR Resonance & Q-Factor', 'ac', 'Class 12', 'Sweep driving frequency across f₀ and inspect bandwidth & sharpness.', ['f₀ = 1 / 2π√(LC)', 'Q = (1/R)√(L/C)'], 'Resonance Curve I(f)', true, true),

  // Ray Optics
  item('optics-mirror-concave', 'Spherical Mirrors (Concave / Convex)', 'optics', 'Class 12', 'Principal ray tracing for real and virtual images.', ['1/v + 1/u = 1/f', 'm = -v/u'], 'Image Distance v vs |u|', true, true),
  item('optics-lens-convex', 'Thin Lenses (Convex / Concave)', 'optics', 'Class 12', 'Thin lens ray construction, magnification, and optical power.', ['1/v - 1/u = 1/f', 'P = 1/f (m)'], 'Image Distance v vs |u|', true, true),
  item('optics-tir', 'Snell’s Law & Total Internal Reflection', 'optics', 'Class 12', 'Refraction across media and critical angle cone for TIR.', ['n₁ sin i = n₂ sin r', 'sin θ_c = n₂ / n₁'], 'Refraction Angle r(i)', true, true),
  item('optics-prism', 'Glass Prism Deviation & Dispersion', 'optics', 'Class 12', 'Minimum deviation U-curve and white-light spectral dispersion.', ['δ = i + e - A', 'n = sin((A+δ_m)/2) / sin(A/2)'], 'Deviation δ vs Incidence i', true, true),

  // Wave Optics
  item('waveopt-ydse', 'Young’s Double Slit (YDSE)', 'wave-optics', 'Class 12', 'Coherent wavefronts, fringe width β, and thin glass slab shift.', ['β = λD / d', 'Δx = (μ - 1)t'], 'Screen Intensity I(y)', true, true),
  item('waveopt-diffraction', 'Single-Slit Fraunhofer Diffraction', 'wave-optics', 'Class 12', 'Central maximum width and secondary sinc² diffraction fringes.', ['a sinθ = nλ', 'W_central = 2λD / a'], 'Diffraction Intensity I(θ)', true, true),
  item('waveopt-polarization', 'Polarization & Malus’s Law', 'wave-optics', 'Class 12', 'Linear polarizer, rotatable analyzer, and optional intermediate sheet.', ['I = I₁ cos²θ'], 'Malus Intensity I(θ)', true, true),

  // Modern Physics
  item('modern-photoelectric', 'Photoelectric Effect Lab', 'modern', 'Class 12', 'Photon energy, work function threshold, and stopping potential tube.', ['K_max = hc/λ - φ₀ = eV_s'], 'Einstein K_max vs hν', true, true),
  item('modern-bohr', 'Bohr Atom & Hydrogen Spectra', 'modern', 'Class 12', 'Quantized orbits, photon transitions, and Lyman/Balmer/Paschen series.', ['E_n = -13.6/n² eV', '1/λ = R(1/n_f² - 1/n_i²)'], 'Balmer Visible Spectrum', true, true),
  item('modern-radioactivity', 'Radioactive Decay & Half-Life', 'modern', 'Class 12', 'Stochastic nuclear decay grid compared against exponential law.', ['N(t) = N₀ e^(-λt)', 'T₁/₂ = ln 2 / λ'], 'Decay Curve N(t)', true, true),

  // Semiconductors
  item('semi-diode', 'PN Junction Diode Lab', 'semiconductors', 'Class 12', 'Depletion region width under forward/reverse bias and I-V curve.', ['I = I₀(e^(V/ηV_T) - 1)'], 'Diode I-V Characteristic', true),
  item('semi-half-wave', 'Half-Wave Rectifier', 'semiconductors', 'Class 12', 'Single-diode AC to pulsating DC conversion with RC filter.', ['V_dc = V_m / π'], 'Rectified Output Waveform', true),
  item('semi-full-wave', 'Full-Wave Bridge Rectifier', 'semiconductors', 'Class 12', 'Four-diode bridge rectification with ripple smoothing.', ['V_dc = 2V_m / π'], 'Rectified Output Waveform', true),
  item('semi-zener', 'Zener Voltage Regulator', 'semiconductors', 'Class 12', 'Reverse breakdown voltage regulation across variable loads.', ['V_out ≈ V_Z (breakdown)'], 'Zener I-V Regulation', true),
  item('semi-led', 'Light-Emitting Diode (LED)', 'semiconductors', 'Class 12', 'Bandgap radiative recombination and spectral color threshold.', ['E_g ≈ hc / λ'], 'LED I-V Curve', true),
  item('semi-solar', 'Photovoltaic Solar Cell', 'semiconductors', 'Class 12', 'Fourth-quadrant solar I-V curve under varying irradiance.', ['P_max = V_mp I_mp'], 'Solar Cell I-V Curve', true),
  item('semi-bjt', 'Bipolar Junction Transistor (BJT)', 'semiconductors', 'Class 12', 'Common-emitter input/output characteristics and current gain β.', ['I_C = β I_B', 'I_E = I_B + I_C'], 'BJT Characteristics', true),

  // Logic Sandbox
  item('semi-logic-gates', 'Basic Logic Gates Demo', 'logic', 'Class 12', 'Interactive AND, OR, NOT, NAND, NOR, XOR gate sandbox.', ['Y = A·B, A+B, Ā'], 'Logic Timing Diagram', true),
  item('semi-logic-adder', 'Half-Adder Circuit', 'logic', 'Class 12', 'Combinational binary addition using XOR (Sum) and AND (Carry).', ['S = A ⊕ B, C = A·B'], 'Logic Timing Diagram', true),
  item('semi-logic-latch', 'SR-Latch (Sequential)', 'logic', 'Class 12', 'Cross-coupled NOR/NAND bistable memory element.', ['Q_next = S + R̄Q'], 'Logic Timing Diagram', true),
  item('semi-logic-majority', '3-Input Majority Voter', 'logic', 'Class 12', 'Combinational threshold circuit outputting HIGH when ≥2 inputs are HIGH.', ['Y = AB + BC + CA'], 'Logic Timing Diagram', true),
];
