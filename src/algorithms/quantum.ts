export interface Complex {
  re: number;
  im: number;
}

export type GateType =
  | 'X'
  | 'Y'
  | 'Z'
  | 'H'
  | 'S'
  | 'T'
  | 'RX'
  | 'RY'
  | 'CNOT'
  | 'CZ'
  | 'SWAP';

export type GateCategory = 'Pauli' | 'Superposition' | 'Phase' | 'Rotation' | 'Multi-Qubit';

export interface GateMeta {
  type: GateType;
  symbol: string;
  name: string;
  category: GateCategory;
  numQubits: 1 | 2;
  rotationAxis: string;
  summary: string;
  matrixLabel: string;
  matrixRows: string[][];
  basisAction: string;
}

export const GATE_LIBRARY: Record<GateType, GateMeta> = {
  X: {
    type: 'X',
    symbol: 'X',
    name: 'Pauli-X (Quantum NOT)',
    category: 'Pauli',
    numQubits: 1,
    rotationAxis: 'π (180°) about X-axis',
    summary: 'Bit-flip gate: swaps the amplitudes of |0⟩ and |1⟩, rotating the Bloch vector 180° around the X-axis.',
    matrixLabel: 'X',
    matrixRows: [
      ['0', '1'],
      ['1', '0'],
    ],
    basisAction: 'X|0⟩ = |1⟩,  X|1⟩ = |0⟩',
  },
  Y: {
    type: 'Y',
    symbol: 'Y',
    name: 'Pauli-Y',
    category: 'Pauli',
    numQubits: 1,
    rotationAxis: 'π (180°) about Y-axis',
    summary: 'Combined bit- and phase-flip gate: rotates the Bloch vector 180° around the Y-axis, adding an imaginary phase ±i.',
    matrixLabel: 'Y',
    matrixRows: [
      ['0', '−i'],
      ['i', '0'],
    ],
    basisAction: 'Y|0⟩ = i|1⟩,  Y|1⟩ = −i|0⟩',
  },
  Z: {
    type: 'Z',
    symbol: 'Z',
    name: 'Pauli-Z (Phase Flip)',
    category: 'Pauli',
    numQubits: 1,
    rotationAxis: 'π (180°) about Z-axis',
    summary: 'Leaves |0⟩ untouched and multiplies |1⟩ by −1. Invisible in Z-basis probability alone, yet flips |+⟩ ↔ |−⟩!',
    matrixLabel: 'Z',
    matrixRows: [
      ['1', '0'],
      ['0', '−1'],
    ],
    basisAction: 'Z|0⟩ = |0⟩,  Z|1⟩ = −|1⟩',
  },
  H: {
    type: 'H',
    symbol: 'H',
    name: 'Hadamard',
    category: 'Superposition',
    numQubits: 1,
    rotationAxis: 'π about (X+Z)/√2 axis',
    summary: 'Creates equal superposition from computational basis states and switches between Z-basis (+/0,1) and X-basis (×/+,−).',
    matrixLabel: 'H = 1/√2 ·',
    matrixRows: [
      ['1', '1'],
      ['1', '−1'],
    ],
    basisAction: 'H|0⟩ = |+⟩,  H|1⟩ = |−⟩,  H² = I',
  },
  S: {
    type: 'S',
    symbol: 'S',
    name: 'Phase Gate (S = √Z)',
    category: 'Phase',
    numQubits: 1,
    rotationAxis: 'π/2 (90°) about Z-axis',
    summary: 'Adds a +90° quarter-turn relative phase (i) to the |1⟩ component. Applying S twice equals a Pauli-Z gate.',
    matrixLabel: 'S',
    matrixRows: [
      ['1', '0'],
      ['0', 'i'],
    ],
    basisAction: 'S|0⟩ = |0⟩,  S|1⟩ = i|1⟩,  S|+⟩ = |+i⟩',
  },
  T: {
    type: 'T',
    symbol: 'T',
    name: 'T Gate (π/8 Gate = √S)',
    category: 'Phase',
    numQubits: 1,
    rotationAxis: 'π/4 (45°) about Z-axis',
    summary: 'Adds a +45° phase (e^{iπ/4}) to |1⟩. Together with H and CNOT, T unlocks universal quantum computation.',
    matrixLabel: 'T',
    matrixRows: [
      ['1', '0'],
      ['0', 'e^(iπ/4)'],
    ],
    basisAction: 'T|0⟩ = |0⟩,  T|1⟩ = e^(iπ/4)|1⟩',
  },
  RX: {
    type: 'RX',
    symbol: 'Rx',
    name: 'Rx(π/2) Rotation',
    category: 'Rotation',
    numQubits: 1,
    rotationAxis: 'π/2 (90°) about X-axis',
    summary: 'Quarter-turn rotation around the Bloch X-axis, moving |0⟩ down onto the equator at |−i⟩.',
    matrixLabel: 'Rx(π/2) = 1/√2 ·',
    matrixRows: [
      ['1', '−i'],
      ['−i', '1'],
    ],
    basisAction: 'Rx(π/2)|0⟩ = (|0⟩ − i|1⟩)/√2',
  },
  RY: {
    type: 'RY',
    symbol: 'Ry',
    name: 'Ry(π/2) Rotation',
    category: 'Rotation',
    numQubits: 1,
    rotationAxis: 'π/2 (90°) about Y-axis',
    summary: 'Quarter-turn rotation around the Bloch Y-axis, mapping |0⟩ directly to |+⟩ without global phase.',
    matrixLabel: 'Ry(π/2) = 1/√2 ·',
    matrixRows: [
      ['1', '−1'],
      ['1', '1'],
    ],
    basisAction: 'Ry(π/2)|0⟩ = |+⟩,  Ry(π/2)|1⟩ = |−⟩',
  },
  CNOT: {
    type: 'CNOT',
    symbol: 'CX',
    name: 'CNOT (Controlled-NOT)',
    category: 'Multi-Qubit',
    numQubits: 2,
    rotationAxis: 'Conditional X on target',
    summary: 'Flips the target qubit if and only if the control qubit is |1⟩. Paired with Hadamard, it creates entangled Bell states.',
    matrixLabel: 'CNOT',
    matrixRows: [
      ['1', '0', '0', '0'],
      ['0', '1', '0', '0'],
      ['0', '0', '0', '1'],
      ['0', '0', '1', '0'],
    ],
    basisAction: '|c, t⟩ → |c, t ⊕ c⟩',
  },
  CZ: {
    type: 'CZ',
    symbol: 'CZ',
    name: 'Controlled-Z',
    category: 'Multi-Qubit',
    numQubits: 2,
    rotationAxis: 'Conditional π phase flip',
    summary: 'Symmetric phase entangler: flips the sign of the |11⟩ basis state only. Identical regardless of which qubit is control.',
    matrixLabel: 'CZ',
    matrixRows: [
      ['1', '0', '0', '0'],
      ['0', '1', '0', '0'],
      ['0', '0', '1', '0'],
      ['0', '0', '0', '−1'],
    ],
    basisAction: '|11⟩ → −|11⟩ (others unchanged)',
  },
  SWAP: {
    type: 'SWAP',
    symbol: 'SW',
    name: 'SWAP Gate',
    category: 'Multi-Qubit',
    numQubits: 2,
    rotationAxis: 'Exchange two qubits',
    summary: 'Exchanges the quantum states of two qubits — equivalent to three alternating CNOT gates.',
    matrixLabel: 'SWAP',
    matrixRows: [
      ['1', '0', '0', '0'],
      ['0', '0', '1', '0'],
      ['0', '1', '0', '0'],
      ['0', '0', '0', '1'],
    ],
    basisAction: '|a, b⟩ → |b, a⟩',
  },
};

