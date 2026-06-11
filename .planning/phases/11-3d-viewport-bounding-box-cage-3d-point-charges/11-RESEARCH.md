# Phase 11: 3D Viewport, Bounding Box Cage, & 3D Point Charges - Research
**Researched:** 2026-06-11
**Domain:** 3D Computer Graphics (Canvas2D), Electromagnetism Simulation, Physics Engines
**Confidence:** HIGH

## Summary
This phase transitions the Electromagnetism (EM) simulator from a flat 2D sandbox into a fully spatial 3D perspective projection viewport. The renderer will project 3D coordinate physics data onto a 2D HTML5 Canvas API without external WebGL or 3D engine libraries (e.g., Three.js, Babylon.js), which are explicitly out of scope [CITED: REQUIREMENTS.md].

The 3D space is defined by a wireframe bounding box cage of dimensions $[-8, 8] \times [-6, 6] \times [-5, 5]$ with coordinate axes. Users can rotate the viewport's camera orientation (pitch/yaw) by dragging on the canvas and zoom by scrolling [VERIFIED: 11-CONTEXT.md]. Point charges are placed in 3D space $(X, Y, Z)$ and edited using sidebar sliders, rendering as depth-scaled glossy spheres. Electric field lines are traced in 3D space using midpoint RK2 path integration and drawn with depth-faded stroke widths and opacities.

**Primary recommendation:** Use a camera depth-sorting technique to render the cage's back faces first, followed by field lines, depth-sorted charges, and finally the cage's front faces to achieve realistic occlusion with zero WebGL overhead.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| EM3D-01 | Implement a 3D perspective projection matrix in vanilla TS. Render a 3D wireframe bounding box grid cage with coordinate axes, and support mouse drag controls to rotate camera pitch/yaw and scroll wheel to zoom. | Section on Camera Projection Model, Bounding Box Cage, and Event Listeners outlines the mathematical projection, drag rotation, scroll zoom, and sorted cage rendering. |
| EM3D-02 | Support adding/deleting positive and negative charges in 3D space $(X, Y, Z)$ using sidebar sliders, rendering them as 3D projected spheres. | Section on Point Charge Sphere Visuals and UI Control Configuration explains depth-scaled radial gradients and sidebar Z-axis sliders. |
| EM3D-03 | Trace electric field lines in 3D space using midpoint RK2 path integration, rendering them with perspective depth cues (thinner/fader lines for points deeper in the Z-axis). | Section on 3D Field Lines Integrator details Fibonacci sphere distribution, RK2 path tracing, and depth-faded line rendering. |
</phase_requirements>

## User Constraints
*(Copied verbatim from 11-CONTEXT.md and REQUIREMENTS.md)*

### Perspective Projection Model
- **D3D-01:** Implement perspective division: $scale = D_{cam} / (D_{cam} + Z)$, where default camera distance $D_{cam} = 15$ units. Initialize camera orientation at pitch = -20° and yaw = 45° for an isometric look.

### 3D Grid Cage Detail
- **D3D-02:** Render gridlines every 2.0 units on the outer faces of the $[-8, 8] \times [-6, 6] \times [-5, 5]$ bounding box cage. Draw solid axes colored Red (X), Green (Y), and Blue (Z).

### Point Charge Sphere Visuals
- **D3D-03:** Render 3D charges using HTML5 Canvas radial gradients offset upwards and leftwards to create a glossy sphere lighting effect. Scale the sphere's radius based on projected depth.

### Depth-Faded 3D Field Lines Integrator
- **D3D-04:** Trace lines in 3D using midpoint RK2 path integration. Render line segments with dynamic line width (1px to 3px) and opacity (20% to 100%) mapped to the Z-coordinate depth.

### Out of Scope [CITED: REQUIREMENTS.md]
- Direct mouse raycasting/grabbing of charges in 3D space (sidebar coordinates sliders are used instead to prevent depth ambiguity).
- Full 3D Marching Cubes volumetric equipotential surfaces (plane-slice Marching Squares is used to preserve 60fps rendering speed).
- WebGL or external 3D engine libraries (Three.js/Babylon.js). All 3D transformations must compile using native Canvas2D graphics.

## Architectural Responsibility Map
| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| 3D Projection Model | `EmDiagram` (instance) | — | Encapsulates camera yaw, pitch, and distance parameters directly within the EM diagram module. |
| Viewport Drag/Zoom Controls | `src/main.ts` | `PhysicsCanvas` | Orchestrator captures input events (`mousedown`, `mousemove`, `wheel`) and updates camera parameters. |
| 3D Field & Potential Math | `EmDiagram` | — | Solves $\vec{E}$ and $V$ equations in 3D space, maintaining compatibility with 2D fallback. |
| Wireframe Cage Occlusion | `EmDiagram` | — | Performs depth sorting of cage faces and draws them in two discrete passes (back and front). |

