# Phase 12: 3D Lorentz Deflection Gun & Potential Plane Slices - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-12
**Phase:** 12-3d-lorentz-deflection-gun-potential-plane-slices
**Areas discussed:** 3D Particle Gun aiming, Equipotential Slices, 3D Magnetic Field representation

---

## 3D Particle Gun Aiming Controls

| Option | Description | Selected |
|--------|-------------|----------|
| Yaw and Pitch Sliders | Launch Yaw (0° to 360°) and Launch Pitch (-90° to 90°) sliders to allow full 3D aiming. | ✓ |
| Yaw Slider Only | Keep it simple: Yaw slider only (0° to 360°), keeping pitch flat at 0°. | |
| Vector Config Input | Provide 3D direction vectors (Vx, Vy, Vz) inputs via config editor only (no sliders). | |

**User's choice:** Launch Yaw (0° to 360°) and Launch Pitch (-90° to 90°) sliders to allow full 3D aiming.
**Notes:** Will add full 3D aiming controls to the sidebar UI alongside a `gunZ` position slider to allow positioning the gun anywhere within the bounding box cage.

---

## Equipotential Plane Slices

| Option | Description | Selected |
|--------|-------------|----------|
| Dynamic Slice Slider | Dropdown to select slice plane (XY, YZ, XZ) + dynamic slider to shift the slice coordinate along the active axis. | ✓ |
| Fixed Center Slices | Fixed center slices only (XY plane at Z=0, YZ plane at X=0, XZ plane at Y=0) toggled via checkboxes. | |
| 3-Plane Intersection | A 3D grid slice that displays all three planes intersecting simultaneously. | |

**User's choice:** Dropdown to select slice plane (XY, YZ, XZ) + dynamic slider to shift the slice coordinate along the active axis.
**Notes:** The dynamic slider's coordinate range will automatically adapt to the chosen plane's axis bounds (Z for XY, X for YZ, Y for XZ).

---

## 3D Magnetic Field Representation

| Option | Description | Selected |
|--------|-------------|----------|
| Parallel Lines & Face Symbols | Lines mode: Render parallel 3D lines with arrows going through the grid cage volume. Symbols mode: Render crosses/dots projected on the cage faces. | ✓ |
| Single Large Indicator | Render a single large 3D vector indicator in a corner of the viewport cage to show the B-field direction and magnitude. | |
| Flat Background Symbols | Keep symbols flat on the Z=0 background face of the viewport cage. | |

**User's choice:** Lines mode: Render parallel 3D lines with arrows going through the grid cage volume. Symbols mode: Render crosses/dots projected on the cage faces.
**Notes:** This maintains visual consistency with the 3D grid cage perspective projection and depth cues.

---

## the agent's Discretion
- Turret model visual detailing (barrel, base).
- Slices and B-field rendering colors and opacity parameters.

## Deferred Ideas
None — discussion stayed within phase scope.

---

*Phase: 12-3d-lorentz-deflection-gun-potential-plane-slices*
*Discussion log generated: 2026-06-12*
