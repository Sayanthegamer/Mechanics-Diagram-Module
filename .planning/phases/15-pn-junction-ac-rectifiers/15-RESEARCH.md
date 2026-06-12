# Phase 15: PN Junction Diode & AC Rectifiers - Research

This document outlines the technical details, implementation strategies, algorithms, and architectural guidelines required to execute Phase 15 of the Physics-Diagrams simulation module.

## Summary

Phase 15 focuses on delivering interactive, physically accurate visual simulations for:
1. **PN Junction Diode (SE-01):** Interactive charge carrier (electron and hole) particle lab demonstrating drift, diffusion, and recombination, dynamic depletion zone resizing, and real-time I-V characteristic tracing.
2. **AC Rectifiers (SE-02):** Half-wave and full-wave (bridge) rectifier circuit configurations showing current flow paths dynamically switching with AC input polarity, and real-time output voltage $V(t)$ telemetry.

The implementation will reuse the existing Canvas2D-based rendering pipeline (`PhysicsCanvas`), the graph-plotting component (`GraphModule`), and will follow the established lifecycle patterns of the diagrams.

---

## Architectural Responsibility Map

```mermaid
graph TD
    Main[src/main.ts - UI & Event Loop] -->|Config & Resize| PC[src/lib/PhysicsCanvas.ts]
    Main -->|Config & Controls| SD[src/lib/diagrams/SemiDiagram.ts]
    Main -->|Plot Data| GM[src/lib/diagrams/GraphModule.ts]
    SD -->|Uses| PC
    SD -->|Particle Updates & Circuit Solves| PhysicsSolver[Lumped Model & Particle Physics Engine]
    GM -->|Graph Rendering| Canvas[HTML Canvas Element]
```

- **`src/main.ts`:** UI sliders/controls (AC frequency, load resistance, filter capacitance, bias voltage, doping level, temp, active mode: diode / half-wave / full-wave), preset selector, requestAnimationFrame loop.
- **`src/lib/diagrams/SemiDiagram.ts`:** Core simulation class. Handles state, particle mechanics, rectifier circuit mathematical models, interaction (e.g. dragging bias voltage slider, toggling mode), and drawing elements on `PhysicsCanvas`.
- **`src/lib/diagrams/GraphModule.ts`:** Graphing panel. Needs extension (or configuration) to trace the I-V curve for Diode mode and time-series oscilloscope plots comparing $V_{\text{in}}(t)$ and $V_{\text{out}}(t)$ for Rectifier mode.

---

## Standard Stack

The project relies on native browser APIs and TypeScript:
- **Language:** TypeScript [VERIFIED: package.json]
- **Rendering:** Direct Canvas2D API via `PhysicsCanvas` [VERIFIED: src/lib/PhysicsCanvas.ts]
- **State/Telemetry Logging:** Fixed size history buffers (up to 500 points) to prevent memory pressure [VERIFIED: src/lib/STATE.md]
- **Build Tool:** Vite [VERIFIED: package.json]

No external simulation libraries or heavy math solvers should be added.

---

## Architecture Patterns

### 1. Diagram Lifecycle
Like existing diagrams (e.g., `EmiDiagram.ts` [VERIFIED: src/lib/diagrams/EmiDiagram.ts]), the new `SemiDiagram` must implement:
- `setConfig(config: SemiConfig): void`
- `resetState(): void`
- `step(dt: number): void`
- `draw(): void`

### 2. Double-Channel Oscilloscope & I-V Curve Plotting
The `GraphModule` must support:
- **I-V Curve mode (`mode: 'diode-iv'`):** Traces a non-linear diode current-voltage relationship:
  $$I = I_s \left( e^{\frac{q V}{n k T}} - 1 \right)$$
  for forward bias, and models reverse breakdown at $V = -V_{\text{breakdown}}$. A flashing live sweeping indicator point must overlay on top of the calculated curve to represent the current bias voltage.
- **Oscilloscope mode (`mode: 'oscilloscope-yt'`):** Must draw two channels: Input AC Voltage $V_{\text{in}}(t)$ and Output Voltage $V_{\text{out}}(t)$ across the load resistor.

---

## Don't Hand-Roll

- **Do NOT build custom canvas resizing or transform logic:** Reuse `PhysicsCanvas.toScreen()` and `PhysicsCanvas.toPhysics()`.
- **Do NOT write a complex matrix-based SPICE solver for the rectifiers:** The rectifier simulations only need to model two specific fixed circuits:
  - **Half-Wave Rectifier:** AC source, single diode, parallel filter capacitor $C$, and load resistor $R$.
  - **Full-Wave Bridge Rectifier:** AC source, bridge of 4 diodes, parallel filter capacitor $C$, and load resistor $R$.
  - Both circuits can be solved using direct, analytical/lumped differential equation stepping (e.g. tracking the output capacitor charge/discharge states based on diode states). This avoids numerical convergence failures of standard MNA solvers for ideal diode switches.

---

## Common Pitfalls

### 1. Recombination Animacy
**Problem:** In the particle simulation, electrons and holes should drift toward the junction under forward bias and recombine. If they recombine and disappear, the system will run out of carriers quickly.
**Mitigation:** Recombined carrier pairs must be regenerated at the contacts (N-side electrode and P-side electrode) to maintain charge neutrality and continuous carrier density.