## Standard Stack
### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| TypeScript | [ASSUMED] | Project language | Standard typed compilation for diagram mathematics. |
| Canvas2D API | [VERIFIED: HTML5] | 2D/3D Rendering | Native, zero-dependency browser API that keeps the application bundle size lightweight. |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Hand-rolled projection | Three.js / WebGL | **Rejected:** Forbidden by project constraints to keep application loading times and bundle size minimal. |

## Architecture Patterns

### Viewport Projection Flow
```mermaid
graph TD
    A[Physics 3D Point: X, Y, Z] --> B[Rotate by Yaw around Y Axis]
    B --> C[Rotate by Pitch around X Axis]
    C --> D[Obtain Rotated Coordinates: X_rot, Y_rot, Z_rot]
    D --> E["Perspective Scale = D_cam / (D_cam + Z_rot)"]
    E --> F["Project: X_proj = X_rot * Scale, Y_proj = Y_rot * Scale"]
    F --> G["Screen Map: screenX = originX + X_proj * scale, screenY = originY - Y_proj * scale"]
```

### Depth-Sorted Rendering Pipeline
To render wireframe elements with correct depth occlusion:
1. Define the 6 faces of the $[-8, 8] \times [-6, 6] \times [-5, 5]$ box.
2. Rotate the 3D center of each face to obtain its $Z_{rot}$ depth.
3. Sort the faces in descending order of $Z_{rot}$ (largest depth = furthest away).
4. **Pass 1:** Render the first 3 faces (furthest faces, representing the background cage).
5. **Pass 2:** Render the central 3D axes (Red X, Green Y, Blue Z).
6. **Pass 3:** Render the 3D electric field lines (RK2 path integrated) and particle trails.
7. **Pass 4:** Sort active point charges by their individual $Z_{rot}$ and render them as glossy radial gradient spheres.
8. **Pass 5:** Render any active particles.
9. **Pass 6:** Render the remaining 3 faces of the cage (closest faces, representing the foreground wires).

## Don't Hand-Roll
| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| UI Sliders | Custom HTML sliders | `addSlider` utility in `src/main.ts` | The codebase contains a custom layout-compatible `addSlider` helper that auto-syncs values and binds code editor updates. |
| Trig Constants | Hand-coded radian conversion factors | `Math.PI` / 180 | Built-in JavaScript math constants ensure exact precision. |

## Common Pitfalls
1. **Division by Zero in Perspective Projection:** If a point's depth $Z_{rot} \le -D_{cam}$, the perspective denominator $D_{cam} + Z_{rot} \le 0$, resulting in division by zero or infinite coordinate projection.
   - *Mitigation:* Clamp $D_{cam}$ to a minimum value of 5.0 in the scroll event, and clamp $Z_{rot}$ in the division to ensure $D_{cam} + Z_{rot} \ge 0.1$.
2. **Camera Drifts/Jumps During Input Toggle:** Dragging on the canvas in 2D mode pans the viewport. Dragging in EM 3D mode rotates the camera. If viewport panning is not bypassed in EM mode, the 2D coordinate origin will drift when rotating the 3D model.
   - *Mitigation:* Explicitly identify `dragTarget = 'rotate-camera'` in `main.ts` and bypass `pc.panX` / `pc.panY` updates if `activeConfig.type === 'em'`.
3. **Field Line Singularity Near Charge Centers:** In 3D space, field lines can pass arbitrarily close to a charge center, causing the division by distance cubed to explode, creating chaotic spirals or infinite numerical integration steps.
   - *Mitigation:* Use the softening factor $\epsilon^2 = 0.04$ [VERIFIED: EmDiagram.ts] in the 3D distance calculations, and end tracing immediately if the point falls within the physical radius of any charge ($r \le 0.3$ units).

## Code Examples

### 1. 3D Coordinate Projection Model
Add camera tracking fields and a projection method directly in `src/lib/diagrams/EmDiagram.ts`:
```typescript
public cameraPitch: number = -20; // in degrees
public cameraYaw: number = 45;    // in degrees
public cameraDistance: number = 15; // D_cam units

/**
 * Projects a 3D physics coordinate (x, y, z) into 2D canvas coordinates
 */
public project(x: number, y: number, z: number): { x: number; y: number; zRot: number; scale3d: number } {
  const yawRad = (this.cameraYaw * Math.PI) / 180;
  const pitchRad = (this.cameraPitch * Math.PI) / 180;

  // 1. Rotate around Y axis (Yaw)
  const x1 = x * Math.cos(yawRad) - z * Math.sin(yawRad);
  const z1 = x * Math.sin(yawRad) + z * Math.cos(yawRad);
  const y1 = y;

  // 2. Rotate around X axis (Pitch)
  const xRot = x1;
  const yRot = y1 * Math.cos(pitchRad) - z1 * Math.sin(pitchRad);
  const zRot = y1 * Math.sin(pitchRad) + z1 * Math.cos(pitchRad);

  // 3. Perspective Division (D_cam = cameraDistance)
  // Clamp depth to avoid division by zero/negative scale
  const denominator = Math.max(0.1, this.cameraDistance + zRot);
  const scale3d = this.cameraDistance / denominator;

  const xProj = xRot * scale3d;
  const yProj = yRot * scale3d;

  // 4. Map to Screen Coordinates (center-relative)
  const screenPos = this.pc.toScreen(xProj, yProj);

  return {
    x: screenPos.x,
    y: screenPos.y,
    zRot,
    scale3d
  };
}
```

