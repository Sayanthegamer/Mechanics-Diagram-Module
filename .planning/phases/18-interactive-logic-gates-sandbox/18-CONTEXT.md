# Phase 18: Interactive Logic Gates Sandbox - Context

**Gathered:** 2026-06-13
**Status:** Ready for planning

<domain>
## Phase Boundary

This phase delivers the interactive logic gates sandbox (SE-06).
- Sandbox allows dragging/wiring gates (AND, OR, NOT, NAND, NOR, XOR) with clickable toggles and bulb outputs.
- Displays synchronized real-time truth tables and high/low logic level timing diagrams.

</domain>

<decisions>
## Implementation Decisions

### Area 1: Workspace Interaction
- **D-01:** Drag-and-drop toolbox: Users drag gates (AND, OR, NOT, NAND, NOR, XOR) from a visual toolbox/tray onto the canvas grid.
- **D-02:** Drag-to-wire: Click and drag from any terminal node (input/output) to another terminal node, showing a live wire tracing the mouse during drag.
- **D-03:** Draggable Sandbox Components: Represent input switches (toggle High/Low on click) and output bulbs (glow when High) as draggable components in the toolbox. This allows arbitrary circuit shapes and sizes.
- **D-04:** Grid Snap & Delete Key: Component centers snap to a grid (e.g., 20px) during drag. Selected components or wires show a highlight and can be deleted via a delete icon in the sidebar or by pressing Backspace/Delete.

### Area 2: Truth Table Scope
- **D-05:** Full Topological Solver: A graph traversal solver evaluates the custom circuit for all $2^N$ combinations of all active input switches, dynamically rendering a complete truth table for any custom circuit the user designs.
- **D-06:** Limit to 4 inputs (max 16 rows): If the circuit has more than 4 input switches, show a warning and only display the single active state row rather than all combinations. This prevents UI overflow and performance lag.
- **D-07:** Multi-column Outputs: Dynamically append a column to the truth table for each output bulb present in the circuit (e.g. columns for 'Sum' and 'Carry' in a half-adder preset).
- **D-08:** Real-time Active Row Highlighting: Highlight the row matching the current input states in real-time (e.g. using a subtle semi-transparent background/border glow). This connects the live schematic state directly to the truth table.

### Area 3: Timing Diagrams
- **D-09:** Multi-channel Stacked Plot: Stack multiple horizontal axes vertically on the secondary canvas (one for each input switch and output bulb). The square waveforms scroll continuously to the left in real-time, showing simultaneous state transitions.
- **D-10:** Auto-Track All I/O: Automatically plot rows for all active input switches and output bulbs currently placed in the workspace (with a scrollbar if they exceed e.g. 5 signals).
- **D-11:** Fixed 10-Second Window: Display a rolling 10-second history. This provides a good balance between seeing transition patterns and keeping updates fast.
- **D-12:** Freeze Timeline Scrolling: The scrolling stops when the simulation is paused, but clicking switches still shows the instant state updates at the rightmost edge.

### Area 4: Clock & Sequential Logic
- **D-13:** Support Clocks & Delayed Feedback: Provide a Clock source component that toggles at a frequency slider value. Support feedback loops (like SR-latches) by evaluating the graph with a small step delay, preventing browser-freezing infinite recursion.
- **D-14:** 0.2 Hz to 5.0 Hz Clock Range: Clock component toggling frequency can be controlled via a slider, allowing slow and easily traceable transitions.
- **D-15:** Toggle State Every Frame: Let feedback loops oscillate at the simulation update rate (e.g., 60fps) if they form astable oscillators (like a NOT ring oscillator). Render this as a fast-flickering signal or alternating pattern.
- **D-16:** Sandbox Presets: Include 'Basic Gates Demo', 'Half-Adder (Combinational)', 'SR-Latch (Sequential)', and '3-Input Majority Vote'. This gives students excellent starting points to understand both combinational and sequential designs.

### the agent's Discretion
- Styling details of gate shapes (ANSI standard symbol outlines: D-shape for AND, curved for OR, triangle for NOT).
- Exact visual representation of active vs. inactive wires (high signal glows amber/amber-red, low signal is neutral grey).
- Implementation details of the graph traversal/feedback solver.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Milestone Goals & Requirements
- `.planning/ROADMAP.md` (Phase 18 goals and success criteria)
- `.planning/REQUIREMENTS.md` §3 (SE-06 requirement details)

### Codebase Interaction Patterns
- `src/lib/diagrams/CircuitDiagram.ts` (For dragging and wiring UI patterns)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `PhysicsCanvas` (`src/lib/PhysicsCanvas.ts`): Base coordinate conversions (`toScreen`/`toPhysics`), grid drawing, and event routing.
- `CircuitDiagram` (`src/lib/diagrams/CircuitDiagram.ts`): Component highlight, selection, wire rendering, and current dot drawing patterns.
- `GraphModule` (`src/lib/diagrams/GraphModule.ts`): History plotting helper for stacked waveform rendering.

### Established Patterns
- Preset lists are registered under `main.ts` and loaded dynamically.
- Input sliders are dynamically populated in the sidebar based on active configuration parameters.

### Integration Points
- Add `'semi-logic'` mode under `DiagramType` / `SemiConfig` in `src/lib/types.ts`.
- Register logic presets in `src/main.ts` and add configuration panel items in `index.html`.

</code_context>

<specifics>
## Specific Ideas
- No specific requirements — open to standard approaches.

</specifics>

<deferred>
## Deferred Ideas
- None — discussion stayed within phase scope.

</deferred>

---

*Phase: 18-interactive-logic-gates-sandbox*
*Context gathered: 2026-06-13*
