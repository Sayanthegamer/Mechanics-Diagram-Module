---
phase: 15-pn-junction-ac-rectifiers
plan: 01
subsystem: semiconductor
tags: [semiconductors, rectifiers, circuits, canvas2d]
provides: [Semiconductor simulation engine and diagram]
affects: [types, GraphModule, main UI]
tech-stack:
  added: []
  patterns: [Discrete charge carrier particle systems, Analytical rectifier diff equation solver]
key-files:
  created: [src/lib/diagrams/SemiDiagram.ts]
  modified: [src/lib/types.ts, src/lib/diagrams/GraphModule.ts, src/main.ts, index.html]
key-decisions: [Used a particle lab for electrons/holes drift-diffusion and recombination near the interface, Implemented static ions uncovering dynamics in the depletion region, Modeled analytical differential stepping for half/full-wave rectifier capacitor discharge]
patterns-established: []
duration: 15min
completed: 2026-06-12
---

# Phase 15: pn-junction-ac-rectifiers Summary

**Successfully implemented the semiconductor p-n junction charge carrier laboratory and AC half/full-wave bridge rectifier circuit simulation systems.**

## Performance

- **Duration:** 15 min
- **Tasks:** 3
- **Files modified:** 5

## Accomplishments

- Implemented an interactive charge carrier particle laboratory for electrons and holes demonstrating drift, diffusion, and recombination near the interface.
- Modeled dynamic depletion zone width scaling and static acceptor/donor ion uncovering.
- Implemented AC half-wave and full-wave bridge rectifier solvers with capacitor filtering and live current paths.
- Extended the GraphModule to display non-linear diode I-V curves and dual-channel oscilloscope traces.

## Task Commits

1. **Task 1: Define types and implement SemiDiagram** - `271f929`
2. **Task 2: Support I-V and Oscilloscope views in GraphModule** - `3250a20`
3. **Task 3: Integrate UI and loop controls in main.ts** - `a3254f5`

## Files Created/Modified

- `src/lib/diagrams/SemiDiagram.ts` - Implements the core SemiDiagram simulator logic and drawing methods.
- `src/lib/types.ts` - Defines SemiConfig and extends PhysicsConfig.
- `src/lib/diagrams/GraphModule.ts` - Supports diode-iv and double-channel oscilloscope rendering.
- `src/main.ts` - Integrates the simulator presets, sliders, and drawing loops.
- `index.html` - Adds the preset options to the selection dropdown.

## Decisions & Deviations

- None - followed the plan as specified.

## Next Phase Readiness

- Phase 15 is fully functional and successfully bundles.
- Ready to proceed to Phase 16: Zener Regulator & Optoelectronic Junctions.
