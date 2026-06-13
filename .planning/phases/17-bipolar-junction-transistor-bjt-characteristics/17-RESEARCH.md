# Phase 17: Bipolar Junction Transistor (BJT) Characteristics - Research

**Researched:** 2026-06-13
**Domain:** Semiconductor Device Physics & Telemetry Plotting
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Support both **NPN and PNP** transistor configurations, selectable via a dropdown menu, defaulting to NPN.
- **D-02:** Visualize discrete electrons (cyan/blue) and holes (orange/red) crossing the junction layers. Emitter is heavily doped with high carrier density; Base is extremely thin and lightly doped, showing minor recombination; Collector is moderately doped and wide.
- **D-03:** Provide a toggle switch between:
  1. **Physical Semiconductor Lab:** Shows the Emitter, Base, and Collector semiconductor blocks (with depletion widths) and moving carriers.
  2. **Circuit Schematic View:** Shows a standard BJT symbol, base resistor ($R_B$), collector resistor ($R_C$), and DC voltage supplies, with moving current dots on wires.
- **D-04:** Provide a toggle switch or tabs inside the graph card to switch between:
  - **Input Characteristics:** Plot $I_B$ (mA) vs. $V_{BE}$ (V) with multiple curves for different $V_{CE}$ values.
  - **Output Characteristics:** Plot $I_C$ (mA) vs. $V_{CE}$ (V) with multiple curves for different $I_B$ values.
- **D-05:** Provide sidebar sliders for:
  - Base-Emitter bias voltage source $V_{BB}$ ($0\text{V}$ to $6\text{V}$)
  - Collector-Emitter supply voltage source $V_{CC}$ ($0\text{V}$ to $15\text{V}$)
  - Transistor Current Gain $\beta$ ($50$ to $300$)

### the agent's Discretion
- Visual representation details of BJT schematic symbols and layer sizes.
- Carrier recombination rates inside the thin Base layer.
- Exact math models for current calculations (Ebers-Moll model or simplified active/saturation equations).

### Deferred Ideas (OUT OF SCOPE)
- Multi-transistor circuits (e.g. amplifiers) and logic gates are deferred to Phase 18 and beyond.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| SE-05 | Simulate a Bipolar Junction Transistor (BJT) in Common Emitter configuration. | Details mathematical models for input/output current calculations, visual carrier flow, schematic circuit view, and real-time telemetry graphs. |
</phase_requirements>

## Summary

This phase implements a real-time interactive Bipolar Junction Transistor (BJT) simulation in Common Emitter configuration. It features two visual modes: a **Physical Semiconductor Lab** depicting electrons and holes drifting/recombining across the Emitter, Base, and Collector junctions, and a **Circuit Schematic View** showing conventional current dots traversing schematic symbols and resistors. Telemetry graphing includes Input Characteristics ($I_B$ vs $V_{BE}$) and Output Characteristics ($I_C$ vs $V_{CE}$) curves with active operating point intersections and resistor load lines.

The physical carrier simulation maintains continuous particle streams by recycling collected carriers between contacts. A unified mathematical model utilizing a transcendental binary search solver calculates exact current flows ($I_B$, $I_C$, $I_E$) and node voltages ($V_{BE}$, $V_{CE}$) across cutoff, active, and saturation regions for any combination of input slider parameters.

**Primary recommendation:** Use numerical binary search loops (20–24 iterations) to solve the BJT base-emitter diode voltage loop and the collector-resistor load line equation. This approach provides rapid, numerically stable, and exact physics values without complex SPICE solvers.

## Architectural Responsibility Map

```mermaid
graph TD
    Main[src/main.ts - UI & Event Loop] -->|Config & Controls| SD[src/lib/diagrams/SemiDiagram.ts]
    Main -->|Plot Data| GM[src/lib/diagrams/GraphModule.ts]
    SD -->|Uses| PC[src/lib/PhysicsCanvas.ts]
    SD -->|BJT Solver & Particle Updates| Solver[BJT Numerical Equations]
    GM -->|Graph Rendering| Canvas[HTML Canvas Element]
```

- **`src/main.ts`:** Handles preset selector, configuration dropdowns (NPN/PNP, Lab vs Schematic view, Graph tab switches), slider controls ($V_{BB}$, $V_{CC}$, $\beta$), and the main animation loop.
- **`src/lib/diagrams/SemiDiagram.ts`:** Manages active simulation state, runs the particle physics engine (drift, thermal noise, recombination), solves the DC node voltages/currents, and draws the visual components on `PhysicsCanvas`.
- **`src/lib/diagrams/GraphModule.ts`:** Manages plot layout, calculates theoretical curves for input/output characteristics, overlays active operating points, and renders the resistor load line.

## Standard Stack

The project relies entirely on lightweight native web interfaces:
- **Language:** TypeScript `~6.0.2` [VERIFIED: package.json]
- **Rendering:** Canvas2D API via `PhysicsCanvas.ts` [VERIFIED: src/lib/PhysicsCanvas.ts]
- **Telemetry Buffers:** Pre-allocated fixed-size arrays (up to 500 records) to protect memory footprints [VERIFIED: src/lib/STATE.md]
- **Bundler:** Vite `^8.0.12` [VERIFIED: package.json]

