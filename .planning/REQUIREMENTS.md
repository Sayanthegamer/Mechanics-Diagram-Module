# Requirements: Milestone v7.0 (Electromagnetic Induction & Advanced AC)

**Defined:** 2026-06-12
**Core Value:** To deliver mathematically, physically, and geometrically accurate visual simulations of physics concepts with premium aesthetic styling and real-time synchronized telemetry graphs.

## v7.0 Requirements: Electromagnetic Induction & Advanced AC

### 1. Faraday's Law & Lenz's Law Lab (Motional & Induced EMF)

- [x] **EMI-01 (Motional EMF Rails):** Implement an interactive sliding conductor bar of length $L$ moving at velocity $v$ on conductive rails within a uniform magnetic field $B$.
  - Calculate motional EMF ($e = BvL$), induced current ($I = e/R$), magnetic braking force ($F_B = IL \times B$), and mechanical input power vs. electrical power dissipation.
  - Draw vectors/arrows for velocity, magnetic field (dots/crosses), induced current flow, and forces.
- [x] **EMI-02 (Moving Magnet & Coil):** Create a simulator showing a bar magnet being dragged or oscillating through a wire solenoid/coil.
  - Compute dynamic magnetic flux ($\Phi = \int B \cdot dA$) and induced EMF ($e = -N \frac{d\Phi}{dt}$) using a simplified dipole-field flux model.
  - Display current flow direction in the solenoid coil indicating Lenz's law (creating opposing magnetic poles).

### 2. AC Generator & Rotating Phasors

- [ ] **EMI-03 (AC Generator Simulation):** Implement a rotating rectangular loop of area $A$ in a uniform magnetic field $B$ rotating at angular velocity $\omega$.
  - Calculate dynamic flux ($\Phi(t) = B A \cos(\omega t)$) and sinusoidal induced EMF ($e(t) = B A \omega \sin(\omega t)$).
  - Provide interactive sliders for rotation speed, loop area, magnetic field strength, and wire turns.
- [ ] **EMI-04 (Phasor Telemetry Plotter):** Add a real-time synchronized phasor diagram (rotating vector) alongside the sine wave time-series graph of flux, EMF, and current.

### 3. Mutual Induction & Transformers

- [ ] **EMI-05 (Transformer Core Model):** Build a schematic representation of a transformer with primary and secondary coils wrapped around an iron core.
  - Support setting primary turns ($N_p$), secondary turns ($N_s$), input AC voltage, and frequency.
  - Calculate secondary output voltage ($V_s = V_p \frac{N_s}{N_p}$) and current ratio ($I_s = I_p \frac{N_p}{N_s}$) assuming ideal or adjustable coupling efficiency.
  - Show real-time alternating magnetic flux loops traveling through the core.

## Out of Scope

- Full 3D finite-element Maxwell equations solvers (all fields are analytically or numerically integrated on discrete 2D/3D grids).
- Real-world parasitic losses like core hysteresis/eddy current heating curves, except basic coupling efficiency percentage slider.
- Complex circuit network topologies in the transformer solver (focused purely on primary-secondary transfer).

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| EMI-01 | Phase 13 | Complete |
| EMI-02 | Phase 13 | Complete |
| EMI-03 | Phase 14 | Pending |
| EMI-04 | Phase 14 | Pending |
| EMI-05 | Phase 14 | Pending |

**Coverage:**
- v7.0 requirements: 5 total
- Mapped to phases: 5
- Unmapped: 0 ✓
