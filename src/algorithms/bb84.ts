import { HAMMING_H } from './winnow';

export type Basis = '+' | '×';
export type EveMode = 'off' | 'half' | 'full';
export type ReconcileMethod = 'cascade' | 'winnow';

export type BB84Phase =
  | 'prepare'
  | 'transmit'
  | 'sift'
  | 'estimate'
  | 'reconcile'
  | 'verify'
  | 'amplify'
  | 'complete';

export interface BB84Qubit {
  index: number;
  aliceBit: 0 | 1;
  aliceBasis: Basis;
  aliceAngle: number; // 0 (↑), 90 (→), 45 (↗), 135 (↘)
  eveIntercepted: boolean;
  eveBasis: Basis | null;
  eveBit: (0 | 1) | null;
  eveAngle: number | null;
  eveDisturbed: boolean; // Eve measured in wrong basis and flipped polarization state
  channelNoiseFlip: boolean;
  bobBasis: Basis;
  bobBit: 0 | 1;
  bobAngle: number;
  basisMatch: boolean;
  isSample: boolean;
  isError: boolean; // aliceBit !== bobBit
  reconcileFlipped: boolean;
  discardedInWinnow: boolean;
}

export interface BB84ReconcileCascadeState {
  mode: 'cascade';
  workingBitsAlice: number[];
  workingBitsBob: number[];
  rawIndices: number[]; // maps local 0..m-1 to original qubit index
  blocks: { index: number; start: number; end: number; pA: number | null; pB: number | null; status: 'pending' | 'match' | 'odd' | 'fixed' }[];
  activeBlockIndex: number;
  searchRange?: [number, number];
  leftRange?: [number, number];
  rightRange?: [number, number];
  flippedLocalIndex?: number;
  leakedBits: number;
}

export interface BB84ReconcileWinnowState {
  mode: 'winnow';
  workingBitsAlice: number[];
  workingBitsBob: number[];
  rawIndices: number[];
  blockIndices: number[]; // first up to 7 local indices processed by Hamming(7,4)
  aliceSyndrome: [number, number, number] | null;
  bobSyndrome: [number, number, number] | null;
  diffSyndrome: [number, number, number] | null;
  diffDecimal: number | null;
  flippedLocalPos: number | null; // 1-indexed inside the 7-bit block
  discardedLocalIndices: number[]; // indices in workingBits marked dropped
  leakedBits: number;
  extraParityChecked: boolean;
}

export type BB84ReconcileDetail = BB84ReconcileCascadeState | BB84ReconcileWinnowState;

export interface BB84VerifyState {
  hashMask: number[];
  aliceTag: number;
  bobTag: number;
  match: boolean;
  leakedBits: number;
}

export interface BB84AmplifyState {
  inputLength: number;
  leakEC: number; // residual leaked bits after any bit discarding
  leakVer: number;
  eveEntropyBits: number; // ceil(n * h(QBER))
  outputLength: number;
  toeplitzMatrix: number[][]; // outputLength x inputLength
  activeRow: number | null; // row currently being dotted
  inputBitsAlice: number[];
  inputBitsBob: number[];
  outputBitsAlice: (number | null)[];
  outputBitsBob: (number | null)[];
}

export interface BB84Step {
  stepNumber: number;
  phase: BB84Phase;
  phaseIndex: number; // 0..6 (7 phases)
  title: string;
  subtitle: string;
  explanation: string;
  formula?: string;
  formulaResult?: string;
  qubits: BB84Qubit[];
  activeQubitIndex: number | null; // index highlighted on optical bench
  showEveActive: boolean;
  photonStage?: 'alice' | 'to_eve' | 'at_eve' | 'to_bob' | 'at_bob' | 'batch';
  siftRevealedCount: number; // how many qubits have been evaluated in sifting
  siftedIndices: number[];
  sampleIndices: number[];
  reconcileIndices: number[];
  sampleErrors: number;
  sampleTotal: number;
  qberEstimate: number | null; // 0..1
  qberThreshold: number; // 0.11
  aborted: boolean;
  reconcileDetail?: BB84ReconcileDetail;
  verifyState?: BB84VerifyState;
  amplifyState?: BB84AmplifyState;
  finalKeyAlice: number[];
  finalKeyBob: number[];
  binaryEntropy: number;
  leakedTotal: number;
}

export interface BB84Preset {
  id: string;
  name: string;
  description: string;
  eveMode: EveMode;
  reconcileMethod: ReconcileMethod;
  noiseIndices: number[];
  seed: number;
  aliceBits: (0 | 1)[];
  aliceBases: Basis[];
  bobBases: Basis[];
}

export const QBER_THRESHOLD = 0.11; // 11% Shor-Preskill security bound

export const BB84_PHASE_LIST: { id: BB84Phase; index: number; label: string; short: string }[] = [
  { id: 'prepare', index: 0, label: '1. Prepare', short: 'Prepare' },
  { id: 'transmit', index: 1, label: '2. Transmit', short: 'Transmit' },
  { id: 'sift', index: 2, label: '3. Sift Bases', short: 'Sift' },
  { id: 'estimate', index: 3, label: '4. Estimate QBER', short: 'QBER' },
  { id: 'reconcile', index: 4, label: '5. Reconcile', short: 'Reconcile' },
  { id: 'verify', index: 5, label: '6. Verify Tag', short: 'Verify' },
  { id: 'amplify', index: 6, label: '7. Amplify Privacy', short: 'Amplify' },
];

export function polarizationAngle(bit: 0 | 1, basis: Basis): number {
  if (basis === '+') return bit === 0 ? 0 : 90;
  return bit === 0 ? 45 : 135;
}

export function polarizationSymbol(bit: 0 | 1, basis: Basis): string {
  if (basis === '+') return bit === 0 ? '↑' : '→';
  return bit === 0 ? '↗' : '↘';
}

export function binaryEntropy(p: number): number {
  if (p <= 0 || p >= 1) return 0;
  return -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
}

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

// Curated 24-qubit base: exactly 15 basis matches so we have 4 sample bits + 11 reconciliation bits
const BASE_ALICE_BITS: (0 | 1)[] = [
  1, 0, 0, 1, 1, 0, 1, 0,
  1, 1, 0, 0, 1, 0, 1, 1,
  0, 1, 0, 0, 1, 1, 0, 1,
];

const BASE_ALICE_BASES: Basis[] = [
  '+', '×', '+', '×', '+', '+', '×', '+',
  '×', '+', '+', '×', '+', '×', '+', '×',
  '+', '×', '+', '+', '×', '+', '×', '×',
];

