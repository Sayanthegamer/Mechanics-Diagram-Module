export type NodeType = 'AND' | 'OR' | 'NOT' | 'NAND' | 'NOR' | 'XOR' | 'SWITCH' | 'BULB' | 'CLOCK';

export class LogicNode {
  public id: string;
  public type: NodeType;
  public x: number;
  public y: number;
  public inputs: (boolean | null)[];
  public output: boolean;
  public label?: string;

  // History for oscillation checks and timer for Clock
  public lastOutputs: boolean[] = [];
  public clockTime: number = 0;

  constructor(id: string, type: NodeType, x: number, y: number, label?: string) {
    this.id = id;
    this.type = type;
    this.x = x;
    this.y = y;
    this.label = label || '';
    this.output = false;

    // Initialize input pins
    if (['AND', 'OR', 'NAND', 'NOR', 'XOR'].includes(type)) {
      this.inputs = [false, false];
    } else if (['NOT', 'BULB'].includes(type)) {
      this.inputs = [false];
    } else {
      this.inputs = [];
    }
  }

  public evaluate(): void {
    const in0 = this.inputs[0] ?? false;
    const in1 = this.inputs[1] ?? false;

    switch (this.type) {
      case 'AND':
        this.output = in0 && in1;
        break;
      case 'OR':
        this.output = in0 || in1;
        break;
      case 'NOT':
        this.output = !in0;
        break;
      case 'NAND':
        this.output = !(in0 && in1);
        break;
      case 'NOR':
        this.output = !(in0 || in1);
        break;
      case 'XOR':
        this.output = in0 !== in1;
        break;
      case 'SWITCH':
        // SWITCH output is toggled on click; do not overwrite it here
        break;
      case 'BULB':
        this.output = in0;
        break;
      case 'CLOCK':
        // Handled in simulation tick loop
        break;
    }

    // Record output history for astable loop detection
    this.lastOutputs.push(this.output);
    if (this.lastOutputs.length > 8) {
      this.lastOutputs.shift();
    }
  }
}

export class LogicWire {
  public sourceNodeId: string;
  public targetNodeId: string;
  public targetPinIndex: number;

  constructor(sourceNodeId: string, targetNodeId: string, targetPinIndex: number) {
    this.sourceNodeId = sourceNodeId;
    this.targetNodeId = targetNodeId;
    this.targetPinIndex = targetPinIndex;
  }
}

export class LogicSimulation {
  public nodes: LogicNode[] = [];
  public wires: LogicWire[] = [];
  public isOscillating: boolean = false;

  constructor() {}

  public addNode(node: LogicNode): void {
    this.nodes.push(node);
  }

  public removeNode(nodeId: string): void {
    this.nodes = this.nodes.filter(n => n.id !== nodeId);
    this.wires = this.wires.filter(w => w.sourceNodeId !== nodeId && w.targetNodeId !== nodeId);
  }

  public addWire(wire: LogicWire): void {
    // Overwrite existing wire connecting to the same target pin index
    this.wires = this.wires.filter(w => !(w.targetNodeId === wire.targetNodeId && w.targetPinIndex === wire.targetPinIndex));
    this.wires.push(wire);
  }

  public removeWire(sourceNodeId: string, targetNodeId: string, targetPinIndex: number): void {
    this.wires = this.wires.filter(w => !(w.sourceNodeId === sourceNodeId && w.targetNodeId === targetNodeId && w.targetPinIndex === targetPinIndex));
  }

  public clear(): void {
    this.nodes = [];
    this.wires = [];
    this.isOscillating = false;
  }

  public tick(dt: number, clockFrequency: number = 1.0): void {
    // 1. Reset inputs of all nodes to false
    for (const node of this.nodes) {
      for (let i = 0; i < node.inputs.length; i++) {
        node.inputs[i] = false;
      }
    }

    // 2. Transfer outputs along wires
    for (const wire of this.wires) {
      const src = this.nodes.find(n => n.id === wire.sourceNodeId);
      const tgt = this.nodes.find(n => n.id === wire.targetNodeId);
      if (src && tgt && wire.targetPinIndex < tgt.inputs.length) {
        tgt.inputs[wire.targetPinIndex] = src.output;
      }
    }

    // 3. Tick CLOCK nodes and evaluate all others
    for (const node of this.nodes) {
      if (node.type === 'CLOCK') {
        node.clockTime += dt;
        const halfPeriod = 0.5 / clockFrequency;
        if (node.clockTime >= halfPeriod) {
          node.output = !node.output;
          node.clockTime = Math.min(node.clockTime - halfPeriod, halfPeriod);
        }
      } else {
        node.evaluate();
      }
    }

    // 4. Astable oscillation checks (alternating true/false sequence)
    let oscCount = 0;
    for (const node of this.nodes) {
      if (node.type !== 'CLOCK' && node.type !== 'SWITCH') {
        const history = node.lastOutputs;
        if (history.length >= 6) {
          let alternating = true;
          for (let i = 1; i < history.length; i++) {
            if (history[i] === history[i - 1]) {
              alternating = false;
              break;
            }
          }
          if (alternating) {
            oscCount++;
          }
        }
      }
    }
    this.isOscillating = oscCount > 0;
  }

  public generateTruthTable(): { inputs: Record<string, boolean>; outputs: Record<string, boolean> }[] {
    const switches = this.nodes
      .filter(n => n.type === 'SWITCH')
      .sort((a, b) => a.x !== b.x ? a.x - b.x : a.y - b.y);

    const bulbs = this.nodes
      .filter(n => n.type === 'BULB')
      .sort((a, b) => a.x !== b.x ? a.x - b.x : a.y - b.y);

    if (switches.length === 0) {
      return [];
    }

    // Limit to 4 inputs (D-06)
    if (switches.length > 4) {
      const inputs: Record<string, boolean> = {};
      switches.forEach(s => {
        inputs[s.id] = s.output;
      });
      const outputs: Record<string, boolean> = {};
      bulbs.forEach(b => {
        outputs[b.id] = b.inputs[0] ?? false;
      });
      return [{ inputs, outputs }];
    }

    const rows: { inputs: Record<string, boolean>; outputs: Record<string, boolean> }[] = [];
    const numRows = Math.pow(2, switches.length);

    for (let r = 0; r < numRows; r++) {
      // Clone nodes for static combinatorial test
      const clonedNodes = this.nodes.map(n => {
        const clone = new LogicNode(n.id, n.type, n.x, n.y, n.label);
        clone.output = n.output;
        return clone;
      });
      const clonedWires = this.wires.map(w => new LogicWire(w.sourceNodeId, w.targetNodeId, w.targetPinIndex));

      const inputs: Record<string, boolean> = {};
      switches.forEach((sw, idx) => {
        const bitIndex = switches.length - 1 - idx;
        const val = ((r >> bitIndex) & 1) === 1;
        const clonedSw = clonedNodes.find(n => n.id === sw.id);
        if (clonedSw) {
          clonedSw.output = val;
        }
        inputs[sw.id] = val;
      });

      const clonedSim = new LogicSimulation();
      clonedSim.nodes = clonedNodes;
      clonedSim.wires = clonedWires;

      // Run several ticks to settle combinational values
      for (let t = 0; t < 30; t++) {
        clonedSim.tick(0.016, 1.0);
      }

      const outputs: Record<string, boolean> = {};
      bulbs.forEach(b => {
        const clonedBulb = clonedSim.nodes.find(n => n.id === b.id);
        outputs[b.id] = clonedBulb ? (clonedBulb.inputs[0] ?? false) : false;
      });

      rows.push({ inputs, outputs });
    }

    return rows;
  }
}
