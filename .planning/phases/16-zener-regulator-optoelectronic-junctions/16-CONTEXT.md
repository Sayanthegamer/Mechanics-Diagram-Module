# Phase 16: Zener Regulator & Optoelectronic Junctions - Context

**Gathered:** 2026-06-13
**Status:** Ready for planning

<domain>
## Phase Boundary

This phase delivers interactive visual simulations for two main categories of semiconductor junctions:
1. **Zener Diode Regulator (SE-03):** Modeling voltage regulation under sweeping input voltages and load resistances. The simulation must visualize current levels and show how output voltage stabilizes once Zener breakdown voltage ($V_Z$) is exceeded.
2. **Optoelectronic Junctions (SE-04):**
   - **LED:** Visualize forward-bias charge carrier recombination releasing colored photon particles moving outward.
   - **Solar Cell:** Visualize incident light rays generating electron-hole pairs inside the depletion region, which then drift to opposite electrodes, and trace power generation in the IV fourth quadrant under load sweeps.

</domain>

<decisions>
## Implementation Decisions

### Zener Regulator Circuit (SE-03)
- **D-01:** **Dynamic Branch Currents:** Draw a circuit schematic with moving current dots in three branches (source resistor $I_S$, Zener diode $I_Z$, and load resistor $I_L$) whose speeds are proportional to current levels, accompanied by numeric live readouts.
- **D-02:** **Voltage Regulation Telemetry:** Render a real-time double-channel oscilloscope graph plotting input AC/DC voltage $V_{\text{in}}(t)$ and regulated output voltage $V_{\text{out}}(t)$ simultaneously, demonstrating voltage clamping.
- **D-03:** **Adjustable Zener Voltage ($V_Z$):** Provide a sidebar slider to adjust $V_Z$ from $3.0\text{V}$ to $10.0\text{V}$ to show how the voltage regulation ceiling changes.
- **D-04:** **Flexible Input Source:** Allow testing Zener regulation using both an adjustable DC input slider (varying $0\text{V}$ to $15\text{V}$ manually) and an AC input preset toggle.

### LED Lab (SE-04)
- **D-05:** **Photon Particles Animation:** Animate colored photon dots that shoot/fly outward from the junction interface when recombination occurs.
- **D-06:** **Dynamic Color Bandgap:** Provide a dropdown selection for LED colors (Red, Green, Blue) that shifts the forward knee voltage ($1.8\text{V}$, $2.2\text{V}$, and $3.0\text{V}$ respectively) and changes the emitted photon color.
- **D-07:** **Knee-Shifting IV Telemetry:** Plot the LED diode I-V graph, showing the threshold knee voltage shifting dynamically based on the selected color.
- **D-08:** **Adjustable Doping and Bias:** Let users vary forward bias voltage and doping levels (which controls particle density and recombination/emission frequency).

### Solar Cell Lab (SE-04)
- **D-09:** **Incident Light & EHP Spawning:** Draw incoming light rays hitting the junction, spawning electron-hole pairs inside the depletion region that separate and drift in opposite directions under the built-in electric field.
- **D-10:** **Quadrant IV I-V Graph:** Plot the solar cell I-V curve, which shifts down into the fourth quadrant (power generation) as light intensity increases, indicating short-circuit current ($I_{\text{sc}}$) and open-circuit voltage ($V_{\text{oc}}$).
- **D-11:** **Light Properties Control:** Provide sliders to adjust light intensity ($0-100\%$) and light wavelength (supporting cutoff photoelectric bandgap threshold logic).
- **D-12:** **External Resistor Sweep:** Include an adjustable load resistance slider ($R_{\text{load}}$) to calculate real-time current, voltage, and power output ($P = I \times V$), demonstrating maximum power point (MPP) tracking.

### the agent's Discretion
- Visual styling of Zener diode schematic symbol, LED housing, and solar cell light source graphics.
- Precise HSL color selections for photons matching Red, Green, and Blue wavelengths.
- Particle rendering speeds and maximum count thresholds to avoid performance drops.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**
- `.planning/ROADMAP.md` (Phase 16 scope, dependencies, and success criteria)
- `.planning/REQUIREMENTS.md` (SE-03, SE-04 specifications)
- `src/lib/diagrams/SemiDiagram.ts` (Existing semiconductor drawing framework, solvers, and particle systems)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `SemiDiagram` (`src/lib/diagrams/SemiDiagram.ts`): Particle arrays, recombination flashes, and boundary collisions.
- `GraphModule` (`src/lib/diagrams/GraphModule.ts`): Telemetry graphing functions and YT oscilloscope setups.
- `PhysicsCanvas` (`src/lib/PhysicsCanvas.ts`): Core drawing and scaling helpers.

### Established Patterns
- Modes inside `SemiDiagram.ts` are gated by `config.mode`. Adding `'zener' | 'led' | 'solar'` modes maps directly into existing switch blocks.
- Animation frames are stepped by `stepRectifiers(dt)` and drawn by `drawRectifierCircuit()`. Zener regulator will follow a similar circuit solver loop.

### Integration Points
- Update `SemiConfig` type in `src/lib/types.ts` to support Zener/LED/Solar configurations and range parameters.
- Register presets `'semi-zener'`, `'semi-led'`, and `'semi-solar'` in `src/main.ts` with default parameter values.
- Build corresponding controls (sliders, select dropdowns) inside the sidebar initialization logic in `src/main.ts`.

</code_context>

<specifics>
## Specific Ideas
- The LED light emission should shoot photon particles outwards from the junction boundary dynamically in random directions to create an energetic, textbook-realistic glowing animation.
- The solar cell simulation should show incoming light photons as animated yellow wave packets or rays.

</specifics>

<deferred>
## Deferred Ideas
- Common Emitter BJT simulation is deferred to Phase 17.
- Logic gate sandbox is deferred to Phase 18.

</deferred>

---

*Phase: 16-zener-regulator-optoelectronic-junctions*
*Context gathered: 2026-06-13*
