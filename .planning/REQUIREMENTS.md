# Requirements: Milestone v8.0 (Semiconductor Electronics & Logic Gates)

**Defined:** 2026-06-12
**Core Value:** To deliver mathematically, physically, and geometrically accurate visual simulations of physics concepts with premium aesthetic styling and real-time synchronized telemetry graphs.

## v8.0 Requirements: Semiconductor Electronics & Logic Gates

### 1. PN Junction Devices

*   [ ] **SE-01 (PN Junction Diode):** Implement a p-n junction diode visual lab with forward and reverse bias controls.
    *   Animate charge carrier recombination and depletion layer width shrinking/expanding.
    *   Plot real-time I-V characteristics tracing threshold knee voltage and reverse breakdown voltage.
*   [ ] **SE-02 (AC Rectifiers):** Create half-wave and full-wave rectifier circuit animations.
    *   Show current flows through diodes dynamically switching based on AC input cycle.
    *   Plot input sinusoidal AC voltage alongside rectified half/full DC output telemetry.
*   [ ] **SE-03 (Zener Regulator):** Model a Zener diode voltage regulator circuit.
    *   Maintain stable output voltage under varying input voltage and load resistances.
    *   Show current levels through the source resistor, Zener diode, and load resistor.
*   [ ] **SE-04 (Optoelectronics):** Build LED and Solar Cell junction animations.
    *   *LED:* Show forward-bias recombination releasing colored photons.
    *   *Solar Cell:* Show incident light generating electron-hole pairs separating at the junction boundary.

### 2. Junction Transistors

*   [ ] **SE-05 (Junction Transistor):** Simulate a Bipolar Junction Transistor (BJT) in Common Emitter configuration.
    *   Animate base/emitter/collector currents ($I_B, I_E, I_C$) flowing through the npn/pnp layers.
    *   Plot Input characteristics ($I_B$ vs. $V_{BE}$ for various $V_{CE}$) and Output characteristics ($I_C$ vs. $V_{CE}$ for various $I_B$).

### 3. Logic Gates

*   [ ] **SE-06 (Logic Gates Sandbox):** Create an interactive logic gates workspace.
    *   Include AND, OR, NOT, NAND, NOR, and XOR gates.
    *   Provide clickable inputs toggling between Logic High (1) and Low (0).
    *   Display outputs using a light bulb (on/off).
    *   Render dynamic truth tables and logic timing diagrams showing high/low levels vs. time.

## Out of Scope

*   Microscopic quantum-mechanical wave function/tunneling calculations.
*   Detailed temperature-dependent drift-diffusion solver meshes (focus is purely on lumped parameter models).
*   Multistage transistor amplifier circuits or complex integrated circuits (focused on single BJT characteristics).

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| SE-01       | Phase 15 | Complete |
| SE-02       | Phase 15 | Complete |
| SE-03       | Phase 16 | Pending |
| SE-04       | Phase 16 | Pending |
| SE-05       | Phase 17 | Pending |
| SE-06       | Phase 18 | Pending |

**Coverage:**

- v8.0 requirements: 6 total
- Mapped to phases: 0
- Unmapped: 6
