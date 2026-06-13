# Phase 18: Interactive Logic Gates Sandbox - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-13
**Phase:** 18-interactive-logic-gates-sandbox
**Areas discussed:** Workspace Interaction, Truth Table Scope, Timing Diagrams, Sequential Logic & Clock

---

## Workspace Interaction

### Question 1: How should users add new logic gates to the workspace?

| Option | Description | Selected |
|--------|-------------|----------|
| Drag-and-drop from a toolbox | Users drag gates (AND, OR, NOT, NAND, NOR, XOR) from a visual toolbox/tray onto the canvas grid. | ✓ |
| Click-to-place | Click a gate type in the toolbox to select it, then click anywhere on the canvas to place it. | |
| Sidebar 'Add' buttons | Click buttons in the sidebar parameters panel that spawn gates at the center of the canvas. | |

**User's choice:** Drag-and-drop from a toolbox

### Question 2: How should connections (wires) be created between gates?

| Option | Description | Selected |
|--------|-------------|----------|
| Drag-to-wire | Click and drag from any terminal node (input/output) to another terminal node, showing a live wire tracing the mouse during drag. | ✓ |
| Click-to-connect | Click a start terminal node, then click an end terminal node to create a wire. | |
| You decide | Agent's discretion | |

**User's choice:** Drag-to-wire

### Question 3: How should input toggles and output indicator bulbs be represented in the workspace?

| Option | Description | Selected |
|--------|-------------|----------|
| Draggable Sandbox Components | Represent input switches (toggle High/Low on click) and output bulbs (glow when High) as draggable components in the toolbox. This allows arbitrary circuit shapes and sizes. | ✓ |
| Fixed-Position Rails | Keep input switches fixed on the left sidebar/canvas border and output bulbs fixed on the right border. | |
| You decide | Agent's discretion | |

**User's choice:** Draggable Sandbox Components

### Question 4: How should grid alignment and component deletion be handled?

| Option | Description | Selected |
|--------|-------------|----------|
| Grid Snap & Delete Key | Component centers snap to a grid (e.g., 20px) during drag. Selected components or wires show a highlight and can be deleted via a delete icon in the sidebar or by pressing Backspace/Delete. | ✓ |
| Freeform Drag & Hover Delete | Smooth freeform dragging with no grid snapping. Components are deleted via an overlay 'X' button that appears on hover. | |
| You decide | Agent's discretion | |

**User's choice:** Grid Snap & Delete Key

---

## Truth Table Scope

### Question 1: How should the dynamic truth table be generated?

| Option | Description | Selected |
|--------|-------------|----------|
| Full Topological Solver | A graph traversal solver evaluates the custom circuit for all 2^N combinations of all active input switches, dynamically rendering a complete truth table for any custom circuit the user designs. | ✓ |
| Active Preset Only | Only show the truth table for pre-defined presets (e.g. half-adder, single gate). If the user builds a custom circuit, the truth table is disabled or displays a message. | |
| You decide | Agent's discretion | |

**User's choice:** Full Topological Solver

### Question 2: What is the maximum number of inputs supported for dynamic truth table generation?

| Option | Description | Selected |
|--------|-------------|----------|
| Limit to 4 inputs (max 16 rows) | If the circuit has more than 4 input switches, show a warning and only display the single active state row rather than all combinations. This prevents UI overflow and performance lag. | ✓ |
| Limit to 3 inputs (max 8 rows) | Simplifies the UI. If > 3 inputs, only show the active state row. | |
| No limit | Always calculate and show a scrollable list of all combinations (up to e.g. 8 inputs/256 rows). | |

**User's choice:** Limit to 4 inputs (max 16 rows)

### Question 3: How should multiple output bulbs be represented in the truth table?

| Option | Description | Selected |
|--------|-------------|----------|
| Multi-column Outputs | Dynamically append a column to the truth table for each output bulb present in the circuit (e.g. columns for 'Sum' and 'Carry' in a half-adder preset). | ✓ |
| Single Active Output | The truth table only shows one output column at a time, corresponding to the currently selected or hovered output bulb. | |
| You decide | Agent's discretion | |

**User's choice:** Multi-column Outputs

### Question 4: Should the row in the truth table corresponding to the current input states be highlighted?

| Option | Description | Selected |
|--------|-------------|----------|
| Real-time Active Row Highlighting | Highlight the row matching the current input states in real-time (e.g. using a subtle semi-transparent background/border glow). This connects the live schematic state directly to the truth table. | ✓ |
| No Highlighting | The truth table remains static and does not visually indicate which row is the active state. | |
| You decide | Agent's discretion | |

**User's choice:** Real-time Active Row Highlighting

---

## Timing Diagrams