export const GATE_ORDER: GateType[] = [
  'X',
  'Y',
  'Z',
  'H',
  'S',
  'T',
  'RX',
  'RY',
  'CNOT',
  'CZ',
  'SWAP',
];

export interface CircuitOp {
  id: string;
  gate: GateType;
  target: number;
  control?: number; // for CNOT, CZ, SWAP (second qubit)
  note?: string;
}

export interface BlochVector {
  x: number;
  y: number;
  z: number;
  purity: number; // |r| in [0, 1]; 1 = pure, 0 = maximally entangled/mixed
}

export interface BasisAmplitude {
  index: number;
  label: string; // e.g. '00', '01', ...
  amp: Complex;
  prob: number;
  phaseRad: number;
  phaseDeg: number;
}

export interface QuantumStep {
  stepNumber: number;
  opIndex: number; // -1 for initial state |0...0>
  numQubits: number;
  appliedOp: CircuitOp | null;
  title: string;
  subtitle: string;
  explanation: string;
  formula: string;
  formulaResult: string;
  statevector: Complex[];
  amplitudes: BasisAmplitude[];
  blochVectors: BlochVector[];
  isEntangled: boolean;
  ketString: string;
}

export interface QuantumPreset {
  id: string;
  name: string;
  description: string;
  numQubits: number;
  ops: Omit<CircuitOp, 'id'>[];
}

