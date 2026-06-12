# Roadmap: Physics Diagrams & Simulators

## Milestones

- ✅ **v1.0 Vectors & FBDs** - Phases 1-2 (Shipped 2026-05-15)
- ✅ **v2.0 SHM & Oscillations** - Phase 3 (Shipped 2026-05-25)
- ✅ **v3.0 Wave Dynamics** - Phase 4 (Shipped 2026-06-01)
- ✅ **v4.0 Fluids, Gravity & Thermodynamics** - Phase 5 (Shipped 2026-06-08)
- ✅ **v5.0 Electromagnetism & Circuits** - Phases 6-10 (Shipped 2026-06-11)
- ✅ **v6.0 3D Fields & Projections** - Phases 11-12 (Shipped 2026-06-12)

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

## ✅ v5.0 Electromagnetism & Circuits (Shipped 2026-06-11)

All Phase 6 through 10 objectives have been completed, verified, and shipped.
See [Milestone v5.0 Roadmap Archive](file:///c:/Users/Anon/Desktop/Physics-Diagrams/.planning/milestones/v5.0-ROADMAP.md) and [Milestone v5.0 Requirements Archive](file:///c:/Users/Anon/Desktop/Physics-Diagrams/.planning/milestones/v5.0-REQUIREMENTS.md) for full completion details.

## ✅ v6.0 3D Fields & Projections (Shipped 2026-06-12)

**Milestone Goal:** Translate the static and kinematics vector solvers (electrostatics and Lorentz deflections) into 3D. Render interactive perspective projections, wireframe cages, and coordinate sliders.

### Phase 11: 3D Viewport, Bounding Box Cage, & 3D Point Charges

**Goal**: Implement the 3D camera projection engine, draw the wireframe cage, and place point charges inside the 3D volume, tracing fader E-field lines with depth cues.
**Depends on**: Phase 10
**Requirements**: EM3D-01, EM3D-02, EM3D-03
**Success Criteria** (what must be TRUE):
  1. Click-and-dragging rotates the camera angle, and scroll wheel zooms the projected 3D coordinate space.
  2. Sidebar sliders place point charges at $(X, Y, Z)$ coordinates, rendering them as perspective spheres.
  3. Electric field lines trace in 3D using RK2 path integration and draw with depth-faded lines.

**Plans**: [11-01-PLAN](file:///c:/Users/Anon/Desktop/Physics-Diagrams/.planning/phases/11-three-d-viewport-bounding-box-cage-3d-point-charges/11-01-PLAN.md) (Complete), [11-02-PLAN](file:///c:/Users/Anon/Desktop/Physics-Diagrams/.planning/phases/11-three-d-viewport-bounding-box-cage-3d-point-charges/11-02-PLAN.md) (Complete)

### Phase 12: 3D Lorentz Deflection Gun & Potential Plane Slices

**Goal**: Implement a 3D particle gun solver moving particles under 3D Lorentz kinematics, and plot equipotentials as 2D XY/YZ/XZ cross-section plane slices using Marching Squares.
**Depends on**: Phase 11
**Requirements**: EM3D-04, EM3D-05, EM3D-06
**Success Criteria** (what must be TRUE):
  1. The user can toggle XY, YZ, or XZ slices showing equipotential curves in 3D.
  2. The particle gun is placed and aimed in 3D space, launching particles into 3D helical spirals.

**Plans**: [12-01-PLAN](file:///c:/Users/Anon/Desktop/Physics-Diagrams/.planning/phases/12-three-d-lorentz-deflection-gun-potential-plane-slices/12-01-PLAN.md) (Complete), [12-02-PLAN](file:///c:/Users/Anon/Desktop/Physics-Diagrams/.planning/phases/12-three-d-lorentz-deflection-gun-potential-plane-slices/12-02-PLAN.md) (Complete)

---

## Progress

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 1. Vectors | v1.0 | 2/2 | Complete | 2026-05-15 |
| 2. FBDs | v1.0 | 2/2 | Complete | 2026-05-15 |
| 3. SHM | v2.0 | 2/2 | Complete | 2026-05-25 |
| 4. Waves | v3.0 | 2/2 | Complete | 2026-06-01 |
| 5. Mechanics/Thermo | v4.0 | 5/5 | Complete | 2026-06-08 |
| 6. Electrostatics | v5.0 | 2/2 | Complete    | 2026-06-10 |
| 7. Lorentz Force | v5.0 | 2/2 | Complete   | 2026-06-10 |
| 8. Circuit Engine | v5.0 | 2/2 | Complete   | 2026-06-10 |
| 9. Schematic UI | v5.0 | 2/2 | Complete | 2026-06-11 |
| 10. Oscilloscope | v5.0 | 2/2 | Complete | 2026-06-11 |
| 11. 3D Viewport & Charges | v6.0 | 2/2 | Complete | 2026-06-12 |
| 12. 3D Lorentz & Potentials | v6.0 | 2/2 | Complete | 2026-06-12 |

---
*Roadmap defined: 2026-06-10*
*Last updated: 2026-06-12 after Phase 12 completion*