### Question 1: How should the timing diagram waveforms be rendered?

| Option | Description | Selected |
|--------|-------------|----------|
| Multi-channel Stacked Plot | Stack multiple horizontal axes vertically on the secondary canvas (one for each input switch and output bulb). The square waveforms scroll continuously to the left in real-time, showing simultaneous state transitions. | ✓ |
| Single Focused Channel | Render a single large waveform graph showing only the logic level history of the currently hovered or selected gate/terminal. | |
| You decide | Agent's discretion | |

**User's choice:** Multi-channel Stacked Plot

### Question 2: Which signals should be tracked in the timing diagram?

| Option | Description | Selected |
|--------|-------------|----------|
| Auto-Track All I/O | Automatically plot rows for all active input switches and output bulbs currently placed in the workspace (with a scrollbar if they exceed e.g. 5 signals). | ✓ |
| Selectable Probes | Provide a 'Probe' tool in the sandbox that users can place on any wire or gate output to select which specific signals appear in the timing diagram. | |
| You decide | Agent's discretion | |

**User's choice:** Auto-Track All I/O

### Question 3: What time window duration should the timing diagram display?

| Option | Description | Selected |
|--------|-------------|----------|
| Fixed 10-Second Window | Display a rolling 10-second history. This provides a good balance between seeing transition patterns and keeping updates fast. | ✓ |
| Adjustable Time Window | Add a slider in the parameters sidebar to change the history scale from 2 seconds to 30 seconds. | |
| You decide | Agent's discretion | |

**User's choice:** Fixed 10-Second Window

### Question 4: What should happen to the timing diagram when the simulation is paused?

| Option | Description | Selected |
|--------|-------------|----------|
| Freeze Timeline Scrolling | The scrolling stops when the simulation is paused, but clicking switches still shows the instant state updates at the rightmost edge. | ✓ |
| Continuous Scrolling | The time axis keeps scrolling, showing flat lines for all signals during the pause. | |
| You decide | Agent's discretion | |

**User's choice:** Freeze Timeline Scrolling

---

## Sequential Logic & Clock

### Question 1: Should we support Clock sources and feedback loops (like flip-flops/latches)?

| Option | Description | Selected |
|--------|-------------|----------|
| Support Clocks & Delayed Feedback | Provide a Clock source component that toggles at a frequency slider value. Support feedback loops (like SR-latches) by evaluating the graph with a small step delay, preventing browser-freezing infinite recursion. | ✓ |
| Combinational Only (Feedforward) | Restrict circuits to feedforward DAGs (no feedback loops allowed). Do not provide Clock sources. Any feedback loops will show a 'Loop detected' warning and disable output. | |
| You decide | Agent's discretion | |

**User's choice:** Support Clocks & Delayed Feedback

### Question 2: What frequency range should the Clock component support?

| Option | Description | Selected |
|--------|-------------|----------|
| 0.2 Hz to 5.0 Hz | Slow enough to easily trace transitions and state propagation in real-time on the canvas and timing diagram. | ✓ |
| 1.0 Hz to 20.0 Hz | Faster clock speeds, useful for seeing denser square waves in the scrolling timing diagram. | |
| You decide | Agent's discretion | |

**User's choice:** 0.2 Hz to 5.0 Hz

### Question 3: How should rapid oscillations in feedback loops (e.g. NOT gate feedback) be handled?

| Option | Description | Selected |
|--------|-------------|----------|
| Toggle State Every Frame | Let it toggle at the simulation update rate (e.g., 60fps). Render this as a fast-flickering signal or alternating pattern. This is physically accurate for basic propagation-delay models. | ✓ |
| Cap Toggle Frequency | If a component oscillates faster than e.g. 10 Hz, cap the rendering toggle rate (or average it to 0.5 duty cycle) to prevent visual flashing fatigue. | |
| You decide | Agent's discretion | |

**User's choice:** Toggle State Every Frame

### Question 4: What pre-configured circuit presets should we include?

| Option | Description | Selected |
|--------|-------------|----------|
| Sandbox Presets | Include 'Basic Gates Demo', 'Half-Adder (Combinational)', 'SR-Latch (Sequential)', and '3-Input Majority Vote'. This gives students excellent starting points to understand both combinational and sequential designs. | ✓ |
| Gates Demo Only | Just load a single gate demonstration. Users build all complex circuits from scratch. | |
| You decide | Agent's discretion | |

**User's choice:** Sandbox Presets

---

## the agent's Discretion
- Visual outline representation details of gate shapes.
- Precise wire colors for logic high (e.g. glowing amber/green) vs. low (dark grey).
- Implementation mechanics of graph evaluation algorithms.

## Deferred Ideas
- None — discussion stayed within phase scope.