export const QUANTUM_PRESETS: QuantumPreset[] = [
  {
    id: 'single-tour',
    name: 'Pauli X, Y, Z & Hadamard Tour',
    description: 'Walk one qubit through H, Z, H interference, then X, Y, S, and T while watching the Bloch sphere rotate.',
    numQubits: 1,
    ops: [
      { gate: 'H', target: 0, note: 'Create equal superposition |+⟩ = (|0⟩ + |1⟩)/√2' },
      { gate: 'Z', target: 0, note: 'Flip relative phase by 180°: |+⟩ becomes |−⟩' },
      { gate: 'H', target: 0, note: 'Interference converts hidden phase into measurable |1⟩!' },
      { gate: 'X', target: 0, note: 'Pauli-X flips |1⟩ right back to |0⟩' },
      { gate: 'RY', target: 0, note: 'Ry(π/2) rotates |0⟩ down onto the equator at |+⟩' },
      { gate: 'S', target: 0, note: 'S gate adds +90° phase: |+⟩ becomes |+i⟩' },
      { gate: 'T', target: 0, note: 'T gate adds +45° phase around the Z-axis' },
      { gate: 'Y', target: 0, note: 'Pauli-Y performs a combined bit + phase flip (180° about Y)' },
    ],
  },
  {
    id: 'bell-state',
    name: 'Bell Entanglement |Φ⁺⟩',
    description: 'Hadamard followed by CNOT creates maximal 2-qubit entanglement — each individual Bloch vector collapses to the center.',
    numQubits: 2,
    ops: [
      { gate: 'H', target: 0, note: 'Put q0 into superposition |+⟩ while q1 stays |0⟩' },
      { gate: 'CNOT', control: 0, target: 1, note: 'Entangle q0 and q1 into (|00⟩ + |11⟩)/√2!' },
      { gate: 'Z', target: 0, note: 'Phase flip turns |Φ⁺⟩ into orthogonal Bell state |Φ⁻⟩' },
      { gate: 'X', target: 1, note: 'Bit flip transforms |Φ⁻⟩ into |Ψ⁻⟩ = (|01⟩ − |10⟩)/√2 (singlet)' },
    ],
  },
  {
    id: 'phase-interference',
    name: 'Phase & Interference (H–S–Z–H)',
    description: 'See how invisible Z-axis phase rotations turn into dramatic probability shifts once a second Hadamard closes the interferometer.',
    numQubits: 1,
    ops: [
      { gate: 'H', target: 0, note: 'Open superposition on the Bloch equator' },
      { gate: 'S', target: 0, note: 'Quarter-turn phase shift (+90°)' },
      { gate: 'S', target: 0, note: 'Second S gate completes 180° — identical to Pauli-Z!' },
      { gate: 'H', target: 0, note: 'Recombine paths: constructive interference yields 100% |1⟩' },
    ],
  },
  {
    id: 'ghz-3',
    name: '3-Qubit GHZ State',
    description: 'Extend entanglement to 3 qubits using H + chained CNOTs to produce (|000⟩ + |111⟩)/√2.',
    numQubits: 3,
    ops: [
      { gate: 'H', target: 0, note: 'Prepare q0 in |+⟩ superposition' },
      { gate: 'CNOT', control: 0, target: 1, note: 'Entangle q0 and q1' },
      { gate: 'CNOT', control: 1, target: 2, note: 'Chain entanglement to q2 → full GHZ state!' },
    ],
  },
  {
    id: 'bb84-prep',
    name: 'BB84 Polarization Prep (X & H)',
    description: 'Shows the exact quantum circuit Alice uses to encode bits 0/1 in the + and × bases.',
    numQubits: 2,
    ops: [
      { gate: 'X', target: 1, note: 'Set q1 classical bit to |1⟩ while q0 stays |0⟩' },
      { gate: 'H', target: 0, note: 'Apply H to encode bit 0 in × basis → |+⟩ (45°)' },
      { gate: 'H', target: 1, note: 'Apply H to encode bit 1 in × basis → |−⟩ (135°)' },
      { gate: 'CZ', control: 0, target: 1, note: 'Bonus: entangle both encoded qubits with CZ' },
    ],
  },
];

