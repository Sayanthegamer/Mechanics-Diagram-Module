# Phase 12: 3D Lorentz Deflection Gun & Potential Plane Slices - Research
**Researched:** 2026-06-12
**Domain:** Electromagnetism (3D Particle Kinematics & 2D Scalar Field Contour Slicing)
**Confidence:** HIGH

## Summary
This phase extends the 3D electrostatics viewport by implementing a 3D particle gun solver moving particles under 3D Lorentz kinematics and plotting equipotentials as 2D XY/YZ/XZ cross-section plane slices using Marching Squares. 

**Primary recommendation:** Use a modular 3D projection wrapper for Marching Squares contours and apply an explicit RK4 integration loop that processes the 3D velocity cross-product for the Z-axis magnetic field directly.

## User Constraints
> [!IMPORTANT]
> The following constraints are copied verbatim from [12-CONTEXT.md](file:///.planning/phases/12-3d-lorentz-deflection-gun-potential-plane-slices/12-CONTEXT.md):
> 
> ### 3D Particle Gun & Firing Controls
> - **D12-01:** Add a `gunZ` (Launch Z Position) slider to the control sidebar with a range of `[-5, 5]` and default value `0.0`.
> - **D12-02:** Replace the single 2D `gunAngle` slider with two sliders for full 3D aiming:
>   - **Launch Yaw (°):** Range `[0, 360]` degrees around the Z axis.
>   - **Launch Pitch (°):** Range `[-90, 90]` degrees elevation relative to the XY plane.
> - **D12-03:** Solve particle trajectories in 3D using RK4 numerical integration based on the 3D Lorentz force equation:
>   \[\vec{F} = q(\vec{E} + \vec{v} \times \vec{B})\]
>   With uniform magnetic field \(\vec{B}\) directed along the Z-axis, the velocity cross-product is \(\vec{v} \times \vec{B} = (v_y B)\hat{i} - (v_x B)\hat{j}\).
> 
> ### Equipotential Slices Controls
> - **D12-04:** Add a dropdown selector in the sidebar to choose the slice plane orientation: `XY Plane`, `YZ Plane`, or `XZ Plane`.
> - **D12-05:** Add a dynamic offset slider that shifts the slice along the constant-value axis corresponding to the selected plane:
>   - **XY Plane:** Controls Z offset in range `[-5, 5]`.
>   - **YZ Plane:** Controls X offset in range `[-8, 8]`.
>   - **XZ Plane:** Controls Y offset in range `[-6, 6]`.
> - **D12-06:** Render the slice plane using Marching Squares to draw 2D contour lines projected onto the chosen 3D plane in perspective.
> 
> ### 3D Magnetic Field (B-Field) Visuals
> - **D12-07:** In **Field Lines** mode, render parallel 3D lines with arrow heads running through the grid cage volume along the Z axis.
> - **D12-08:** In **Symbols (Grid)** mode, render cross (into face) and dot (out of face) symbols projected onto the front and back bounding faces of the 3D cage.
> 
> ### the agent's Discretion
> - The visual presentation style of the 3D gun turret model (e.g., cylinder barrel, base).
> - Specific colors and opacities used for the slice grid lines, B-field vectors, and trajectory trails.

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| EM3D-04 | Calculate 3D potential fields and render equipotential contours as toggleable 2D plane slices (XY, YZ, or XZ cross-sections) using Marching Squares. | Discussed in Marching Squares Projection & Plane Slicing section below. |
| EM3D-05 | Reposition the particle gun launcher in 3D space $(X, Y, Z)$, aim launch speed/direction angles, and fire particles under 3D Lorentz force numerical steps ($F = q(E + v \times B)$). | Discussed in 3D Kinematics and Launch Vector section below. |
| EM3D-06 | Solve and trace particle trajectories in 3D space (spirals, helices, cycloids) using RK4 numerical integration and project trails in perspective. | Discussed in RK4 Lorentz Solver and Trail Projection section below. |

## Architectural Responsibility Map
| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| 3D Lorentz Physics Integration | `EmDiagram.ts` (Physics update) | — | Numerical solving happens inside diagram update loops. |
| Equipotential 3D Slicing | `EmDiagram.ts` (Marching Squares) | — | Projects contour coordinate lists into the 3D projection pipeline. |
| Turret Rendering & Trajectory Visuals | `EmDiagram.ts` (Canvas drawing) | — | Direct 3D camera projection mapped to Canvas2D contexts. |
| Control Sidebar Interactivity | `main.ts` (UI controls) | `types.ts` (EmConfig schema) | Binds user inputs (sliders, drop-downs) directly to simulation state parameters. |

## Standard Stack
### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| TypeScript | ~6.0.2 | Main language stack | [VERIFIED: npm registry] Confirmed in package.json. Provides type safety. |
| Vite | ^8.0.12 | Bundler and dev server | [VERIFIED: npm registry] Confirmed in package.json. Lightweight and fast. |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Canvas2D Perspective | Three.js / WebGL | Out of scope per `REQUIREMENTS.md` to avoid external dependencies and overhead. |

## Architecture Patterns
### System Architecture Diagram
```mermaid
graph TD
    UI[main.ts Sidebar Controls] -->|Update Config| CFG[EmConfig]
    CFG -->|Read Config| DIAG[EmDiagram]
    DIAG -->|RK4 Particle Solve| PHYS[3D Lorentz Physics Engine]
    DIAG -->|Slice Orientation & Offset| MS[Marching Squares Solver]
    MS -->|3D Point Map| PROJ[Perspective Projector]
    PHYS -->|3D Trail Points| PROJ
    PROJ -->|2D Canvas Coordinates| CTX[Canvas2D Context Render]
```

### Recommended Project Structure
No new files are needed. Modification of existing core files:
- `src/lib/types.ts`: Update `EmConfig` to support `gunZ`, yaw, pitch, and slice configuration properties. Update `EmParticle` to support `z` and `vz` coordinate trails.
- `src/lib/diagrams/EmDiagram.ts`: Implement 3D RK4 integration, 3D trajectory tracking, customized 3D Marching Squares, B-Field projected visuals, and the 3D gun turret barrel vector drawing.
- `src/main.ts`: Re-wire sliders for Launch Yaw, Pitch, Gun Z, and Slice plane selectors/offset controls.

### Anti-Patterns to Avoid
- **Hardcoding Z=0 in Marching Squares:** The previous phase hardcoded `z=0`. Marching Squares cells must dynamically map to physics coords `(x, y, offsetZ)`, `(offsetX, y, z)`, or `(x, offsetY, z)` depending on the active slice orientation.
- **Flattening Particle Trails to Z=0:** Ensure the particle coordinates support full 3D trails `(x, y, z)` and apply depth-faded visual projection rather than drawing them flat.

## Don't Hand-Roll
| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| UI Slider Creation | Custom DOM injection code | `addSlider()` in `main.ts` | Reuse established utility to ensure UI consistency and layout alignment. |

## Common Pitfalls
- **Lorentz Force Cross Product Index:** The uniform B-field is strictly directed along the Z-axis:
  $$\vec{F} = q\vec{E} + q(\vec{v} \times \vec{B}) = q\vec{E} + q \begin{vmatrix} \hat{i} & \hat{j} & \hat{k} \\ v_x & v_y & v_z \\ 0 & 0 & B \end{vmatrix} = q(E_x + v_y B)\hat{i} + q(E_y - v_x B)\hat{j} + q E_z\hat{k}$$
  Note that $a_z$ is solely driven by $q E_z$ because the cross product has no component along the Z axis (since $\vec{B}$ is along Z). Do not miss the electrostatic field along Z ($E_z$).
- **Marching Squares Projection Order:** Marching Squares is calculated on a flat 2D projection surface. When plotting XY/YZ/XZ, you must translate grid indices `(col, row)` to the appropriate 3D physics axes before calling `this.project(x, y, z)`.

## Code Examples

### 3D Launch Vector Setup
```typescript
const yawRad = (config.launchYaw * Math.PI) / 180;
const pitchRad = (config.launchPitch * Math.PI) / 180;

// Aim direction components
const vx = config.gunSpeed * Math.cos(pitchRad) * Math.cos(yawRad);
const vy = config.gunSpeed * Math.cos(pitchRad) * Math.sin(yawRad);
const vz = config.gunSpeed * Math.sin(pitchRad);
```

### 3D Lorentz Solver Derivatives
```typescript
private getDerivatives3D(
  x: number, y: number, z: number,
  vx: number, vy: number, vz: number,
  q: number, m: number
): [number, number, number, number, number, number] {
  const E = this.getFieldAt3D(x, y, z);
  const B = this.config ? this.config.bField : 0;
  
  // ax = q/m * (Ex + vy * B)
  // ay = q/m * (Ey - vx * B)
  // az = q/m * Ez
  const ax = (q / m) * (E.ex + vy * B);
  const ay = (q / m) * (E.ey - vx * B);
  const az = (q / m) * E.ez;
  
  return [vx, vy, vz, ax, ay, az];
}
```

## Sources
- `src/lib/diagrams/EmDiagram.ts` [VERIFIED: local filesystem]
- `src/main.ts` [VERIFIED: local filesystem]
- `src/lib/types.ts` [VERIFIED: local filesystem]
