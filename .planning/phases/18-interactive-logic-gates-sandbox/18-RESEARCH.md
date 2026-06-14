# Phase 18: Interactive Logic Gates Sandbox Research

**Researched:** 2026-06-13
**Domain:** Frontend Physics / Semiconductor Diagram Simulation
**Confidence:** HIGH

## User Constraints

### Decisions: Locked choices
- **D-01:** Drag-and-drop toolbox: Users drag gates (AND, OR, NOT, NAND, NOR, XOR) from a visual toolbox/tray onto the canvas grid.
- **D-02:** Drag-to-wire: Click and drag from any terminal node (input/output) to another terminal node, showing a live wire tracing the mouse during drag.
- **D-03:** Draggable Sandbox Components: Represent input switches (toggle High/Low on click) and output bulbs (glow when High) as draggable components in the toolbox. This allows arbitrary circuit shapes and sizes.
- **D-04:** Grid Snap & Delete Key: Component centers snap to a grid (e.g., 20px) during drag. Selected components or wires show a highlight and can be deleted via a delete icon in the sidebar or by pressing Backspace/Delete.
- **D-05:** Full Topological Solver: A graph traversal solver evaluates the custom circuit for all $2^N$ combinations of all active input switches, dynamically rendering a complete truth table for any custom circuit the user designs.
- **D-06:** Limit to 4 inputs (max 16 rows): If the circuit has more than 4 input switches, show a warning and only display the single active state row rather than all combinations. This prevents UI overflow and performance lag.
- **D-07:** Multi-column Outputs: Dynamically append a column to the truth table for each output bulb present in the circuit (e.g. columns for 'Sum' and 'Carry' in a half-adder preset).
- **D-08:** Real-time Active Row Highlighting: Highlight the row matching the current input states in real-time (e.g. using a subtle semi-transparent background/border glow). This connects the live schematic state directly to the truth table.
- **D-09:** Multi-channel Stacked Plot: Stack multiple horizontal axes vertically on the secondary canvas (one for each input switch and output bulb). The square waveforms scroll continuously to the left in real-time, showing simultaneous state transitions.
- **D-10:** Auto-Track All I/O: Automatically plot rows for all active input switches and output bulbs currently placed in the workspace (with a scrollbar if they exceed e.g. 5 signals).
- **D-11:** Fixed 10-Second Window: Display a rolling 10-second history. This provides a good balance between seeing transition patterns and keeping updates fast.
- **D-12:** Freeze Timeline Scrolling: The scrolling stops when the simulation is paused, but clicking switches still shows the instant state updates at the rightmost edge.
- **D-13:** Support Clocks & Delayed Feedback: Provide a Clock source component that toggles at a frequency slider value. Support feedback loops (like SR-latches) by evaluating the graph with a small step delay, preventing browser-freezing infinite recursion.
- **D-14:** 0.2 Hz to 5.0 Hz Clock Range: Clock component toggling frequency can be controlled via a slider, allowing slow and easily traceable transitions.
- **D-15:** Toggle State Every Frame: Let feedback loops oscillate at the simulation update rate (e.g., 60fps) if they form astable oscillators (like a NOT ring oscillator). Render this as a fast-flickering signal or alternating pattern.
- **D-16:** Sandbox Presets: Include 'Basic Gates Demo', 'Half-Adder (Combinational)', 'SR-Latch (Sequential)', and '3-Input Majority Vote'. This gives students excellent starting points to understand both combinational and sequential designs.

### the agent's Discretion
- Styling details of gate shapes (ANSI standard symbol outlines: D-shape for AND, curved for OR, triangle for NOT).
- Exact visual representation of active vs. inactive wires (high signal glows amber/amber-red, low signal is neutral grey).
- Implementation details of the graph traversal/feedback solver.

### Deferred Ideas
- None — discussion stayed within phase scope.

---

## Summary

The objective for Phase 18 is to construct an interactive logic gates sandbox that allows users to place standard gates (AND, OR, NOT, etc.), switches, and bulbs, and wire them together on a grid. This is a complex module that will act both as a visual schematic editor on an HTML5 canvas and as an electronic logic simulator providing truth tables and dynamic timing diagram outputs. The phase will be primarily implemented in TypeScript by defining a new class structure (e.g., `SemiLogicDiagram`) leveraging existing utilities like `PhysicsCanvas` and `GraphModule`.

Because the simulation must handle arbitrarily wired circuits, including combinational logic and sequential feedback (like an SR latch or ring oscillator), a tick-based or delta-time-based logic solver algorithm is highly recommended. Using a single topological sort won't suffice for recursive graphs (feedback loops). Instead, simulate node evaluation continuously or per-tick, maintaining node states in memory to allow safe propagation of logic signals without stack overflows.

## Architectural Responsibility Map

