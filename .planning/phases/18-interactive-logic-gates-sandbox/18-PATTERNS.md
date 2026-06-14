# Phase 18: Interactive Logic Gates Sandbox - Patterns

**Mapped:** 2026-06-13
**Phase:** 18 - Interactive Logic Gates Sandbox

## Files Analyzed
- `.planning/phases/18-interactive-logic-gates-sandbox/18-CONTEXT.md`
- `.planning/phases/18-interactive-logic-gates-sandbox/18-RESEARCH.md`

## Analogs Found
- `src/lib/diagrams/CircuitDiagram.ts`
- `src/lib/types.ts`
- `src/main.ts`
- `index.html`

## File Classification

| File | Role | Data Flow | Action |
| --- | --- | --- | --- |
| `src/lib/types.ts` | Config | Configuration | Modify |
| `src/lib/diagrams/SemiLogicDiagram.ts` | Controller | Interactive / Tick-Based | Create |
| `src/main.ts` | Config | Initialization | Modify |
| `index.html` | View | User Interaction | Modify |
| `src/lib/diagrams/GraphModule.ts` | Service | Streaming / Visualization | Modify |

## Pattern Assignments

### `src/lib/types.ts`
**Role:** Config
**Analog:** `src/lib/types.ts` (CircuitConfig / SemiConfig)
**Excerpts:**
```typescript
// Example of extending PhysicsConfig
export interface SemiLogicConfig extends BaseConfig {
  type: 'semi-logic';
  mode: 'basic-gates' | 'half-adder' | 'sr-latch' | 'majority-vote';
  clockFrequency: number;
  showGrid: boolean;
}

export type PhysicsConfig = ... | SemiLogicConfig;
```

### `src/lib/diagrams/SemiLogicDiagram.ts`
**Role:** Controller
**Analog:** `src/lib/diagrams/CircuitDiagram.ts`
**Excerpts:**
```typescript
// Basic Diagram Structure
import { PhysicsCanvas } from '../PhysicsCanvas';

export class SemiLogicDiagram {
  public pc: PhysicsCanvas;
  public selectedElementId: string | null = null;
  public hoveredElementId: string | null = null;

  constructor(pc: PhysicsCanvas) {
    this.pc = pc;
  }

  public toScreen(x: number, y: number): { x: number; y: number } {
    const circuitScale = 2.0 * (this.pc.scale / 50);
    return {
      x: (this.pc.originX - this.pc.canvas.clientWidth / 4) + x * circuitScale,
      y: this.pc.originY + y * circuitScale
    };
  }

  public drawElementHighlight(
    ctx: CanvasRenderingContext2D,
    // ...
  ): void {
    // Canvas glow effects for selected elements
  }
}
```

### `src/main.ts`
**Role:** Config
**Analog:** `src/main.ts` (`PRESETS` map)
**Excerpts:**
```typescript
// Registering logic presets
const PRESETS: Record<string, PhysicsConfig> = {
  // ...
  'semi-logic-gates': {
    type: 'semi-logic',
    mode: 'basic-gates',
    clockFrequency: 1.0,
    showGrid: true
  },
  'semi-logic-sr-latch': {
    type: 'semi-logic',
    mode: 'sr-latch',
    clockFrequency: 2.0,
    showGrid: true
  }
};
```

### `index.html`
**Role:** View
**Analog:** `index.html` (`#select-preset` options)
**Excerpts:**
```html
<optgroup label="Interactive Logic Gates Sandbox">
  <option value="semi-logic-gates">Logic: Basic Gates Demo</option>
  <option value="semi-logic-sr-latch">Logic: SR-Latch (Sequential)</option>
</optgroup>
```

### `src/lib/diagrams/GraphModule.ts`
**Role:** Service
**Analog:** `src/lib/diagrams/GraphModule.ts` (Existing graph patterns)
**Excerpts:**
*(Needs to support stacking multi-channel outputs for the logic sandbox waveform rendering, no exact analog excerpt available but the integration pattern remains the same).*

## Shared Patterns
- **Coordinate Transformation:** All screen space coordinates must use the `PhysicsCanvas` transformation metrics as seen in `CircuitDiagram.ts:toScreen`.
- **Hit Testing:** Use a generous radius (e.g., `10px`) for click-and-drag wiring on pins.
- **Rendering Loop:** Tie into the existing global `requestAnimationFrame` loop on `PhysicsCanvas`. Tick rate will be driven by the canvas rendering rate.

## No Analog Found
| File/Concept | Missing Analog | Rationale |
| --- | --- | --- |
| Drag-and-drop toolbox UI | No existing visual toolbox | The previous phases primarily relied on sidebar dropdowns and sliders. We will need to invent the visual drag-and-drop palette over the canvas. |
| Combinational Logic Solver | No existing boolean solver | Previous engines were kinematic/dynamic equation solvers or differential integration. A tick-based boolean propagation algorithm must be written from scratch. |