// --- Complex arithmetic helpers ---
const c = (re: number, im = 0): Complex => ({ re, im });
const cAdd = (a: Complex, b: Complex): Complex => ({ re: a.re + b.re, im: a.im + b.im });
const cMul = (a: Complex, b: Complex): Complex => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});
const cConj = (a: Complex): Complex => ({ re: a.re, im: -a.im });
const cAbs2 = (a: Complex): number => a.re * a.re + a.im * a.im;

const INV_SQRT2 = 1 / Math.SQRT2;

function singleQubitMatrix(gate: GateType): [[Complex, Complex], [Complex, Complex]] {
  switch (gate) {
    case 'X':
      return [
        [c(0), c(1)],
        [c(1), c(0)],
      ];
    case 'Y':
      return [
        [c(0), c(0, -1)],
        [c(0, 1), c(0)],
      ];
    case 'Z':
      return [
        [c(1), c(0)],
        [c(0), c(-1)],
      ];
    case 'H':
      return [
        [c(INV_SQRT2), c(INV_SQRT2)],
        [c(INV_SQRT2), c(-INV_SQRT2)],
      ];
    case 'S':
      return [
        [c(1), c(0)],
        [c(0), c(0, 1)],
      ];
    case 'T':
      return [
        [c(1), c(0)],
        [c(0), c(INV_SQRT2, INV_SQRT2)],
      ];
    case 'RX':
      return [
        [c(INV_SQRT2), c(0, -INV_SQRT2)],
        [c(0, -INV_SQRT2), c(INV_SQRT2)],
      ];
    case 'RY':
      return [
        [c(INV_SQRT2), c(-INV_SQRT2)],
        [c(INV_SQRT2), c(INV_SQRT2)],
      ];
    default:
      return [
        [c(1), c(0)],
        [c(0), c(1)],
      ];
  }
}

