import { PhysicsCanvas } from '../PhysicsCanvas';
import { LogicSimulation, LogicNode, LogicWire } from '../logic/LogicSimulation';
import type { NodeType } from '../logic/LogicSimulation';

export class SemiLogicDiagram {
  public pc: PhysicsCanvas;
  public sim: LogicSimulation;

  // Selection & Hover States
  public selectedNodeId: string | null = null;
  public selectedWire: LogicWire | null = null;
  public hoveredNodeId: string | null = null;
  public hoveredWire: LogicWire | null = null;

  // Interaction / Dragging States
  public draggingNodeId: string | null = null;
  public dragOffset: { x: number; y: number } = { x: 0, y: 0 };
  private dragStartScreen: { x: number; y: number } | null = null;
  private dragNodeMoved = false;
  public wiringSourceNodeId: string | null = null;
  public wiringStartPin: { x: number; y: number } | null = null;
  public mousePos: { x: number; y: number } | null = null; // in screen coordinates

  constructor(pc: PhysicsCanvas) {
    this.pc = pc;
    this.sim = new LogicSimulation();
  }

  public setSimulation(sim: LogicSimulation): void {
    this.sim = sim;
  }

  /**
   * Convert logic coordinates to screen coordinates.
   * Uses CircuitDiagram's coordinate mapping pattern.
   */
  public toScreen(x: number, y: number): { x: number; y: number } {
    const scale = this.pc.scale;
    return {
      x: this.pc.originX + x * (scale / 50),
      y: this.pc.originY + y * (scale / 50)
    };
  }

  /**
   * Convert screen coordinates to logic coordinates.
   */
  public toGrid(sx: number, sy: number): { x: number; y: number } {
    const scale = this.pc.scale;
    return {
      x: (sx - this.pc.originX) / (scale / 50),
      y: (sy - this.pc.originY) / (scale / 50)
    };
  }

  public getInputPinCoords(node: LogicNode, pinIndex: number): { x: number; y: number } {
    if (['AND', 'OR', 'NAND', 'NOR', 'XOR'].includes(node.type)) {
      return {
        x: node.x - 25,
        y: pinIndex === 0 ? node.y - 10 : node.y + 10
      };
    } else if (['NOT', 'BULB'].includes(node.type)) {
      return {
        x: node.x - (node.type === 'NOT' ? 20 : 15),
        y: node.y
      };
    }
    return { x: node.x, y: node.y };
  }

  public getOutputPinCoords(node: LogicNode): { x: number; y: number } {
    let dx = 25;
    if (node.type === 'NOT') dx = 24; // account for bubble tip
    else if (['SWITCH', 'CLOCK'].includes(node.type)) dx = 15;
    else if (node.type === 'BULB') dx = 15;
    return {
      x: node.x + dx,
      y: node.y
    };
  }

  public getPinAtScreenPos(sx: number, sy: number): { nodeId: string; pinIndex: number; isOutput: boolean } | null {
    const threshold = 15; // pixels
    for (const node of this.sim.nodes) {
      // 1. Output pin
      if (node.type !== 'BULB') {
        const outPos = this.getOutputPinCoords(node);
        const outScreen = this.toScreen(outPos.x, outPos.y);
        const dist = Math.sqrt((sx - outScreen.x) ** 2 + (sy - outScreen.y) ** 2);
        if (dist < threshold) {
          return { nodeId: node.id, pinIndex: 0, isOutput: true };
        }
      }

      // 2. Input pins
      for (let i = 0; i < node.inputs.length; i++) {
        const inPos = this.getInputPinCoords(node, i);
        const inScreen = this.toScreen(inPos.x, inPos.y);
        const dist = Math.sqrt((sx - inScreen.x) ** 2 + (sy - inScreen.y) ** 2);
        if (dist < threshold) {
          return { nodeId: node.id, pinIndex: i, isOutput: false };
        }
      }
    }
    return null;
  }

  public getUniqueLabel(type: NodeType): string {
    if (type === 'SWITCH') {
      const existing = this.sim.nodes.filter(n => n.type === 'SWITCH').length;
      return String.fromCharCode(65 + (existing % 26)); // A, B, C...
    } else if (type === 'BULB') {
      const existing = this.sim.nodes.filter(n => n.type === 'BULB').length;
      // Start with Y, Z, S, C
      const labels = ['Y', 'Z', 'S', 'C', 'X', 'W', 'V'];
      return labels[existing % labels.length] || `OUT${existing + 1}`;
    }
    return '';
  }

