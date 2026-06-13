# Phase 17: Bipolar Junction Transistor (BJT) Characteristics - Context

**Gathered:** 2026-06-13
**Status:** Ready for planning

<domain>
## Phase Boundary

This phase delivers the interactive simulation of a Bipolar Junction Transistor (BJT) in Common Emitter configuration (SE-05).
- Visualizes base, emitter, and collector currents ($I_B, I_E, I_C$) flowing npn/pnp carrier levels.
- Plots real-time Input characteristics ($I_B$ vs $V_{BE}$ for various $V_{CE}$) and Output characteristics ($I_C$ vs $V_{CE}$ for various $I_B$).

</domain>

<decisions>
## Implementation Decisions

### Area 1: Transistor Structure & Carrier Types (SE-05)
- **D-01:** Support both **NPN and PNP** transistor configurations, selectable via a dropdown menu, defaulting to NPN.
- **D-02:** Visualize discrete electrons (cyan/blue) and holes (orange/red) crossing the junction layers. Emitter is heavily doped with high carrier density; Base is extremely thin and lightly doped, showing minor recombination; Collector is moderately doped and wide.

### Area 2: Schematic View vs. Carrier Lab (SE-05)
- **D-03:** Provide a toggle switch between:
  1. **Physical Semiconductor Lab:** Shows the Emitter, Base, and Collector semiconductor blocks (with depletion widths) and moving carriers.
  2. **Circuit Schematic View:** Shows a standard BJT symbol, base resistor ($R_B$), collector resistor ($R_C$), and DC voltage supplies, with moving current dots on wires.

### Area 3: Telemetry Graph Selection (SE-05)
- **D-04:** Provide a toggle switch or tabs inside the graph card to switch between:
  - **Input Characteristics:** Plot $I_B$ (mA) vs. $V_{BE}$ (V) with multiple curves for different $V_{CE}$ values.
  - **Output Characteristics:** Plot $I_C$ (mA) vs. $V_{CE}$ (V) with multiple curves for different $I_B$ values.

### Area 4: Interactive Parameter Controls (SE-05)
- **D-05:** Provide sidebar sliders for:
  - Base-Emitter bias voltage source $V_{BB}$ ($0\text{V}$ to $6\text{V}$)
  - Collector-Emitter supply voltage source $V_{CC}$ ($0\text{V}$ to $15\text{V}$)
  - Transistor Current Gain $\beta$ ($50$ to $300$)

### the agent's Discretion
- Visual representation details of BJT schematic symbols and layer sizes.
- Carrier recombination rates inside the thin Base layer.
- Exact math models for current calculations (Ebers-Moll model or simplified active/saturation equations).

</decisions>

<specifics>
## Specific Ideas
- The thin base region should clearly demonstrate why the collector current is so large: most carriers injected from the emitter sweep across the base and are collected, with only a tiny fraction recombining in the base to form base current.

</specifics>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**
- `.planning/ROADMAP.md` (Phase 17 goals and success criteria)
- `.planning/REQUIREMENTS.md` (SE-05 requirement details)
- `src/lib/diagrams/SemiDiagram.ts` (Existing semiconductor drawing framework)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `SemiDiagram` (`src/lib/diagrams/SemiDiagram.ts`): Reusable particle simulation engine, drawing coordinates, and current dots helpers.
- `GraphModule` (`src/lib/diagrams/GraphModule.ts`): Graph plotting helper.

### Established Patterns
- New modes gate step and draw methods inside `SemiDiagram.ts`.
- Presets are registered in `src/main.ts`.

### Integration Points
- Add `'semi-bjt'` preset and extend configurations in `types.ts` and `main.ts`.

</code_context>

<deferred>
## Deferred Ideas
- Multi-transistor circuits (e.g. amplifiers) and logic gates are deferred to Phase 18 and beyond.

</deferred>

---

*Phase: 17-bipolar-junction-transistor-bjt-characteristics*
*Context gathered: 2026-06-13*
