# Phase 15: PN Junction Diode & AC Rectifiers - Context

**Gathered:** 2026-06-12
**Status:** Ready for planning

<domain>
## Phase Boundary

This phase delivers the interactive simulations for semiconductor physics, specifically the p-n junction diode characteristics (SE-01) and half-wave/full-wave rectifier circuits (SE-02).
- **PN Junction Diode:** Under forward/reverse bias, visualize charge carrier drift, recombination, and depletion zone resizing. Plot I-V curves.
- **AC Rectifiers:** Half-wave and full-wave (bridge) rectifier simulations with live path visualization. Plot oscilloscope $V(t)$ telemetry.

</domain>

<decisions>
## Implementation Decisions

### Area 1: Diode Internals (SE-01)
- **D-01:** Implement an **Interactive Particle Lab** showing discrete electrons (n-type) and holes (p-type).
- **D-02:** Animate carrier drift, diffusion, and recombination near the junction interface.
- **D-03:** Dynamically resize the depletion zone width based on bias: shrinking under forward bias, widening under reverse bias.

### Area 2: AC Rectifier Circuit Layout (SE-02)
- **D-04:** Use a **Bridge Rectifier** layout (4 diodes in a diamond bridge configuration) to demonstrate full-wave rectification.
- **D-05:** Animate current routing paths matching the input AC polarity cycle. Diodes in conduction mode glow or highlight, while those in reverse bias are grayed out.

### Area 3: Telemetry Graph Layout (SE-01/SE-02)
- **D-06:** Implement a **Context-Specific Automatic Layout** inside the Graph panel:
  - In *Diode* mode: Trace the **I-V characteristic curve** with a live sweeping dot indicating the operating point (including threshold voltage and breakdown regions).
  - In *Rectifier* mode: Render a **time-series oscilloscope plot** comparing the input AC sine wave voltage $V_{\text{in}}(t)$ against the rectified output voltage $V_{\text{out}}(t)$.

### the agent's Discretion
- Selection of colors for electrons (e.g., cyan/blue) and holes (e.g., orange/red).
- Visual UI controls placement for adjusting diode/rectifier parameters (e.g., AC input frequency, load resistance, filter capacitance, temperature/doping level if any).

</decisions>

<specifics>
## Specific Ideas
- The depletion zone should display fixed positive ions (donor atoms in N-side) and negative ions (acceptor atoms in P-side) to visually explain the internal electric field.
- Active current path in the rectifier bridge should have moving charge symbols or pulsing arrows to clearly indicate flow direction.

</specifics>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**
- `.planning/ROADMAP.md` (Phase 15 goals and success criteria)
- `.planning/REQUIREMENTS.md` (SE-01, SE-02 requirements)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `PhysicsCanvas` (`src/lib/PhysicsCanvas.ts`): Handles general drawing scale, screen transform coordinates, grid/axis utilities, and theme colors.
- `GraphModule` (`src/lib/diagrams/GraphModule.ts`): Unified graph plotter for real-time physics parameters and oscilloscope views.

### Established Patterns
- Preset structure: Presets are registered in `src/main.ts` with custom configuration types.
- Diagram lifecycle: Implements `setConfig`, `resetState`, `step(dt)`, and `draw()` methods.
- State-history buffer: Standardized 500-point limit array history for smooth canvas plotting.

### Integration Points
- Add a new diagram class `SemiDiagram` under `src/lib/diagrams/SemiDiagram.ts`.
- Hook dragging controls, sliders, and buttons inside `src/main.ts` corresponding to `activeConfig.type === 'semiconductor'` or `type === 'semi'`.

</code_context>

<deferred>
## Deferred Ideas
- Zener diode regulation, solar cells, and LED visualizers are deferred to Phase 16.
- BJT common-emitter and logic gates are deferred to Phase 17 and Phase 18 respectively.

</deferred>

---

*Phase: 15-pn-junction-ac-rectifiers*
*Context generated: 2026-06-12*