  public draw(showGrid: boolean = true): void {
    this.pc.clear();
    const ctx = this.pc.ctx;
    const isDark = this.pc.theme === 'dark';

    // 1. Draw Grid if enabled
    if (showGrid) {
      this.drawGrid(ctx, isDark);
    }

    // 2. Draw Connections (Wires)
    this.drawWires(ctx, isDark);

    // 3. Draw Live Wiring trace
    if (this.wiringStartPin && this.mousePos) {
      ctx.save();
      ctx.strokeStyle = '#fbbf24'; // amber trace line
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      const startScreen = this.toScreen(this.wiringStartPin.x, this.wiringStartPin.y);
      ctx.moveTo(startScreen.x, startScreen.y);
      ctx.lineTo(this.mousePos.x, this.mousePos.y);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Draw Nodes (Gates & I/O components)
    for (const node of this.sim.nodes) {
      this.drawNode(ctx, node, isDark);
    }

    // 5. Draw empty state watermark if no nodes are placed
    if (this.sim.nodes.length === 0) {
      this.drawEmptyState(ctx, isDark);
    }
  }

  private drawEmptyState(ctx: CanvasRenderingContext2D, isDark: boolean): void {
    ctx.save();
    const w = this.pc.canvas.clientWidth;
    const h = this.pc.canvas.clientHeight;

    ctx.fillStyle = isDark ? '#ffffff' : '#0f172a';
    ctx.textAlign = 'center';

    // Heading
    ctx.font = '600 18px Outfit, sans-serif';
    ctx.fillText('Empty Sandbox', w / 2, h / 2 - 12);

    // Body
    ctx.fillStyle = isDark ? '#9ca3af' : '#4b5563';
    ctx.font = '400 13px Outfit, sans-serif';
    ctx.fillText('Drag logic gates, switches, and output bulbs from the toolbox to start building a circuit.', w / 2, h / 2 + 12);

    ctx.restore();
  }

  private drawGrid(ctx: CanvasRenderingContext2D, isDark: boolean): void {
    ctx.save();
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.03)';
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;

    // Define standard grid boundaries mapped to screen
    const width = this.pc.canvas.clientWidth;
    const height = this.pc.canvas.clientHeight;

    const start = this.toGrid(0, 0);
    const end = this.toGrid(width, height);

    // Grid snap interval is 20 logical units
    const step = 20;

    const startX = Math.floor(start.x / step) * step;
    const endX = Math.ceil(end.x / step) * step;
    const startY = Math.floor(start.y / step) * step;
    const endY = Math.ceil(end.y / step) * step;

    for (let x = startX; x <= endX; x += step) {
      const screenPt = this.toScreen(x, 0);
      ctx.beginPath();
      ctx.moveTo(screenPt.x, 0);
      ctx.lineTo(screenPt.x, height);
      ctx.stroke();
    }

    for (let y = startY; y <= endY; y += step) {
      const screenPt = this.toScreen(0, y);
      ctx.beginPath();
      ctx.moveTo(0, screenPt.y);
      ctx.lineTo(width, screenPt.y);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawWires(ctx: CanvasRenderingContext2D, isDark: boolean): void {
    ctx.save();
    ctx.lineWidth = 3;

    for (const wire of this.sim.wires) {
      const srcNode = this.sim.nodes.find(n => n.id === wire.sourceNodeId);
      const tgtNode = this.sim.nodes.find(n => n.id === wire.targetNodeId);

      if (!srcNode || !tgtNode) continue;

      const p1 = this.getOutputPinCoords(srcNode);
      const p2 = this.getInputPinCoords(tgtNode, wire.targetPinIndex);

      const s1 = this.toScreen(p1.x, p1.y);
      const s2 = this.toScreen(p2.x, p2.y);

      // Determine wire color based on logic level
      const isActive = srcNode.output;
      const accentColor = isDark ? '#fbbf24' : '#f59e0b'; // glowing amber/orange for active
      const neutralColor = isDark ? '#4b5563' : '#9ca3af'; // neutral grey for inactive
      const isSelected = this.selectedWire === wire;

      ctx.strokeStyle = isSelected ? (isDark ? '#6366f1' : '#3b82f6') : (isActive ? accentColor : neutralColor);

      // Draw curved bezier line for wiring
      ctx.beginPath();
      ctx.moveTo(s1.x, s1.y);
      const ctrlDist = Math.max(30, Math.abs(s2.x - s1.x) * 0.5);
      ctx.bezierCurveTo(s1.x + ctrlDist, s1.y, s2.x - ctrlDist, s2.y, s2.x, s2.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawNode(ctx: CanvasRenderingContext2D, node: LogicNode, isDark: boolean): void {
    const sPos = this.toScreen(node.x, node.y);
    const isSelected = this.selectedNodeId === node.id;
    const isHovered = this.hoveredNodeId === node.id;

    ctx.save();

    // Set glow effect for selected/hovered node outline
    if (isSelected) {
      ctx.strokeStyle = isDark ? '#6366f1' : '#3b82f6';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = isDark ? '#6366f1' : '#3b82f6';
      ctx.shadowBlur = 8;
    } else if (isHovered) {
      ctx.strokeStyle = isDark ? '#818cf8' : '#60a5fa';
      ctx.lineWidth = 2.0;
    } else {
      ctx.strokeStyle = isDark ? '#eee' : '#333';
      ctx.lineWidth = 1.5;
    }

    ctx.fillStyle = isDark ? 'rgba(20, 20, 25, 0.85)' : 'rgba(255, 255, 255, 0.9)';

    // Scale nodes based on zoom
    const zoom = this.pc.scale / 50;

    ctx.translate(sPos.x, sPos.y);
    ctx.scale(zoom, zoom);

    // Draw gate-specific ANSI shape
    switch (node.type) {
      case 'AND':
        ctx.beginPath();
        ctx.moveTo(-20, -15);
        ctx.lineTo(0, -15);
        ctx.arc(0, 0, 15, -Math.PI / 2, Math.PI / 2);
        ctx.lineTo(-20, 15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;

      case 'NAND':
        ctx.beginPath();
        ctx.moveTo(-20, -15);
        ctx.lineTo(0, -15);
        ctx.arc(0, 0, 15, -Math.PI / 2, Math.PI / 2);
        ctx.lineTo(-20, 15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(19, 0, 4, 0, Math.PI * 2);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();
        ctx.stroke();
        break;

      case 'OR':
        ctx.beginPath();
        ctx.moveTo(-20, -15);
        ctx.quadraticCurveTo(-10, 0, -20, 15);
        ctx.quadraticCurveTo(0, 15, 20, 0);
        ctx.quadraticCurveTo(0, -15, -20, -15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;

      case 'NOR':
        ctx.beginPath();
        ctx.moveTo(-20, -15);
        ctx.quadraticCurveTo(-10, 0, -20, 15);
        ctx.quadraticCurveTo(0, 15, 20, 0);
        ctx.quadraticCurveTo(0, -15, -20, -15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(24, 0, 4, 0, Math.PI * 2);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();
        ctx.stroke();
        break;

      case 'XOR':
        ctx.beginPath();
        ctx.moveTo(-25, -15);
        ctx.quadraticCurveTo(-15, 0, -25, 15);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-20, -15);
        ctx.quadraticCurveTo(-10, 0, -20, 15);
        ctx.quadraticCurveTo(0, 15, 20, 0);
        ctx.quadraticCurveTo(0, -15, -20, -15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;

      case 'NOT':
        ctx.beginPath();
        ctx.moveTo(-15, -12);
        ctx.lineTo(10, 0);
        ctx.lineTo(-15, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(14, 0, 4, 0, Math.PI * 2);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();
        ctx.stroke();
        break;

      case 'SWITCH':
        ctx.beginPath();
        ctx.rect(-15, -15, 30, 30);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = node.output ? '#fbbf24' : (isDark ? '#4b5563' : '#9ca3af');
        ctx.font = 'bold 11px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(node.output ? 'ON' : 'OFF', 0, 0);

        if (node.label) {
          ctx.fillStyle = isDark ? '#fff' : '#000';
          ctx.font = 'bold 10px Outfit, sans-serif';
          ctx.fillText(node.label, 0, -22);
        }
        break;

      case 'CLOCK':
        ctx.beginPath();
        ctx.rect(-15, -15, 30, 30);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.strokeStyle = node.output ? '#fbbf24' : (isDark ? '#4b5563' : '#9ca3af');
        ctx.lineWidth = 1.5;
        ctx.moveTo(-10, 5);
        ctx.lineTo(-10, -5);
        ctx.lineTo(0, -5);
        ctx.lineTo(0, 5);
        ctx.lineTo(10, 5);
        ctx.lineTo(10, -5);
        ctx.stroke();
        break;

      case 'BULB':
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        if (node.output) {
          ctx.fillStyle = isDark ? 'rgba(251, 191, 36, 0.25)' : 'rgba(245, 158, 11, 0.2)';
          ctx.fill();
        }
        ctx.stroke();

        ctx.beginPath();
        ctx.strokeStyle = node.output ? '#fbbf24' : (isDark ? '#4b5563' : '#9ca3af');
        ctx.moveTo(-7, -7);
        ctx.lineTo(7, 7);
        ctx.moveTo(7, -7);
        ctx.lineTo(-7, 7);
        ctx.stroke();

        if (node.label) {
          ctx.fillStyle = isDark ? '#fff' : '#000';
          ctx.font = 'bold 10px Outfit, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(node.label, 0, -22);
        }
        break;
    }

    ctx.restore();
    ctx.save();

    // 5. Draw Pin Terminals
    const pinColor = isDark ? '#6b7280' : '#9ca3af';
    ctx.fillStyle = pinColor;
    
    // Draw inputs
    for (let i = 0; i < node.inputs.length; i++) {
      const pinCoords = this.getInputPinCoords(node, i);
      const pinScreen = this.toScreen(pinCoords.x, pinCoords.y);
      ctx.beginPath();
      ctx.arc(pinScreen.x, pinScreen.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw output
    if (node.type !== 'BULB') {
      const pinCoords = this.getOutputPinCoords(node);
      const pinScreen = this.toScreen(pinCoords.x, pinCoords.y);
      ctx.fillStyle = node.output ? '#fbbf24' : pinColor;
      ctx.beginPath();
      ctx.arc(pinScreen.x, pinScreen.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // --- Interaction Methods ---

  public handleMouseDown(sx: number, sy: number): boolean {
    this.selectedNodeId = null;
    this.selectedWire = null;

    // 1. Check if clicked on a pin terminal to wire
    const pin = this.getPinAtScreenPos(sx, sy);
    if (pin) {
      if (pin.isOutput) {
        this.wiringSourceNodeId = pin.nodeId;
        const node = this.sim.nodes.find(n => n.id === pin.nodeId);
        if (node) {
          this.wiringStartPin = this.getOutputPinCoords(node);
        }
        this.mousePos = { x: sx, y: sy };
        return true;
      }
    }

    // 2. Check if clicked inside a node body
    for (const node of this.sim.nodes) {
      const sPos = this.toScreen(node.x, node.y);
      const radius = 25 * (this.pc.scale / 50); // bounding radius
      const dist = Math.sqrt((sx - sPos.x) ** 2 + (sy - sPos.y) ** 2);
      if (dist < radius) {
        this.selectedNodeId = node.id;
        this.draggingNodeId = node.id;
        this.dragStartScreen = { x: sx, y: sy };
        this.dragNodeMoved = false;
        const gridPos = this.toGrid(sx, sy);
        this.dragOffset = { x: node.x - gridPos.x, y: node.y - gridPos.y };
        return true;
      }
    }

    // 3. Check if clicked on a wire to select it
    for (const wire of this.sim.wires) {
      const srcNode = this.sim.nodes.find(n => n.id === wire.sourceNodeId);
      const tgtNode = this.sim.nodes.find(n => n.id === wire.targetNodeId);
      if (srcNode && tgtNode) {
        const p1 = this.toScreen(this.getOutputPinCoords(srcNode).x, this.getOutputPinCoords(srcNode).y);
        const p2 = this.toScreen(this.getInputPinCoords(tgtNode, wire.targetPinIndex).x, this.getInputPinCoords(tgtNode, wire.targetPinIndex).y);
        
        // Calculate distance from point to segment
        const dist = this.getDistanceToSegment(sx, sy, p1.x, p1.y, p2.x, p2.y);
        if (dist < 10) {
          this.selectedWire = wire;
          return true;
        }
      }
    }

    return false;
  }

  public handleMouseMove(sx: number, sy: number): void {
    this.mousePos = { x: sx, y: sy };

    // 1. Handle node dragging
    if (this.draggingNodeId) {
      if (this.dragStartScreen && Math.hypot(sx - this.dragStartScreen.x, sy - this.dragStartScreen.y) >= 4) {
        this.dragNodeMoved = true;
      }
      const node = this.sim.nodes.find(n => n.id === this.draggingNodeId);
      if (node) {
        const gridPos = this.toGrid(sx, sy);
        let targetX = gridPos.x + this.dragOffset.x;
        let targetY = gridPos.y + this.dragOffset.y;

        // Snapping to 20px grid snap
        node.x = Math.round(targetX / 20) * 20;
        node.y = Math.round(targetY / 20) * 20;
      }
    }

    // 2. Handle hover checks
    this.hoveredNodeId = null;
    this.hoveredWire = null;

    const pin = this.getPinAtScreenPos(sx, sy);
    if (!pin) {
      for (const node of this.sim.nodes) {
        const sPos = this.toScreen(node.x, node.y);
        const radius = 25 * (this.pc.scale / 50);
        const dist = Math.sqrt((sx - sPos.x) ** 2 + (sy - sPos.y) ** 2);
        if (dist < radius) {
          this.hoveredNodeId = node.id;
          break;
        }
      }

      if (!this.hoveredNodeId) {
        for (const wire of this.sim.wires) {
          const srcNode = this.sim.nodes.find(n => n.id === wire.sourceNodeId);
          const tgtNode = this.sim.nodes.find(n => n.id === wire.targetNodeId);
          if (srcNode && tgtNode) {
            const p1 = this.toScreen(this.getOutputPinCoords(srcNode).x, this.getOutputPinCoords(srcNode).y);
            const p2 = this.toScreen(this.getInputPinCoords(tgtNode, wire.targetPinIndex).x, this.getInputPinCoords(tgtNode, wire.targetPinIndex).y);
            const dist = this.getDistanceToSegment(sx, sy, p1.x, p1.y, p2.x, p2.y);
            if (dist < 10) {
              this.hoveredWire = wire;
              break;
            }
          }
        }
      }
    }
  }

  public handleMouseUp(sx: number, sy: number): void {
    // Toggle SWITCH only on a clean click (not a drag)
    if (this.draggingNodeId && !this.dragNodeMoved) {
      const node = this.sim.nodes.find(n => n.id === this.draggingNodeId);
      if (node && node.type === 'SWITCH') {
        node.output = !node.output;
        this.sim.tick(0.016);
      }
    }

    // 1. Handle finishing wire connection
    if (this.wiringSourceNodeId && this.wiringStartPin) {
      const pin = this.getPinAtScreenPos(sx, sy);
      if (pin && !pin.isOutput && pin.nodeId !== this.wiringSourceNodeId) {
        // Successful connection
        this.sim.addWire(new LogicWire(this.wiringSourceNodeId, pin.nodeId, pin.pinIndex));
      }
    }

    // Reset interaction states
    this.draggingNodeId = null;
    this.dragStartScreen = null;
    this.dragNodeMoved = false;
    this.wiringSourceNodeId = null;
    this.wiringStartPin = null;
  }

  public deleteSelected(): boolean {
    if (this.selectedNodeId) {
      this.sim.removeNode(this.selectedNodeId);
      this.selectedNodeId = null;
      return true;
    }
    if (this.selectedWire) {
      this.sim.removeWire(this.selectedWire.sourceNodeId, this.selectedWire.targetNodeId, this.selectedWire.targetPinIndex);
      this.selectedWire = null;
      return true;
    }
    return false;
  }

  public handleDrop(type: NodeType, sx: number, sy: number): void {
    const gridPos = this.toGrid(sx, sy);
    const snappedX = Math.round(gridPos.x / 20) * 20;
    const snappedY = Math.round(gridPos.y / 20) * 20;

    const id = type.toLowerCase() + '_' + Math.random().toString(36).substr(2, 4);
    const label = this.getUniqueLabel(type);
    const newNode = new LogicNode(id, type, snappedX, snappedY, label);
    this.sim.addNode(newNode);
  }

  private getDistanceToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
    const l2 = (x1 - x2) ** 2 + (y1 - y2) ** 2;
    if (l2 === 0) return Math.sqrt((px - x1) ** 2 + (py - y1) ** 2);
    let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.sqrt((px - (x1 + t * (x2 - x1))) ** 2 + (py - (y1 + t * (y2 - y1))) ** 2);
  }
}
