# JEE Physics Lab (`mechanics-diagram-module` v2)

Interactive Class 11 & Class 12 JEE Physics simulation and diagram workbench built with **React 18, TypeScript, Vite, Tailwind CSS, and Lucide Icons**.

## What’s Included
- **21 JEE Physics Chapters · 76 Interactive Simulations**
  - **Class 11**: Vectors & Scalars, Laws of Motion & FBD, Kinematics/Pulleys/Collisions, Work/Power/Energy (Potential Energy Well), Rotational Motion (Rolling Race, Torque & Angular Momentum Conservation, Toppling vs Sliding), Gravitation & Orbits, Properties of Solids (Stress-Strain & Young’s Modulus), Fluid Mechanics, Thermodynamics & Heat Transfer (KTG, Piston Engine, Diffusion, Composite Rod Conduction), SHM, Waves & Doppler Effect.
  - **Class 12**: Electrostatics & Fields, Current Electricity & MNA Circuit Solver, Moving Charges & Magnetism (Cyclotron, Crossed E×B Velocity Selector, Parallel Current-Carrying Wires), Electromagnetic Induction, Alternating Current (Series LCR Rotating Phasors & Resonance Curve), Ray Optics (Spherical Mirrors, Thin Lenses, Snell’s Law/TIR, Glass Prism & Dispersion), Wave Optics (YDSE, Fraunhofer Diffraction, Malus’s Law Polarization), Modern Physics (Photoelectric Effect, Bohr Atom & Hydrogen Spectra, Radioactive Decay), Semiconductors & Rectifiers, and Interactive Digital Logic Sandbox.
- **Redesigned Workbench UI**
  - Searchable, Class 11 / Class 12 filterable chapter sidebar (`/` shortcut)
  - Dedicated right-hand parameter inspector with live JEE formula reference and collapsible JSON configuration editor
  - Quiet graphite dark & light laboratory themes with `tabular-nums` live telemetry bar (`Space` to play/pause, `R` to reset)

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```

To build a standalone single-file HTML bundle:

```bash
npm run build:singlefile
```
