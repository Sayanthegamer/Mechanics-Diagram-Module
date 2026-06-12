# Phase 14 Context: AC Generator & Transformers

## Overview
Implementation context, architecture choices, and design agreements for Phase 14.

## Decisions

### 1. Presentation & Modes
- **Layout:** Sidebar toggle switches between two modes:
  - `generator`: AC Generator Simulator
  - `transformer`: Mutual Induction Core Simulator
- **Canvas:** Single Canvas2D. For `generator`, we will implement a lightweight 3D coordinate projection to show the rotating loop in isometric perspective. For `transformer`, we will use 2D schematic layouts with particle flows and stray field line paths.

### 2. AC Generator Simulation (3D Isometric + Phasor Diagram)
- **Physics Solver:**
    - Angle of rotation: $\theta(t) = \theta_0 + \omega \cdot t$ (rad).
    - Magnetic Flux: $\Phi(t) = B \cdot A \cdot N \cdot \cos(\theta(t))$.
    - Induced EMF: $e(t) = - \frac{d\Phi}{dt} = B \cdot A \cdot N \cdot \omega \cdot \sin(\theta(t))$.
- **Visuals (Physics Canvas):**
    - 3D Projected rectangular loop rotating about an axial shaft.
    - Two circular slip rings on the shaft with fixed brush contact blocks.
    - Magnet poles: Left North (Red block) and Right South (Blue block) creating a horizontal uniform magnetic field.
- **Visuals (Graph Canvas - Phasor Plot):**
    - Left side: 2D Phasor plot showing a rotating circle with three vectors: Flux (Cyan), EMF (Amber), and Current (Yellow).
    - Right side: Scrolling time-series waveforms. Horizontal dashed lines connect the phasor tips to the corresponding sine wave values at the current time step.

### 3. Mutual Induction Core Simulator (Transformer)
- **Physics Solver:**
    - Primary input AC voltage: $V_p(t) = V_{p0} \sin(2\pi f \cdot t)$.
    - Ideal Voltage ratio: $V_s(t) = V_p(t) \cdot \frac{N_s}{N_p} \cdot \eta$ where $\eta$ is coupling efficiency (0.0 to 1.0).
    - Ideal Current ratio: $I_s(t) = I_p(t) \cdot \frac{N_p}{N_s} \cdot \eta$.
- **Visuals:**
    - Rectangular grey iron core structure.
    - Primary coils (copper wire coils wrapped around the left vertical leg).
    - Secondary coils (copper wire coils wrapped around the right vertical leg).
    - Flux flow: Small glowing blue particles moving along the rectangular path of the core. Flow velocity and brightness scale sinusoidally with $V_p(t)$.
    - Leakage: If coupling efficiency $\eta < 1.0$, draw stray magnetic field loops (faint red curves) escaping from the primary coil into the air instead of passing through to the secondary limb.

## UI Controls
- Mode Selector (AC Generator / Transformer Core)
- Mode-specific sidebar sliders:
  - AC Generator: Rotation Speed $\omega$, Loop Area $A$, Magnetic Field $B$, Coil Turns $N$.
  - Transformer: Primary Turns $N_p$, Secondary Turns $N_s$, Coupling Efficiency $\eta$, AC Input Frequency $f$.
