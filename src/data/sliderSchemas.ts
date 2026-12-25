import type { PhysicsConfig } from '../lib/types';

export type ControlDef =
  | {
      kind: 'slider';
      label: string;
      path: string;
      min: number;
      max: number;
      step: number;
      unit?: string;
      digits?: number;
    }
  | {
      kind: 'toggle';
      label: string;
      path: string;
    }
  | {
      kind: 'select';
      label: string;
      path: string;
      options: { value: string; label: string }[];
    };

export function getByPath(obj: any, path: string): any {
  return path.split('.').reduce((acc, k) => (acc ? acc[k] : undefined), obj);
}

export function setByPath<T>(obj: T, path: string, value: any): T {
  const clone = structuredClone(obj) as any;
  const keys = path.split('.');
  let cur = clone;
  for (let i = 0; i < keys.length - 1; i++) {
    if (cur[keys[i]] == null) cur[keys[i]] = {};
    cur = cur[keys[i]];
  }
  cur[keys[keys.length - 1]] = value;
  return clone;
}

export function getControlsForConfig(config: PhysicsConfig): ControlDef[] {
  switch (config.type) {
    case 'fbd':
      return [
        { kind: 'slider', label: 'Block mass', path: 'blockMass', min: 1, max: 50, step: 1, unit: ' kg', digits: 0 },
        ...(config.surfaceType === 'inclined'
          ? [{ kind: 'slider' as const, label: 'Incline angle', path: 'inclineAngle', min: 5, max: 60, step: 1, unit: '°', digits: 0 }]
          : []),
        ...(config.surfaceType !== 'suspended'
          ? [{ kind: 'slider' as const, label: 'Friction μ', path: 'mu', min: 0, max: 1.0, step: 0.05, digits: 2 }]
          : []),
        { kind: 'slider', label: 'Applied force', path: 'appliedForce.magnitude', min: 0, max: 200, step: 2, unit: ' N', digits: 0 },
        ...(config.surfaceType !== 'suspended'
          ? [{ kind: 'slider' as const, label: 'Force angle', path: 'appliedForce.angle', min: -60, max: 60, step: 5, unit: '°', digits: 0 }]
          : []),
        { kind: 'toggle', label: 'Show force components', path: 'showComponents' },
        { kind: 'toggle', label: 'Show grid', path: 'showGrid' },
      ];

    case 'vector': {
      const base: ControlDef[] = [
        {
          kind: 'select',
          label: 'Operation',
          path: 'operation',
          options: [
            { value: 'none', label: 'Components only' },
            { value: 'add', label: 'Addition (A + B)' },
            { value: 'subtract', label: 'Subtraction (A - B)' },
            { value: 'dot', label: 'Dot product (A · B)' },
            { value: 'cross', label: '3D Cross product' },
          ],
        },
        {
          kind: 'select',
          label: 'Coordinates',
          path: 'coordinateMode',
          options: [
            { value: 'cartesian', label: 'Cartesian (x, y)' },
            { value: 'polar', label: 'Polar (r, θ)' },
          ],
        },
        { kind: 'toggle', label: 'Show components', path: 'showComponents' },
        { kind: 'toggle', label: 'Show grid', path: 'showGrid' },
      ];
      if (config.vectors?.[0]) {
        base.push(
          { kind: 'slider', label: 'Vector A · x', path: 'vectors.0.x', min: -6, max: 6, step: 0.2, digits: 1 },
          { kind: 'slider', label: 'Vector A · y', path: 'vectors.0.y', min: -6, max: 6, step: 0.2, digits: 1 }
        );
      }
      if (config.vectors?.[1]) {
        base.push(
          { kind: 'slider', label: 'Vector B · x', path: 'vectors.1.x', min: -6, max: 6, step: 0.2, digits: 1 },
          { kind: 'slider', label: 'Vector B · y', path: 'vectors.1.y', min: -6, max: 6, step: 0.2, digits: 1 }
        );
      }
      return base;
    }

    case 'shm':
      return [
        { kind: 'slider', label: 'Mass m', path: 'mass', min: 0.2, max: 10, step: 0.2, unit: ' kg', digits: 1 },
        ...(config.systemType === 'simple-pendulum'
          ? [{ kind: 'slider' as const, label: 'Length L', path: 'length', min: 0.5, max: 5, step: 0.1, unit: ' m', digits: 1 }]
          : [{ kind: 'slider' as const, label: 'Spring k', path: 'springK', min: 5, max: 150, step: 5, unit: ' N/m', digits: 0 }]),
        { kind: 'slider', label: 'Damping b', path: 'damping', min: 0, max: 3, step: 0.05, digits: 2 },
        { kind: 'slider', label: 'Driving force F₀', path: 'drivingForce', min: 0, max: 30, step: 1, unit: ' N', digits: 0 },
        { kind: 'slider', label: 'Driving freq ω_d', path: 'drivingFreq', min: 0.5, max: 10, step: 0.1, unit: ' rad/s', digits: 1 },
      ];

    case 'wave':
      if (config.waveType === 'superposition') {
        return [
          { kind: 'slider', label: 'Pulse A amplitude', path: 'superposition.pulseA.amplitude', min: -2.5, max: 2.5, step: 0.1, unit: ' m', digits: 1 },
          { kind: 'slider', label: 'Pulse A speed', path: 'superposition.pulseA.speed', min: 0.5, max: 5.0, step: 0.2, unit: ' m/s', digits: 1 },
          { kind: 'slider', label: 'Pulse B amplitude', path: 'superposition.pulseB.amplitude', min: -2.5, max: 2.5, step: 0.1, unit: ' m', digits: 1 },
          { kind: 'slider', label: 'Pulse B speed', path: 'superposition.pulseB.speed', min: 0.5, max: 5.0, step: 0.2, unit: ' m/s', digits: 1 },
        ];
      }
      return [
        { kind: 'slider', label: 'Amplitude A', path: 'amplitude', min: 0.2, max: 3.0, step: 0.1, unit: ' m', digits: 1 },
        { kind: 'slider', label: 'Frequency f', path: 'frequency', min: 0.2, max: 4.0, step: 0.1, unit: ' Hz', digits: 1 },
        { kind: 'slider', label: 'Wavelength λ', path: 'wavelength', min: 1.0, max: 8.0, step: 0.2, unit: ' m', digits: 1 },
      ];

    case 'mechanics':
      if (config.mode === 'projectile') {
        return [
          { kind: 'slider', label: 'Launch speed u', path: 'projectile.velocity', min: 5, max: 50, step: 1, unit: ' m/s', digits: 0 },
          { kind: 'slider', label: 'Launch angle θ', path: 'projectile.angle', min: 5, max: 85, step: 1, unit: '°', digits: 0 },
          { kind: 'slider', label: 'Air drag coeff', path: 'projectile.dragCoeff', min: 0, max: 0.15, step: 0.005, digits: 3 },
          { kind: 'slider', label: 'Gravity g', path: 'projectile.gravity', min: 1.6, max: 20, step: 0.2, unit: ' m/s²', digits: 1 },
        ];
      }
      if (config.mode === 'pulley') {
        return [
          { kind: 'slider', label: 'Mass A', path: 'pulley.massA', min: 1, max: 25, step: 0.5, unit: ' kg', digits: 1 },
          { kind: 'slider', label: 'Mass B', path: 'pulley.massB', min: 1, max: 25, step: 0.5, unit: ' kg', digits: 1 },
          ...(config.pulley.type === 'inclined'
            ? [
                { kind: 'slider' as const, label: 'Incline angle', path: 'pulley.angle', min: 10, max: 60, step: 1, unit: '°', digits: 0 },
                { kind: 'slider' as const, label: 'Friction μ', path: 'pulley.mu', min: 0, max: 0.8, step: 0.05, digits: 2 },
              ]
            : []),
        ];
      }
      if (config.mode === 'collision') {
        return [
          { kind: 'slider', label: 'Mass A', path: 'collision.massA', min: 1, max: 20, step: 0.5, unit: ' kg', digits: 1 },
          { kind: 'slider', label: 'Mass B', path: 'collision.massB', min: 1, max: 20, step: 0.5, unit: ' kg', digits: 1 },
          { kind: 'slider', label: 'Velocity A', path: 'collision.velocityA', min: -10, max: 10, step: 0.5, unit: ' m/s', digits: 1 },
          { kind: 'slider', label: 'Velocity B', path: 'collision.velocityB', min: -10, max: 10, step: 0.5, unit: ' m/s', digits: 1 },
          { kind: 'slider', label: 'Restitution e', path: 'collision.restitution', min: 0, max: 1, step: 0.05, digits: 2 },
        ];
      }
      return [
        { kind: 'slider', label: 'Radius r', path: 'circular.radius', min: 1, max: 5, step: 0.2, unit: ' m', digits: 1 },
        { kind: 'slider', label: 'Initial speed v', path: 'circular.speed', min: 2, max: 25, step: 0.5, unit: ' m/s', digits: 1 },
        { kind: 'slider', label: 'Mass m', path: 'circular.mass', min: 0.5, max: 10, step: 0.5, unit: ' kg', digits: 1 },
      ];

    case 'fluids':
      if (config.mode === 'buoyancy') {
        return [
          { kind: 'slider', label: 'Fluid density ρ', path: 'buoyancy.fluidDensity', min: 500, max: 2000, step: 50, unit: ' kg/m³', digits: 0 },
          { kind: 'slider', label: 'Block mass', path: 'buoyancy.blockMass', min: 0.5, max: 15, step: 0.5, unit: ' kg', digits: 1 },
          { kind: 'slider', label: 'Block volume', path: 'buoyancy.blockVolume', min: 0.001, max: 0.02, step: 0.001, unit: ' m³', digits: 3 },
          { kind: 'toggle', label: 'Show force vectors', path: 'buoyancy.showVectors' },
        ];
      }
      if (config.mode === 'pascal') {
        return [
          { kind: 'slider', label: 'Input force F₁', path: 'pascal.force1', min: 10, max: 500, step: 10, unit: ' N', digits: 0 },
          { kind: 'slider', label: 'Area A₁', path: 'pascal.area1', min: 0.1, max: 2.0, step: 0.1, unit: ' m²', digits: 1 },
          { kind: 'slider', label: 'Area A₂', path: 'pascal.area2', min: 0.5, max: 8.0, step: 0.5, unit: ' m²', digits: 1 },
        ];
      }
      if (config.mode === 'bernoulli') {
        return [
          { kind: 'slider', label: 'Flow rate Q', path: 'bernoulli.flowRate', min: 0.005, max: 0.08, step: 0.005, unit: ' m³/s', digits: 3 },
          { kind: 'slider', label: 'Inlet diameter d₁', path: 'bernoulli.diameter1', min: 0.4, max: 1.6, step: 0.05, unit: ' m', digits: 2 },
          { kind: 'slider', label: 'Throat diameter d₂', path: 'bernoulli.diameter2', min: 0.2, max: 0.8, step: 0.05, unit: ' m', digits: 2 },
        ];
      }
      return [
        { kind: 'slider', label: 'Viscosity η', path: 'viscosity.viscosity', min: 0.1, max: 5.0, step: 0.1, unit: ' Pa·s', digits: 1 },
        { kind: 'slider', label: 'Sphere radius r', path: 'viscosity.sphereRadius', min: 0.02, max: 0.2, step: 0.01, unit: ' m', digits: 2 },
        { kind: 'slider', label: 'Sphere density', path: 'viscosity.sphereDensity', min: 1200, max: 8000, step: 200, unit: ' kg/m³', digits: 0 },
      ];

    case 'gravity':
      if (config.mode === 'kepler') {
        return [
          { kind: 'slider', label: 'Eccentricity e', path: 'kepler.eccentricity', min: 0, max: 0.78, step: 0.02, digits: 2 },
          { kind: 'slider', label: 'Semi-major axis a', path: 'kepler.semiMajorAxis', min: 1.5, max: 3.8, step: 0.1, digits: 1 },
          { kind: 'toggle', label: 'Show equal-area sweeps', path: 'kepler.showSectors' },
        ];
      }
      if (config.mode === 'twobody') {
        return [
          { kind: 'slider', label: 'Mass ratio m₂/m₁', path: 'twobody.massRatio', min: 0.1, max: 1.0, step: 0.05, digits: 2 },
          { kind: 'slider', label: 'Initial velocity', path: 'twobody.initialVelocity', min: 0.5, max: 3.0, step: 0.1, digits: 1 },
        ];
      }
      return [
        { kind: 'slider', label: 'Launch speed v₀', path: 'escape.launchVelocity', min: 1, max: 10, step: 0.1, unit: ' u/s', digits: 1 },
        { kind: 'slider', label: 'Launch angle', path: 'escape.launchAngle', min: 0, max: 90, step: 5, unit: '°', digits: 0 },
      ];

    case 'thermo':
      return [
        { kind: 'slider', label: 'Temperature T', path: 'temperature', min: 0.5, max: 10, step: 0.2, unit: ' u', digits: 1 },
        { kind: 'slider', label: 'Volume V', path: 'volume', min: 1.0, max: 5.0, step: 0.1, unit: ' L', digits: 1 },
        { kind: 'slider', label: 'Particles N', path: 'particleCount', min: 20, max: 160, step: 10, digits: 0 },
        ...(config.mode === 'piston-engine' ? [{ kind: 'toggle' as const, label: 'Auto Carnot cycle', path: 'autoCycle' }] : []),
      ];

    case 'em':
      return [
        { kind: 'slider', label: 'Magnetic field B', path: 'bField', min: -3, max: 3, step: 0.2, unit: ' T', digits: 1 },
        {
          kind: 'select',
          label: 'B-field display',
          path: 'bFieldMode',
          options: [
            { value: 'symbols', label: 'Crosses / Dots' },
            { value: 'lines', label: '3D Field Lines' },
          ],
        },
        {
          kind: 'select',
          label: '3D slice plane',
          path: 'slicePlane',
          options: [
            { value: 'xy', label: 'XY Plane' },
            { value: 'yz', label: 'YZ Plane' },
            { value: 'xz', label: 'XZ Plane' },
          ],
        },
        { kind: 'slider', label: 'Gun speed', path: 'gunSpeed', min: 1, max: 15, step: 0.5, unit: ' m/s', digits: 1 },
        { kind: 'slider', label: 'Gun angle', path: 'gunAngle', min: -180, max: 180, step: 5, unit: '°', digits: 0 },
        { kind: 'slider', label: 'Test charge q', path: 'particleCharge', min: -5, max: 5, step: 0.5, unit: ' μC', digits: 1 },
      ];

    case 'circuit':
      return [];

    case 'emi':
      if (config.mode === 'rails') {
        return [
          { kind: 'slider', label: 'Magnetic field B', path: 'bField', min: -3, max: 3, step: 0.2, unit: ' T', digits: 1 },
          { kind: 'slider', label: 'Applied force F', path: 'appliedForce', min: 0, max: 30, step: 1, unit: ' N', digits: 0 },
          { kind: 'slider', label: 'Resistance R', path: 'resistance', min: 0.5, max: 10, step: 0.5, unit: ' Ω', digits: 1 },
        ];
      }
      if (config.mode === 'solenoid') {
        return [
          { kind: 'slider', label: 'Coil turns N', path: 'coilTurns', min: 5, max: 100, step: 5, digits: 0 },
          { kind: 'slider', label: 'Magnet strength', path: 'magnetStrength', min: 0.5, max: 5, step: 0.2, digits: 1 },
          { kind: 'toggle', label: 'Spring oscillation mode', path: 'springMode' },
          { kind: 'toggle', label: 'Lenz eddy damping', path: 'enableEmDamping' },
        ];
      }
      if (config.mode === 'generator') {
        return [
          { kind: 'slider', label: 'Rotation speed ω', path: 'generatorSpeed', min: 0.5, max: 6, step: 0.2, unit: ' rad/s', digits: 1 },
          { kind: 'slider', label: 'Magnetic field B', path: 'bField', min: 0.2, max: 3, step: 0.1, unit: ' T', digits: 1 },
          { kind: 'slider', label: 'Coil turns N', path: 'coilTurns', min: 5, max: 100, step: 5, digits: 0 },
        ];
      }
      return [
        { kind: 'slider', label: 'Primary turns N_p', path: 'primaryTurns', min: 5, max: 100, step: 5, digits: 0 },
        { kind: 'slider', label: 'Secondary turns N_s', path: 'secondaryTurns', min: 5, max: 100, step: 5, digits: 0 },
        { kind: 'slider', label: 'Coupling k', path: 'couplingEfficiency', min: 0.1, max: 1.0, step: 0.05, digits: 2 },
      ];

    case 'semiconductor':
      if (config.mode === 'diode') {
        return [
          { kind: 'slider', label: 'Bias voltage V', path: 'biasVoltage', min: -10, max: 4, step: 0.1, unit: ' V', digits: 1 },
          { kind: 'slider', label: 'Doping level', path: 'dopingLevel', min: 1, max: 10, step: 1, digits: 0 },
        ];
      }
      if (config.mode === 'led') {
        return [
          {
            kind: 'select',
            label: 'LED emission color',
            path: 'ledColor',
            options: [
              { value: 'red', label: 'Red (1.8 V)' },
              { value: 'green', label: 'Green (2.2 V)' },
              { value: 'blue', label: 'Blue (3.2 V)' },
            ],
          },
          { kind: 'slider', label: 'Bias voltage V', path: 'biasVoltage', min: -5, max: 5, step: 0.1, unit: ' V', digits: 1 },
        ];
      }
      if (config.mode === 'half-wave' || config.mode === 'full-wave') {
        return [
          { kind: 'slider', label: 'AC frequency', path: 'acFrequency', min: 10, max: 120, step: 5, unit: ' Hz', digits: 0 },
          { kind: 'slider', label: 'Load R_L', path: 'loadResistance', min: 100, max: 5000, step: 100, unit: ' Ω', digits: 0 },
          { kind: 'slider', label: 'Filter C', path: 'filterCapacitance', min: 0, max: 500, step: 25, unit: ' μF', digits: 0 },
        ];
      }
      if (config.mode === 'zener') {
        return [
          {
            kind: 'select',
            label: 'Input source',
            path: 'zenerInputSourceType',
            options: [
              { value: 'dc', label: 'DC Supply' },
              { value: 'ac', label: 'Ripple AC Supply' },
            ],
          },
          { kind: 'slider', label: 'Input DC V_in', path: 'zenerBiasDC', min: 0, max: 15, step: 0.2, unit: ' V', digits: 1 },
          { kind: 'slider', label: 'Zener V_Z', path: 'zenerVoltage', min: 3, max: 10, step: 0.2, unit: ' V', digits: 1 },
          { kind: 'slider', label: 'Load R_L', path: 'loadResistance', min: 100, max: 2000, step: 50, unit: ' Ω', digits: 0 },
        ];
      }
      if (config.mode === 'solar') {
        return [
          { kind: 'slider', label: 'Light intensity', path: 'solarLightIntensity', min: 0, max: 100, step: 5, unit: '%', digits: 0 },
          { kind: 'slider', label: 'Wavelength λ', path: 'solarWavelength', min: 380, max: 750, step: 10, unit: ' nm', digits: 0 },
          { kind: 'slider', label: 'Load R_L', path: 'loadResistance', min: 20, max: 1000, step: 20, unit: ' Ω', digits: 0 },
        ];
      }
      return [
        {
          kind: 'select',
          label: 'Transistor type',
          path: 'bjtType',
          options: [
            { value: 'npn', label: 'NPN Transistor' },
            { value: 'pnp', label: 'PNP Transistor' },
          ],
        },
        {
          kind: 'select',
          label: 'Diagram view',
          path: 'bjtViewMode',
          options: [
            { value: 'lab', label: 'Carrier Lab View' },
            { value: 'schematic', label: 'Circuit Schematic' },
          ],
        },
        {
          kind: 'select',
          label: 'Characteristic curve',
          path: 'bjtGraphTab',
          options: [
            { value: 'output', label: 'Output (I_C vs V_CE)' },
            { value: 'input', label: 'Input (I_B vs V_BE)' },
          ],
        },
        { kind: 'slider', label: 'Base supply V_BB', path: 'bjtVBB', min: 0, max: 5, step: 0.1, unit: ' V', digits: 1 },
        { kind: 'slider', label: 'Collector V_CC', path: 'bjtVCC', min: 0, max: 15, step: 0.5, unit: ' V', digits: 1 },
        { kind: 'slider', label: 'Current gain β', path: 'bjtBeta', min: 20, max: 250, step: 10, digits: 0 },
      ];

    case 'semi-logic':
      return [
        { kind: 'slider', label: 'Clock frequency', path: 'clockFrequency', min: 0.2, max: 5.0, step: 0.2, unit: ' Hz', digits: 1 },
      ];

    // ================= NEW JEE CONTROLS =================
    case 'rotation':
      if (config.mode === 'rolling-race') {
        return [
          { kind: 'slider', label: 'Incline angle θ', path: 'inclineAngle', min: 10, max: 55, step: 1, unit: '°', digits: 0 },
          { kind: 'slider', label: 'Body radius R', path: 'radius', min: 0.3, max: 1.5, step: 0.1, unit: ' m', digits: 1 },
          { kind: 'slider', label: 'Gravity g', path: 'gravity', min: 1.6, max: 20, step: 0.2, unit: ' m/s²', digits: 1 },
          { kind: 'toggle', label: 'Show v & 2v vectors', path: 'showVelocityVectors' },
        ];
      }
      if (config.mode === 'torque-angular') {
        return [
          { kind: 'slider', label: 'Mass arm radius r', path: 'armRadius', min: 0.4, max: 2.3, step: 0.05, unit: ' m', digits: 2 },
          { kind: 'slider', label: 'External torque τ', path: 'appliedTorque', min: -12, max: 12, step: 0.5, unit: ' N·m', digits: 1 },
          { kind: 'slider', label: 'End mass m', path: 'mass', min: 0.5, max: 5.0, step: 0.5, unit: ' kg', digits: 1 },
          { kind: 'slider', label: 'Initial ω₀', path: 'initialOmega', min: 0.5, max: 10, step: 0.5, unit: ' rad/s', digits: 1 },
        ];
      }
      return [
        { kind: 'slider', label: 'Incline angle θ', path: 'inclineAngle', min: 5, max: 55, step: 1, unit: '°', digits: 0 },
        { kind: 'slider', label: 'Block width b', path: 'blockWidth', min: 0.6, max: 2.4, step: 0.1, unit: ' m', digits: 1 },
        { kind: 'slider', label: 'Block height h', path: 'blockHeight', min: 0.8, max: 3.0, step: 0.1, unit: ' m', digits: 1 },
        { kind: 'slider', label: 'Static friction μ', path: 'mu', min: 0.1, max: 1.5, step: 0.05, digits: 2 },
      ];

    case 'optics':
      if (config.mode === 'mirror' || config.mode === 'lens') {
        return [
          {
            kind: 'select',
            label: config.mode === 'mirror' ? 'Mirror type' : 'Lens type',
            path: 'elementKind',
            options: [
              { value: 'concave', label: 'Concave' },
              { value: 'convex', label: 'Convex' },
            ],
          },
          { kind: 'slider', label: 'Object distance |u|', path: 'objectDistance', min: 4, max: 48, step: 1, unit: ' cm', digits: 0 },
          { kind: 'slider', label: 'Focal length |f|', path: 'focalLength', min: 6, max: 24, step: 1, unit: ' cm', digits: 0 },
          { kind: 'slider', label: 'Object height h', path: 'objectHeight', min: 3, max: 14, step: 1, unit: ' cm', digits: 0 },
        ];
      }
      if (config.mode === 'tir') {
        return [
          { kind: 'slider', label: 'Incidence angle i', path: 'incidentAngle', min: 0, max: 85, step: 1, unit: '°', digits: 0 },
          { kind: 'slider', label: 'Lower medium n₁', path: 'n1', min: 1.0, max: 2.42, step: 0.02, digits: 2 },
          { kind: 'slider', label: 'Upper medium n₂', path: 'n2', min: 1.0, max: 2.0, step: 0.02, digits: 2 },
        ];
      }
      return [
        { kind: 'slider', label: 'Incidence angle i', path: 'incidentAngle', min: 20, max: 80, step: 1, unit: '°', digits: 0 },
        { kind: 'slider', label: 'Prism apex angle A', path: 'prismAngle', min: 35, max: 75, step: 1, unit: '°', digits: 0 },
        { kind: 'slider', label: 'Glass index n', path: 'prismN', min: 1.3, max: 1.85, step: 0.02, digits: 2 },
        { kind: 'toggle', label: 'White-light dispersion', path: 'showDispersion' },
      ];

    case 'wave-optics':
      if (config.mode === 'ydse') {
        return [
          { kind: 'slider', label: 'Wavelength λ', path: 'wavelength', min: 380, max: 700, step: 5, unit: ' nm', digits: 0 },
          { kind: 'slider', label: 'Slit spacing d', path: 'slitSeparation', min: 0.2, max: 1.2, step: 0.05, unit: ' mm', digits: 2 },
          { kind: 'slider', label: 'Screen distance D', path: 'screenDistance', min: 0.5, max: 3.0, step: 0.1, unit: ' m', digits: 1 },
          { kind: 'slider', label: 'Glass slab t', path: 'slabThickness', min: 0, max: 6, step: 0.2, unit: ' μm', digits: 1 },
          ...(config.slabThickness > 0
            ? [{ kind: 'slider' as const, label: 'Slab index n', path: 'slabRefractiveIndex', min: 1.2, max: 2.0, step: 0.05, digits: 2 }]
            : []),
        ];
      }
      if (config.mode === 'diffraction') {
        return [
          { kind: 'slider', label: 'Wavelength λ', path: 'wavelength', min: 380, max: 700, step: 5, unit: ' nm', digits: 0 },
          { kind: 'slider', label: 'Slit width a', path: 'slitWidth', min: 0.05, max: 0.4, step: 0.01, unit: ' mm', digits: 2 },
          { kind: 'slider', label: 'Screen distance D', path: 'screenDistance', min: 0.5, max: 3.0, step: 0.1, unit: ' m', digits: 1 },
        ];
      }
      return [
        { kind: 'slider', label: 'Analyzer angle θ', path: 'analyzerAngle', min: 0, max: 180, step: 2, unit: '°', digits: 0 },
        { kind: 'toggle', label: 'Insert middle polarizer', path: 'useMiddlePolarizer' },
        ...(config.useMiddlePolarizer
          ? [{ kind: 'slider' as const, label: 'Middle sheet angle', path: 'middleAngle', min: 0, max: 90, step: 2, unit: '°', digits: 0 }]
          : []),
      ];

    case 'modern':
      if (config.mode === 'photoelectric') {
        return [
          { kind: 'slider', label: 'Wavelength λ', path: 'wavelength', min: 180, max: 680, step: 5, unit: ' nm', digits: 0 },
          { kind: 'slider', label: 'Light intensity', path: 'intensity', min: 10, max: 100, step: 5, unit: '%', digits: 0 },
          { kind: 'slider', label: 'Collector voltage V', path: 'collectorVoltage', min: -5, max: 5, step: 0.1, unit: ' V', digits: 1 },
          { kind: 'slider', label: 'Work function φ₀', path: 'metalWorkFunction', min: 1.8, max: 5.0, step: 0.1, unit: ' eV', digits: 1 },
        ];
      }
      if (config.mode === 'bohr') {
        return [
          { kind: 'slider', label: 'Initial shell n_i', path: 'nInitial', min: 1, max: 6, step: 1, digits: 0 },
          { kind: 'slider', label: 'Final shell n_f', path: 'nFinal', min: 1, max: 6, step: 1, digits: 0 },
        ];
      }
      return [
        { kind: 'slider', label: 'Half-life T₁/₂', path: 'halfLife', min: 1.0, max: 12.0, step: 0.5, unit: ' s', digits: 1 },
        { kind: 'slider', label: 'Initial nuclei N₀', path: 'initialNuclei', min: 48, max: 240, step: 16, digits: 0 },
      ];

    case 'magnetism':
      if (config.mode === 'cyclotron') {
        return [
          { kind: 'slider', label: 'Magnetic field B', path: 'bField', min: 0.5, max: 3.0, step: 0.1, unit: ' T', digits: 1 },
          { kind: 'slider', label: 'Dee gap voltage', path: 'deeVoltage', min: 5, max: 30, step: 1, unit: ' kV', digits: 0 },
          { kind: 'slider', label: 'Ion mass m', path: 'mass', min: 0.5, max: 3.0, step: 0.1, unit: ' u', digits: 1 },
          { kind: 'slider', label: 'Ion charge q', path: 'charge', min: -1, max: 1, step: 2, unit: ' e', digits: 0 },
        ];
      }
      if (config.mode === 'velocity-selector') {
        return [
          { kind: 'slider', label: 'Particle speed v', path: 'particleSpeed', min: 1, max: 14, step: 0.2, unit: ' m/s', digits: 1 },
          { kind: 'slider', label: 'Electric field E', path: 'eField', min: 1, max: 14, step: 0.5, unit: ' V/m', digits: 1 },
          { kind: 'slider', label: 'Magnetic field B', path: 'bField', min: 0.4, max: 3.0, step: 0.1, unit: ' T', digits: 1 },
          { kind: 'slider', label: 'Particle charge q', path: 'charge', min: -1, max: 1, step: 2, unit: ' e', digits: 0 },
        ];
      }
      return [
        { kind: 'slider', label: 'Current I₁', path: 'current1', min: -20, max: 20, step: 1, unit: ' A', digits: 0 },
        { kind: 'slider', label: 'Current I₂', path: 'current2', min: -20, max: 20, step: 1, unit: ' A', digits: 0 },
        { kind: 'slider', label: 'Separation d', path: 'wireSeparation', min: 2, max: 15, step: 0.5, unit: ' cm', digits: 1 },
      ];

    case 'ac-phasor':
      return [
        { kind: 'slider', label: 'AC frequency f', path: 'frequency', min: 10, max: 150, step: 0.5, unit: ' Hz', digits: 1 },
        { kind: 'slider', label: 'Resistance R', path: 'resistance', min: 5, max: 150, step: 5, unit: ' Ω', digits: 0 },
        { kind: 'slider', label: 'Inductance L', path: 'inductance', min: 50, max: 500, step: 10, unit: ' mH', digits: 0 },
        { kind: 'slider', label: 'Capacitance C', path: 'capacitance', min: 10, max: 200, step: 5, unit: ' μF', digits: 0 },
        { kind: 'slider', label: 'Peak voltage V₀', path: 'vPeak', min: 20, max: 240, step: 10, unit: ' V', digits: 0 },
      ];

    case 'solids-thermal':
      if (config.mode === 'stress-strain') {
        return [
          { kind: 'slider', label: 'Tensile load F', path: 'appliedLoad', min: 0.2, max: 6.0, step: 0.1, unit: ' kN', digits: 1 },
          { kind: 'slider', label: 'Wire area A', path: 'wireArea', min: 4, max: 30, step: 1, unit: ' mm²', digits: 0 },
          { kind: 'slider', label: 'Young’s modulus Y', path: 'youngsModulus', min: 50, max: 300, step: 10, unit: ' GPa', digits: 0 },
        ];
      }
      if (config.mode === 'conduction') {
        return [
          { kind: 'slider', label: 'Hot end T_H', path: 'tHot', min: 40, max: 200, step: 5, unit: ' °C', digits: 0 },
          { kind: 'slider', label: 'Cold end T_C', path: 'tCold', min: 0, max: 60, step: 5, unit: ' °C', digits: 0 },
          { kind: 'slider', label: 'Slab 1 k₁', path: 'k1', min: 20, max: 400, step: 10, unit: ' W/mK', digits: 0 },
          { kind: 'slider', label: 'Slab 2 k₂', path: 'k2', min: 20, max: 400, step: 10, unit: ' W/mK', digits: 0 },
          { kind: 'slider', label: 'Slab 1 L₁', path: 'l1', min: 0.05, max: 0.5, step: 0.05, unit: ' m', digits: 2 },
          { kind: 'slider', label: 'Slab 2 L₂', path: 'l2', min: 0.05, max: 0.5, step: 0.05, unit: ' m', digits: 2 },
        ];
      }
      if (config.mode === 'doppler') {
        return [
          { kind: 'slider', label: 'Source speed v_s', path: 'sourceSpeed', min: 0, max: 420, step: 10, unit: ' m/s', digits: 0 },
          { kind: 'slider', label: 'Observer speed v_o', path: 'observerSpeed', min: -120, max: 120, step: 10, unit: ' m/s', digits: 0 },
          { kind: 'slider', label: 'Wave speed v', path: 'waveSpeed', min: 200, max: 500, step: 10, unit: ' m/s', digits: 0 },
          { kind: 'slider', label: 'Source freq f₀', path: 'sourceFreq', min: 200, max: 1000, step: 25, unit: ' Hz', digits: 0 },
        ];
      }
      return [
        { kind: 'slider', label: 'Total energy E', path: 'totalEnergy', min: 0.5, max: 14, step: 0.2, unit: ' J', digits: 1 },
        { kind: 'slider', label: 'Well depth D', path: 'wellDepth', min: 4, max: 16, step: 1, unit: ' J', digits: 0 },
        { kind: 'slider', label: 'Damping b', path: 'damping', min: 0, max: 1.5, step: 0.05, digits: 2 },
      ];
  }
}
