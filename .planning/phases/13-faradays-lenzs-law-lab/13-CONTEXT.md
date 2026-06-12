# Phase 13 Context: Faraday's & Lenz's Law Lab

## Overview
Implementation context, architecture choices, and design agreements for Phase 13.

## Decisions

### 1. Presentation & Modes
- **Layout:** Sidebar toggle switches between two distinct simulator modes:
  - `rails`: Motional EMF Rails
  - `solenoid`: Moving Magnet & Coil Solenoid
- **Canvas:** Single Canvas2D using coordinate mapping (PhysicsCanvas) to render vectors and assets.

### 2. Motional EMF Rails (Dynamic)
- **Model:**
    - Mass $m$ of conductor bar: adjustable (slider, default 0.1 kg)
    - Rails length: infinite, or bounded within viewport
    - Resistance $R$: adjustable (slider, default 1.0 $\Omega$)
    - Magnetic Field $B$: uniform along Z-axis (cross/dot symbols, slider default 1.5 T)
    - External Force $F_{ext}$: user-controllable (slider, default 0.5 N)
- **Physics Solver:**
    - RK4 integration of bar acceleration: $a(t) = \frac{F_{ext} - F_B(t)}{m}$
    - Magnetic braking force: $F_B = I \cdot L \cdot B = \frac{e}{R} \cdot L \cdot B = \frac{B \cdot v \cdot L^2 \cdot B}{R} = \frac{B^2 L^2 v}{R}$
- **Visuals:**
    - Velocity $\vec{v}$ (blue arrow)
    - External force $\vec{F}_{ext}$ (green arrow)
    - Magnetic braking force $\vec{F}_B$ (red arrow)
    - Current direction overlays (animated dots/electrons in loop)
- **Telemetry:**
    - Real-time plots: Current $I(t)$ and Power Comparison ($P_{in} = F_{ext} v$ vs. $P_{heat} = I^2 R$) showing mechanical vs. electrical power matching at terminal velocity.

### 3. Moving Magnet & Coil (Draggable + Bouncing Spring)
- **Model:**
    - Solenoid coil of $N$ turns located at $x=0$.
    - Magnet modeled as magnetic dipole. Flux $\Phi(x)$ through the coil approximated by:
      \[ \Phi(x) = \Phi_0 \frac{1}{(1 + (x/R_{coil})^2)^{3/2}} \]
      where $x$ is the magnet's position relative to the solenoid center.
    - Induced EMF: $e = -N \frac{d\Phi}{dt} = -N \frac{d\Phi}{dx} \cdot v$
    - Electromagnetic damping force: $F_d = - c_{em} \cdot v \cdot \left(\frac{d\Phi}{dx}\right)^2$ (feedback force on magnet)
- **Modes:**
    - `drag`: Magnet can be clicked and dragged along the X-axis.
    - `spring`: Magnet is connected to a spring of constant $k$, oscillating with damping. Damping includes standard air drag plus electromagnetic damping $F_d$.
- **Visuals:**
    - Magnet rendered with North (red) and South (blue) poles.
    - Solenoid coil color changes dynamically (glow intensity) to reflect current magnitude and direction, displaying temporary N/S indicators.
    - Field line loop indicators around magnet and induced dipole field.
- **Telemetry:**
    - Real-time plots: Magnetic Flux $\Phi(t)$ and Induced EMF $e(t)$.

## UI Controls
- Mode Selector (Motional EMF Rails / Moving Magnet & Coil)
- Common controls: Play/Pause, Reset, Simulation Speed.
- Mode-specific sidebar sliders:
  - Motional Rails: Applied Force, B-Field, Bar Mass, Resistance.
  - Magnet Coil: Spring Constant, Magnet Strength, Solenoid Coil Turns, Electromagnetic Damping toggle.
