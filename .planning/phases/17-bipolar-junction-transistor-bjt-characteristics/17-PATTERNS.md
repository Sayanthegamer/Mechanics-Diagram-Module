# Phase 17: Bipolar Junction Transistor (BJT) Characteristics - Patterns

**Mapped:** 2026-06-13
**Files Analyzed:**
- `src/lib/types.ts`
- `src/lib/diagrams/SemiDiagram.ts`
- `src/lib/diagrams/GraphModule.ts`
- `src/main.ts`

**Analogs Found:**
- `src/lib/types.ts` (specifically `SemiConfig` interface)
- `src/lib/diagrams/SemiDiagram.ts` (specifically `drawDiodeLab`, `stepDiode`, `stepZener`)
- `src/lib/diagrams/GraphModule.ts` (specifically `drawDiodeIV`, `drawSolarIV`)
- `src/main.ts` (specifically `renderSliders` configuration selectors/inputs)

---

## File Classification

| File Path | Role | Data Flow | Analogs | Description |
|-----------|------|-----------|---------|-------------|
| `src/lib/types.ts` | config | config | `SemiConfig` inside `src/lib/types.ts` | Extend configuration properties with new BJT specific types and modes. |
| `src/lib/diagrams/SemiDiagram.ts` | service | simulation | `diode`, `zener` modes inside `SemiDiagram.ts` | Physics particle updates, numerical Ebers-Moll/load-line solvers, schematic drawing, and layer display. |
| `src/lib/diagrams/GraphModule.ts` | utility | simulation | `drawDiodeIV`, `drawSolarIV` inside `GraphModule.ts` | Telemetry plotter displaying real-time Input/Output Characteristics families of curves and load lines. |
| `src/main.ts` | controller | event-driven | dropdown, slider, and preset hooks inside `main.ts` | Handle preset options, toggle buttons, slider callbacks, and main loop synchronization. |

---

## Pattern Assignments

### 1. `src/lib/types.ts`
- **Analog File:** `src/lib/types.ts` (lines 280-295)
- **Role:** config | **Data Flow:** config
- **Core Pattern:** Extend config types for BJT inputs ($\beta$, NPN/PNP, Lab vs Schematic view, active graphs).
- **Excerpt to Copy:**
```typescript
export interface SemiConfig extends BaseConfig {
  type: 'semiconductor';
  mode: 'diode' | 'half-wave' | 'full-wave' | 'zener' | 'led' | 'solar' | 'bjt'; // Added 'bjt'
  biasVoltage: number; // For diode/LED mode: -15V to 5V
  dopingLevel: number; // e.g. 1 to 10
  acFrequency: number; 
  loadResistance: number;
  filterCapacitance: number; 
  showGrid: boolean;
  zenerVoltage?: number;
  zenerInputSourceType?: 'dc' | 'ac';
  zenerBiasDC?: number;
  ledColor?: 'red' | 'green' | 'blue';
  solarLightIntensity?: number;
  solarWavelength?: number;
  
  // BJT Specific Properties
  bjtType?: 'npn' | 'pnp';
  bjtViewMode?: 'lab' | 'schematic';
  bjtGraphTab?: 'input' | 'output';
  bjtVBB?: number; // Base-Emitter voltage source: 0V to 6V
  bjtVCC?: number; // Collector-Emitter voltage source: 0V to 15V
  bjtBeta?: number; // Current gain: 50 to 300
}
```

### 2. `src/lib/diagrams/SemiDiagram.ts`
- **Analog File:** `src/lib/diagrams/SemiDiagram.ts`
- **Role:** service | **Data Flow:** simulation
- **Core Pattern:** Numerical solver integration inside `step()`, custom physics-based particle update routines, and view-dependent rendering switches inside `draw()`.
- **Excerpts to Copy:**

*Solving Equations in step() (Analog: `stepZener`)*
```typescript
  private stepZener(dt: number): void {
    const freq = this.config.acFrequency ?? 50;
    const R_L = this.config.loadResistance ?? 1000;
    const R_S = 220; // Ohms
    const V_Z = this.config.zenerVoltage ?? 5.0;

    let vIn = 0;
    // ... logic ...
    let vOut = 0;
    let iS = 0; 
    let iZ = 0; 
    let iL = 0; 

    // Convert currents to mA for visualization & phase speed
    const iS_mA = iS * 1000;
    this.zenerSourcePhase = (this.zenerSourcePhase + iS_mA * speedScale * dt) % 22;
    // ...
  }
```

*Particle Drift, Cap Speed and Electrodes bounds (Analog: `stepDiode`)*
```typescript
  private stepDiode(dt: number): void {
    // ...
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      // 1. Random Walk
      const thermalScale = Math.max(1.0, 3.5 - doping * 0.15);
      p.vx += (Math.random() - 0.5) * thermalScale * dt;
      p.vy += (Math.random() - 0.5) * thermalScale * dt;

      // 2. Drift
      if (p.x >= -W / 2 && p.x <= W / 2) {
        const fieldStrength = -3.5 * (vBuiltIn - bias);
        const accX = p.type === 'hole' ? fieldStrength : -fieldStrength;
        p.vx += accX * dt;
      }
      
      // Cap speed
      const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      const maxSpeed = 3.5;
      if (speed > maxSpeed) {
        p.vx = (p.vx / speed) * maxSpeed;
        p.vy = (p.vy / speed) * maxSpeed;
      }

      // 3. Move
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // 4. Boundary Collision/Clamp
      if (p.y < -1.95) { p.y = -1.95; p.vy = -p.vy; }
      if (p.y > 1.95) { p.y = 1.95; p.vy = -p.vy; }
    }
  }
```

