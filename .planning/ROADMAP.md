# Roadmap: Physics Diagrams & Simulators

## Milestones

- ✅ **v1.0 Vectors & FBDs** — Phases 1-2 (Shipped 2026-05-15)
- ✅ **v2.0 SHM & Oscillations** — Phase 3 (Shipped 2026-05-25)
- ✅ **v3.0 Wave Dynamics** — Phase 4 (Shipped 2026-06-01)
- ✅ **v4.0 Fluids, Gravity & Thermodynamics** — Phase 5 (Shipped 2026-06-08)
- ✅ **v5.0 Electromagnetism & Circuits** — Phases 6-10 (Shipped 2026-06-11)
- ✅ **v6.0 3D Fields & Projections** — Phases 11-12 (Shipped 2026-06-12)
- 🚀 **v7.0 Electromagnetic Induction & Advanced AC** — Phases 13-14 (Active)

## Past Milestones (Archived)

<details>
<summary>✅ v1.0 to v4.0 MVP & Physics Library Extensions - SHIPPED 2026-06-08</summary>

### Phase 1: Force Vector Systems & Cartesian Vectors
- Shipped. Implemented 2D vector coordinates and nose-to-tail addition visualizers.

### Phase 2: Incline & Suspension Free-Body Diagrams
- Shipped. Implemented block geometries, components drawing, and friction sliding systems.

### Phase 3: Simple Harmonic Motion Integrator
- Shipped. Implemented vertical/horizontal spring damping and pendulum RK4 solvers.

### Phase 4: Wave Propagation & Interference
- Shipped. Implemented transverse/longitudinal oscillators and standing wave nodes.

### Phase 5: Mechanics, Fluids, Orbits & Thermodynamics Playground
- Shipped. Implemented collision sparks, Atwood pulleys, Stokes drag, Kepler sectors, Carnot cycle transitions, gas diffusion entropy, and live plots.

</details>

<details>
<summary>✅ v5.0 Electromagnetism & Circuits - SHIPPED 2026-06-11</summary>

### Phase 6: Electrostatics Sandbox
- Shipped. Draggable charges, Coulomb field vectors/lines, equipotentials.

### Phase 7: Lorentz Force Tracer
- Shipped. Trajectories under Lorentz force.

### Phase 8: RLC Solver Engine
- Shipped. DC/AC transients.

### Phase 9: Schematic Breadboard Canvas
- Shipped. Component layouts and parameter bindings.

### Phase 10: Oscilloscope waveforms Graph
- Shipped. Telemetry probes plotting.

</details>

<details>
<summary>✅ v6.0 3D Fields & Projections - SHIPPED 2026-06-12</summary>

### Phase 11: 3D Viewport, Bounding Box Cage, & 3D Point Charges
- Shipped. 3D perspective viewport grid cage, orbital camera controls, glossy spheres, Fibonacci RK2 electric field lines with depth cues.

### Phase 12: 3D Lorentz Deflection Gun & Potential Plane Slices
- Shipped. 3D Lorentz particle trajectory RK4 solver, 3D turret aiming/repositioning controls, XY/YZ/XZ potential slices contour Marching Squares.

</details>

---

## 🚀 v7.0 Electromagnetic Induction & Advanced AC (Active)

**Milestone Goal:** Build interactive, visually rich simulators demonstrating electromagnetic induction principles (Faraday's & Lenz's laws, motional EMF, sliding conductor on rails, magnet-solenoid interaction) and Alternating Currents (AC generator dynamics with live rotating phasor diagrams, mutual induction/transformer models).

### Phase 13: Faraday's & Lenz's Law Lab (Motional & Induced EMF)

**Goal**: Implement the sliding rail motional EMF laboratory and the moving magnet-solenoid induction simulator.
**Depends on**: Phase 12
**Requirements**: EMI-01, EMI-02
**Success Criteria**:
1. Conductor bar sliding on rails under uniform B-field generates electrical voltage/current, visualizes magnetic braking force vectors, and plots input/output power telemetry.
2. A draggable magnet approaching/leaving a coil induces current direction, displays magnetic field lines, and highlights opposing pole behavior (Lenz's Law).

### Phase 14: AC Generator & Mutual Induction (Transformers)

**Goal**: Build the rotating coil AC generator with phasor telemetry plots and the primary-secondary transformer iron core simulator.
**Depends on**: Phase 13
**Requirements**: EMI-03, EMI-04, EMI-05
**Success Criteria**:
1. Rotating loop in uniform B-field produces AC sine wave plots linked with a real-time rotating phasor diagram.
2. The transformer model accurately steps AC voltage/current up or down based on turns ratio controls, with magnetic flux lines traversing the iron core.

---

## Progress

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 1. Vectors | v1.0 | 2/2 | Complete | 2026-05-15 |
| 2. FBDs | v1.0 | 2/2 | Complete | 2026-05-15 |
| 3. SHM | v2.0 | 2/2 | Complete | 2026-05-25 |
| 4. Waves | v3.0 | 2/2 | Complete | 2026-06-01 |
| 5. Mechanics/Thermo | v4.0 | 5/5 | Complete | 2026-06-08 |
| 6. Electrostatics | v5.0 | 2/2 | Complete | 2026-06-10 |
| 7. Lorentz Force | v5.0 | 2/2 | Complete | 2026-06-10 |
| 8. Circuit Engine | v5.0 | 2/2 | Complete | 2026-06-10 |
| 9. Schematic UI | v5.0 | 2/2 | Complete | 2026-06-11 |
| 10. Oscilloscope | v5.0 | 2/2 | Complete | 2026-06-11 |
| 11. 3D Viewport & Charges | v6.0 | 2/2 | Complete | 2026-06-12 |
| 12. 3D Lorentz & Potentials | v6.0 | 2/2 | Complete | 2026-06-12 |
| 13. Motional & Induced EMF | v7.0 | 1/1 | Complete | 2026-06-12 |
| 14. AC Gen & Transformers | v7.0 | 0/2 | Pending | — |

---
*Roadmap defined: 2026-06-12 after Phase 12 completion*