### 2. 3D Electric Field Math
Convert potential and field vector calculations to operate in 3D:
```typescript
public getPotentialAt3D(x: number, y: number, z: number): number {
  let totalPotential = 0;
  for (const c of this.charges) {
    const dx = x - c.x;
    const dy = y - c.y;
    const dz = z - (c.z || 0);
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz + this.epsilonSq);
    totalPotential += (this.ke * c.q) / dist;
  }
  return totalPotential;
}

public getFieldAt3D(x: number, y: number, z: number): { ex: number; ey: number; ez: number } {
  let ex = 0;
  let ey = 0;
  let ez = 0;
  for (const c of this.charges) {
    const dx = x - c.x;
    const dy = y - c.y;
    const dz = z - (c.z || 0);
    const distSq = dx * dx + dy * dy + dz * dz + this.epsilonSq;
    const distCube = Math.pow(distSq, 1.5);
    const mag = (this.ke * c.q) / distCube;
    ex += mag * dx;
    ey += mag * dy;
    ez += mag * dz;
  }
  return { ex, ey, ez };
}

// Keep 2D fallbacks at Z=0 for backwards compatibility with particles
public getFieldAt(x: number, y: number): { ex: number; ey: number } {
  const f = this.getFieldAt3D(x, y, 0);
  return { ex: f.ex, ey: f.ey };
}

public getPotentialAt(x: number, y: number): number {
  return this.getPotentialAt3D(x, y, 0);
}
```

### 3. Fibonacci Sphere Distribution & RK2 Line Tracing
```typescript
private getNextPointRK2_3D(
  x: number, y: number, z: number,
  ds: number, forward: boolean
): { x: number; y: number; z: number } | null {
  const E1 = this.getFieldAt3D(x, y, z);
  const mag1 = Math.sqrt(E1.ex * E1.ex + E1.ey * E1.ey + E1.ez * E1.ez);
  if (mag1 < 1e-4) return null;

  const dir1x = (E1.ex / mag1) * (forward ? 1 : -1);
  const dir1y = (E1.ey / mag1) * (forward ? 1 : -1);
  const dir1z = (E1.ez / mag1) * (forward ? 1 : -1);

  const midX = x + dir1x * (ds / 2);
  const midY = y + dir1y * (ds / 2);
  const midZ = z + dir1z * (ds / 2);

  const E2 = this.getFieldAt3D(midX, midY, midZ);
  const mag2 = Math.sqrt(E2.ex * E2.ex + E2.ey * E2.ey + E2.ez * E2.ez);
  if (mag2 < 1e-4) return null;

  const dir2x = (E2.ex / mag2) * (forward ? 1 : -1);
  const dir2y = (E2.ey / mag2) * (forward ? 1 : -1);
  const dir2z = (E2.ez / mag2) * (forward ? 1 : -1);

  return {
    x: x + dir2x * ds,
    y: y + dir2y * ds,
    z: z + dir2z * ds
  };
}

// In drawFieldLines3D:
// Generate starting points around charges using a Fibonacci Sphere distribution
const numLines = Math.round(Math.abs(c.q) * 8);
const offset = 2 / numLines;
const increment = Math.PI * (3 - Math.sqrt(5)); // Golden Angle

for (let i = 0; i < numLines; i++) {
  const yDir = ((i * offset) - 1) + (offset / 2);
  const r = Math.sqrt(1 - yDir * yDir);
  const phi = i * increment;
  const xDir = Math.cos(phi) * r;
  const zDir = Math.sin(phi) * r;

  let px = c.x + 0.315 * xDir; // slightly outside physical charge radius (0.3)
  let py = c.y + 0.315 * yDir;
  let pz = (c.z || 0) + 0.315 * zDir;
  
  // Trace using getNextPointRK2_3D and render line segments:
  // Interpolate: depth t = (zAvg + 10) / 20; opacity = 1.0 - 0.8 * t; width = 3.0 - 2.0 * t;
}
```

## Sources
- `src/lib/types.ts` [VERIFIED: codebase]
- `src/lib/diagrams/EmDiagram.ts` [VERIFIED: codebase]
- `src/main.ts` [VERIFIED: codebase]
- `.planning/phases/11-3d-viewport-bounding-box-cage-3d-point-charges/11-CONTEXT.md` [VERIFIED: codebase]
- `.planning/REQUIREMENTS.md` [VERIFIED: codebase]