*Rendering Semiconductor Lab Boxes and Interface Lines (Analog: `drawDiodeLab`)*
```typescript
    const pTopLeft = this.pc.toScreen(-4, 2);
    const pBottomRight = this.pc.toScreen(4, -2);
    const boxW = pBottomRight.x - pTopLeft.x;
    const boxH = pBottomRight.y - pTopLeft.y;

    // Draw backgrounds
    ctx.fillStyle = 'rgba(249, 115, 22, 0.12)'; // Orange-red tint
    ctx.fillRect(pTopLeft.x, pTopLeft.y, pMid.x - pTopLeft.x, boxH);
    // ...
```

### 3. `src/lib/diagrams/GraphModule.ts`
- **Analog File:** `src/lib/diagrams/GraphModule.ts`
- **Role:** utility | **Data Flow:** simulation
- **Core Pattern:** Standard grid, screen coordinate scaling using helper functions (`getXScreen`, `getYScreen`), axis lines, and drawing math curves.
- **Excerpts to Copy:**

*Drawing Grids, Scales, and Curves (Analog: `drawSolarIV`)*
```typescript
    const padding = { top: 35, right: 25, bottom: 30, left: 55 };
    const graphWidth = width - padding.left - padding.right;
    const graphHeight = height - padding.top - padding.bottom;

    const getXScreen = (v: number) => padding.left + ((v - vMin) / (vMax - vMin)) * graphWidth;
    const getYScreen = (i: number) => padding.top + (1.0 - (i - iMin) / (iMax - iMin)) * graphHeight;

    // 1. Grid
    this.ctx.strokeStyle = gridColor;
    this.ctx.lineWidth = 1;
    // ...
    // 2. Axes
    this.ctx.strokeStyle = axisColor;
    this.ctx.lineWidth = 1.5;
    // ...
    // 3. Drawing theoretical math curves
    this.ctx.strokeStyle = '#6366f1';
    this.ctx.beginPath();
    // Loop over x values, computing y = mathFormula(x), calling ctx.lineTo(getXScreen(x), getYScreen(y))
    this.ctx.stroke();
```

### 4. `src/main.ts`
- **Analog File:** `src/main.ts`
- **Role:** controller | **Data Flow:** event-driven
- **Core Pattern:** Hiding/showing relevant cards, updating canvas titles, rendering custom controls (sliders, selectors) dynamically in `renderSliders()`.
- **Excerpts to Copy:**

*Switching configuration panels in applyConfig() (Analog: `applyConfig`)*
```typescript
  } else if (config.type === 'semiconductor') {
    semiDiagram.setConfig(config);
    graphCard.classList.remove('hidden');
    selectGraphMode.classList.add('hidden');
    if (config.mode === 'diode') {
      graphModule.mode = 'diode-iv';
      graphTitle.innerText = 'Real-Time Graph: DIODE I-V CHARACTERISTIC';
    }
    // ...
  }
```

*Adding custom dropdown controls and sliders (Analog: `renderSliders`)*
```typescript
    } else if (config.mode === 'led') {
      addSlider('Bias Voltage (V)', 0.0, 5.0, 0.1, config.biasVoltage, (v) => {
        config.biasVoltage = v;
        semiDiagram.setConfig(config);
      });
      
      // Select Dropdown Wrapper
      const selectWrapper = document.createElement('div');
      selectWrapper.className = 'slider-container';
      selectWrapper.style.marginBottom = '12px';
      
      const selectLabel = document.createElement('label');
      selectLabel.innerText = 'LED Wavelength / Color';
      
      const selectEl = document.createElement('select');
      selectEl.className = 'select-preset';
      
      const optRed = document.createElement('option');
      optRed.value = 'red';
      optRed.innerText = 'Red (650nm, Knee: 1.8V)';
      // ...
```

---

## Shared Patterns

### 1. ASVS Float Overflow and NaN Avoidance
In physics solvers and equations (such as numerical diode solvers or BJT solvers), enforce strict bounds on input variables ($V_{BB}$, $V_{CC}$, $\beta$) and clamp simulation delta-time `dt` to prevent float overflows or infinite iteration loops.
*Example constraint enforcement:*
```typescript
const finalDt = Math.max(0, Math.min(dt, 0.05));
```

### 2. Particle Recycling/Conservation
To prevent memory leaks and garbage collection stutters in particle systems, maintain a fixed-size array of carriers. Recycle particles reaching boundaries or electrodes back into their respective injection reservoirs instead of dynamically instantiating new objects.
*Example conservation loop:*
```typescript
p1.x = -3.9; // Re-inject carrier at start instead of removing it
p1.y = -1.9 + Math.random() * 3.8;
```

---

## No Analog Found

*No items in this phase lack a close analog in the codebase.*

---

## Metadata
- **Confidence Score:** HIGH
- **Decisions Referenced:** D-01, D-02, D-03, D-04, D-05
- **Requirements Covered:** SE-05
