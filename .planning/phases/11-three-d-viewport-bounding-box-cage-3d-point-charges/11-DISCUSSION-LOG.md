# Phase 11: 3D Viewport, Bounding Box Cage, & 3D Point Charges - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-11
**Phase:** 11-3d-viewport-bounding-box-cage-3d-point-charges

---

## Viewport Projection Model
- **Option Selected:** Perspective projection (15 units camera distance, starting at -20° pitch, 45° yaw).
- **Alternative:** Orthographic axonometric projection (rejected to ensure realistic depth compression).

## Grid Cage Detail
- **Option Selected:** Face gridlines every 2.0 units with Red/Green/Blue color-coded axes.
- **Alternative:** Edges-only wireframe without internal face lines (rejected to maximize spatial grid reference).

## Point Charge Visuals
- **Option Selected:** Glossy spheres rendered via radially offset gradient colors with depth scaling.
- **Alternative:** Flat 2D circles (rejected as it does not convey 3D presence).

## Depth Fading on Field Lines
- **Option Selected:** RK2 tracing with segment-by-segment dynamic width (1px-3px) and opacity (20%-100%) mapped to Z depth.
- **Alternative:** Fixed-width lines with fader opacity (rejected to improve depth cues).