- **`PhysicsCanvas` (Base):** Continues to manage the global animation loop, origin translation, user zoom/pan, and coordinate scaling.
- **`SemiLogicDiagram`:** The primary implementation class. Manages the array of components (nodes) and wires (edges). It handles all user interactions (drag, drop, wiring, grid snap, deleting).
- **Logic Solver (Internal to SemiLogicDiagram):** Responsible for executing standard boolean operations at each simulation tick. It reads states from incoming wires, evaluates the logical function for the gate, and updates output pins. Also computes truth tables (up to $2^4$ combinations) when the circuit changes.
- **`GraphModule` (Secondary Display):** Responsible for rendering the dynamic 10-second rolling waveforms. It will map output states (1/0) into a stacked strip chart for multi-channel I/O signals.
- **Sidebar UI (HTML/CSS):** Renders the draggable toolbox tray, real-time truth table matrix, clock frequency sliders, and controls. Follows spacing (multiples of 4, grid snap 20px) and typography from `18-UI-SPEC.md`.

## Standard Stack

- **Core:** Vanilla TypeScript, HTML5 Canvas 2D API.
- **Supporting:** `src/lib/PhysicsCanvas.ts`, `src/lib/diagrams/GraphModule.ts`.
- **Alternatives:** None. We adhere strictly to the established Vanilla TS structure without React/Vue.
- **Installation/Versions:** Existing standard Vite + TS environment. No external dependencies needed.

## Package Legitimacy Audit

No external packages. Standard DOM and Canvas APIs only.

## Architecture Patterns

- **Node/Edge Graph Model:**
  Represent the circuit as a collection of `LogicNode` objects (Gates, Switches, Bulbs, Clocks) and `LogicWire` objects. A Node has an array of input pins and output pins. A Wire connects a specific output pin to an input pin.
- **Evaluation Loop (Tick-based):**
  At 60 FPS, update each `LogicWire` value based on the source output pin. Then evaluate each `LogicNode` based on its inputs to determine its new output states. This inherent 1-frame delay correctly simulates sequential propagation and safely handles astable oscillators.
- **ANSI Shapes:**
  Use standard `CanvasRenderingContext2D` paths:
  - AND: Rectangular left, semicircular right.
  - OR: Curved left side, two intersecting curves to a point on the right.
  - NOT: Triangle with a small circle (inversion bubble) at the tip.

## Don't Hand-Roll

- Do not hand-roll a separate scrolling graph implementation. Use or extend the existing `GraphModule`.
- Do not build a custom physics collision engine; simple bounding box (AABB) checks or radius checks for mouse clicks/wiring are sufficient.

## Common Pitfalls

- **Performance Issues with Truth Tables:** Generating truth tables for $>4$ inputs (e.g., $2^6 = 64$ rows) can overwhelm the UI. Follow constraint **D-06** and strictly limit full table generation to circuits with $\le 4$ switches.
- **Coordinate Mismatches:** Canvas interaction must map `clientX`/`clientY` through the `PhysicsCanvas` transformation matrix (considering pan/zoom) to get correct logical world coordinates for drag-and-drop.
- **Hit Detection Margins:** Terminal nodes (input/output pins) for wiring must have a generous hit radius (e.g., $10\text{px}$) to make click-and-drag wiring intuitive for users.

## Code Examples

**Basic Node Evaluation Setup (Tick-Based):**
```typescript
interface LogicNode {
  type: 'AND' | 'OR' | 'NOT' | 'SWITCH' | 'BULB';
  inputs: (boolean | null)[];
  output: boolean;
  evaluate(): void;
}

// Tick function called 60 times a second
function simulateTick(nodes: LogicNode[], wires: LogicWire[]) {
  // 1. Transfer signals along wires
  for (const wire of wires) {
      wire.targetNode.inputs[wire.targetPinIndex] = wire.sourceNode.output;
  }
  // 2. Evaluate all nodes
  for (const node of nodes) {
      node.evaluate();
  }
}
```

## State of the Art

Many online logic simulators (like Logisim or Falstad) rely on similar node-edge architectures, often using sparse matrix techniques for analog circuits. Since this is purely digital boolean logic, standard tick-based boolean propagation is the most stable and performant solution for an interactive, educational web app.

## Assumptions Log

- Assumes `GraphModule` can accept stacked configurations (multiple channels). If not, we will stack multiple canvases or modify `GraphModule` to handle multiple offsets.
- Assumes maximum clock frequency is low enough (max 5.0 Hz per D-14) that 60fps evaluation has more than enough resolution to capture all state transitions without aliasing.

## Open Questions (RESOLVED)

- None blocking.

## Environment Availability

Available within the current codebase.

## Validation Architecture

The phase should be validated by building an SR latch circuit. If the circuit stabilizes and the state holds indefinitely, and toggling the S or R switch accurately flips the state without freezing the browser, the sequential simulation logic passes.

## Security Domain

No specific security threats outside of general XSS (ensure preset labels are safely injected or defined statically).

## Sources

- `.planning/phases/18-interactive-logic-gates-sandbox/18-CONTEXT.md`
- `.planning/phases/18-interactive-logic-gates-sandbox/18-UI-SPEC.md`
- Codebase inspection (`types.ts`, `CircuitDiagram.ts`).

## Metadata

Prepared by gsd-phase-researcher subagent.