No external spice solvers, numerical calculators, or charting libraries are installed.

## Package Legitimacy Audit

No external packages are installed in this phase.
- **Packages removed due to [SLOP] verdict:** none
- **Packages flagged as suspicious [SUS]:** none

## Architecture Patterns

### Recommended Project Structure
```
src/
├── lib/
│   ├── PhysicsCanvas.ts     # Canvas 2D helper
│   ├── types.ts             # Core config and interface models
│   └── diagrams/
│       ├── SemiDiagram.ts   # Semiconductor physics, BJT solver, and visualization
│       └── GraphModule.ts   # Real-time curve tracing and telemetry plots
├── main.ts                  # UI event handlers, slider bindings, and main loop
└── index.html               # Main page layout and elements
```

### Pattern 1: Multi-Region BJT solver with Load Lines
Solve the base-emitter diode loop and collector resistor constraints sequentially using binary searches:
```typescript
// Solves Base Loop: V_BB - I_B * R_B - V_BE = 0  where I_B = I_B0 * (exp(V_BE/V_T) - 1)
// Solves Collector Loop: V_CE = V_CC - I_C * R_C where I_C = beta * I_B * (1 + V_CE/V_A) * tanh(V_CE/V_sat)
```

### Anti-Patterns to Avoid
- **Passing `activeConfig.mode` as a String instead of the full Config Object:** Currently, `main.ts` calls `graphModule.drawSemi(...)` by passing `activeConfig.mode` as the second parameter, while `GraphModule.drawSemi()` expects a config object and accesses `config.mode`. This bug breaks semiconductor plotting and must be resolved by passing `activeConfig` directly [VERIFIED: src/main.ts].
- **Unbounded carrier counts:** Creating new particles continuously on injection without recycling collected carriers will cause memory leaks. Maintain a fixed-size carrier pool, removing collected carriers and immediately re-injecting them at the opposite terminal.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Canvas Coordinates scaling | Custom transforms | `PhysicsCanvas.toScreen` & `PhysicsCanvas.toPhysics` | Handles responsiveness, density multipliers, and screen resizing out of the box. |
| Non-linear Diode/BJT circuit solvers | Full MNA matrix solvers | Dual sequential binary searches | Standard Newton-Raphson solvers can oscillate/fail to converge on discontinuous diode thresholds. Binary search is stable and fast for single-transistor DC analysis. |

## Common Pitfalls

### Pitfall 1: Incorrect current dot speeds in Schematic View
- **What goes wrong:** Current dots on the base, collector, and emitter wires move at arbitrary speeds, violating charge conservation ($I_E = I_B + I_C$).
- **Why it happens:** Speed phases are updated independently.
- **How to avoid:** Scale the dot animation phase speeds linearly with their respective physical current magnitudes ($I_B$, $I_C$, and $I_E$), keeping emitter dots moving at a speed equivalent to the sum of the base and collector current speeds.

### Pitfall 2: Discontinuous particle speeds in Physical Lab
- **What goes wrong:** Carrier particles crossing junctions jump instantly to extreme velocities or fly outside the workspace.
- **Why it happens:** Discontinuous electric field transitions at depletion region boundaries.
- **How to avoid:** Clamp the maximum acceleration step and enforce soft speed limits on all mobile carriers.

## Code Examples

### 1. BJT DC Operating Point Solver
```typescript
export interface BJTState {
  I_B: number;  // Base current (mA)
  I_C: number;  // Collector current (mA)
  I_E: number;  // Emitter current (mA)
  V_BE: number; // Base-Emitter voltage (V)
  V_CE: number; // Collector-Emitter voltage (V)
}

export function solveBJT(
  V_BB: number,
  V_CC: number,
  beta: number
): BJTState {
  const R_B = 10000;  // 10 kΩ Base Resistor
  const R_C = 1000;   // 1 kΩ Collector Resistor
  const I_B0 = 1e-10; // Saturation current (A)
  const V_T = 0.026;  // Thermal voltage (V)
  const V_A = 100.0;  // Early Voltage (V)
  const V_sat = 0.1;  // Saturation voltage scale (V)

  // 1. Solve Base circuit (V_BB - I_B*R_B - V_BE = 0)
  let low_vbe = 0;
  let high_vbe = Math.min(V_BB, 1.2);
  let V_BE = 0;

  if (V_BB > 0.01) {
    for (let i = 0; i < 24; i++) {
      V_BE = (low_vbe + high_vbe) / 2;
      const I_diode = I_B0 * (Math.exp(V_BE / V_T) - 1);
      const I_res = (V_BB - V_BE) / R_B;
      if (I_diode < I_res) low_vbe = V_BE;
      else high_vbe = V_BE;
    }
  } else {
    V_BE = V_BB;
  }

  const I_B_A = (V_BB - V_BE) / R_B;
  const I_B_mA = I_B_A * 1000;

  // 2. Solve Collector circuit (V_CE = V_CC - I_C*R_C)
  let low_ic = 0;
  const max_ic = V_CC / R_C;
  let high_ic = max_ic;
  let I_C_A = 0;

  if (I_B_mA > 1e-6 && V_CC > 0.01) {
    for (let i = 0; i < 24; i++) {
      I_C_A = (low_ic + high_ic) / 2;
      const V_CE = Math.max(0, V_CC - I_C_A * R_C);
      const I_model = beta * I_B_A * (1 + V_CE / V_A) * Math.tanh(V_CE / V_sat);
      if (I_model > I_C_A) low_ic = I_C_A;
      else high_ic = I_C_A;
    }
  } else {
    I_C_A = 0;
  }

  const I_C_mA = I_C_A * 1000;
  const V_CE = Math.max(0, V_CC - I_C_A * R_C);
  
  return {
    I_B: I_B_mA,
    I_C: I_C_mA,
    I_E: I_B_mA + I_C_mA,
    V_BE,
    V_CE
  };
}
```

