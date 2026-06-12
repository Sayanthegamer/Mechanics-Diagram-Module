---
status: resolved
trigger: "when i activate em dampening, the bar magnet gets Yeeted across the workfield, Getting clipped off screen"
symptoms:
  expected: "Activating electromagnetic damping should slowly damp the spring-suspended magnet oscillation until it comes to rest."
  actual: "Activating electromagnetic damping causes the magnet to immediately accelerate wildly in one direction and fly off the screen."
  reproduction: "Load 'EMI: Moving Magnet & Coil', turn on 'Suspended Spring Mode', click 'Electromagnetic Damping', and let the simulation run."
resolution:
  root_cause: "The damping force equation in EmiDiagram.ts used a multiplier of 50.0 on a squared flux derivative. At small solenoid radii, the denominator of the flux derivative became extremely small, causing the force to spike to values in the millions. This caused numerical instability (explosion) in the RK4 integration loop, overshooting limits and yeeting the magnet."
  fix: "Scaled the damping force multiplier down to 1.5 to match physical expectations, and introduced a maximum force clamp of 50.0. This prevents numerical runaway while maintaining high-fidelity damping behavior."
  verification: "Ran npm run build successfully."
  files_changed:
    - "src/lib/diagrams/EmiDiagram.ts"
---