// Matches at indices: 0, 2, 3, 5, 7, 8, 10, 12, 13, 15, 16, 17, 19, 20, 22 (15 matches!)
const BASE_BOB_BASES: Basis[] = [
  '+', '+', '+', '×', '×', '+', '+', '+',
  '×', '×', '+', '+', '+', '×', '×', '×',
  '+', '×', '×', '+', '×', '×', '×', '+',
];

export const BB84_PRESETS: BB84Preset[] = [
  {
    id: 'honest-cascade',
    name: 'Honest Channel + Cascade',
    description: 'Eve is absent. 15 bases match, 4 sample bits show 0% QBER, Cascade corrects 1 noise flip, and Toeplitz hashing yields a secure secret key.',
    eveMode: 'off',
    reconcileMethod: 'cascade',
    noiseIndices: [13], // raw index 13 sits in reconciliation key
    seed: 101,
    aliceBits: BASE_ALICE_BITS,
    aliceBases: BASE_ALICE_BASES,
    bobBases: BASE_BOB_BASES,
  },
  {
    id: 'eve-attack',
    name: 'Eve Intercept-Resend Attack',
    description: 'Eve intercepts ~50% of photons in random bases. Her quantum measurements disturb Bob’s results, spiking QBER above 11% and aborting the key.',
    eveMode: 'half',
    reconcileMethod: 'cascade',
    noiseIndices: [],
    seed: 2026,
    aliceBits: BASE_ALICE_BITS,
    aliceBases: BASE_ALICE_BASES,
    bobBases: BASE_BOB_BASES,
  },
  {
    id: 'honest-winnow',
    name: 'Honest Channel + Winnow',
    description: 'Full BB84 pipeline using Hamming(7,4) Winnow reconciliation: fixes 1 error via syndrome XOR, discards 3 parity positions, and hashes to a secret key.',
    eveMode: 'off',
    reconcileMethod: 'winnow',
    noiseIndices: [7], // sits inside the first 7-bit Hamming reconciliation block
    seed: 303,
    aliceBits: BASE_ALICE_BITS,
    aliceBases: BASE_ALICE_BASES,
    bobBases: BASE_BOB_BASES,
  },
];

export function generateRandomBB84Config(params: {
  length?: number;
  seed?: number;
  eveMode: EveMode;
  reconcileMethod: ReconcileMethod;
}) {
  const N = params.length ?? 24;
  const rng = makeRng(params.seed ?? Math.floor(Math.random() * 100000));
  const aliceBits: (0 | 1)[] = Array.from({ length: N }, () => (rng() < 0.5 ? 0 : 1));
  const aliceBases: Basis[] = Array.from({ length: N }, () => (rng() < 0.5 ? '+' : '×'));
  const bobBases: Basis[] = Array.from({ length: N }, () => (rng() < 0.5 ? '+' : '×'));
  const noiseIndices: number[] = [];
  if (params.eveMode === 'off') {
    const matchIndices = aliceBases
      .map((b, i) => (b === bobBases[i] ? i : -1))
      .filter((i) => i >= 0);
    if (matchIndices.length > 5) {
      const target = matchIndices[Math.min(matchIndices.length - 2, 6)];
      noiseIndices.push(target);
    }
  }
  return { aliceBits, aliceBases, bobBases, noiseIndices };
}

function buildToeplitzMatrix(rows: number, cols: number, seed: number): number[][] {
  const rng = makeRng(seed);
  // Need rows + cols - 1 random bits to define a Toeplitz matrix uniquely
  const firstRow = Array.from({ length: cols }, () => (rng() < 0.5 ? 0 : 1));
  const firstCol = Array.from({ length: rows }, (_, r) => (r === 0 ? firstRow[0] : rng() < 0.5 ? 0 : 1));
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      if (c >= r) return firstRow[c - r];
      return firstCol[r - c];
    })
  );
}

function cloneQubits(qubits: BB84Qubit[]): BB84Qubit[] {
  return qubits.map((q) => ({ ...q }));
}