// Qubit indexing convention: qubit 0 is the leftmost bit (MSB) in ket labels |q0 q1 ...>
function applyOp(state: Complex[], numQubits: number, op: CircuitOp): Complex[] {
  const dim = state.length;
  const next: Complex[] = Array.from({ length: dim }, () => c(0));

  const bitMask = (q: number) => 1 << (numQubits - 1 - q);

  if (op.gate === 'CNOT' && op.control !== undefined) {
    const cMask = bitMask(op.control);
    const tMask = bitMask(op.target);
    for (let i = 0; i < dim; i++) {
      const dst = i & cMask ? i ^ tMask : i;
      next[dst] = cAdd(next[dst], state[i]);
    }
    return next;
  }

  if (op.gate === 'CZ' && op.control !== undefined) {
    const cMask = bitMask(op.control);
    const tMask = bitMask(op.target);
    for (let i = 0; i < dim; i++) {
      const flipSign = (i & cMask) && (i & tMask);
      next[i] = flipSign ? c(-state[i].re, -state[i].im) : { ...state[i] };
    }
    return next;
  }

  if (op.gate === 'SWAP' && op.control !== undefined) {
    const aMask = bitMask(op.control);
    const bMask = bitMask(op.target);
    for (let i = 0; i < dim; i++) {
      const bitA = (i & aMask) !== 0;
      const bitB = (i & bMask) !== 0;
      const dst = bitA === bitB ? i : i ^ aMask ^ bMask;
      next[dst] = cAdd(next[dst], state[i]);
    }
    return next;
  }

  const m = singleQubitMatrix(op.gate);
  const tMask = bitMask(op.target);
  for (let i = 0; i < dim; i++) {
    if (i & tMask) continue;
    const j = i | tMask;
    const a0 = state[i];
    const a1 = state[j];
    next[i] = cAdd(cMul(m[0][0], a0), cMul(m[0][1], a1));
    next[j] = cAdd(cMul(m[1][0], a0), cMul(m[1][1], a1));
  }
  return next;
}

// Compute single-qubit reduced density matrix Bloch vector (x, y, z)
function computeBlochVector(state: Complex[], numQubits: number, qubit: number): BlochVector {
  const dim = state.length;
  const mask = 1 << (numQubits - 1 - qubit);
  let rho00 = 0;
  let rho11 = 0;
  let rho01 = c(0);

  for (let i = 0; i < dim; i++) {
    if (i & mask) continue;
    const j = i | mask;
    rho00 += cAbs2(state[i]);
    rho11 += cAbs2(state[j]);
    rho01 = cAdd(rho01, cMul(state[i], cConj(state[j])));
  }

  const x = 2 * rho01.re;
  const y = -2 * rho01.im; // Tr(rho * Y) = 2 Im(rho_10) = -2 Im(rho_01)
  const z = rho00 - rho11;
  const clamp = (v: number) => (Math.abs(v) < 1e-6 ? 0 : Math.max(-1, Math.min(1, v)));
  const cx = clamp(x);
  const cy = clamp(y);
  const cz = clamp(z);
  const purity = Math.min(1, Math.sqrt(cx * cx + cy * cy + cz * cz));
  return { x: cx, y: cy, z: cz, purity };
}

export function formatComplex(z: Complex): string {
  const eps = 1e-4;
  const re = Math.abs(z.re) < eps ? 0 : z.re;
  const im = Math.abs(z.im) < eps ? 0 : z.im;
  if (re === 0 && im === 0) return '0';
  const fmt = (n: number) => {
    if (Math.abs(n - 1) < 1e-3) return '1';
    if (Math.abs(n + 1) < 1e-3) return '−1';
    if (Math.abs(n - INV_SQRT2) < 1e-3) return '0.71';
    if (Math.abs(n + INV_SQRT2) < 1e-3) return '−0.71';
    return (n < 0 ? '−' : '') + Math.abs(n).toFixed(2);
  };
  if (im === 0) return fmt(re);
  if (re === 0) {
    if (Math.abs(im - 1) < 1e-3) return 'i';
    if (Math.abs(im + 1) < 1e-3) return '−i';
    return `${fmt(im)}i`;
  }
  const absIm = Math.abs(im);
  const imStr = Math.abs(absIm - 1) < 1e-3 ? 'i' : `${absIm.toFixed(2)}i`;
  return `${fmt(re)} ${im >= 0 ? '+' : '−'} ${imStr}`;
}

