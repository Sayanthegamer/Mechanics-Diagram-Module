# Phase 17: Bipolar Junction Transistor (BJT) Characteristics - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-13
**Phase:** 17-bipolar-junction-transistor-bjt-characteristics
**Areas discussed:** Transistor configuration, view modes, telemetry curves, parameter controls

---

## Transistor Configuration (NPN vs PNP)

| Option | Description | Selected |
|--------|-------------|----------|
| NPN Only | Standard CE transistor simulation | |
| NPN & PNP | Toggle between NPN and PNP configurations | ✓ |

**User's choice:** whatever you recommend
**Notes:** Decided to support both configurations to maximize educational value, showing opposite carrier types and current flow directions.

---

## view modes (Schematic vs Physical Lab)

| Option | Description | Selected |
|--------|-------------|----------|
| Split view | Show both side-by-side | |
| Toggle mode | Tab switch between Circuit Schematic and Carrier Lab views | ✓ |

**User's choice:** whatever you recommend
**Notes:** Toggle mode selected to keep layouts clean and focused on each representation.

---

## Telemetry Curves

| Option | Description | Selected |
|--------|-------------|----------|
| Input only | Plot IB vs VBE | |
| Output only | Plot IC vs VCE | |
| Both toggled | Dropdown/switch to choose active plotting view | ✓ |

**User's choice:** whatever you recommend
**Notes:** Toggled view selected to display both important BJT characteristics in a clear and detailed manner.

---

## Parameter Controls

| Option | Description | Selected |
|--------|-------------|----------|
| Default bias controls | Sliders for VBE and VCE | |
| Extensive controls | Sliders for VBB, VCC, and Gain (beta) | ✓ |

**User's choice:** whatever you recommend
**Notes:** Added current gain (beta) to let users observe how transistor amplification parameters affect the curves.

---

## the agent's Discretion
- Mathematical models used for BJT equations.
- Animation speed and carrier density limits.

## Deferred Ideas
- Multi-transistor circuits and amplifier visualizers.

---

*Phase: 17-bipolar-junction-transistor-bjt-characteristics*
*Discussion log generated: 2026-06-13*