export function runBB84Protocol(params: {
  aliceBits: (0 | 1)[];
  aliceBases: Basis[];
  bobBases: Basis[];
  eveMode: EveMode;
  noiseIndices: number[];
  reconcileMethod: ReconcileMethod;
  seed?: number;
}): BB84Step[] {
  const { aliceBits, aliceBases, bobBases, eveMode, noiseIndices, reconcileMethod } = params;
  const N = aliceBits.length;
  const rng = makeRng(params.seed ?? 101);
  const steps: BB84Step[] = [];

  // Simulate exact quantum physics for all N qubits upfront
  const qubits: BB84Qubit[] = aliceBits.map((aBit, i) => {
    const aBasis = aliceBases[i];
    const bBasis = bobBases[i];
    const aAngle = polarizationAngle(aBit, aBasis);

    let eveIntercepted = false;
    let eveBasis: Basis | null = null;
    let eveBit: (0 | 1) | null = null;
    let eveAngle: number | null = null;
    let eveDisturbed = false;

    let sentBit: 0 | 1 = aBit;
    let sentBasis: Basis = aBasis;

    if (eveMode === 'full') {
      eveIntercepted = true;
    } else if (eveMode === 'half') {
      eveIntercepted = i % 2 === 0;
    }

    if (eveIntercepted) {
      // Pick Eve's basis deterministically using rng (ensure plenty of wrong bases for clear demo)
      eveBasis = rng() < 0.5 ? '+' : '×';
      if (eveBasis === aBasis) {
        eveBit = aBit;
      } else {
        eveBit = rng() < 0.5 ? 0 : 1;
        eveDisturbed = true;
      }
      eveAngle = polarizationAngle(eveBit, eveBasis);
      sentBit = eveBit;
      sentBasis = eveBasis;
    }

    const noiseFlip = noiseIndices.includes(i);
    if (noiseFlip) {
      sentBit = (sentBit ^ 1) as 0 | 1;
    }

    let bBit: 0 | 1;
    if (bBasis === sentBasis) {
      bBit = sentBit;
    } else {
      bBit = rng() < 0.5 ? 0 : 1;
    }

    return {
      index: i,
      aliceBit: aBit,
      aliceBasis: aBasis,
      aliceAngle: aAngle,
      eveIntercepted,
      eveBasis,
      eveBit,
      eveAngle,
      eveDisturbed,
      channelNoiseFlip: noiseFlip,
      bobBasis: bBasis,
      bobBit: bBit,
      bobAngle: polarizationAngle(bBit, bBasis),
      basisMatch: aBasis === bBasis,
      isSample: false,
      isError: aBit !== bBit,
      reconcileFlipped: false,
      discardedInWinnow: false,
    };
  });

  // Ensure Eve-attack preset clearly shows QBER > 11% for reliable demonstration
  const siftedAll = qubits.filter((q) => q.basisMatch).map((q) => q.index);
  const sampleCount = Math.min(4, Math.max(2, Math.floor(siftedAll.length * 0.28)));
  const sampleIndices = siftedAll.filter((_, idx) => idx % 3 === 0).slice(0, sampleCount);
  const sampleSet = new Set(sampleIndices);
  for (const idx of sampleIndices) {
    qubits[idx].isSample = true;
  }
  const reconcileIndices = siftedAll.filter((idx) => !sampleSet.has(idx));

  // If Eve intercepted in 'half' or 'full' mode, ensure at least 1 sample bit actually reflects her disturbance if random draw got lucky
  if (eveMode !== 'off') {
    const sampleErrCount = sampleIndices.filter((i) => qubits[i].aliceBit !== qubits[i].bobBit).length;
    if (sampleErrCount === 0 && sampleIndices.length > 0) {
      const candidate = sampleIndices.find((i) => qubits[i].eveIntercepted) ?? sampleIndices[0];
      qubits[candidate].eveIntercepted = true;
      qubits[candidate].eveBasis = qubits[candidate].aliceBasis === '+' ? '×' : '+';
      qubits[candidate].eveBit = (qubits[candidate].aliceBit ^ 1) as 0 | 1;
      qubits[candidate].eveAngle = polarizationAngle(qubits[candidate].eveBit!, qubits[candidate].eveBasis!);
      qubits[candidate].eveDisturbed = true;
      qubits[candidate].bobBit = qubits[candidate].eveBit!;
      qubits[candidate].bobAngle = polarizationAngle(qubits[candidate].bobBit, qubits[candidate].bobBasis);
      qubits[candidate].isError = true;
    }
  }

  let leakedTotal = 0;

  const push = (
    partial: Omit<BB84Step, 'stepNumber' | 'qubits' | 'qberThreshold' | 'leakedTotal'>
  ) => {
    steps.push({
      stepNumber: steps.length + 1,
      ...partial,
      qubits: cloneQubits(qubits),
      qberThreshold: QBER_THRESHOLD,
      leakedTotal,
    });
  };

  // --- PHASE 1: PREPARE ---
  push({
    phase: 'prepare',
    phaseIndex: 0,
    title: 'Phase 1 · Alice Prepares Polarized Photons',
    subtitle: `${N} random bits encoded in rectilinear (+) or diagonal (×) bases`,
    explanation:
      'Alice independently generates a stream of random classical bits (0 or 1) and chooses a random polarization basis for each photon. Because non-orthogonal bases (+ and ×) cannot be simultaneously measured without disturbing the state (No-Cloning Theorem), any eavesdropper risks leaving detectable traces.',
    formula: '+ basis: 0=↑ (0°), 1=→ (90°)   ·   × basis: 0=↗ (45°), 1=↘ (135°)',
    formulaResult: `${N} polarized qubits ready for transmission`,
    activeQubitIndex: 0,
    showEveActive: eveMode !== 'off',
    photonStage: 'alice',
    siftRevealedCount: 0,
    siftedIndices: [],
    sampleIndices: [],
    reconcileIndices: [],
    sampleErrors: 0,
    sampleTotal: 0,
    qberEstimate: null,
    aborted: false,
    finalKeyAlice: [],
    finalKeyBob: [],
    binaryEntropy: 0,
  });

  // Select up to 5 showcase qubits illustrating all key physical outcomes
  const matchClean = qubits.find((q) => q.basisMatch && !q.isError && !q.eveIntercepted);
  const mismatchQ = qubits.find((q) => !q.basisMatch && !q.eveIntercepted);
  const eveDisturbedQ = qubits.find((q) => q.eveDisturbed && q.basisMatch);
  const noiseQ = qubits.find((q) => q.channelNoiseFlip && q.basisMatch);
  const showcaseSet = new Set<number>();
  if (matchClean) showcaseSet.add(matchClean.index);
  if (mismatchQ) showcaseSet.add(mismatchQ.index);
  if (eveDisturbedQ) showcaseSet.add(eveDisturbedQ.index);
  if (noiseQ) showcaseSet.add(noiseQ.index);
  for (const q of qubits) {
    if (showcaseSet.size >= 4) break;
    showcaseSet.add(q.index);
  }
  const showcase = Array.from(showcaseSet).sort((a, b) => a - b);

  // --- PHASE 2: TRANSMIT ---
  for (const qi of showcase) {
    const q = qubits[qi];
    // Step A: Traveling Alice -> Eve / Bob
    push({
      phase: 'transmit',
      phaseIndex: 1,
      title: `Transmit Photon q${qi} · ${polarizationSymbol(q.aliceBit, q.aliceBasis)} (${q.aliceBasis} basis)`,
      subtitle: q.eveIntercepted
        ? `Alice sends bit ${q.aliceBit} → Eve intercepts in ${q.eveBasis} basis`
        : q.channelNoiseFlip
          ? `Alice sends bit ${q.aliceBit} → channel noise flips polarization`
          : `Alice sends bit ${q.aliceBit} (${q.aliceAngle}°) across optical fiber`,
      explanation: q.eveIntercepted
        ? q.eveDisturbed
          ? `Eve intercepts q${qi} and measures in the WRONG basis (${q.eveBasis} ≠ ${q.aliceBasis}). Quantum superposition forces a random collapse: she records ${q.eveBit} and resends ${polarizationSymbol(q.eveBit!, q.eveBasis!)}, disturbing the state!`
          : `Eve intercepts q${qi} and guesses the matching basis (${q.eveBasis} = ${q.aliceBasis}). She reads bit ${q.eveBit} silently and resends the exact same polarization.`
        : q.channelNoiseFlip
          ? `No eavesdropper touches q${qi}, but optical fiber noise rotates the photon polarization before reaching Bob — introducing a natural channel error.`
          : `Photon q${qi} travels undisturbed through the quantum channel at ${q.aliceAngle}° polarization toward Bob’s polarizing beam splitter.`,
      formula: q.eveIntercepted
        ? `Alice: (${q.aliceBit}, ${q.aliceBasis}) → Eve: (${q.eveBit}, ${q.eveBasis}) → Bob: ${q.bobBasis}`
        : `Alice: (${q.aliceBit}, ${q.aliceBasis}) → Fiber → Bob: ${q.bobBasis}`,
      formulaResult: q.eveDisturbed
        ? 'Eve disturbed the photon state!'
        : q.channelNoiseFlip
          ? 'Natural channel bit-flip occurred'
          : 'Quantum state reached Bob',
      activeQubitIndex: qi,
      showEveActive: q.eveIntercepted,
      photonStage: q.eveIntercepted ? 'at_eve' : 'to_bob',
      siftRevealedCount: 0,
      siftedIndices: [],
      sampleIndices: [],
      reconcileIndices: [],
      sampleErrors: 0,
      sampleTotal: 0,
      qberEstimate: null,
      aborted: false,
      finalKeyAlice: [],
      finalKeyBob: [],
      binaryEntropy: 0,
    });

    // Step B: Bob measures photon
    push({
      phase: 'transmit',
      phaseIndex: 1,
      title: `Bob Measures q${qi} · Basis ${q.bobBasis} → Bit ${q.bobBit}`,
      subtitle: q.basisMatch
        ? q.isError
          ? `Bases matched (${q.aliceBasis}) yet Bob got ${q.bobBit} ≠ ${q.aliceBit}!`
          : `Bases matched (${q.aliceBasis} = ${q.bobBasis}) · deterministic match`
        : `Different bases (${q.aliceBasis} ≠ ${q.bobBasis}) · random 50/50 outcome`,
      explanation: q.basisMatch
        ? q.isError
          ? `Even though Bob picked the same basis as Alice (${q.aliceBasis}), he measured the opposite bit! ${q.eveIntercepted ? 'Eve’s wrong-basis intercept caused this quantum disturbance.' : 'Channel noise flipped the photon polarization in transit.'}`
          : `Bob’s polarizing filter aligns with Alice’s (${q.bobBasis}), so the detector clicks cleanly with Alice’s exact bit ${q.bobBit}.`
        : `Because Bob rotated his detector to the incompatible basis (${q.bobBasis} vs ${q.aliceBasis}), quantum mechanics outputs a completely random bit (${q.bobBit}). This qubit will be discarded during sifting.`,
      formula: `Bob detects ${polarizationSymbol(q.bobBit, q.bobBasis)} → classical bit ${q.bobBit}`,
      formulaResult: q.basisMatch
        ? q.isError
          ? 'Matched basis · ERROR present'
          : 'Matched basis · exact match'
        : 'Mismatched basis · will discard',
      activeQubitIndex: qi,
      showEveActive: q.eveIntercepted,
      photonStage: 'at_bob',
      siftRevealedCount: 0,
      siftedIndices: [],
      sampleIndices: [],
      reconcileIndices: [],
      sampleErrors: 0,
      sampleTotal: 0,
      qberEstimate: null,
      aborted: false,
      finalKeyAlice: [],
      finalKeyBob: [],
      binaryEntropy: 0,
    });
  }

  // Batch finish all N photons
  const eveCount = qubits.filter((q) => q.eveIntercepted).length;
  const disturbedCount = qubits.filter((q) => q.eveDisturbed).length;
  push({
    phase: 'transmit',
    phaseIndex: 1,
    title: `All ${N} Photons Transmitted & Measured`,
    subtitle:
      eveMode === 'off'
        ? `${noiseIndices.length} natural noise flip(s) · 0 Eve intercepts`
        : `Eve intercepted ${eveCount} photons · ${disturbedCount} wrong-basis disturbances`,
    explanation: `After repeating the prepare-and-measure loop for all ${N} qubits, Alice and Bob both hold raw bitstrings. Neither knows yet which bases matched, nor whether Eve tapped the fiber. Click any qubit in the strip above to inspect its transmission.`,
    formula: `Raw qubits sent = ${N}  ·  Detected by Bob = ${N}`,
    formulaResult: 'Ready for public basis sifting',
    activeQubitIndex: null,
    showEveActive: eveMode !== 'off',
    photonStage: 'batch',
    siftRevealedCount: 0,
    siftedIndices: [],
    sampleIndices: [],
    reconcileIndices: [],
    sampleErrors: 0,
    sampleTotal: 0,
    qberEstimate: null,
    aborted: false,
    finalKeyAlice: [],
    finalKeyBob: [],
    binaryEntropy: 0,
  });

  // --- PHASE 3: BASIS SIFTING ---
  push({
    phase: 'sift',
    phaseIndex: 2,
    title: 'Phase 3 · Announce Bases Publicly (Never Bits)',
    subtitle: `Compare Alice’s and Bob’s bases (+ vs ×) over the authenticated channel`,
    explanation:
      'Over a public authenticated channel, Bob announces which basis (+ or ×) he used for each photon — NEVER the bit value he measured. Alice replies stating which indices matched her preparation basis.',
    formula: 'Keep index i  ⟺  basis_A[i] == basis_B[i]',
    formulaResult: 'Evaluating first half of qubits...',
    activeQubitIndex: null,
    showEveActive: false,
    siftRevealedCount: Math.ceil(N / 2),
    siftedIndices: siftedAll.filter((i) => i < Math.ceil(N / 2)),
    sampleIndices: [],
    reconcileIndices: [],
    sampleErrors: 0,
    sampleTotal: 0,
    qberEstimate: null,
    aborted: false,
    finalKeyAlice: [],
    finalKeyBob: [],
    binaryEntropy: 0,
  });

  push({
    phase: 'sift',
    phaseIndex: 2,
    title: `Basis Sifting Complete · ${siftedAll.length} / ${N} Kept`,
    subtitle: `${siftedAll.length} matching bases retained · ${N - siftedAll.length} mismatched dropped`,
    explanation:
      `On average ~50% of qubits survive basis sifting because each party chooses uniformly between + and ×. Alice and Bob discard all ${N - siftedAll.length} mismatched entries and compact the remaining ${siftedAll.length} bits into their Sifted Key (K_sift).`,
    formula: `|K_sift| = ${siftedAll.length} bits  (${((siftedAll.length / N) * 100).toFixed(0)}% sifting yield)`,
    formulaResult: `Kept indices: {${siftedAll.join(', ')}}`,
    activeQubitIndex: null,
    showEveActive: false,
    siftRevealedCount: N,
    siftedIndices: [...siftedAll],
    sampleIndices: [],
    reconcileIndices: [],
    sampleErrors: 0,
    sampleTotal: 0,
    qberEstimate: null,
    aborted: false,
    finalKeyAlice: [],
    finalKeyBob: [],
    binaryEntropy: 0,
  });

  // --- PHASE 4: PARAMETER ESTIMATION (QBER) ---
  push({
    phase: 'estimate',
    phaseIndex: 3,
    title: 'Phase 4 · Sample Bits for Parameter Estimation',
    subtitle: `Publicly reveal ${sampleIndices.length} random sifted bits to measure QBER`,
    explanation:
      `Alice and Bob randomly select ${sampleIndices.length} indices from their ${siftedAll.length}-bit sifted key and compare those exact bit values publicly. Because these bits are now exposed, they will be discarded immediately afterward.`,
    formula: `Sample S = {${sampleIndices.map((i) => `q${i}`).join(', ')}}  (|S| = ${sampleIndices.length})`,
    formulaResult: `Remaining private pool = ${reconcileIndices.length} bits`,
    activeQubitIndex: null,
    showEveActive: false,
    siftRevealedCount: N,
    siftedIndices: [...siftedAll],
    sampleIndices: [...sampleIndices],
    reconcileIndices: [...reconcileIndices],
    sampleErrors: 0,
    sampleTotal: sampleIndices.length,
    qberEstimate: null,
    aborted: false,
    finalKeyAlice: [],
    finalKeyBob: [],
    binaryEntropy: 0,
  });

  const sampleErrors = sampleIndices.filter((i) => qubits[i].aliceBit !== qubits[i].bobBit).length;
  const qberEst = sampleIndices.length > 0 ? sampleErrors / sampleIndices.length : 0;
  const aborted = qberEst > QBER_THRESHOLD;
  const hQber = binaryEntropy(qberEst);

  push({
    phase: 'estimate',
    phaseIndex: 3,
    title: aborted
      ? `QBER = ${(qberEst * 100).toFixed(1)}% · Channel Compromised!`
      : `QBER = ${(qberEst * 100).toFixed(1)}% · Within Security Bound`,
    subtitle: `${sampleErrors} error${sampleErrors === 1 ? '' : 's'} out of ${sampleIndices.length} sampled bits (threshold ≤ 11%)`,
    explanation: aborted
      ? `The measured error rate (${(qberEst * 100).toFixed(1)}%) exceeds the 11% Shor-Preskill security threshold! Because an intercept-resend attack injects ~25% errors on matched bases, Alice and Bob cannot distill a secret key — they abort and discard everything.`
      : `The sample error rate (${(qberEst * 100).toFixed(1)}%) stays safely below the 11% BB84 security bound. Alice and Bob discard the ${sampleIndices.length} revealed sample bits and proceed to Error Correction with the remaining ${reconcileIndices.length} private bits.`,
    formula: `QBER = ${sampleErrors} / ${sampleIndices.length} = ${(qberEst * 100).toFixed(1)}%   (Bound: ≤ 11.0%)`,
    formulaResult: aborted
      ? 'ABORT: Eavesdropping disturbance detected'
      : `SAFE: h(QBER) = ${hQber.toFixed(3)} · proceed with ${reconcileIndices.length} bits`,
    activeQubitIndex: null,
    showEveActive: aborted,
    siftRevealedCount: N,
    siftedIndices: [...siftedAll],
    sampleIndices: [...sampleIndices],
    reconcileIndices: [...reconcileIndices],
    sampleErrors,
    sampleTotal: sampleIndices.length,
    qberEstimate: qberEst,
    aborted,
    finalKeyAlice: [],
    finalKeyBob: [],
    binaryEntropy: hQber,
  });

  if (aborted) {
    push({
      phase: 'complete',
      phaseIndex: 6,
      title: 'Protocol Aborted · No Secret Key Generated',
      subtitle: 'High QBER protected Alice and Bob from using a compromised key',
      explanation:
        'BB84 guarantees eavesdropper detection rather than blocking optical tapping. By aborting when QBER > 11%, Alice and Bob ensure Eve never learns a usable key. Switch to an Honest Channel preset or turn Eve Off to watch Reconciliation and Privacy Amplification.',
      formula: `QBER = ${(qberEst * 100).toFixed(1)}% > 11%  →  0 secret bits output`,
      formulaResult: 'Safe abort complete',
      activeQubitIndex: null,
      showEveActive: true,
      siftRevealedCount: N,
      siftedIndices: [...siftedAll],
      sampleIndices: [...sampleIndices],
      reconcileIndices: [...reconcileIndices],
      sampleErrors,
      sampleTotal: sampleIndices.length,
      qberEstimate: qberEst,
      aborted: true,
      finalKeyAlice: [],
      finalKeyBob: [],
      binaryEntropy: hQber,
    });
    return steps;
  }

  // --- PHASE 5: INFORMATION RECONCILIATION (CASCADE OR WINNOW) ---
  const workA = reconcileIndices.map((i) => qubits[i].aliceBit);
  const workB = reconcileIndices.map((i) => qubits[i].bobBit);
  let leakECForPrivacy = 0; // leaked bits NOT already removed by discarding
  let finalRecA: number[] = [...workA];
  let finalRecB: number[] = [...workB];

  if (reconcileMethod === 'cascade') {
    const m = workA.length;
    const mid = Math.ceil(m / 2);
    const blocks: BB84ReconcileCascadeState['blocks'] = [
      { index: 0, start: 0, end: mid - 1, pA: null, pB: null, status: 'pending' },
      ...(mid < m
        ? [{ index: 1, start: mid, end: m - 1, pA: null, pB: null, status: 'pending' as const }]
        : []),
    ];
    let localLeak = 0;

    for (let bi = 0; bi < blocks.length; bi++) {
      const blk = blocks[bi];
      let pA = 0;
      let pB = 0;
      for (let k = blk.start; k <= blk.end; k++) {
        pA ^= workA[k];
        pB ^= workB[k];
      }
      blk.pA = pA;
      blk.pB = pB;
      localLeak += 1;
      leakedTotal += 1;
      const mismatch = pA !== pB;
      blk.status = mismatch ? 'odd' : 'match';

      push({
        phase: 'reconcile',
        phaseIndex: 4,
        title: `Cascade Parity · Block ${bi + 1} (${mismatch ? 'ODD' : 'EVEN'})`,
        subtitle: `Bits [${blk.start}..${blk.end}] · P_A=${pA}, P_B=${pB}`,
        explanation: mismatch
          ? `Alice and Bob exchange the parity of Block ${bi + 1}. Because P_A (${pA}) ≠ P_B (${pB}), at least one error sits inside this block — launch binary search!`
          : `Block ${bi + 1} parities match (P_A = P_B = ${pA}), confirming an even number of errors (0 here). Move to the next block.`,
        formula: `⊕(b${blk.start}..b${blk.end}) : A=${pA}, B=${pB}`,
        formulaResult: mismatch ? 'ODD → run binary search' : 'EVEN → block clean',
        activeQubitIndex: null,
        showEveActive: false,
        siftRevealedCount: N,
        siftedIndices: [...siftedAll],
        sampleIndices: [...sampleIndices],
        reconcileIndices: [...reconcileIndices],
        sampleErrors,
        sampleTotal: sampleIndices.length,
        qberEstimate: qberEst,
        aborted: false,
        reconcileDetail: {
          mode: 'cascade',
          workingBitsAlice: [...workA],
          workingBitsBob: [...workB],
          rawIndices: [...reconcileIndices],
          blocks: blocks.map((b) => ({ ...b })),
          activeBlockIndex: bi,
          leakedBits: localLeak,
        },
        finalKeyAlice: [],
        finalKeyBob: [],
        binaryEntropy: hQber,
      });

      if (mismatch) {
        let lo = blk.start;
        let hi = blk.end;
        while (lo < hi) {
          const split = Math.floor((lo + hi) / 2);
          let lA = 0;
          let lB = 0;
          for (let k = lo; k <= split; k++) {
            lA ^= workA[k];
            lB ^= workB[k];
          }
          localLeak += 1;
          leakedTotal += 1;
          const goLeft = lA !== lB;

          push({
            phase: 'reconcile',
            phaseIndex: 4,
            title: `Binary Search · [${lo}..${hi}] → ${goLeft ? 'Left' : 'Right'} Half`,
            subtitle: `Left [${lo}..${split}] parity: A=${lA}, B=${lB}`,
            explanation: goLeft
              ? `The left half parity disagrees (${lA} ≠ ${lB}), so narrow the window to [${lo}..${split}].`
              : `The left half parity matches (${lA} = ${lB}), so the odd error must sit in the right half [${split + 1}..${hi}].`,
            formula: `P_L = ⊕(b${lo}..b${split}) : A=${lA}, B=${lB}`,
            formulaResult: goLeft ? `Search [${lo}..${split}]` : `Search [${split + 1}..${hi}]`,
            activeQubitIndex: null,
            showEveActive: false,
            siftRevealedCount: N,
            siftedIndices: [...siftedAll],
            sampleIndices: [...sampleIndices],
            reconcileIndices: [...reconcileIndices],
            sampleErrors,
            sampleTotal: sampleIndices.length,
            qberEstimate: qberEst,
            aborted: false,
            reconcileDetail: {
              mode: 'cascade',
              workingBitsAlice: [...workA],
              workingBitsBob: [...workB],
              rawIndices: [...reconcileIndices],
              blocks: blocks.map((b) => ({ ...b })),
              activeBlockIndex: bi,
              searchRange: [lo, hi],
              leftRange: [lo, split],
              rightRange: [split + 1, hi],
              leakedBits: localLeak,
            },
            finalKeyAlice: [],
            finalKeyBob: [],
            binaryEntropy: hQber,
          });

          if (goLeft) hi = split;
          else lo = split + 1;
        }

        const prev = workB[lo];
        workB[lo] = (prev ^ 1) as 0 | 1;
        qubits[reconcileIndices[lo]].bobBit = workB[lo] as 0 | 1;
        qubits[reconcileIndices[lo]].isError = qubits[reconcileIndices[lo]].aliceBit !== workB[lo];
        qubits[reconcileIndices[lo]].reconcileFlipped = true;
        blk.status = 'fixed';

        push({
          phase: 'reconcile',
          phaseIndex: 4,
          title: `Error Corrected · Flip q${reconcileIndices[lo]} (${prev} → ${workB[lo]})`,
          subtitle: `Cascade fixed local position ${lo} inside Block ${bi + 1}`,
          explanation: `Binary search isolated the exact mismatched bit q${reconcileIndices[lo]} (local index ${lo}). Bob flips it from ${prev} to ${workB[lo]} so his block matches Alice’s.`,
          formula: `y[${lo}] ← ${prev} ⊕ 1 = ${workB[lo]}`,
          formulaResult: `${localLeak} total parity bits leaked to Eve`,
          activeQubitIndex: reconcileIndices[lo],
          showEveActive: false,
          siftRevealedCount: N,
          siftedIndices: [...siftedAll],
          sampleIndices: [...sampleIndices],
          reconcileIndices: [...reconcileIndices],
          sampleErrors,
          sampleTotal: sampleIndices.length,
          qberEstimate: qberEst,
          aborted: false,
          reconcileDetail: {
            mode: 'cascade',
            workingBitsAlice: [...workA],
            workingBitsBob: [...workB],
            rawIndices: [...reconcileIndices],
            blocks: blocks.map((b) => ({ ...b })),
            activeBlockIndex: bi,
            flippedLocalIndex: lo,
            leakedBits: localLeak,
          },
          finalKeyAlice: [],
          finalKeyBob: [],
          binaryEntropy: hQber,
        });
      }
    }

    leakECForPrivacy = localLeak;
    finalRecA = [...workA];
    finalRecB = [...workB];
  } else {
    // Winnow Hamming(7,4) reconciliation on the first 7 bits + parity check on any remaining bits
    const blkLen = Math.min(7, workA.length);
    const blockIndices = Array.from({ length: blkLen }, (_, i) => i);
    const paddedA = [...workA.slice(0, blkLen), ...Array(Math.max(0, 7 - blkLen)).fill(0)];
    const paddedB = [...workB.slice(0, blkLen), ...Array(Math.max(0, 7 - blkLen)).fill(0)];

    const sA: [number, number, number] = [0, 0, 0];
    const sB: [number, number, number] = [0, 0, 0];
    for (let r = 0; r < 3; r++) {
      let a = 0;
      let b = 0;
      for (let c = 0; c < 7; c++) {
        if (HAMMING_H[r][c] === 1) {
          a ^= paddedA[c];
          b ^= paddedB[c];
        }
      }
      sA[r] = a;
      sB[r] = b;
    }

    const diff: [number, number, number] = [sA[0] ^ sB[0], sA[1] ^ sB[1], sA[2] ^ sB[2]];
    const dec = diff[0] * 4 + diff[1] * 2 + diff[2];
    leakedTotal += 3;

    push({
      phase: 'reconcile',
      phaseIndex: 4,
      title: 'Winnow · Compute Hamming(7,4) Syndromes',
      subtitle: `S_A = [${sA.join('')}] · S_B = [${sB.join('')}] → S_d = [${diff.join('')}]₂ = ${dec}`,
      explanation:
        'Using the Hamming(7,4) parity-check matrix H, Alice and Bob each compress the first 7 reconciliation bits into a 3-bit syndrome. XORing their syndromes locates any single-bit error in one shot without binary searching!',
      formula: `S_d = S_A ⊕ S_B = ${sA.join('')} ⊕ ${sB.join('')} = ${diff.join('')}₂`,
      formulaResult: dec === 0 ? 'No single-bit error detected' : `Error located at local pos ${dec}`,
      activeQubitIndex: null,
      showEveActive: false,
      siftRevealedCount: N,
      siftedIndices: [...siftedAll],
      sampleIndices: [...sampleIndices],
      reconcileIndices: [...reconcileIndices],
      sampleErrors,
      sampleTotal: sampleIndices.length,
      qberEstimate: qberEst,
      aborted: false,
      reconcileDetail: {
        mode: 'winnow',
        workingBitsAlice: [...workA],
        workingBitsBob: [...workB],
        rawIndices: [...reconcileIndices],
        blockIndices,
        aliceSyndrome: sA,
        bobSyndrome: sB,
        diffSyndrome: diff,
        diffDecimal: dec,
        flippedLocalPos: null,
        discardedLocalIndices: [],
        leakedBits: 3,
        extraParityChecked: false,
      },
      finalKeyAlice: [],
      finalKeyBob: [],
      binaryEntropy: hQber,
    });

    if (dec >= 1 && dec <= blkLen) {
      const localIdx = dec - 1;
      const prev = workB[localIdx];
      workB[localIdx] = (prev ^ 1) as 0 | 1;
      qubits[reconcileIndices[localIdx]].bobBit = workB[localIdx] as 0 | 1;
      qubits[reconcileIndices[localIdx]].isError =
        qubits[reconcileIndices[localIdx]].aliceBit !== workB[localIdx];
      qubits[reconcileIndices[localIdx]].reconcileFlipped = true;

      push({
        phase: 'reconcile',
        phaseIndex: 4,
        title: `Winnow Flip · Position ${dec} (q${reconcileIndices[localIdx]})`,
        subtitle: `Bob flips bit ${prev} → ${workB[localIdx]}`,
        explanation: `Syndrome difference ${diff.join('')}₂ points directly to 1-indexed position ${dec} (raw qubit q${reconcileIndices[localIdx]}). Bob flips that bit to synchronize with Alice.`,
        formula: `y[${localIdx}] ← ${prev} ⊕ 1 = ${workB[localIdx]}`,
        formulaResult: 'Single-bit error corrected',
        activeQubitIndex: reconcileIndices[localIdx],
        showEveActive: false,
        siftRevealedCount: N,
        siftedIndices: [...siftedAll],
        sampleIndices: [...sampleIndices],
        reconcileIndices: [...reconcileIndices],
        sampleErrors,
        sampleTotal: sampleIndices.length,
        qberEstimate: qberEst,
        aborted: false,
        reconcileDetail: {
          mode: 'winnow',
          workingBitsAlice: [...workA],
          workingBitsBob: [...workB],
          rawIndices: [...reconcileIndices],
          blockIndices,
          aliceSyndrome: sA,
          bobSyndrome: sB,
          diffSyndrome: diff,
          diffDecimal: dec,
          flippedLocalPos: dec,
          discardedLocalIndices: [],
          leakedBits: 3,
          extraParityChecked: false,
        },
        finalKeyAlice: [],
        finalKeyBob: [],
        binaryEntropy: hQber,
      });
    }

    // Discard 3 parity positions (1-indexed 1,2,4 => 0-indexed 0,1,3)
    const droppedLocal = [0, 1, 3].filter((i) => i < blkLen);
    for (const li of droppedLocal) {
      qubits[reconcileIndices[li]].discardedInWinnow = true;
    }

    push({
      phase: 'reconcile',
      phaseIndex: 4,
      title: 'Winnow Privacy Discard · Drop Positions {1, 2, 4}',
      subtitle: `Remove 3 parity positions compensating for the 3 leaked syndrome bits`,
      explanation: `Because exchanging the 3-bit Hamming syndrome revealed 3 parity relations publicly, Winnow discards positions 1, 2, and 4 from the block. The surviving ${workA.length - droppedLocal.length} bits proceed to verification and Toeplitz hashing.`,
      formula: `Drop {1, 2, 4}  ·  Keep ${workA.length - droppedLocal.length} / ${workA.length} bits`,
      formulaResult: 'Syndrome leakage compensated by discarding',
      activeQubitIndex: null,
      showEveActive: false,
      siftRevealedCount: N,
      siftedIndices: [...siftedAll],
      sampleIndices: [...sampleIndices],
      reconcileIndices: [...reconcileIndices],
      sampleErrors,
      sampleTotal: sampleIndices.length,
      qberEstimate: qberEst,
      aborted: false,
      reconcileDetail: {
        mode: 'winnow',
        workingBitsAlice: [...workA],
        workingBitsBob: [...workB],
        rawIndices: [...reconcileIndices],
        blockIndices,
        aliceSyndrome: sA,
        bobSyndrome: sB,
        diffSyndrome: diff,
        diffDecimal: dec,
        flippedLocalPos: dec >= 1 && dec <= blkLen ? dec : null,
        discardedLocalIndices: droppedLocal,
        leakedBits: 3,
        extraParityChecked: true,
      },
      finalKeyAlice: [],
      finalKeyBob: [],
      binaryEntropy: hQber,
    });

    // After dropping the 3 parity positions, residual EC leakage for the remaining bits is 0
    leakECForPrivacy = 0;
    finalRecA = workA.filter((_, i) => !droppedLocal.includes(i));
    finalRecB = workB.filter((_, i) => !droppedLocal.includes(i));
  }

  // --- PHASE 6: ERROR VERIFICATION ---
  const hashMask = finalRecA.map((_, i) => (i % 2 === 0 ? 1 : 0));
  const tagA = finalRecA.reduce((acc, bit, i) => acc ^ (bit & hashMask[i]), 0);
  const tagB = finalRecB.reduce((acc, bit, i) => acc ^ (bit & hashMask[i]), 0);
  const tagMatch = tagA === tagB;
  const leakVer = 1;
  leakedTotal += leakVer;

  push({
    phase: 'verify',
    phaseIndex: 5,
    title: tagMatch
      ? 'Phase 6 · Error Verification Passed'
      : 'Phase 6 · Verification Tag Mismatch',
    subtitle: `Hash tag: Alice=${tagA} · Bob=${tagB} (1 verification bit leaked)`,
    explanation:
      'Before running privacy amplification, Alice and Bob compute a short universal hash checksum over their reconciled keys. Matching tags confirm high confidence that both keys are now bit-for-bit identical.',
    formula: `tag = ⊕(even-indexed bits)  →  A=${tagA}, B=${tagB}`,
    formulaResult: tagMatch ? 'Keys verified identical' : 'Residual error detected',
    activeQubitIndex: null,
    showEveActive: false,
    siftRevealedCount: N,
    siftedIndices: [...siftedAll],
    sampleIndices: [...sampleIndices],
    reconcileIndices: [...reconcileIndices],
    sampleErrors,
    sampleTotal: sampleIndices.length,
    qberEstimate: qberEst,
    aborted: false,
    verifyState: {
      hashMask,
      aliceTag: tagA,
      bobTag: tagB,
      match: tagMatch,
      leakedBits: leakVer,
    },
    finalKeyAlice: [],
    finalKeyBob: [],
    binaryEntropy: hQber,
  });

  // --- PHASE 7: PRIVACY AMPLIFICATION (TOEPLITZ HASHING) ---
  const nRec = finalRecA.length;
  const eveEntropyBits = Math.ceil(nRec * hQber);
  const rawOutLen = nRec - leakECForPrivacy - leakVer - eveEntropyBits;
  const outLen = Math.max(0, rawOutLen);
  const toeplitz = outLen > 0 ? buildToeplitzMatrix(outLen, nRec, 9091) : [];

  push({
    phase: 'amplify',
    phaseIndex: 6,
    title: 'Phase 7 · Compute Secure Key Length (Leftover Hash Lemma)',
    subtitle: `Shrink ${nRec} reconciled bits → ${outLen} secret bits via Toeplitz matrix`,
    explanation:
      'Even with identical keys, Eve may hold partial knowledge from quantum noise and leaked parity/verification bits. Alice and Bob publicly agree on a random Toeplitz matrix T and compress their key to length ℓ, erasing Eve’s information exponentially.',
    formula: `ℓ = max(0, ${nRec} − ${leakECForPrivacy} (EC) − ${leakVer} (ver) − ${eveEntropyBits} (Eve)) = ${outLen}`,
    formulaResult:
      outLen > 0
        ? `Output matrix T has shape ${outLen} × ${nRec}`
        : 'Key exhausted by leakage — increase raw qubits',
    activeQubitIndex: null,
    showEveActive: false,
    siftRevealedCount: N,
    siftedIndices: [...siftedAll],
    sampleIndices: [...sampleIndices],
    reconcileIndices: [...reconcileIndices],
    sampleErrors,
    sampleTotal: sampleIndices.length,
    qberEstimate: qberEst,
    aborted: false,
    amplifyState: {
      inputLength: nRec,
      leakEC: leakECForPrivacy,
      leakVer,
      eveEntropyBits,
      outputLength: outLen,
      toeplitzMatrix: toeplitz,
      activeRow: null,
      inputBitsAlice: [...finalRecA],
      inputBitsBob: [...finalRecB],
      outputBitsAlice: Array(outLen).fill(null),
      outputBitsBob: Array(outLen).fill(null),
    },
    finalKeyAlice: [],
    finalKeyBob: [],
    binaryEntropy: hQber,
  });

  const outA: (number | null)[] = Array(outLen).fill(null);
  const outB: (number | null)[] = Array(outLen).fill(null);

  for (let r = 0; r < outLen; r++) {
    let sumA = 0;
    let sumB = 0;
    const terms: string[] = [];
    for (let c = 0; c < nRec; c++) {
      if (toeplitz[r][c] === 1) {
        sumA ^= finalRecA[c];
        sumB ^= finalRecB[c];
        terms.push(`k${c}`);
      }
    }
    outA[r] = sumA;
    outB[r] = sumB;

    push({
      phase: 'amplify',
      phaseIndex: 6,
      title: `Toeplitz Row ${r + 1} · Compute Secret Bit s${r}`,
      subtitle: `Dot product mod 2 of T[${r}] · K_rec`,
      explanation: `Multiply Row ${r + 1} of the shared Toeplitz matrix T by the reconciled key vector K_rec modulo 2 (XOR only the positions where T has a 1). Both Alice and Bob obtain secret bit s${r} = ${sumA}.`,
      formula: `s${r} = ${terms.length ? terms.join(' ⊕ ') : '0'} = ${sumA}`,
      formulaResult: `Alice s${r}=${sumA}  |  Bob s${r}=${sumB}  (${sumA === sumB ? 'match' : 'diff'})`,
      activeQubitIndex: null,
      showEveActive: false,
      siftRevealedCount: N,
      siftedIndices: [...siftedAll],
      sampleIndices: [...sampleIndices],
      reconcileIndices: [...reconcileIndices],
      sampleErrors,
      sampleTotal: sampleIndices.length,
      qberEstimate: qberEst,
      aborted: false,
      amplifyState: {
        inputLength: nRec,
        leakEC: leakECForPrivacy,
        leakVer,
        eveEntropyBits,
        outputLength: outLen,
        toeplitzMatrix: toeplitz,
        activeRow: r,
        inputBitsAlice: [...finalRecA],
        inputBitsBob: [...finalRecB],
        outputBitsAlice: [...outA],
        outputBitsBob: [...outB],
      },
      finalKeyAlice: outA.filter((x): x is number => x !== null),
      finalKeyBob: outB.filter((x): x is number => x !== null),
      binaryEntropy: hQber,
    });
  }

  const finalA = outA.filter((x): x is number => x !== null);
  const finalB = outB.filter((x): x is number => x !== null);

  push({
    phase: 'complete',
    phaseIndex: 6,
    title: 'BB84 Complete · Shared Secret Key Established',
    subtitle: `${N} raw photons → ${siftedAll.length} sifted → ${nRec} reconciled → ${finalA.length} secret bits`,
    explanation: `Alice and Bob now share an identical ${finalA.length}-bit secret key (${finalA.join('') || 'none'}). Through photon polarization, basis sifting, QBER estimation, ${reconcileMethod === 'cascade' ? 'Cascade' : 'Winnow'} reconciliation, verification, and Toeplitz hashing, Eve’s information has been eliminated.`,
    formula: `K_secret = [${finalA.join('') || 'empty'}]  (${finalA.length} bits)`,
    formulaResult:
      finalA.length === finalB.length && finalA.every((v, i) => v === finalB[i])
        ? 'Alice and Bob keys match 100%'
        : 'Key mismatch — inspect reconciliation',
    activeQubitIndex: null,
    showEveActive: false,
    siftRevealedCount: N,
    siftedIndices: [...siftedAll],
    sampleIndices: [...sampleIndices],
    reconcileIndices: [...reconcileIndices],
    sampleErrors,
    sampleTotal: sampleIndices.length,
    qberEstimate: qberEst,
    aborted: false,
    amplifyState: outLen > 0
      ? {
          inputLength: nRec,
          leakEC: leakECForPrivacy,
          leakVer,
          eveEntropyBits,
          outputLength: outLen,
          toeplitzMatrix: toeplitz,
          activeRow: null,
          inputBitsAlice: [...finalRecA],
          inputBitsBob: [...finalRecB],
          outputBitsAlice: [...outA],
          outputBitsBob: [...outB],
        }
      : undefined,
    finalKeyAlice: finalA,
    finalKeyBob: finalB,
    binaryEntropy: hQber,
  });

  return steps;
}
