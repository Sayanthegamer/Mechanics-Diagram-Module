# Roadmap: Physics Diagrams & Simulators

## Milestones

- ✅ **v1.0 Vectors & FBDs** — Phases 1-2 (Shipped 2026-05-15)
- ✅ **v2.0 SHM & Oscillations** — Phase 3 (Shipped 2026-05-25)
- ✅ **v3.0 Wave Dynamics** — Phase 4 (Shipped 2026-06-01)
- ✅ **v4.0 Fluids, Gravity & Thermodynamics** — Phase 5 (Shipped 2026-06-08)
- ✅ **v5.0 Electromagnetism & Circuits** — Phases 6-10 (Shipped 2026-06-11)
- ✅ **v6.0 3D Fields & Projections** — Phases 11-12 (Shipped 2026-06-12)
- ✅ **v7.0 Electromagnetic Induction & Advanced AC** — Phases 13-14 (Shipped 2026-06-12)
- 🚀 **v8.0 Semiconductor Electronics & Logic Gates** — Phases 15-18 (Active)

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

<details>
<summary>✅ v7.0 Electromagnetic Induction & Advanced AC - SHIPPED 2026-06-12</summary>

See: [.planning/milestones/v7.0-ROADMAP.md](file:///.planning/milestones/v7.0-ROADMAP.md)

### Phase 13: Faraday's & Lenz's Law Lab (Motional & Induced EMF)

- Shipped. Sliding rails motional EMF laboratory and moving magnet-solenoid system.

### Phase 14: AC Generator & Mutual Induction (Transformers)

- Shipped. 3D AC generator rotating coil, phasor telemetry plotter, and transformer iron core.

</details>

---

## 🚀 v8.0 Semiconductor Electronics & Logic Gates (Active)

**Milestone Goal:** Build interactive simulations demonstrating semiconductor physics, p-n junction characteristics, BJT transistor models, and interactive logic gates sandboxes.

### Phase 15: PN Junction Diode & AC Rectifiers

*   **Goal:** Implement the PN Junction Diode bias characteristics and the Half-wave/Full-wave rectifier circuit simulators.
*   **Depends on:** Phase 14
*   **Requirements:** SE-01, SE-02
*   **Plans:** 1/1 plans executed
    - [x] 15-01-PLAN.md — Define types, SemiDiagram simulation, GraphModule extensions, and main integration.
*   **Success Criteria:**
    1. Diode bias simulation renders dynamic charge carrier movement, depletion region scaling, and plots standard forward/reverse bias I-V curves.
    2. Rectifiers animate alternating current routing matching input frequency and plot input AC vs. output rectified DC waveforms.

### Phase 16: Zener Regulator & Optoelectronic Junctions

*   **Goal:** Implement Zener diode voltage regulation and LED/Solar Cell optoelectronics.
*   **Depends on:** Phase 15
*   **Requirements:** SE-03, SE-04
*   **Plans:** 1/1 plans executed
    - [x] 16-01-PLAN.md — Extend types, SemiDiagram simulation, GraphModule extensions, and main integration.
*   **Success Criteria:**
    1. Zener regulator shows voltage regulation stability under load sweep tests.
    2. LED visualizes colored photon emission under forward bias, and Solar Cell shows carrier generation and division from incoming light rays.

### Phase 17: Bipolar Junction Transistor (BJT) Characteristics

*   **Goal:** Build the junction transistor simulator in Common Emitter configuration.
*   **Depends on:** Phase 16
*   **Requirements:** SE-05
*   **Success Criteria:**
    1. Transistor schematic visualizes base, emitter, and collector carrier currents ($I_B, I_E, I_C$).
    2. Telemetry plotter draws BJT Input characteristics ($I_B$ vs $V_{BE}$) and Output characteristics ($I_C$ vs $V_{CE}$).

### Phase 18: Interactive Logic Gates Sandbox

*   **Goal:** Construct the logic gate sandbox supporting standard gate components, interactive truth tables, and timing diagrams.
*   **Depends on:** Phase 17
*   **Requirements:** SE-06
*   **Success Criteria:**
    1. Sandbox allows dragging/wiring gates (AND, OR, NOT, NAND, NOR, XOR) with clickable toggles and bulb outputs.
    2. Displays synchronized real-time truth tables and high/low logic level timing diagrams.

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
| 14. AC Gen & Transformers | v7.0 | 1/1 | Complete | 2026-06-12 |
| 15. Diode & Rectifiers | v8.0 | 1/1 | Complete | 2026-06-12 |
| 16. Zener & Opto Devices | v8.0 | 1/1 | Complete | 2026-06-13 |
| 17. BJT Transistors | v8.0 | 0/1 | Pending | — |
| 18. Logic Gates Sandbox | v8.0 | 1/1 | Complete    | 2026-06-14 |

---
*Roadmap updated: 2026-06-13 after Phase 16 completion*
