# Phase 11: 3D Viewport, Bounding Box Cage, & 3D Point Charges - Context

**Gathered:** 2026-06-11
**Status:** Ready for planning

<domain>
## Phase Boundary

Build a native 3D perspective projection viewport on the primary canvas with orbital camera controls (drag to rotate, scroll to zoom) and a wireframe grid cage. Support placing point charges in 3D space and tracing 3D electric field lines with Z-depth thickness/opacity fading.
</domain>

<decisions>
## Implementation Decisions

### Perspective Projection Model
- **D3D-01:** Implement perspective division: $scale = D_{cam} / (D_{cam} + Z)$, where default camera distance $D_{cam} = 15$ units. Initialize camera orientation at pitch = -20° and yaw = 45° for an isometric look.

### 3D Grid Cage Detail
- **D3D-02:** Render gridlines every 2.0 units on the outer faces of the $[-8, 8] \times [-6, 6] \times [-5, 5]$ bounding box cage. Draw solid axes colored Red (X), Green (Y), and Blue (Z).

### Point Charge Sphere Visuals
- **D3D-03:** Render 3D charges using HTML5 Canvas radial gradients offset upwards and leftwards to create a glossy sphere lighting effect. Scale the sphere's radius based on projected depth.

### Depth-Faded 3D Field Lines Integrator
- **D3D-04:** Trace lines in 3D using midpoint RK2 path integration. Render line segments with dynamic line width (1px to 3px) and opacity (20% to 100%) mapped to the Z-coordinate depth.

</decisions>

<specifics>
## Specific Ideas
- "3D rotation dragging must feel fluid, and depth cues must make it instantly obvious which charges are in front and which are behind."
</specifics>

<canonical_refs>
## Canonical References
- `src/lib/diagrams/EmDiagram.ts` — Module responsible for electromagnetism rendering and charge states.
- `src/main.ts` — Orchestrator handles user inputs and tick steps.
</canonical_refs>
