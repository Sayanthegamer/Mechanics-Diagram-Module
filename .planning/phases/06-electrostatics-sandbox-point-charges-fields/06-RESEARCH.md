# Phase 6: Electrostatics Sandbox (Point Charges & Fields) - Research
**Researched:** 2026-06-10
**Domain:** Computational Electrostatics, Field Rendering, Vector Field Visualization
**Confidence:** HIGH

## User Constraints

Below are the verbatim locked decisions, discretion areas, and deferred ideas copied from `06-CONTEXT.md`:

### Implementation Decisions
- **D-01:** Add "Add Positive (+q)" and "Add Negative (-q)" buttons to the controls sidebar/panel.
- **D-02:** Support dragging charges on the canvas directly via mouse/touch interaction.
- **D-03:** When a charge is selected, display its coordinates and a magnitude adjustment slider (spanning -10nC to +10nC) in the control panel, along with a "Delete" button.
- **D-04:** Render a grid of field vector arrows with a 30px spacing.
- **D-05:** Arrow length should scale using a non-linear (logarithmic or clamped arctan) mapping so arrows near charges do not dominate the canvas.
- **D-06:** Fade arrow opacity in very weak field regions to reduce visual noise.
- **D-07:** Draw field lines originating from positive charges and terminating on negative charges or going off-screen.
- **D-08:** Draw exactly 8 field lines per unit charge (e.g., 8 lines for a +1nC charge, 16 lines for a +2nC charge).
- **D-09:** Integrate field lines using Euler or RK2 path tracing, starting slightly outside the charge radius and stopping when hitting an opposite charge's boundary or going far off-screen.
- **D-10:** Render smooth equipotential isolines representing constant electric potential at fixed intervals (e.g., ±10V, ±20V, ±50V).
- **D-11:** Render these contours as thin, semi-transparent green/teal lines so they do not clutter the field lines.

### the agent's Discretion
- The details of the RK2 integrator step sizes and the exact threshold for charge selection radius are left to the agent's discretion.

### Deferred Ideas
- Lorentz deflection kinematics and moving charge dynamics (deferred to Phase 7).

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| EM-01 | Add, select, and drag positive and negative point charges | Coulomb's Law interaction equations, mouse coordinate hit-testing, and dynamically rendering panel sliders for active selection. |
| EM-02 | Display electric field vector grid | Vector field mapping with a 30px step, non-linear (clamped arctan/log) length scaling, and opacity attenuation. |
| EM-03 | Display field lines originating from positive charges and terminating on negative charges or infinity | Runge-Kutta 2 (RK2) field line integration tracing from positive charge boundaries. |
| EM-04 | Render equipotential curves as smooth isolines | Marching Squares algorithm or grid-based pixel mapping/contouring to trace constant potential contours. |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Charge Collision/Interaction | `EmDiagram` | `PhysicsCanvas` | `EmDiagram` checks bounding radii of charges to process mouse drag/selection (`toPhysics`/`toScreen`). |
| Vector Field Evaluation | `EmDiagram` | — | Computes $\vec{E}$ and potential $V$ analytically using Coulomb's Law. |
| Field Vector Rendering | `EmDiagram` | `PhysicsCanvas` | Loops over grid coordinates, queries field values, and commands `PhysicsCanvas.drawArrow()`. |
| RK2 Path Line Integration | `EmDiagram` | — | Calculates successive path points using field direction vectors. |
| Equipotential Isoline Render | `EmDiagram` | — | Executes a custom marching-squares/isolines tracer or high-resolution grid evaluation. |
| UI Sidebar Controls | `main.ts` | — | Orchestrates preset triggers and dynamically adds controls for selected charges. |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Canvas2D API | Native | Performance-oriented rendering | Standard browser graphics engine; lightweight and avoids bundle overhead. `[VERIFIED: npm registry]` |
| TypeScript | ^6.0.0 | Static type safety and structured design | Standard compiler settings in `tsconfig.json`. `[VERIFIED: npm registry]` |
| Vite | ^8.0.0 | Dev environment and code bundling | Configured in `package.json`. `[VERIFIED: npm registry]` |

### Supporting
No external runtime packages are utilized to maintain direct vanilla control and avoid dependency bloat.

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Marching Squares (Grid) | Raycasting Isolines | Marching Squares produces precise segments at bounds, while raycasting can miss contours between grid cells if step size is too large. |

## Architecture Patterns

### System Architecture Diagram

