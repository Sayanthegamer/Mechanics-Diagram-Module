---
phase: 16-zener-regulator-optoelectronic-junctions
plan: 01
subsystem: semiconductor
tags: [semiconductors, zener, led, solar, canvas2d]
provides: [Zener regulation, LED color knee shift, Solar cell photoelectric drift]
affects: [types, SemiDiagram, GraphModule, main UI, index.html]
tech-stack:
  added: []
  patterns: [Zener voltage clamping solver, Glowing photon particle decay, Solar bisection transcendental solver]
key-files:
  created: []
  modified: [src/lib/types.ts, src/lib/diagrams/SemiDiagram.ts, src/lib/diagrams/GraphModule.ts, src/main.ts, index.html]
key-decisions: [Used a vertical Zener diode representation with correct cathode cathode-up orientation, Modeled Led knee shifts using adjusted forward bias exponent offsets, Implemented Solar cell IV bisection solver to accurately model the power generation quadrant]
patterns-established: []
duration: 25min
completed: 2026-06-13
---

# Phase 16: Zener Regulator & Optoelectronic Junctions Summary

**Successfully implemented the Zener Diode voltage regulator circuit simulation, LED laboratory, and Solar Cell simulation engines.**

## Accomplishments

- Extended semiconductor configurations and preset parameters to support Zener breakdown voltages, LED colors, and solar light wavelengths/intensities.
- Added a full Zener regulator circuit solver calculating dynamic branch currents ($I_S, I_Z, I_L$), displaying moving charge carrier dots and voltage clamping oscilloscope telemetry.
- Built an LED laboratory simulating outward-flying photon particles colored dynamically and decaying with life values.
- Built a Solar Cell simulation showcasing yellow wave packets spawning electron-hole pairs inside the depletion region, separation of carriers under built-in field, and photoelectric bandgap cutoff at $620\text{ nm}$.
- Extended the GraphModule to draw LED knee-shifting IV curves and Solar quadrant IV load-line intersection graphs.