function buildKetString(state: Complex[], numQubits: number): string {
  const parts: string[] = [];
  for (let i = 0; i < state.length; i++) {
    if (cAbs2(state[i]) < 1e-5) continue;
    const label = i.toString(2).padStart(numQubits, '0');
    const coeff = formatComplex(state[i]);
    if (coeff === '1') parts.push(`|${label}⟩`);
    else if (coeff === '−1') parts.push(`−|${label}⟩`);
    else if (coeff.includes('+') || (coeff.includes('−') && !coeff.startsWith('−'))) {
      parts.push(`(${coeff})|${label}⟩`);
    } else {
      parts.push(`${coeff}|${label}⟩`);
    }
  }
  return parts.join(' + ').replace(/\+ −/g, '− ') || '0';
}

function buildAmplitudes(state: Complex[], numQubits: number): BasisAmplitude[] {
  return state.map((amp, i) => {
    const prob = cAbs2(amp);
    const phaseRad = prob < 1e-6 ? 0 : Math.atan2(amp.im, amp.re);
    const phaseDeg = (phaseRad * 180) / Math.PI;
    return {
      index: i,
      label: i.toString(2).padStart(numQubits, '0'),
      amp,
      prob,
      phaseRad,
      phaseDeg: Math.abs(phaseDeg) < 0.1 ? 0 : phaseDeg,
    };
  });
}

export function runQuantumCircuit(numQubits: number, ops: CircuitOp[]): QuantumStep[] {
  const dim = 1 << numQubits;
  let state: Complex[] = Array.from({ length: dim }, (_, i) => (i === 0 ? c(1) : c(0)));

  const makeSnapshot = (
    stepNumber: number,
    opIndex: number,
    appliedOp: CircuitOp | null,
    title: string,
    subtitle: string,
    explanation: string,
    formula: string,
    formulaResult: string
  ): QuantumStep => {
    const blochVectors = Array.from({ length: numQubits }, (_, q) =>
      computeBlochVector(state, numQubits, q)
    );
    const isEntangled = numQubits > 1 && blochVectors.some((b) => b.purity < 0.99);
    return {
      stepNumber,
      opIndex,
      numQubits,
      appliedOp,
      title,
      subtitle,
      explanation,
      formula,
      formulaResult,
      statevector: state.map((z) => ({ ...z })),
      amplitudes: buildAmplitudes(state, numQubits),
      blochVectors,
      isEntangled,
      ketString: buildKetString(state, numQubits),
    };
  };

  const steps: QuantumStep[] = [];
  const initLabel = '0'.repeat(numQubits);
  steps.push(
    makeSnapshot(
      1,
      -1,
      null,
      `Initialize |${initLabel}⟩`,
      `${numQubits}-qubit register · all qubits reset to |0⟩`,
      `Every qubit begins in the ground computational basis state |0⟩ (pointing straight up at the North Pole of the Bloch sphere, z = +1). Step forward to watch each quantum gate transform the amplitudes and Bloch vectors.`,
      `|ψ₀⟩ = |${initLabel}⟩`,
      `100% probability on |${initLabel}⟩`
    )
  );

  ops.forEach((op, idx) => {
    state = applyOp(state, numQubits, op);
    const meta = GATE_LIBRARY[op.gate];
    const ket = buildKetString(state, numQubits);
    const targetDesc =
      meta.numQubits === 2 && op.control !== undefined
        ? `${op.gate === 'SWAP' ? `q${op.control} ↔ q${op.target}` : `control q${op.control} → target q${op.target}`}`
        : `qubit q${op.target}`;

    steps.push(
      makeSnapshot(
        steps.length + 1,
        idx,
        op,
        `Step ${idx + 1} · ${meta.name} on ${targetDesc}`,
        meta.rotationAxis,
        op.note ?? meta.summary,
        `${meta.basisAction}`,
        `|ψ⟩ = ${ket}`
      )
    );
  });

  return steps;
}
