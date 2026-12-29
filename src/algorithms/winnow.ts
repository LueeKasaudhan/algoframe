export type WinnowStepKind =
  | 'intro'
  | 'block_focus'
  | 'pre_parity'
  | 'discard_pre_parity'
  | 'syndrome_row'
  | 'syndrome_diff'
  | 'flip_bit'
  | 'discard_parity_bits'
  | 'shuffle_pass'
  | 'complete';

export type WinnowBlockStatus =
  | 'pending'
  | 'active'
  | 'pre_parity_even'
  | 'pre_parity_odd'
  | 'syndrome_ok'
  | 'corrected'
  | 'miscorrected'
  | 'done';

export interface WinnowBlockState {
  blockIndex: number; // 0..numBlocks-1
  positions: number[]; // original key indices of length 7 (1-indexed local pos = slot + 1)
  status: WinnowBlockStatus;
  alicePreParity: number | null;
  bobPreParity: number | null;
  aliceSyndrome: [number, number, number] | null; // [s4, s2, s1]
  bobSyndrome: [number, number, number] | null;
  diffSyndrome: [number, number, number] | null;
  diffSyndromeDecimal: number | null;
  flippedLocalPos: number | null; // 1..7
  discardedLocalPositions: number[]; // 1..7
  preErrors: number;
  postErrors: number;
  skippedSyndrome: boolean;
}

export interface WinnowStep {
  stepNumber: number;
  kind: WinnowStepKind;
  passNumber: number;
  title: string;
  subtitle: string;
  explanation: string;
  formula?: string;
  formulaResult?: string;
  usePreParity: boolean;
  aliceBits: number[];
  bobBits: number[];
  initialErrorIndices: number[];
  remainingErrorIndices: number[];
  discardedIndices: number[];
  blocks: WinnowBlockState[];
  activeBlockIndex: number; // -1 if none
  activeSyndromeRow: 0 | 1 | 2 | null; // 0 = s4 (row 0), 1 = s2 (row 1), 2 = s1 (row 2)
  highlightedLocalPositions: number[]; // 1..7
  flippedGlobalIndex?: number;
  leakedBits: number;
  correctionsMade: number;
  miscorrections: number;
  keptKeyLength: number;
}

// Standard Hamming(7,4) parity-check matrix H
// Columns represent 1-indexed positions 1..7 in binary (s4, s2, s1)
export const HAMMING_H: number[][] = [
  [0, 0, 0, 1, 1, 1, 1], // s4 (weight 4): covers pos 4, 5, 6, 7
  [0, 1, 1, 0, 0, 1, 1], // s2 (weight 2): covers pos 2, 3, 6, 7
  [1, 0, 1, 0, 1, 0, 1], // s1 (weight 1): covers pos 1, 3, 5, 7
];

export const HAMMING_ROW_META = [
  { row: 0 as const, label: 's₄', weight: 4, localPositions: [4, 5, 6, 7] },
  { row: 1 as const, label: 's₂', weight: 2, localPositions: [2, 3, 6, 7] },
  { row: 2 as const, label: 's₁', weight: 1, localPositions: [1, 3, 5, 7] },
];

export const PARITY_DISCARD_LOCAL = [1, 2, 4]; // 3 parity positions discarded after syndrome exchange

export interface WinnowPreset {
  id: string;
  name: string;
  description: string;
  aliceBits: number[];
  errorIndices: number[];
  usePreParity: boolean;
}

export const WINNOW_PRESETS: WinnowPreset[] = [
  {
    id: 'three-outcomes',
    name: '1 Error, 0 Errors & 2-Error Trap',
    description: '21-bit key (3 Hamming blocks): Block 1 fixes 1 error, Block 2 is clean, Block 3 shows why 2 errors fool Hamming(7,4).',
    aliceBits: [
      1, 0, 1, 0, 1, 1, 0, // Block 1 (pos 0..6)
      0, 1, 1, 0, 0, 1, 1, // Block 2 (pos 7..13)
      1, 1, 0, 1, 0, 0, 1, // Block 3 (pos 14..20)
    ],
    errorIndices: [4, 16, 19], // B1: local 5; B2: none; B3: local 3 & 6
    usePreParity: false,
  },
  {
    id: 'buttler-preparity',
    name: 'With Pre-Parity Check (Buttler 2003)',
    description: 'Exchanges 1 overall parity bit first per block to skip even-error blocks and avoid corrupting Block 3.',
    aliceBits: [
      1, 0, 1, 0, 1, 1, 0,
      0, 1, 1, 0, 0, 1, 1,
      1, 1, 0, 1, 0, 0, 1,
    ],
    errorIndices: [4, 16, 19],
    usePreParity: true,
  },
  {
    id: 'clean-recovery',
    name: 'Clean Single-Error Blocks',
    description: 'One error in each of the three 7-bit blocks — every block recovers 100% cleanly via syndrome XOR.',
    aliceBits: [
      0, 1, 0, 1, 1, 0, 1,
      1, 0, 0, 1, 0, 1, 1,
      0, 0, 1, 1, 0, 1, 0,
    ],
    errorIndices: [2, 10, 20], // B1: local 3, B2: local 4, B3: local 7
    usePreParity: false,
  },
];

