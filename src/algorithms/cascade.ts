export type CascadeStepKind =
  | 'intro'
  | 'pass_start'
  | 'block_parity'
  | 'binary_search'
  | 'flip_bit'
  | 'cascade_trigger'
  | 'cascade_resolved'
  | 'complete';

export type BlockStatus = 'pending' | 'checking' | 'match' | 'odd' | 'fixed' | 'reopened';

export interface CascadeBlockState {
  id: string;
  passIndex: number; // 0-based
  blockIndex: number; // 0-based
  positions: number[]; // indices in the original 0..N-1 key
  status: BlockStatus;
  aliceParity: number | null;
  bobParity: number | null;
  everCorrected: boolean;
  hiddenErrorCount: number; // true remaining errors (for reveal toggle)
}

export interface CascadePassState {
  passIndex: number;
  blockSize: number;
  permutation: number[]; // permutation[slot] = originalBitIndex
  blocks: CascadeBlockState[];
  revealed: boolean;
}

export interface CascadeActiveSearch {
  passIndex: number;
  blockIndex: number;
  searchPositions: number[]; // current window being inspected
  leftHalf: number[];
  rightHalf: number[];
  leftAliceParity: number;
  leftBobParity: number;
  direction: 'left' | 'right' | 'found';
  targetBitIndex?: number;
}

export interface CascadeArc {
  fromPassIndex: number;
  toPassIndex: number;
  bitIndex: number;
  targetBlockIndex: number;
  kind: 'cascade' | 'clean_check';
}

export interface CascadeStep {
  stepNumber: number;
  kind: CascadeStepKind;
  passIndex: number; // active pass being displayed/executed (-1 for intro)
  title: string;
  subtitle: string;
  explanation: string;
  formula?: string;
  formulaResult?: string;
  aliceBits: number[];
  bobBits: number[];
  initialErrorIndices: number[];
  remainingErrorIndices: number[];
  passes: CascadePassState[];
  activeBlock?: { passIndex: number; blockIndex: number };
  activeSearch?: CascadeActiveSearch;
  flippedBitIndex?: number;
  cascadeArc?: CascadeArc;
  cascadeStackSize: number;
  parityBitsLeaked: number;
  correctionsMade: number;
  cascadeCorrections: number;
  isCascadePhase: boolean;
  blockParityMismatch?: boolean;
  keyMatch: boolean;
}

export interface CascadePreset {
  id: string;
  name: string;
  description: string;
  aliceBits: number[];
  errorIndices: number[];
  permutations: number[][]; // permutations for pass 2, pass 3 (pass 1 is identity)
  blockSizes: number[];
}

export const CASCADE_PRESETS: CascadePreset[] = [
  {
    id: 'classic-cascade',
    name: 'Classic Back-Propagation',
    description: 'Two hidden errors mask each other in Pass 1, then Pass 2 triggers a Cascade back to Pass 1.',
    aliceBits: [1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 0],
    errorIndices: [1, 2, 5, 14],
    blockSizes: [4, 8, 16],
    permutations: [
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      [0, 8, 1, 9, 4, 12, 5, 13, 2, 10, 3, 11, 6, 14, 7, 15],
      [0, 4, 8, 12, 1, 5, 9, 13, 2, 6, 10, 14, 3, 7, 11, 15],
    ],
  },
  {
    id: 'intro-binary',
    name: 'Single Errors Per Block',
    description: 'Clean introductory run where every error sits alone in its Pass 1 block.',
    aliceBits: [0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1],
    errorIndices: [2, 7, 12],
    blockSizes: [4, 8, 16],
    permutations: [
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      [0, 8, 1, 9, 4, 12, 5, 13, 2, 10, 3, 11, 6, 14, 7, 15],
      [0, 4, 8, 12, 1, 5, 9, 13, 2, 6, 10, 14, 3, 7, 11, 15],
    ],
  },
  {
    id: 'triple-wave',
    name: 'Multi-Block Cascade Wave',
    description: 'Six errors across 16 bits triggering cascading checks across multiple blocks and passes.',
    aliceBits: [1, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 0],
    errorIndices: [0, 3, 4, 6, 9, 13],
    blockSizes: [4, 8, 16],
    permutations: [
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      [0, 9, 4, 13, 1, 10, 5, 14, 3, 8, 6, 12, 2, 11, 7, 15],
      [0, 5, 10, 15, 1, 6, 11, 12, 2, 7, 8, 13, 3, 4, 9, 14],
    ],
  },
];

