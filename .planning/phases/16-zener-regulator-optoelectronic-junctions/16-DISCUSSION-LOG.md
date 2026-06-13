# Phase 16: Zener Regulator & Optoelectronic Junctions - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-13
**Phase:** 16-zener-regulator-optoelectronic-junctions
**Areas discussed:** Zener Regulator Schematic & Telemetry, LED Lab, Solar Cell Lab

---

## Zener Regulator Schematic & Telemetry

| Option | Description | Selected |
|--------|-------------|----------|
| Dynamic schematic | Current dots move in three branches (source, Zener, load) with speeds proportional to current levels, alongside live numeric readouts. | ✓ |
| Static schematic | Current levels displayed via text overlays only, with no moving current dots. | |

| Option | Description | Selected |
|--------|-------------|----------|
| Time-series graph | Input voltage Vin(t) and regulated output Vout(t) plotted together, showing stabilization when Vin exceeds Vz. | ✓ |
| Zener I-V Curve | Theoretical I-V characteristic curve (with breakdown region) and a live sweep dot showing the current operating point. | |
| Toggleable Graph | The user can toggle between the Time-series regulation plot and the Zener I-V Curve. | |

| Option | Description | Selected |
|--------|-------------|----------|
| Adjustable | User can slide Vz from 3V to 10V, allowing direct observation of how the regulated output ceiling shifts. | ✓ |
| Fixed | Set at a standard Zener breakdown voltage of 5.6V. | |

| Option | Description | Selected |
|--------|-------------|----------|
| Combined Input Source | Provide an interactive slider to adjust the DC input voltage manually, plus a preset toggle to input AC (showing half-wave ripple vs. Zener regulation). | ✓ |
| DC Input only | Simple slider to vary input voltage from 0V to 15V. | |

**User's choice:** Recommended dynamic schematic, time-series dual-plot graph, slider-adjustable Zener threshold voltage, and combined DC/AC source input settings.
**Notes:** None.

---

## LED Lab

| Option | Description | Selected |
|--------|-------------|----------|
| Flying Particle Photons | Colored dots representing photons shoot outward from the junction interface when recombination occurs. | ✓ |
| Concentric Wavefronts | Radial glowing ripples fade outward from the junction area when current is passing. | |

| Option | Description | Selected |
|--------|-------------|----------|
| Dynamic Color Band | Dropdown to select Red (1.8V threshold), Green (2.2V threshold), or Blue (3.0V threshold) that changes both emission color and physical electrical characteristics. | ✓ |
| Fixed red LED | Standard textbook red light emission and 1.8V forward threshold. | |

| Option | Description | Selected |
|--------|-------------|----------|
| Shifting I-V Curve | Display the diode I-V graph, showing the threshold knee voltage shifting dynamically (e.g. 1.8V to 3.0V) depending on selected color. | ✓ |
| Time-series Plot | Plot of bias voltage and photon emission intensity over time. | |

| Option | Description | Selected |
|--------|-------------|----------|
| Complete parameters | Bias voltage slider, doping level (controls density/recombination frequency), and color selector. | ✓ |
| Basic parameters | Bias voltage slider and color selector only. | |

**User's choice:** Flying photon particles, dropdown-adjustable LED colors (Red, Green, Blue) shifting thresholds dynamically, shifting I-V curve graphs, and complete control parameters (bias, doping, and color).
**Notes:** None.

---

## Solar Cell Lab

| Option | Description | Selected |
|--------|-------------|----------|
| Interactive generation | Light rays enter the junction, spawning electron-hole pairs that separate and drift in opposite directions under the internal field. | ✓ |
| Basic generation | Static rays with random pair spawning and drift without ray tracking. | |

| Option | Description | Selected |
|--------|-------------|----------|
| Quadrant IV Graph | I-V curve shifted into the power generation quadrant (showing I_sc and V_oc) as light intensity increases. | ✓ |
| Time-series Telemetry | Plot of generated voltage, current, and power over time. | |

| Option | Description | Selected |
|--------|-------------|----------|
| Full light controls | Intensity slider (0-100%) and Wavelength slider (showing photo-electric cutoff bandgap logic). | ✓ |
| Intensity only | Single slider adjusting input solar power. | |

| Option | Description | Selected |
|--------|-------------|----------|
| Load Resistor sweep | Adjustable external resistance slider, displaying real-time voltage and current to find the Maximum Power Point (MPP). | ✓ |
| Open/Short circuit toggles | Basic controls to toggle between open circuit (Voc) and short circuit (Isc) settings. | |

**User's choice:** Interactive generation with incoming rays, Quadrant IV power generation shift graphs, full light wavelength/intensity parameter controls, and load resistor sweeps for MPP tracking.
**Notes:** None.

---

## the agent's Discretion
- Visual schematic representation of the Zener regulatory network.
- HSL theme color definitions for photon emissions and active conduction highlights.
- Fine-tuning step intervals and coordinate offsets in the HTML canvas.

## Deferred Ideas
- Common Emitter BJT simulation is deferred to Phase 17.
- Logic gate sandbox is deferred to Phase 18.