function computeSyndromeRow(bits: number[], positions: number[], rowIdx: 0 | 1 | 2): number {
  let acc = 0;
  for (let col = 0; col < 7; col++) {
    if (HAMMING_H[rowIdx][col] === 1) {
      acc ^= bits[positions[col]];
    }
  }
  return acc;
}

function getErrors(alice: number[], bob: number[], excluded?: Set<number>): number[] {
  const errs: number[] = [];
  for (let i = 0; i < alice.length; i++) {
    if (excluded?.has(i)) continue;
    if (alice[i] !== bob[i]) errs.push(i);
  }
  return errs;
}

function cloneBlocks(blocks: WinnowBlockState[]): WinnowBlockState[] {
  return blocks.map((b) => ({
    ...b,
    positions: [...b.positions],
    aliceSyndrome: b.aliceSyndrome ? [...b.aliceSyndrome] as [number, number, number] : null,
    bobSyndrome: b.bobSyndrome ? [...b.bobSyndrome] as [number, number, number] : null,
    diffSyndrome: b.diffSyndrome ? [...b.diffSyndrome] as [number, number, number] : null,
    discardedLocalPositions: [...b.discardedLocalPositions],
  }));
}

export function runWinnowProtocol(params: {
  aliceBits: number[];
  errorIndices: number[];
  usePreParity: boolean;
}): WinnowStep[] {
  const { aliceBits, errorIndices, usePreParity } = params;
  const N = aliceBits.length;
  const blockSize = 7;
  const numBlocks = Math.floor(N / blockSize);
  const bobBits = aliceBits.map((b, i) => (errorIndices.includes(i) ? b ^ 1 : b));
  const initialErrors = getErrors(aliceBits, bobBits);
  const discarded = new Set<number>();

  const blocks: WinnowBlockState[] = Array.from({ length: numBlocks }, (_, bi) => {
    const positions = Array.from({ length: blockSize }, (_, slot) => bi * blockSize + slot);
    const errCount = positions.filter((p) => aliceBits[p] !== bobBits[p]).length;
    return {
      blockIndex: bi,
      positions,
      status: 'pending',
      alicePreParity: null,
      bobPreParity: null,
      aliceSyndrome: null,
      bobSyndrome: null,
      diffSyndrome: null,
      diffSyndromeDecimal: null,
      flippedLocalPos: null,
      discardedLocalPositions: [],
      preErrors: errCount,
      postErrors: errCount,
      skippedSyndrome: false,
    };
  });

  const steps: WinnowStep[] = [];
  let leakedBits = 0;
  let correctionsMade = 0;
  let miscorrections = 0;

  const pushStep = (
    partial: Omit<
      WinnowStep,
      | 'stepNumber'
      | 'usePreParity'
      | 'aliceBits'
      | 'bobBits'
      | 'initialErrorIndices'
      | 'remainingErrorIndices'
      | 'discardedIndices'
      | 'blocks'
      | 'leakedBits'
      | 'correctionsMade'
      | 'miscorrections'
      | 'keptKeyLength'
    >
  ) => {
    for (const blk of blocks) {
      blk.postErrors = blk.positions.filter(
        (p) => !discarded.has(p) && aliceBits[p] !== bobBits[p]
      ).length;
    }
    const remaining = getErrors(aliceBits, bobBits, discarded);
    steps.push({
      stepNumber: steps.length + 1,
      ...partial,
      usePreParity,
      aliceBits: [...aliceBits],
      bobBits: [...bobBits],
      initialErrorIndices: [...initialErrors],
      remainingErrorIndices: remaining,
      discardedIndices: Array.from(discarded).sort((a, b) => a - b),
      blocks: cloneBlocks(blocks),
      leakedBits,
      correctionsMade,
      miscorrections,
      keptKeyLength: N - discarded.size,
    });
  };

  pushStep({
    kind: 'intro',
    passNumber: 1,
    title: 'Partition Key into 7-Bit Hamming Blocks',
    subtitle: `${N} bits → ${numBlocks} blocks of 7 · ${initialErrors.length} channel error${initialErrors.length === 1 ? '' : 's'}`,
    explanation:
      'Winnow avoids interactive binary searches by splitting Alice and Bob’s sifted keys into fixed blocks of 7 bits (positions 1 through 7). Each block is decoded using the Hamming(7,4) parity-check matrix H.',
    formula: `Blocks = ⌊${N} / 7⌋ = ${numBlocks}  ·  H ∈ 𝔽₂^(3×7)`,
    formulaResult: usePreParity
      ? 'Pre-parity check ON (Buttler et al., 2003)'
      : 'Direct Hamming(7,4) syndrome mode',
    activeBlockIndex: -1,
    activeSyndromeRow: null,
    highlightedLocalPositions: [],
  });

  for (let bi = 0; bi < numBlocks; bi++) {
    const blk = blocks[bi];
    blk.status = 'active';
    const errsInBlock = blk.positions.filter((p) => aliceBits[p] !== bobBits[p]).length;

    pushStep({
      kind: 'block_focus',
      passNumber: 1,
      title: `Block ${bi + 1} · Load 7-Bit Codeword`,
      subtitle: `Global indices [${blk.positions[0]}..${blk.positions[6]}] → Local positions 1..7`,
      explanation: `Select Block ${bi + 1} for reconciliation. Notice local indices are 1-based (1 to 7) so their 3-bit binary representations directly match the columns of Hamming matrix H.`,
      formula: `x_A = [${blk.positions.map((p) => aliceBits[p]).join(' ')}]  ·  x_B = [${blk.positions.map((p) => bobBits[p]).join(' ')}]`,
      formulaResult: `${errsInBlock} true error${errsInBlock === 1 ? '' : 's'} inside Block ${bi + 1}`,
      activeBlockIndex: bi,
      activeSyndromeRow: null,
      highlightedLocalPositions: [1, 2, 3, 4, 5, 6, 7],
    });

    // Optional Buttler 2003 pre-parity check
    if (usePreParity) {
      const pA = blk.positions.reduce((acc, p) => acc ^ aliceBits[p], 0);
      const pB = blk.positions.reduce((acc, p) => acc ^ bobBits[p], 0);
      blk.alicePreParity = pA;
      blk.bobPreParity = pB;
      leakedBits += 1;
      const oddParity = pA !== pB;
      blk.status = oddParity ? 'pre_parity_odd' : 'pre_parity_even';

      pushStep({
        kind: 'pre_parity',
        passNumber: 1,
        title: `Block ${bi + 1} · Pre-Syndrome Parity Check`,
        subtitle: `P_A = ${pA}, P_B = ${pB} → ${oddParity ? 'ODD (run Hamming)' : 'EVEN (skip Hamming)'}`,
        explanation: oddParity
          ? `Alice and Bob exchange the single overall parity bit first. Because P_A ≠ P_B, there is an odd number of errors in Block ${bi + 1}, so we proceed to compute the 3-bit Hamming syndrome.`
          : errsInBlock > 0
            ? `Overall parity matches (P_A = P_B = ${pA})! Winnow skips Hamming decoding here to avoid miscorrecting an even-error pair (${errsInBlock} errors are deferred to a later shuffled pass).`
            : `Overall parity matches (P_A = P_B = ${pA}), so Winnow skips the 3-bit syndrome exchange entirely and saves public communication.`,
        formula: `P = ⊕(b₁..b₇) : A=${pA}, B=${pB}`,
        formulaResult: oddParity ? 'Proceed to syndrome step' : 'Skip syndrome',
        activeBlockIndex: bi,
        activeSyndromeRow: null,
        highlightedLocalPositions: [1, 2, 3, 4, 5, 6, 7],
      });

      if (!oddParity) {
        blk.skippedSyndrome = true;
        // Discard 1 bit (position 7) to maintain privacy for the 1 leaked pre-parity bit
        const dropPos = blk.positions[6];
        discarded.add(dropPos);
        blk.discardedLocalPositions = [7];
        blk.status = 'done';

        pushStep({
          kind: 'discard_pre_parity',
          passNumber: 1,
          title: `Block ${bi + 1} · Discard 1 Bit (Position 7)`,
          subtitle: `1 parity bit leaked → drop b${dropPos} for privacy`,
          explanation: `Even though Hamming syndrome was skipped, revealing the overall parity leaked 1 bit of information to Eve. Winnow drops 1 bit (local position 7) to restore privacy.`,
          formula: `Leaked: 1 bit  →  Discarded: {pos 7}`,
          formulaResult: `${errsInBlock === 0 ? '6 clean bits kept' : `${errsInBlock} hidden error(s) deferred`}`,
          activeBlockIndex: bi,
          activeSyndromeRow: null,
          highlightedLocalPositions: [7],
        });
        continue;
      }
    }

    // Compute Hamming(7,4) syndrome row by row (s4, s2, s1)
    const sA: [number, number, number] = [0, 0, 0];
    const sB: [number, number, number] = [0, 0, 0];

    for (const meta of HAMMING_ROW_META) {
      const valA = computeSyndromeRow(aliceBits, blk.positions, meta.row);
      const valB = computeSyndromeRow(bobBits, blk.positions, meta.row);
      sA[meta.row] = valA;
      sB[meta.row] = valB;

      // Update partial syndrome for visualization
      blk.aliceSyndrome = [
        meta.row <= 0 ? sA[0] : (blk.aliceSyndrome?.[0] ?? 0),
        meta.row <= 1 ? sA[1] : (blk.aliceSyndrome?.[1] ?? 0),
        meta.row <= 2 ? sA[2] : (blk.aliceSyndrome?.[2] ?? 0),
      ];
      blk.bobSyndrome = [
        meta.row <= 0 ? sB[0] : (blk.bobSyndrome?.[0] ?? 0),
        meta.row <= 1 ? sB[1] : (blk.bobSyndrome?.[1] ?? 0),
        meta.row <= 2 ? sB[2] : (blk.bobSyndrome?.[2] ?? 0),
      ];

      pushStep({
        kind: 'syndrome_row',
        passNumber: 1,
        title: `Block ${bi + 1} · Compute Syndrome Bit ${meta.label}`,
        subtitle: `Row ${meta.row + 1} covers local positions {${meta.localPositions.join(', ')}}`,
        explanation: `Multiply row ${meta.label} (binary weight ${meta.weight}) of matrix H by both Alice’s and Bob’s 7-bit blocks modulo 2. Only positions with a 1 in this row participate in the XOR.`,
        formula: `${meta.label} = ${meta.localPositions.map((p) => `b${p}`).join(' ⊕ ')}`,
        formulaResult: `A: ${valA}   |   B: ${valB}   ${valA === valB ? '(match)' : '(diff)'}`,
        activeBlockIndex: bi,
        activeSyndromeRow: meta.row,
        highlightedLocalPositions: meta.localPositions,
      });
    }

    blk.aliceSyndrome = sA;
    blk.bobSyndrome = sB;
    leakedBits += 3;

    const d4 = sA[0] ^ sB[0];
    const d2 = sA[1] ^ sB[1];
    const d1 = sA[2] ^ sB[2];
    const diff: [number, number, number] = [d4, d2, d1];
    const decimal = d4 * 4 + d2 * 2 + d1;
    blk.diffSyndrome = diff;
    blk.diffSyndromeDecimal = decimal;

    pushStep({
      kind: 'syndrome_diff',
      passNumber: 1,
      title: `Block ${bi + 1} · Syndrome Difference S_d = S_A ⊕ S_B`,
      subtitle: `[${sA.join('')}] ⊕ [${sB.join('')}] = [${diff.join('')}]₂ = ${decimal}`,
      explanation:
        decimal === 0
          ? `Alice’s and Bob’s 3-bit syndromes match identically (S_d = 000). Hamming(7,4) reports no single-bit error in Block ${bi + 1}.`
          : `XORing the two 3-bit syndromes gives binary ${diff.join('')} (${decimal} in decimal). This integer points directly to local position ${decimal} inside Block ${bi + 1}!`,
      formula: `S_d = S_A ⊕ S_B = ${sA.join('')} ⊕ ${sB.join('')} = ${diff.join('')}₂`,
      formulaResult: decimal === 0 ? 'Position 0 → No flip needed' : `Target → Local position ${decimal}`,
      activeBlockIndex: bi,
      activeSyndromeRow: null,
      highlightedLocalPositions: decimal === 0 ? [] : [decimal],
    });

    if (decimal > 0) {
      const targetGlobal = blk.positions[decimal - 1];
      const wasError = aliceBits[targetGlobal] !== bobBits[targetGlobal];
      const prevVal = bobBits[targetGlobal];
      bobBits[targetGlobal] = prevVal ^ 1;
      blk.flippedLocalPos = decimal;
      correctionsMade += 1;

      if (wasError && errsInBlock === 1) {
        blk.status = 'corrected';
      } else if (!wasError) {
        blk.status = 'miscorrected';
        miscorrections += 1;
      } else {
        blk.status = 'corrected';
      }

      pushStep({
        kind: 'flip_bit',
        passNumber: 1,
        title: wasError
          ? `Block ${bi + 1} · Flip Position ${decimal} (${prevVal} → ${bobBits[targetGlobal]})`
          : `Block ${bi + 1} · Miscorrection at Position ${decimal}!`,
        subtitle: wasError
          ? `Corrected global bit b${targetGlobal}`
          : `${errsInBlock} errors fooled Hamming(7,4) — flipped wrong bit b${targetGlobal}`,
        explanation: wasError
          ? `Bob flips local bit ${decimal} (global b${targetGlobal}) from ${prevVal} to ${bobBits[targetGlobal]}. The syndrome difference collapses to 000 and Block ${bi + 1} matches Alice!`
          : `Classic Winnow limitation: Block ${bi + 1} had ${errsInBlock} errors, so their syndromes XORed to ${diff.join('')}₂ (pos ${decimal}) — a bit that was actually CORRECT! Flipping it introduces a 3rd error (which requires a later shuffled pass).`,
        formula: `y[${targetGlobal}] ← ${prevVal} ⊕ 1 = ${bobBits[targetGlobal]}`,
        formulaResult: wasError
          ? 'Single-bit error eliminated'
          : `Warning: now ${blk.positions.filter((p) => aliceBits[p] !== bobBits[p]).length} errors in block`,
        activeBlockIndex: bi,
        activeSyndromeRow: null,
        highlightedLocalPositions: [decimal],
        flippedGlobalIndex: targetGlobal,
      });
    } else {
      blk.status = 'syndrome_ok';
    }

    // Discard 3 parity positions (1, 2, 4) for privacy maintenance (and pos 7 if pre-parity used? Keep clean 3 bits corresponding to leaked syndrome)
    for (const lp of PARITY_DISCARD_LOCAL) {
      discarded.add(blk.positions[lp - 1]);
    }
    blk.discardedLocalPositions = [...PARITY_DISCARD_LOCAL];

    const keptRemainingErrors = blk.positions.filter(
      (p) => !discarded.has(p) && aliceBits[p] !== bobBits[p]
    ).length;

    if (blk.status !== 'miscorrected') {
      blk.status = 'done';
    }

    pushStep({
      kind: 'discard_parity_bits',
      passNumber: 1,
      title: `Block ${bi + 1} · Discard Parity Positions {1, 2, 4}`,
      subtitle: `Remove 3 leaked syndrome bits → keep 4 data positions {3, 5, 6, 7}`,
      explanation: `Because Alice and Bob exchanged 3 syndrome bits over the public channel, an eavesdropper learned 3 parity relations. Winnow discards positions 1, 2, and 4 to protect privacy, retaining the 4 remaining key bits.`,
      formula: `Keep positions {3, 5, 6, 7}  ·  Drop {1, 2, 4}`,
      formulaResult:
        keptRemainingErrors === 0
          ? '4 kept bits match Alice'
          : `${keptRemainingErrors} error(s) remain in kept bits`,
      activeBlockIndex: bi,
      activeSyndromeRow: null,
      highlightedLocalPositions: PARITY_DISCARD_LOCAL,
    });
  }

  const finalRemaining = getErrors(aliceBits, bobBits, discarded);
  pushStep({
    kind: 'complete',
    passNumber: 1,
    title:
      finalRemaining.length === 0
        ? 'Winnow Pass Complete · Keys Match'
        : 'Winnow Pass Complete · Residual Errors',
    subtitle: `${N - discarded.size} bits kept · ${discarded.size} bits discarded · ${finalRemaining.length} error${finalRemaining.length === 1 ? '' : 's'} remaining`,
    explanation:
      finalRemaining.length === 0
        ? `All kept bits across the ${numBlocks} Hamming(7,4) blocks match identically. Winnow completed in a single pass, exchanging ${leakedBits} syndrome/parity bits and discarding ${discarded.size} positions for privacy.`
        : `Pass 1 finished with ${finalRemaining.length} remaining error(s) in the kept bits. ${miscorrections > 0 ? 'Because a block held 2 errors, Hamming(7,4) miscorrected a clean bit. ' : ''}In practice, Winnow next shuffles the remaining bits and runs another pass to clear residual errors.`,
    formula: `Kept: ${N - discarded.size}/${N} bits  ·  Leaked: ${leakedBits} bits`,
    formulaResult:
      finalRemaining.length === 0 ? '0 remaining errors' : `${finalRemaining.length} residual error(s)`,
    activeBlockIndex: -1,
    activeSyndromeRow: null,
    highlightedLocalPositions: [],
  });

  return steps;
}