### 2. Discontinuity in Diode Conduction Switching
**Problem:** When solving the circuit equation with a capacitor filter:
$$\frac{d V_{\text{out}}}{d t} = -\frac{V_{\text{out}}}{R C} + I_{\text{rect}}$$
discrete stepping can cause output voltage overshoot or numerical oscillations when the diode switches state.
**Mitigation:** Use backward Euler or a sub-stepping loop to calculate the precise state transitions when $V_{\text{in}} > V_{\text{out}} + V_{\text{threshold}}$.

---

## Code Examples

### 1. Diode Equations (Lumped Parameter Model)
The shockley diode equation with breakdown:
```typescript
export function calculateDiodeCurrent(voltage: number, temperature = 300): number {
  const Is = 1e-12; // Saturation current
  const q = 1.602e-19;
  const k = 1.38e-23;
  const n = 1.0; // Ideality factor
  const Vt = (k * temperature) / q;
  const V_breakdown = -12.0;
  const I_breakdown_scale = 1e-3;

  if (voltage < V_breakdown) {
    // Breakdown modeling
    return -Is - I_breakdown_scale * Math.exp(-(voltage - V_breakdown) / 0.5);
  }
  return Is * (Math.exp(voltage / (n * Vt)) - 1);
}
```

### 2. Rectifier Numerical Integrator (with RC Filter)
```typescript
export interface RectifierState {
  V_out: number;
}

export function stepRectifier(
  state: RectifierState,
  V_in: number,
  dt: number,
  R: number,
  C: number,
  diodeThreshold = 0.7,
  isFullWave = true
): { V_out: number; activeDiodes: boolean[] } {
  let V_out = state.V_out;

  // Analytical check of conduction
  const V_rect = isFullWave ? Math.abs(V_in) : V_in;
  const isConducting = V_rect > V_out + diodeThreshold;

  if (isConducting) {
    // Charge phase: output follows input closely minus diode drop
    V_out = V_rect - diodeThreshold;
  } else {
    // Discharge phase through load resistor R
    const tau = R * C;
    if (tau > 0) {
      V_out *= Math.exp(-dt / tau);
    } else {
      V_out = 0;
    }
  }

  // Active diodes determination
  let activeDiodes = [false, false, false, false];
  if (isFullWave) {
    if (V_in > diodeThreshold) {
      // D1, D3 conduct in positive cycle
      activeDiodes = [true, false, true, false];
    } else if (V_in < -diodeThreshold) {
      // D2, D4 conduct in negative cycle
      activeDiodes = [false, true, false, true];
    }
  } else {
    activeDiodes = [V_in > diodeThreshold];
  }

  return { V_out, activeDiodes };
}
```

---

## Assumptions Log

- [ASSUMED] A discrete particle visualization (D-01) is expected to draw approximately 50-100 holes and electrons moving in real-time on the P and N side of the junction.
- [ASSUMED] Fixed ions in the depletion zone (D-03) will be represented as plus signs (N-side) and minus signs (P-side) appearing dynamically as the depletion width expands.
- [ASSUMED] The current active workflow does not require BJT transistors or other semiconductor components in this phase (SE-03/04/05 deferred [CITED: 15-CONTEXT.md]).

---

## Open Questions

- What are the target physical dimensions (in scale units) for the p-n junction visualization box?
  - *Recommendation:* Place the junction box centered horizontally, occupying roughly $8 \times 4$ units on screen.

---

## Environment Availability

- **Framework:** TypeScript + Vite + Canvas2D [VERIFIED: package.json]
- **Development/Build Commands:**
  - `npm run dev` (runs the local Vite server) [CITED: package.json]
  - `npm run build` (builds the project distribution assets) [CITED: package.json]

---

## Validation Architecture

1. **ASVS Input Validation:** Check slider bounds for parameters:
   - AC Frequency: $10\text{ Hz} \le f \le 200\text{ Hz}$
   - Load Resistance: $100\,\Omega \le R \le 10\,k\Omega$
   - Filter Capacitance: $0\,\mu\text{F} \le C \le 1000\,\mu\text{F}$
   - Bias Voltage: $-15\text{ V} \le V_{\text{bias}} \le 5\text{ V}$
2. **Visual Verification:**
   - Verify that the depletion width visibly shrinks and grows in sync with bias voltage changes.
   - Verify that when capacitor filter capacitance is set to zero, the output voltage waveform shows raw rectified lobes, and with high capacitance, it shows a smooth DC voltage with low ripple.

---

## Security Domain

No specific high-severity security exposures exist. Standard client-side script separation applies. All input parameters read from UI elements must be validated to avoid infinite integration loops (e.g., negative or zero time-step, negative capacitance/resistance values).

---

## Sources

- `15-CONTEXT.md` [CITED]
- `REQUIREMENTS.md` [CITED]
- `STATE.md` [CITED]
- Codebase structure of `PhysicsCanvas.ts`, `GraphModule.ts`, `EmiDiagram.ts` [VERIFIED]