function computeParity(bits: number[], positions: number[]): number {
  let p = 0;
  for (const idx of positions) {
    p ^= bits[idx];
  }
  return p;
}

function getErrors(alice: number[], bob: number[]): number[] {
  const errs: number[] = [];
  for (let i = 0; i < alice.length; i++) {
    if (alice[i] !== bob[i]) errs.push(i);
  }
  return errs;
}

function clonePasses(passes: CascadePassState[]): CascadePassState[] {
  return passes.map((p) => ({
    ...p,
    permutation: [...p.permutation],
    blocks: p.blocks.map((b) => ({
      ...b,
      positions: [...b.positions],
    })),
  }));
}

function refreshHiddenCounts(passes: CascadePassState[], alice: number[], bob: number[]) {
  for (const p of passes) {
    for (const b of p.blocks) {
      let c = 0;
      for (const idx of b.positions) {
        if (alice[idx] !== bob[idx]) c++;
      }
      b.hiddenErrorCount = c;
    }
  }
}

export function generateSeededPermutation(length: number, seed: number): number[] {
  const arr = Array.from({ length }, (_, i) => i);
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function runCascadeProtocol(params: {
  aliceBits: number[];
  errorIndices: number[];
  permutations?: number[][];
  blockSizes?: number[];
}): CascadeStep[] {
  const { aliceBits, errorIndices } = params;
  const N = aliceBits.length;
  const blockSizes = params.blockSizes ?? [4, 8, N];
  const permutations =
    params.permutations ?? [
      Array.from({ length: N }, (_, i) => i),
      generateSeededPermutation(N, 42),
      generateSeededPermutation(N, 1337),
    ];

  const bobBits = aliceBits.map((b, i) => (errorIndices.includes(i) ? b ^ 1 : b));
  const initialErrors = getErrors(aliceBits, bobBits);

  const passes: CascadePassState[] = blockSizes.map((k, passIndex) => {
    const perm = permutations[passIndex] ?? Array.from({ length: N }, (_, i) => i);
    const blocks: CascadeBlockState[] = [];
    for (let start = 0, bi = 0; start < N; start += k, bi++) {
      const positions = perm.slice(start, Math.min(start + k, N));
      blocks.push({
        id: `p${passIndex}-b${bi}`,
        passIndex,
        blockIndex: bi,
        positions,
        status: 'pending',
        aliceParity: null,
        bobParity: null,
        everCorrected: false,
        hiddenErrorCount: positions.filter((idx) => aliceBits[idx] !== bobBits[idx]).length,
      });
    }
    return {
      passIndex,
      blockSize: k,
      permutation: perm,
      blocks,
      revealed: passIndex === 0,
    };
  });

  const steps: CascadeStep[] = [];
  let parityBitsLeaked = 0;
  let correctionsMade = 0;
  let cascadeCorrections = 0;

  const pushStep = (
    partial: Omit<
      CascadeStep,
      | 'stepNumber'
      | 'aliceBits'
      | 'bobBits'
      | 'initialErrorIndices'
      | 'remainingErrorIndices'
      | 'passes'
      | 'parityBitsLeaked'
      | 'correctionsMade'
      | 'cascadeCorrections'
      | 'keyMatch'
    >
  ) => {
    refreshHiddenCounts(passes, aliceBits, bobBits);
    const remaining = getErrors(aliceBits, bobBits);
    steps.push({
      stepNumber: steps.length + 1,
      ...partial,
      aliceBits: [...aliceBits],
      bobBits: [...bobBits],
      initialErrorIndices: [...initialErrors],
      remainingErrorIndices: remaining,
      passes: clonePasses(passes),
      parityBitsLeaked,
      correctionsMade,
      cascadeCorrections,
      keyMatch: remaining.length === 0,
    });
  };

  // Intro step
  pushStep({
    kind: 'intro',
    passIndex: -1,
    title: 'Initial Sifted Keys',
    subtitle: `${N}-bit key · ${initialErrors.length} channel error${initialErrors.length === 1 ? '' : 's'}`,
    explanation:
      'Alice and Bob hold sifted bitstrings after quantum transmission. Channel noise flipped selected bits in Bob’s key. Cascade will locate and fix them without revealing the key bits themselves.',
    formula: `N = ${N}, QBER = ${((initialErrors.length / N) * 100).toFixed(1)}%`,
    formulaResult: `${initialErrors.length} mismatch${initialErrors.length === 1 ? '' : 'es'} at {${initialErrors.join(', ') || 'none'}}`,
    cascadeStackSize: 0,
    isCascadePhase: false,
  });

  // Track which (passIndex, blockIndex) contains a given original bit index
  const findBlockContaining = (passIdx: number, bitIdx: number): number => {
    return passes[passIdx].blocks.findIndex((b) => b.positions.includes(bitIdx));
  };

  // Perform binary search on a known odd-parity block and return the flipped bit index
  const runBinarySearch = (
    passIdx: number,
    blockIdx: number,
    isCascade: boolean,
    stackSize: number
  ): number => {
    const block = passes[passIdx].blocks[blockIdx];
    let window = [...block.positions];

    while (window.length > 1) {
      const mid = Math.ceil(window.length / 2);
      const leftHalf = window.slice(0, mid);
      const rightHalf = window.slice(mid);
      const leftA = computeParity(aliceBits, leftHalf);
      const leftB = computeParity(bobBits, leftHalf);
      parityBitsLeaked += 1;

      const mismatchLeft = leftA !== leftB;
      const direction: 'left' | 'right' = mismatchLeft ? 'left' : 'right';

      pushStep({
        kind: 'binary_search',
        passIndex: passIdx,
        title: isCascade
          ? `Cascade Bisection · Pass ${passIdx + 1}, Block ${blockIdx + 1}`
          : `Binary Search · Pass ${passIdx + 1}, Block ${blockIdx + 1}`,
        subtitle: `Left half [${leftHalf.join(', ')}] → ${mismatchLeft ? 'Odd (recurse left)' : 'Even (recurse right)'}`,
        explanation: mismatchLeft
          ? `Alice and Bob compare the parity of the left half (${leftHalf.length} bit${leftHalf.length === 1 ? '' : 's'}). Since P_A (${leftA}) ≠ P_B (${leftB}), an odd number of errors lies in the left half.`
          : `The left half parity matches (P_A = P_B = ${leftA}). Because the whole block has odd parity, the error must lie in the right half [${rightHalf.join(', ')}].`,
        formula: `⊕(${leftHalf.map((i) => `b${i}`).join(', ')}) : A=${leftA}, B=${leftB}`,
        formulaResult: mismatchLeft ? 'P_A ≠ P_B → search Left' : 'P_A = P_B → search Right',
        activeBlock: { passIndex: passIdx, blockIndex: blockIdx },
        activeSearch: {
          passIndex: passIdx,
          blockIndex: blockIdx,
          searchPositions: [...window],
          leftHalf,
          rightHalf,
          leftAliceParity: leftA,
          leftBobParity: leftB,
          direction,
        },
        cascadeStackSize: stackSize,
        isCascadePhase: isCascade,
        blockParityMismatch: mismatchLeft,
      });

      window = mismatchLeft ? leftHalf : rightHalf;
    }

    const foundIdx = window[0];
    const prevVal = bobBits[foundIdx];
    bobBits[foundIdx] = prevVal ^ 1;
    correctionsMade += 1;
    if (isCascade) cascadeCorrections += 1;

    // Mark block fixed
    block.status = 'fixed';
    block.everCorrected = true;
    block.aliceParity = computeParity(aliceBits, block.positions);
    block.bobParity = computeParity(bobBits, block.positions);

    pushStep({
      kind: 'flip_bit',
      passIndex: passIdx,
      title: `Flip Bit b${foundIdx} (${prevVal} → ${bobBits[foundIdx]})`,
      subtitle: isCascade
        ? `Cascade corrected inside Pass ${passIdx + 1}, Block ${blockIdx + 1}`
        : `Corrected in Pass ${passIdx + 1}, Block ${blockIdx + 1}`,
      explanation: isCascade
        ? `The recursive search narrowed down to bit index b${foundIdx}. Flipping Bob’s bit restores even parity in Pass ${passIdx + 1}, Block ${blockIdx + 1}.`
        : `Binary search isolated bit index b${foundIdx}. Bob flips b${foundIdx} from ${prevVal} to ${bobBits[foundIdx]}, resolving the parity mismatch in this block.`,
      formula: `y[${foundIdx}] ← ${prevVal} ⊕ 1 = ${bobBits[foundIdx]}`,
      formulaResult: aliceBits[foundIdx] === bobBits[foundIdx] ? 'Matches Alice’s bit' : 'Wait: mismatch remains',
      activeBlock: { passIndex: passIdx, blockIndex: blockIdx },
      activeSearch: {
        passIndex: passIdx,
        blockIndex: blockIdx,
        searchPositions: [foundIdx],
        leftHalf: [foundIdx],
        rightHalf: [],
        leftAliceParity: aliceBits[foundIdx],
        leftBobParity: bobBits[foundIdx],
        direction: 'found',
        targetBitIndex: foundIdx,
      },
      flippedBitIndex: foundIdx,
      cascadeStackSize: stackSize,
      isCascadePhase: isCascade,
    });

    return foundIdx;
  };

  // Trigger cascade back-propagation across all already-processed passes (up to maxPassIdx)
  const runCascadeQueue = (initialBitIdx: number, originPassIdx: number, maxCheckedPassIdx: number) => {
    const queue: { passIndex: number; blockIndex: number; triggeredByBit: number; fromPass: number }[] = [];

    const enqueueAffected = (bitIdx: number, fromPass: number, skipPass: number) => {
      for (let p = maxCheckedPassIdx; p >= 0; p--) {
        if (p === skipPass) continue;
        const bIdx = findBlockContaining(p, bitIdx);
        if (bIdx === -1) continue;
        const blk = passes[p].blocks[bIdx];
        if (blk.aliceParity === null || blk.bobParity === null) continue; // not yet checked in pass p

        const newBobParity = computeParity(bobBits, blk.positions);
        blk.bobParity = newBobParity;
        const isOddNow = newBobParity !== blk.aliceParity;

        if (isOddNow) {
          blk.status = 'reopened';
          const alreadyQueued = queue.some((q) => q.passIndex === p && q.blockIndex === bIdx);
          if (!alreadyQueued) {
            queue.push({ passIndex: p, blockIndex: bIdx, triggeredByBit: bitIdx, fromPass });
          }
          pushStep({
            kind: 'cascade_trigger',
            passIndex: p,
            title: `Cascade Triggered → Pass ${p + 1}, Block ${bIdx + 1}`,
            subtitle: `Flipping b${bitIdx} broke earlier parity`,
            explanation: `Because bit b${bitIdx} also sits inside Pass ${p + 1}, Block ${bIdx + 1}, flipping it toggles that block’s parity. What looked even before is now ODD — exposing a previously hidden error!`,
            formula: `Pass ${p + 1}, Block ${bIdx + 1} : P_A=${blk.aliceParity}, new P_B=${newBobParity}`,
            formulaResult: 'Parity flipped to ODD → queued for bisection',
            activeBlock: { passIndex: p, blockIndex: bIdx },
            flippedBitIndex: bitIdx,
            cascadeArc: {
              fromPassIndex: fromPass,
              toPassIndex: p,
              bitIndex: bitIdx,
              targetBlockIndex: bIdx,
              kind: 'cascade',
            },
            cascadeStackSize: queue.length,
            isCascadePhase: true,
            blockParityMismatch: true,
          });
        } else {
          // If it had been reopened or pending, keep clean state
          if (blk.status === 'reopened') {
            blk.status = 'fixed';
          }
          pushStep({
            kind: 'cascade_resolved',
            passIndex: p,
            title: `Check Pass ${p + 1}, Block ${bIdx + 1} · Parity Even`,
            subtitle: `Bit b${bitIdx} update leaves Block ${bIdx + 1} balanced`,
            explanation: `We also update the parity record of Pass ${p + 1}, Block ${bIdx + 1} (which contains b${bitIdx}). Alice and Bob’s stored parities now match (P_A = P_B = ${blk.aliceParity}), so no further error is exposed here.`,
            formula: `Pass ${p + 1}, Block ${bIdx + 1} : P_A=${blk.aliceParity}, new P_B=${newBobParity}`,
            formulaResult: 'Even parity restored',
            activeBlock: { passIndex: p, blockIndex: bIdx },
            flippedBitIndex: bitIdx,
            cascadeArc: {
              fromPassIndex: fromPass,
              toPassIndex: p,
              bitIndex: bitIdx,
              targetBlockIndex: bIdx,
              kind: 'clean_check',
            },
            cascadeStackSize: queue.length,
            isCascadePhase: true,
            blockParityMismatch: false,
          });
        }
      }
    };

    enqueueAffected(initialBitIdx, originPassIdx, originPassIdx);

    // Safety cap to prevent infinite loop in degenerate cases
    let guard = 0;
    while (queue.length > 0 && guard < 24) {
      guard++;
      const item = queue.shift()!;
      const blk = passes[item.passIndex].blocks[item.blockIndex];
      // Verify it's still odd before bisecting
      const curA = computeParity(aliceBits, blk.positions);
      const curB = computeParity(bobBits, blk.positions);
      if (curA === curB) {
        blk.status = blk.everCorrected ? 'fixed' : 'match';
        continue;
      }
      const newlyFlipped = runBinarySearch(item.passIndex, item.blockIndex, true, queue.length);
      enqueueAffected(newlyFlipped, item.passIndex, item.passIndex);
    }
  };

  // Run each pass
  for (let passIdx = 0; passIdx < passes.length; passIdx++) {
    const pass = passes[passIdx];
    pass.revealed = true;

    pushStep({
      kind: 'pass_start',
      passIndex: passIdx,
      title: `Pass ${passIdx + 1} · ${passIdx === 0 ? 'Initial Partitioning' : 'Permute & Double Block Size'}`,
      subtitle: `Block size k${passIdx + 1} = ${pass.blockSize} bits · ${pass.blocks.length} block${pass.blocks.length === 1 ? '' : 's'}`,
      explanation:
        passIdx === 0
          ? `Divide the ${N}-bit key into ${pass.blocks.length} consecutive blocks of ${pass.blockSize} bits. Each block will be tested for overall parity.`
          : `Pseudo-randomly shuffle all bit positions so pairs of errors that hid inside the same Pass ${passIdx} block separate into different blocks of size k${passIdx + 1} = ${pass.blockSize}.`,
      formula: passIdx === 0 ? `k₁ = ${pass.blockSize} bits` : `π${passIdx + 1} applied · k${passIdx + 1} = ${pass.blockSize} bits`,
      formulaResult: `${pass.blocks.length} blocks queued`,
      cascadeStackSize: 0,
      isCascadePhase: false,
    });

    for (let blockIdx = 0; blockIdx < pass.blocks.length; blockIdx++) {
      const blk = pass.blocks[blockIdx];
      blk.status = 'checking';
      const pA = computeParity(aliceBits, blk.positions);
      const pB = computeParity(bobBits, blk.positions);
      blk.aliceParity = pA;
      blk.bobParity = pB;
      parityBitsLeaked += 1;

      const mismatch = pA !== pB;
      blk.status = mismatch ? 'odd' : blk.everCorrected ? 'fixed' : 'match';

      const trueErrsInBlk = blk.positions.filter((i) => aliceBits[i] !== bobBits[i]).length;

      pushStep({
        kind: 'block_parity',
        passIndex: passIdx,
        title: `Pass ${passIdx + 1}, Block ${blockIdx + 1} · ${mismatch ? 'Parity Mismatch' : 'Parity Match'}`,
        subtitle: `Indices [${blk.positions.join(', ')}] · P_A=${pA}, P_B=${pB}`,
        explanation: mismatch
          ? `Alice’s parity (${pA}) differs from Bob’s parity (${pB}). There must be an odd number of errors in this block — start binary search to isolate one.`
          : trueErrsInBlk > 0
            ? `Parities match (P_A = P_B = ${pA}), so this block appears clean — yet ${trueErrsInBlk} even-count errors are masking each other! A later shuffled pass will split them apart.`
            : `Alice and Bob compute the same parity (${pA}). No odd error is detected in this block, so we advance.`,
        formula: `⊕(${blk.positions.map((i) => `b${i}`).join(',')}) → A=${pA}, B=${pB}`,
        formulaResult: mismatch
          ? 'ODD error count detected'
          : trueErrsInBlk > 0
            ? `EVEN (${trueErrsInBlk} hidden)`
            : 'EVEN (clean)',
        activeBlock: { passIndex: passIdx, blockIndex: blockIdx },
        cascadeStackSize: 0,
        isCascadePhase: false,
        blockParityMismatch: mismatch,
      });

      if (mismatch) {
        const flippedBit = runBinarySearch(passIdx, blockIdx, false, 0);
        if (passIdx > 0) {
          runCascadeQueue(flippedBit, passIdx, passIdx - 1);
        }
      }
    }
  }

  // Final summary step
  const finalRemaining = getErrors(aliceBits, bobBits);
  pushStep({
    kind: 'complete',
    passIndex: passes.length - 1,
    title: finalRemaining.length === 0 ? 'Reconciliation Complete' : 'Passes Complete (Residual Errors)',
    subtitle:
      finalRemaining.length === 0
        ? `All ${initialErrors.length} errors corrected · ${parityBitsLeaked} parity bits exchanged`
        : `${finalRemaining.length} error(s) remain after ${passes.length} passes`,
    explanation:
      finalRemaining.length === 0
        ? `Alice and Bob now hold identical ${N}-bit keys. Cascade corrected ${correctionsMade} error${correctionsMade === 1 ? '' : 's'} total (${cascadeCorrections} via back-propagation cascade) while revealing ${parityBitsLeaked} parity bits over the public channel.`
        : `After ${passes.length} passes, ${finalRemaining.length} error(s) remain at {${finalRemaining.join(', ')}} because they stayed paired with even parity. Try adding another pass or toggling a different permutation.`,
    formula: `Initial: ${initialErrors.length} → Remaining: ${finalRemaining.length}`,
    formulaResult: `${parityBitsLeaked} parity bits disclosed`,
    cascadeStackSize: 0,
    isCascadePhase: false,
  });

  return steps;
}