### 2. Characteristics Curves Plotting Formulas
```typescript
// Input characteristics: I_B vs V_BE for fixed V_CE (shifts right with higher V_CE due to Early effect)
export function calculateIBForPlot(
  V_BE: number,
  V_CE: number,
  V_T = 0.026,
  I_B0 = 1e-10,
  alpha_Early = 0.02
): number {
  const factor = Math.max(0.5, 1.0 - alpha_Early * V_CE);
  const I_B = I_B0 * (Math.exp(V_BE / V_T) - 1) * factor;
  return I_B * 1000; // Return in mA
}

// Output characteristics: I_C vs V_CE for fixed I_B (saturates near V_sat, slopes slightly up due to V_A)
export function calculateICForPlot(
  V_CE: number,
  I_B_mA: number,
  beta: number,
  V_A = 100.0,
  V_sat = 0.1
): number {
  if (I_B_mA <= 0) return 0;
  return beta * I_B_mA * (1 + V_CE / V_A) * Math.tanh(V_CE / V_sat);
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Shockley models with flat curves | Modifying equations with Early Effect parameter $V_A$ | Phase 17 design | Extrapolating active region output curves backward correctly aligns them to intersect the negative axis at $-V_A$. |

- **Early Voltage ($V_A$):** Standard BJT modeling includes base-width modulation (Early effect), giving active-region output curves a realistic positive slope.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Resistor values can be fixed ($R_B=10\text{ k}\Omega, R_C=1\text{ k}\Omega$) rather than dynamic. | Summary / Code Examples | Low. Fixed resistors guarantee the sliders sweep correctly across all regions. |
| A2 | Tab layout is added dynamically to `graph-card` header rather than editing index.html. | Summary / Main App | Low. Programmatic header injection keeps layout changes modular. |

## Open Questions (RESOLVED)

1. **How should the graph trace sweeps be saved?**
   - What we know: The UI-SPEC mentions storing completed sweeps on a slider release or button click, drawing older curves at a lower opacity (`0.35`).
   - What's unclear: The exact maximum number of history curves to keep.
   - Resolution: RESOLVED: Store up to 5 completed curves in a FIFO history queue on GraphModule and draw them at 0.35 opacity. Discard the oldest sweep once this limit is exceeded.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | none (Manual/Visual UI verification) |
| Config file | none |
| Quick run command | `npm run verify` |
| Full suite command | `npm run verify` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| SE-05 | BJT Common Emitter simulation, NPN/PNP configurations, Lab/Schematic views, Input/Output graphs, sliders. | visual/manual | — | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `npm run verify`
- **Per wave merge:** `npm run verify`
- **Phase gate:** Type check and build compilation pass.

### Wave 0 Gaps
- none — TypeScript build checks cover the phase validation needs.

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V5 Input Validation | yes | Validate slider ranges ($V_{BB} \in [0, 6]$, $V_{CC} \in [0, 15]$, $\beta \in [50, 300]$) and dropdown selections. |

### Known Threat Patterns for frontend canvas
- **Float Overflows/NaN values:** Infinite math loops if slider inputs are not validated/clamped before stepping calculations. Clamp delta-times ($dt$) and input parameters at the boundary of `step()`.

## Sources

### Primary (HIGH confidence)
- `.planning/phases/17-bipolar-junction-transistor-bjt-characteristics/17-CONTEXT.md` - Locked choices, discretization parameters.
- `.planning/REQUIREMENTS.md` - Requirement SE-05 details.
- `src/lib/diagrams/SemiDiagram.ts` - Reusable particle methods and canvas structure.
- `src/lib/diagrams/GraphModule.ts` - Graphing modes.

### Secondary (MEDIUM confidence)
- Standard semiconductor BJT Common Emitter equations and Early Effect parameters.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Standard HTML5 Canvas and TypeScript stack.
- Architecture: HIGH - Fits directly into existing preset patterns.
- Pitfalls: HIGH - Documented existing bug in `main.ts` graph parameter passing.

**Research date:** 2026-06-13
**Valid until:** 2026-07-13
