# Requirements: Physics Diagrams & Simulators

**Defined:** 2026-06-11
**Core Value:** To deliver mathematically, physically, and geometrically accurate visual simulations of physics concepts with premium aesthetic styling and real-time synchronized telemetry graphs.

## v6.0 Requirements: 3D Fields & Projections

### 3D Viewport & Camera
- [x] **EM3D-01**: Implement a 3D perspective projection matrix in vanilla TS. Render a 3D wireframe bounding box grid cage with coordinate axes, and support mouse drag controls to rotate camera pitch/yaw and scroll wheel to zoom.

### 3D Electrostatics Sandbox
- [x] **EM3D-02**: Support adding/deleting positive and negative charges in 3D space $(X, Y, Z)$ using sidebar sliders, rendering them as 3D projected spheres.
- [x] **EM3D-03**: Trace electric field lines in 3D space using midpoint RK2 path integration, rendering them with perspective depth cues (thinner/fader lines for points deeper in the Z-axis).
- [x] **EM3D-04**: Calculate 3D potential fields and render equipotential contours as toggleable 2D plane slices (XY, YZ, or XZ cross-sections) using Marching Squares.

### 3D Lorentz Deflection Tracer
- [x] **EM3D-05**: Reposition the particle gun launcher in 3D space $(X, Y, Z)$, aim launch speed/direction angles, and fire particles under 3D Lorentz force numerical steps ($F = q(E + v \times B)$).
- [x] **EM3D-06**: Solve and trace particle trajectories in 3D space (spirals, helices, cycloids) using RK4 numerical integration and project trails in perspective.

## Out of Scope
- Direct mouse raycasting/grabbing of charges in 3D space (sidebar coordinates sliders are used instead to prevent depth ambiguity).
- Full 3D Marching Cubes volumetric equipotential surfaces (plane-slice Marching Squares is used to preserve 60fps rendering speed).
- WebGL or external 3D engine libraries (Three.js/Babylon.js). All 3D transformations must compile using native Canvas2D graphics.

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| EM3D-01 | Phase 11 | Complete |
| EM3D-02 | Phase 11 | Complete |
| EM3D-03 | Phase 11 | Complete |
| EM3D-04 | Phase 12 | Complete |
| EM3D-05 | Phase 12 | Complete |
| EM3D-06 | Phase 12 | Complete |

**Coverage:**
- v6.0 requirements: 6 total
- Mapped to phases: 6
- Unmapped: 0 ✓