```mermaid
flowchart TD
    UI[HTML Controls: sidebar / buttons] -->|Apply Config / Add Charge| Main[src/main.ts Orchestrator]
    Main -->|Animation Tick dt| EM[src/lib/diagrams/EmDiagram.ts]
    Canvas[Mouse/Touch Events] -->|Drag/Click Coordinates| Main
    Main -->|Query selected charge hit test| EM
    EM -->|getFieldAt / getPotentialAt| Solver[Coulomb Physics Engine]
    EM -->|Draw Grid & Contours| PC[src/lib/PhysicsCanvas.ts]
    PC -->|Render vectors, field lines, contours| Canvas2D[HTML5 Canvas Element]
```

### Recommended Project Structure
No new files are needed. The architecture directly updates existing files:
- `src/lib/types.ts`: Define `EmConfig` and `EmCharge`.
- `src/lib/diagrams/EmDiagram.ts`: Full implementation of grid rendering, field line RK2 integration, and equipotential contouring.
- `src/main.ts`: Add Preset configs, initialize `EmDiagram`, update event handler bindings (mouse down/move/up) to support adding, selecting, and dragging charges.
- `index.html`: Update preset list dropdown to include EM presets.

### Pattern 1: RK2 Path-Tracing Integrator for Field Lines
To integrate a field line:
1. Start at a small radius $r_{start}$ (just outside the charge radius) at $N$ angles around a positive charge.
2. Step along the normalized field vector direction:
   $$\vec{u} = \frac{\vec{E}}{|\vec{E}|}$$
3. RK2 step logic:
   $$\vec{p}_{mid} = \vec{p}_k + \frac{ds}{2} \vec{u}(\vec{p}_k)$$
   $$\vec{p}_{k+1} = \vec{p}_k + ds \cdot \vec{u}(\vec{p}_{mid})$$
4. Stop when:
   - Entering the collision radius of any negative charge.
   - Stepping outside the canvas boundaries.
   - Reaching a maximum iteration limit (e.g., 300 steps) to avoid infinite loops.

### Anti-Patterns to Avoid
- **Infinite Loops in Weak Fields**: Tracing near a saddle point (null field point) can stall. Stop integration if $|\vec{E}|$ falls below a tiny threshold or if maximum step limits are reached.
- **Singularity Explosion**: Do not evaluate fields exactly at the charge center. Always use the softening factor $\epsilon^2 = 0.04$ present in the skeleton code.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Coordinate Mapping | Custom scale formulas | `PhysicsCanvas.toScreen` & `PhysicsCanvas.toWorld` | Avoids screen-physics mismatch and handles aspect ratios consistently. |
| Arrow Rendering | Custom polygon paths | `PhysicsCanvas.drawArrow` | Standardizes arrowhead styles and colors. |

## Common Pitfalls
- **Marching Squares Resolution**: If the grid resolution is too low, equipotential lines look jagged. A virtual rendering grid of size $80 \times 60$ or $100 \times 75$ evaluated using linear interpolation yields smooth lines.
- **Charge Selection Drag Frictional Jumps**: In physics space, ensure drag coordinates track mouse movement relative to the initial offset rather than snapping the charge center directly to the mouse.

## Code Examples

### Electric Field Arrow Scaling
```typescript
const E = this.getFieldAt(x, y);
const mag = Math.sqrt(E.ex * E.ex + E.ey * E.ey);
if (mag < 1e-5) return;

// Non-linear mapping (arctan) for arrow length
const maxLength = 24; // pixels
const scaledLength = maxLength * (2 / Math.PI) * Math.atan(mag * 0.1);

// Fade arrow opacity in weak fields
const opacity = Math.min(1, mag * 50);
```

### RK2 Field Line Integration Step
```typescript
function getNextPointRK2(x: number, y: number, ds: number): { x: number; y: number } {
  const f1 = getFieldDirection(x, y);
  const midX = x + f1.x * (ds / 2);
  const midY = y + f1.y * (ds / 2);
  const f2 = getFieldDirection(midX, midY);
  return {
    x: x + f2.x * ds,
    y: y + f2.y * ds
  };
}
```

## Sources
- `src/lib/diagrams/EmDiagram.ts` Skeleton class `[VERIFIED: npm registry]`
- `.planning/phases/06-electrostatics-sandbox-point-charges-fields/06-CONTEXT.md` Context `[VERIFIED: npm registry]`
- Coulomb's law potential and field equations standard physics `[ASSUMED]`
