# Phase 12: 3D Lorentz Deflection Gun & Potential Plane Slices - Context

**Gathered:** 2026-06-12
**Status:** Ready for planning

<domain>
## Phase Boundary

Implement a 3D particle gun solver moving particles under 3D Lorentz kinematics (\(\vec{F} = q(\vec{E} + \vec{v} \times \vec{B})\)) inside a 3D coordinate space cage. Implement plane-sliced equipotential contours using Marching Squares (toggled on XY, YZ, or XZ planes with a slider moving along the constant-value axis).
</domain>

<decisions>
## Implementation Decisions

### 3D Particle Gun & Firing Controls
- **D12-01:** Add a `gunZ` (Launch Z Position) slider to the control sidebar with a range of `[-5, 5]` and default value `0.0`.
- **D12-02:** Replace the single 2D `gunAngle` slider with two sliders for full 3D aiming:
  - **Launch Yaw (°):** Range `[0, 360]` degrees around the Z axis.
  - **Launch Pitch (°):** Range `[-90, 90]` degrees elevation relative to the XY plane.
- **D12-03:** Solve particle trajectories in 3D using RK4 numerical integration based on the 3D Lorentz force equation:
  \[\vec{F} = q(\vec{E} + \vec{v} \times \vec{B})\]
  With uniform magnetic field \(\vec{B}\) directed along the Z-axis, the velocity cross-product is \(\vec{v} \times \vec{B} = (v_y B)\hat{i} - (v_x B)\hat{j}\).

### Equipotential Slices Controls
- **D12-04:** Add a dropdown selector in the sidebar to choose the slice plane orientation: `XY Plane`, `YZ Plane`, or `XZ Plane`.
- **D12-05:** Add a dynamic offset slider that shifts the slice along the constant-value axis corresponding to the selected plane:
  - **XY Plane:** Controls Z offset in range `[-5, 5]`.
  - **YZ Plane:** Controls X offset in range `[-8, 8]`.
  - **XZ Plane:** Controls Y offset in range `[-6, 6]`.
- **D12-06:** Render the slice plane using Marching Squares to draw 2D contour lines projected onto the chosen 3D plane in perspective.

### 3D Magnetic Field (B-Field) Visuals
- **D12-07:** In **Field Lines** mode, render parallel 3D lines with arrow heads running through the grid cage volume along the Z axis.
- **D12-08:** In **Symbols (Grid)** mode, render cross (into face) and dot (out of face) symbols projected onto the front and back bounding faces of the 3D cage.

### the agent's Discretion
- The visual presentation style of the 3D gun turret model (e.g., cylinder barrel, base).
- Specific colors and opacities used for the slice grid lines, B-field vectors, and trajectory trails.
</decisions>

<specifics>
## Specific Ideas
- Trajectory trails must support depth-faded line widths and opacities (similar to E-field lines in Phase 11) to give clear depth cues during orbital rotation.
</specifics>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Electromagnetism Core & Projection
- `src/lib/diagrams/EmDiagram.ts` — Contains the 3D camera projection matrix, charge coordinates, and physics steps.
- `src/main.ts` — View controls binding and control sidebar configuration.
- `src/lib/types.ts` — Configurations (`EmConfig`, `EmCharge`, `EmParticle`) definitions.
</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `project()` in [EmDiagram.ts](file:///c:/Users/Anon/Desktop/Physics-Diagrams/src/lib/diagrams/EmDiagram.ts#L34-L65): Projects (x,y,z) coordinates to 2D canvas space.
- `getPotentialAt3D()` in [EmDiagram.ts](file:///c:/Users/Anon/Desktop/Physics-Diagrams/src/lib/diagrams/EmDiagram.ts#L221-L231): Computes potential at any 3D coordinate.
- `drawEquipotentials()` in [EmDiagram.ts](file:///c:/Users/Anon/Desktop/Physics-Diagrams/src/lib/diagrams/EmDiagram.ts#L266-L370): Implements Marching Squares algorithm (currently hardcoded to Z=0).

### Established Patterns
- `addSlider()` in [main.ts](file:///c:/Users/Anon/Desktop/Physics-Diagrams/src/main.ts#L2014): Utility to dynamically generate sidebar sliders and bind event callbacks.

### Integration Points
- `fireParticle()` in [EmDiagram.ts](file:///c:/Users/Anon/Desktop/Physics-Diagrams/src/lib/diagrams/EmDiagram.ts#L572-L593) and `step()` in [EmDiagram.ts](file:///c:/Users/Anon/Desktop/Physics-Diagrams/src/lib/diagrams/EmDiagram.ts#L134-L216) will need to handle 3D velocity vectors and update particle trajectories.
- `draw()` in `EmDiagram.ts` will need to render the selected equipotential plane slice and project B-field vectors.
</code_context>

<deferred>
## Deferred Ideas
None — discussion stayed within phase scope.
</deferred>

---

*Phase: 12-3d-lorentz-deflection-gun-potential-plane-slices*
*Context gathered: 2026-06-12*
