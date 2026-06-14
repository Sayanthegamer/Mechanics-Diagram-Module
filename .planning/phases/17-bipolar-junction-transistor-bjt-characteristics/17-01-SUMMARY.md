# Phase 17 BJT Characteristics - Summary

**Date:** 2026-06-13
**Requirement Coverage:** SE-05 (Bipolar Junction Transistor Simulator in Common Emitter configuration)
**Status:** COMPLETED
**Verification:** PASS (`npm run verify` passed successfully)

## Accomplished Tasks

### 1. Configuration Types & Preset Registration
- Extended the `SemiConfig` interface in [types.ts](file:///c:/Users/Anon/Desktop/Physics-Diagrams/src/lib/types.ts) with BJT properties:
  - `bjtType` (`'npn' | 'pnp'`)
  - `bjtViewMode` (`'lab' | 'schematic'`)
  - `bjtGraphTab` (`'input' | 'output'`)
  - `bjtVBB`, `bjtVCC`, `bjtBeta`
- Registered the `'semi-bjt'` preset in [main.ts](file:///c:/Users/Anon/Desktop/Physics-Diagrams/src/main.ts) and added the corresponding selection option to [index.html](file:///c:/Users/Anon/Desktop/Physics-Diagrams/index.html).

### 2. Dual-Mode BJT Numerical Solver
- Added `solveBJT` and `stepBjt` to [SemiDiagram.ts](file:///c:/Users/Anon/Desktop/Physics-Diagrams/src/lib/diagrams/SemiDiagram.ts).
- Solved the base circuit loop:
  $$V_{BB} - I_B R_B - V_{BE} = 0$$
  and the collector circuit loop:
  $$V_{CE} = V_{CC} - I_C R_C$$
  sequentially using binary search routines (24 iterations) for guaranteed numerical convergence across cutoff, active, and saturation regions.

### 3. Physical Semiconductor Lab View
- Simulated electrons (cyan-blue) and holes (orange-red) crossing junctions.
- Set up Emitter ($x < -1.5$), Base ($-1.5 \le x \le -0.5$), and Collector ($x > -0.5$) regions with appropriate carrier types and concentrations.
- Modeled BE and BC junction depletion widths scaling dynamically with bias voltages.
- Handled base recombination events with visual flashes, maintaining charge neutrality by injecting carriers at the contacts.
- Recycled collected collector carriers to emitter terminals for continuous closed-loop particle flow.

### 4. Circuit Schematic View
- Rendered standard BJT symbols (NPN and PNP arrowheads), base/collector resistors, ground symbol, and battery supplies.
- Animated Conventional current dots on wires at velocities scaled to the solved current magnitudes ($I_B, I_C, I_E$).
- Verified current flow direction inversion between NPN and PNP configurations.

### 5. Tabbed Telemetry Plots
- In [GraphModule.ts](file:///c:/Users/Anon/Desktop/Physics-Diagrams/src/lib/diagrams/GraphModule.ts), implemented BJT Input Characteristics ($I_B$ vs $V_{BE}$) and Output Characteristics ($I_C$ vs $V_{CE}$) curve families.
- Drew the load line:
  $$I_C = \frac{V_{CC}}{R_C} - \frac{V_{CE}}{R_C}$$
  and highlighted the active Q-point.
- Added curve sweep recording (up to 5 curves in a FIFO history queue drawn at 0.35 opacity) and sweep clearing.

## Verification Results

- Verified typescript compiling and vite production packaging:
  ```bash
  npm run verify
  ```
  Completed with exit code 0.
