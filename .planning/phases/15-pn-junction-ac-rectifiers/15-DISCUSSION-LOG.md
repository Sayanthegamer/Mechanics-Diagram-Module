# Phase 15: PN Junction Diode & AC Rectifiers - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-12
**Phase:** 15-pn-junction-ac-rectifiers
**Areas discussed:** Diode Internals, AC Rectifier Circuit Layout, Telemetry Graph Layout

---

## Area 1: Diode Internals

| Option | Description | Selected |
|--------|-------------|----------|
| Option A: Interactive Particle Lab | Visualizes electrons/holes drift, diffusion, recombination, and depletion zone resizing under bias. | ✓ |
| Option B: Energy Band Diagram | Plots electron/hole conduction & valence band levels with Fermi level shift. | |
| Option C: Simple Schematics/Icons | Non-animated schematic symbol with basic polarity text indicators. | |

**User's choice:** Option A
**Notes:** Visualizes carrier dynamics directly, which is ideal for textbook-quality CBSE/JEE/NEET education levels.

---

## Area 2: AC Rectifier Circuit Layout

| Option | Description | Selected |
|--------|-------------|----------|
| Option A: Bridge Rectifier | 4 diodes in a diamond bridge configuration showing full-wave rectification. | ✓ |
| Option B: Center-Tapped Rectifier | 2 diodes with center-tapped secondary transformer coils. | |
| Option C: Abstract/Simplified Rectifier | A black-box representation showing input vs output without explicit internal routing. | |

**User's choice:** Option A
**Notes:** Provides high visual fidelity for full-wave rectification.

---

## Area 3: Telemetry Graph Layout

| Option | Description | Selected |
|--------|-------------|----------|
| Option A: Context-Specific Layout | Diode mode shows I-V characteristic curve; Rectifier mode shows oscilloscope input/output time-series. | ✓ |
| Option B: Dual-Panel Side-by-Side | Displays both I-V characteristic and Oscilloscope plots at all times. | |
| Option C: Toggleable Tab View | Manually toggled tab layout inside the graph panel. | |

**User's choice:** Option A
**Notes:** Keeps the layout clean and automatically displays the most relevant visual information based on the active mode.

---

## the agent's Discretion
- Electron/hole colors, exact visual sizing of particles, and UI controls slider parameters.

## Deferred Ideas
- Zener regulators, solar cells, LEDs are deferred to Phase 16.
- BJT transistors and logic gates are deferred to Phase 17/18.

---

*Phase: 15-pn-junction-ac-rectifiers*
*Discussion log generated: 2026-06-12*
