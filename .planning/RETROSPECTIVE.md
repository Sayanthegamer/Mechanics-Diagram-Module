# Project Retrospective

*A living document updated after each milestone. Lessons feed forward into future planning.*

## Milestone: v8.0 — Semiconductor Electronics & Logic Gates

**Shipped:** 2026-06-14
**Phases:** 4 | **Plans:** 3 | **Sessions:** 3

### What Was Built
- PN Junction Diode bias characteristics simulation and Half-wave/Full-wave rectifier circuit simulators.
- Zener diode voltage regulation simulator, LED color knee shift photon laboratory, and Solar Cell electron-hole generator.
- BJT common emitter configuration transistor simulation with active charge carrier transport visualization and Input/Output characteristics plots.
- Interactive logic gates sandbox with custom gate placement, drag-and-drop wiring, topological truth tables, and timing diagrams.

### What Worked
- Decoupling logic gate evaluation using a tick-based unit-delay solver to gracefully support feedback loops and prevent stack overflows.
- Reusing standard GraphModule plotting interfaces for diode bias curves, BJT characteristic curves, and logic timing diagrams.

### What Was Inefficient
- Consolidation of font weights to adhere to the strict typography limits required some minor UI spec restructuring during checks.

### Patterns Established
- Unit-delay logic solver pattern for topological network execution.
- Multi-component interactive sandbox layouts utilizing localized state and coordinate translation bounds.

### Key Lessons
1. Always sanitize user-facing telemetry and UI inputs before printing to diagrams.
2. High-performance logic sandboxes perform exceptionally well with tick-based evaluation loops rather than pure recursive solvers.

### Cost Observations
- Model mix: 100% Gemini 3.5 Flash
- Sessions: 3
- Notable: Production build passes perfectly on zero-dependency Vite toolchains.

---

## Milestone: v6.0 — 3D Fields & Projections

**Shipped:** 2026-06-12
**Phases:** 2 | **Plans:** 4 | **Sessions:** 3

### What Was Built
- 3D perspective projection viewport with camera orbit rotation and zoom controls.
- Glossy 3D charge spheres with depth sorting and coordinate sliders.
- Fibonacci RK2 3D electric field lines with depth opacity/thickness fading.
- XY/YZ/XZ 2D potential slices contour Marching Squares.
- 3D Aiming and speed controls for the particle gun turret.
- 3D particle trajectory RK4 solver tracing helical spirals.

### What Worked
- Reusing the custom 3D coordinate project/unproject system for both charge spheres, field lines, potential plane slices, and particle trajectories.
- Overriding the `isPlaying = false` triggers to allow real-time parameter changes without halting execution.

### What Was Inefficient
- Initial 2D calculations caused particle trajectories to stay flat in $Z=0$; initializing launch Pitch and gun Z coordinates to non-zero values immediately resolved it.

### Patterns Established
- Depth-fading stroke styling based on camera-rotated Z coordinates.
- Decoupling `setConfig` state resets based on object references to avoid losing active trails on viewport rotation.

### Key Lessons
1. In vanilla 2D canvas 3D engines, always perform depth sorting (descending order) of ALL faces and components to get proper occlusion.
2. Changing parameters dynamically during live runs (without resetting state) makes physics simulations feel much more responsive and interactive.

### Cost Observations
- Model mix: 100% Gemini 3.5 Flash
- Sessions: 3
- Notable: The lightweight build system compiles zero-dependency vanilla TS in under a second.

---

## Cross-Milestone Trends

### Process Evolution

| Milestone | Sessions | Phases | Key Change |
|-----------|----------|--------|------------|
| v8.0 | 3 | 4 | Integrated Semiconductor physics modeling and dynamic logic gates topological sandbox |
| v6.0 | 3 | 2 | Implemented 3D viewport canvas transformations and Marching Squares plane slicing |

### Cumulative Quality

| Milestone | Tests | Coverage | Zero-Dep Additions |
|-----------|-------|----------|-------------------|
| v8.0 | 5 (UAT) | N/A | 0 |
| v6.0 | manual | N/A | 0 |

### Top Lessons (Verified Across Milestones)

1. Avoid UI library locks; vanilla canvas rendering yields maximum performance at 60fps.
2. Decouple config updates from full state resets so dragging elements does not reset simulated histories.
