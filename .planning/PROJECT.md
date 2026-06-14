# Physics Diagrams & Simulators

## What This Is
An interactive, high-fidelity, textbook-quality physics diagram and simulation playground for the web. It is designed for Class 11th/12th students, JEE/NEET aspirants, and educators to visualize classical mechanics, waves, thermodynamics, and electromagnetism topics.

## Core Value
To deliver mathematically, physically, and geometrically accurate visual simulations of physics concepts with premium aesthetic styling and real-time synchronized telemetry graphs.

## Requirements

### Validated
- ✓ FBD simulations (horizontal, inclined, suspended block geometries) — v1.0
- ✓ 2D/3D Vector math visualizer (addition, nose-to-tail, dot projection, isometric cross product) — v1.0
- ✓ Simple Harmonic Motion solver (horizontal/vertical springs, simple pendulums with damping/driving forces) — v2.0
- ✓ Wave dynamics (transverse, longitudinal, superposition pulses, standing waves) — v3.0
- ✓ Classical mechanics (projectile drag, Atwood/inclined pulleys, 1D/2D collisions, circular motion) — v4.0
- ✓ Fluid mechanics (buoyancy lab, Pascal press, Bernoulli pipe flow, viscous drag Stokes' law) — v4.0
- ✓ Gravity & Orbits (Keplerian sectors, barycentric two-body orbits, escape velocity launcher) — v4.0
- ✓ Thermodynamics & Kinetic Theory (2D bi-disperse gas, piston engine isothermal/isobaric/isochoric/adiabatic processes, Carnot cycle, gas diffusion entropy) — v4.0
- ✓ Real-time synchronized graphs (kinematics, energy conservation, phase-space orbits, PV diagrams, TS diagrams, Rayleigh speed histograms) — v4.0
- ✓ Electrostatics sandbox supporting draggable point charges, dynamic Coulomb electric field vectors/lines, and equipotential curves — v5.0
- ✓ Lorentz deflection tracer displaying trajectories of charged particles in uniform magnetic fields under Lorentz force kinematics — v5.0
- ✓ Circuits solver engine calculating DC/AC currents and voltages in RLC networks with interactive switches — v5.0
- ✓ Oscilloscope waveform plotter rendering voltage and current probe telemetry in real-time — v5.0
- ✓ EM3D-01: 3D perspective viewport projection, wireframe cage axis box, and click-and-drag camera orbit rotation (pitch, yaw, zoom) — v6.0
- ✓ EM3D-02: Draggable/placeable 3D charges $(X, Y, Z)$ using sidebar sliders, rendered as shaded spheres — v6.0
- ✓ EM3D-03: 3D RK2 path integration field lines tracing with depth opacity/thickness cues — v6.0
- ✓ EM3D-04: Equipotential plane-slice 2D contour rendering (XY, YZ, XZ slices) using Marching Squares — v6.0
- ✓ EM3D-05: 3D particle launcher turret placement, speed, and angles controls — v6.0
- ✓ EM3D-06: 3D particle path RK4 solver tracing helical spirals around dynamic 3D B-field indicators — v6.0
- ✓ EMI-01 (Motional EMF Rails): Interactive sliding conductor bar of length $L$ moving at velocity $v$ on conductive rails within uniform magnetic field $B$, calculating braking force and power dissipation. — v7.0
- ✓ EMI-02 (Moving Magnet & Coil): Magnet approached/oscillated through solenoid, computing flux change and current direction. — v7.0
- ✓ EMI-03 (AC Generator Simulation): Rotating rectangular loop of area $A$ in uniform magnetic field $B$ rotating at $\omega$, producing sinusoidal EMF. — v7.0
- ✓ EMI-04 (Phasor Telemetry Plotter): Synchronized phasor diagram rotating vector and sine wave plotter. — v7.0
- ✓ EMI-05 (Transformer Core Model): Primary ($N_p$) and secondary ($N_s$) coils on iron core calculating AC steps. — v7.0
- ✓ SE-01 (PN Junction Diode): Forward & Reverse bias I-V characteristics. — v8.0
- ✓ SE-02 (AC Rectifiers): Half-wave & Full-wave rectifier circuit animations with live waveforms. — v8.0
- ✓ SE-03 (Zener Regulator): Voltage regulation simulation under varying loads. — v8.0
- ✓ SE-04 (Optoelectronics): LED (photon recombination) and Solar Cell (electron-hole generation). — v8.0
- ✓ SE-05 (Junction Transistor): BJT Common Emitter input/output characteristics. — v8.0
- ✓ SE-06 (Logic Gates Sandbox): Interactive OR, AND, NOT, NAND, NOR, XOR gates with live truth tables and timing diagrams. — v8.0

## Out of Scope
- AI explanations, tutors, or interactive chatbots inside the web UI — to keep client load minimal.
- PNG/SVG export or video exporting features — focus is purely interactive visualization.
- Server-side database, user logins, and cloud-saved custom layouts — offline-first static page.

## Context
The project is built as a highly responsive single-page web app. It provides student/educator interactive controls via sidebars, dynamic code editor config overrides, and dual canvases. All planned milestones (v1.0 through v8.0) are fully complete.

## Constraints
- **Tech Stack**: Vanilla TypeScript + Vite + Vanilla CSS. No frontend UI frameworks (React, Vue, Svelte) and no TailwindCSS to maintain complete dependency-free control.
- **Performance**: High-fidelity integrations and field calculations must execute efficiently within a single-threaded animation frame loop at 60fps.
- **Aesthetics**: Textbook-quality visual assets using HSL customized dark themes, Outfit/JetBrains typography, and smooth micro-animations.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| No external UI libraries | Direct Canvas2D and vanilla DOM manipulation is lightweight and keeps bundle size extremely small | ✓ Good |
| In-memory telemetry histories | Sized arrays with a 500-point ceiling prevent memory leaks while keeping graph plotting smooth | ✓ Good |
| Standardized degrees to radians | Uniformly handling angle parameters in degrees in the config and converting internally via `Math.PI / 180` simplifies JSON configuration | ✓ Good |
| Unit-delay logic solver | Iterating node evaluation once per tick naturally handles feedback loops and prevents recursive stack overflows | ✓ Good |
| Orchestration guard | Checking readyState === 'loading' before attaching DOMContentLoaded listener prevents duplicate init execution in deferred module scripts | ✓ Good |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-06-14 after v8.0 milestone completion*

