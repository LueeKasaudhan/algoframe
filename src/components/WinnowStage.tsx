import { AlertTriangle, Check, Eye, EyeOff, RotateCcw, ShieldOff } from 'lucide-react';
import {
  HAMMING_H,
  HAMMING_ROW_META,
  WinnowBlockState,
  WinnowPreset,
  WinnowStep,
} from '../algorithms/winnow';

interface WinnowStageProps {
  step: WinnowStep;
  presets: WinnowPreset[];
  activePresetId: string;
  usePreParity: boolean;
  revealErrors: boolean;
  onToggleRevealErrors: () => void;
  onTogglePreParity: () => void;
  onSelectPreset: (presetId: string) => void;
  onToggleBitError: (globalBitIndex: number) => void;
  onClearErrors: () => void;
}

const BIN_LABELS = ['001', '010', '011', '100', '101', '110', '111'];

function getBlockOverviewBadge(blk: WinnowBlockState): { label: string; tone: string } {
  switch (blk.status) {
    case 'active':
      return { label: 'ACTIVE', tone: 'text-sky-700' };
    case 'pre_parity_even':
      return { label: 'EVEN · SKIP', tone: 'text-emerald-700' };
    case 'pre_parity_odd':
      return { label: 'ODD · HAMMING', tone: 'text-rose-700' };
    case 'syndrome_ok':
      return { label: 'S_d = 000', tone: 'text-emerald-700' };
    case 'corrected':
      return { label: `FIXED #${blk.flippedLocalPos}`, tone: 'text-emerald-700' };
    case 'miscorrected':
      return { label: 'MISCORRECT', tone: 'text-rose-700' };
    case 'done':
      return blk.postErrors === 0
        ? { label: 'DONE · OK', tone: 'text-emerald-700' }
        : { label: `DONE · ${blk.postErrors} ERR`, tone: 'text-rose-700' };
    default:
      return { label: 'PENDING', tone: 'text-slate-400' };
  }
}

export function WinnowStage({
  step,
  presets,
  activePresetId,
  usePreParity,
  revealErrors,
  onToggleRevealErrors,
  onTogglePreParity,
  onSelectPreset,
  onToggleBitError,
  onClearErrors,
}: WinnowStageProps) {
  const activeBlock =
    step.activeBlockIndex >= 0 ? step.blocks[step.activeBlockIndex] : step.blocks[0];

  const isRowComputed = (rowIdx: 0 | 1 | 2): boolean => {
    if (!activeBlock || activeBlock.skippedSyndrome) return false;
    if (step.activeBlockIndex === -1) return activeBlock.diffSyndrome !== null;
    if (step.kind === 'syndrome_row' && step.activeSyndromeRow !== null) {
      return rowIdx <= step.activeSyndromeRow;
    }
    return (
      step.kind === 'syndrome_diff' ||
      step.kind === 'flip_bit' ||
      step.kind === 'discard_parity_bits' ||
      step.kind === 'complete'
    );
  };

  const targetCol =
    activeBlock?.diffSyndromeDecimal && activeBlock.diffSyndromeDecimal > 0
      ? activeBlock.diffSyndromeDecimal
      : null;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/60 rounded-lg">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePresetId === preset.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {preset.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onTogglePreParity}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              usePreParity
                ? 'bg-sky-50 border-sky-300 text-sky-900'
                : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            Pre-Parity Check: {usePreParity ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            onClick={onClearErrors}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear Errors</span>
          </button>

          <button
            type="button"
            onClick={onToggleRevealErrors}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              revealErrors
                ? 'bg-white border-slate-300 text-slate-900'
                : 'bg-slate-100 border-slate-200 text-slate-600'
            }`}
          >
            {revealErrors ? (
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{revealErrors ? 'Errors Visible' : 'Errors Hidden'}</span>
          </button>
        </div>
      </div>

      {/* Main Visual Canvas */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6 overflow-hidden">
        {/* Zone A: All 7-bit Blocks Overview Strip */}
        <section>
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Key Partitioned into {step.blocks.length} Hamming(7,4) Blocks ({step.aliceBits.length} bits)
            </h3>
            <span className="text-xs text-slate-500">
              Click any bit in Bob’s row to toggle a channel error
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {step.blocks.map((blk) => {
              const isActive = step.activeBlockIndex === blk.blockIndex;
              const badge = getBlockOverviewBadge(blk);

              return (
                <div
                  key={blk.blockIndex}
                  className={`rounded-xl border p-3 transition-colors ${
                    isActive
                      ? 'bg-sky-50/50 border-sky-400 ring-2 ring-sky-100'
                      : blk.status === 'miscorrected'
                        ? 'bg-rose-50/40 border-rose-300'
                        : blk.status === 'done'
                          ? 'bg-slate-50/50 border-slate-200'
                          : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono mb-2">
                    <span className="font-semibold text-slate-800">
                      Block {blk.blockIndex + 1}
                    </span>
                    <span className={`font-semibold ${badge.tone}`}>{badge.label}</span>
                  </div>

                  {/* 7-bit mini strip */}
                  <div className="grid grid-cols-7 gap-1">
                    {blk.positions.map((gIdx, slot) => {
                      const localPos = slot + 1;
                      const isDiscarded = step.discardedIndices.includes(gIdx);
                      const isErr = step.aliceBits[gIdx] !== step.bobBits[gIdx];
                      const isFlipped = step.flippedGlobalIndex === gIdx;

                      let cls = 'bg-slate-50 border-slate-200 text-slate-800';
                      if (isDiscarded) {
                        cls = 'bg-slate-100 border-slate-200 text-slate-400 line-through';
                      } else if (isFlipped) {
                        cls = 'bg-amber-100 border-amber-500 text-amber-950 font-semibold';
                      } else if (revealErrors && isErr) {
                        cls = 'bg-rose-50 border-rose-400 text-rose-800 font-semibold';
                      } else if (
                        step.initialErrorIndices.includes(gIdx) &&
                        !isErr &&
                        !isDiscarded
                      ) {
                        cls = 'bg-emerald-50 border-emerald-400 text-emerald-800';
                      }

                      return (
                        <button
                          key={gIdx}
                          type="button"
                          onClick={() => onToggleBitError(gIdx)}
                          title={`Block ${blk.blockIndex + 1}, pos ${localPos} (global b${gIdx})`}
                          className={`rounded border py-1 text-center font-mono tabular-nums transition-colors cursor-pointer ${cls}`}
                        >
                          <div className="text-[8px] text-slate-400 leading-none">{localPos}</div>
                          <div className="text-xs leading-tight mt-0.5">{step.bobBits[gIdx]}</div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Compact summary line */}
                  <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between text-[10px] font-mono text-slate-500 tabular-nums">
                    <span>
                      S<sub>d</sub>:{' '}
                      {blk.diffSyndrome ? blk.diffSyndrome.join('') : blk.skippedSyndrome ? 'skip' : '···'}
                    </span>
                    <span>
                      Drop: {blk.discardedLocalPositions.length ? `{${blk.discardedLocalPositions.join(',')}}` : '—'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Zone B: Active Block Hamming(7,4) Matrix & Syndrome Animator */}
        {activeBlock && (
          <section className="pt-5 border-t border-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Block {activeBlock.blockIndex + 1} · Hamming(7,4) Syndrome Decoding (3×7 Matrix H)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  3 parity-check rows (s₄, s₂, s₁) × 7 bit positions (1–7) · 3 syndrome bits discarded, 4 bits kept
                </p>
              </div>
              {step.kind === 'discard_parity_bits' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                  <ShieldOff className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                  Privacy discard: positions {'{1, 2, 4}'} removed
                </span>
              )}
            </div>

            <div className="overflow-x-auto subtle-scroll pb-2">
              <div className="min-w-[680px] space-y-4">
                {/* Matrix H + Syndrome Vectors Grid */}
                <div className="grid grid-cols-[120px_repeat(7,minmax(0,1fr))_20px_72px_72px_72px] gap-1.5 items-center">
                  {/* Column Headers */}
                  <div className="text-[11px] font-mono text-slate-400">Local Pos</div>
                  {BIN_LABELS.map((bin, col) => {
                    const localPos = col + 1;
                    const isTarget =
                      (step.kind === 'syndrome_diff' || step.kind === 'flip_bit') &&
                      targetCol === localPos;
                    const isDiscardedCol = activeBlock.discardedLocalPositions.includes(localPos);

                    return (
                      <div
                        key={localPos}
                        className={`text-center py-1 rounded-md font-mono tabular-nums ${
                          isTarget
                            ? 'bg-amber-100 text-amber-900 font-semibold'
                            : isDiscardedCol
                              ? 'text-slate-400 line-through'
                              : 'text-slate-600'
                        }`}
                      >
                        <div className="text-xs font-semibold">{localPos}</div>
                        <div className="text-[10px] text-slate-400 leading-none mt-0.5">
                          {bin}
                        </div>
                      </div>
                    );
                  })}
                  <div />
                  <div className="text-center text-[11px] font-mono font-semibold text-slate-700">
                    S<sub>A</sub>
                  </div>
                  <div className="text-center text-[11px] font-mono font-semibold text-slate-700">
                    S<sub>B</sub>
                  </div>
                  <div className="text-center text-[11px] font-mono font-semibold text-slate-900">
                    S<sub>A</sub>⊕S<sub>B</sub>
                  </div>

                  {/* 3 Matrix Rows (s4, s2, s1) */}
                  {HAMMING_ROW_META.map((meta) => {
                    const isRowActive = step.activeSyndromeRow === meta.row;
                    const computed = isRowComputed(meta.row);
                    const sAVal = computed && activeBlock.aliceSyndrome ? activeBlock.aliceSyndrome[meta.row] : null;
                    const sBVal = computed && activeBlock.bobSyndrome ? activeBlock.bobSyndrome[meta.row] : null;
                    const showDiff =
                      activeBlock.diffSyndrome !== null &&
                      (step.kind === 'syndrome_diff' ||
                        step.kind === 'flip_bit' ||
                        step.kind === 'discard_parity_bits' ||
                        step.kind === 'complete');
                    const dVal = showDiff ? activeBlock.diffSyndrome![meta.row] : null;

                    return (
                      <div key={meta.label} className="contents">
                        <div
                          className={`text-xs font-mono px-2.5 py-2 rounded-lg transition-colors ${
                            isRowActive
                              ? 'bg-sky-100 text-sky-900 font-semibold'
                              : 'text-slate-600'
                          }`}
                        >
                          {meta.label}{' '}
                          <span className="text-[10px] text-slate-400">(w={meta.weight})</span>
                        </div>

                        {HAMMING_H[meta.row].map((entry, col) => {
                          const localPos = col + 1;
                          const isTarget =
                            (step.kind === 'syndrome_diff' || step.kind === 'flip_bit') &&
                            targetCol === localPos;
                          const activeHit = isRowActive && entry === 1;

                          return (
                            <div
                              key={col}
                              className={`h-9 rounded-md border flex items-center justify-center font-mono text-sm tabular-nums transition-colors ${
                                activeHit
                                  ? 'bg-sky-600 border-sky-700 text-white font-semibold'
                                  : isTarget && entry === 1
                                    ? 'bg-amber-100 border-amber-400 text-amber-900 font-semibold'
                                    : isRowActive
                                      ? 'bg-sky-50 border-sky-200 text-sky-300'
                                      : entry === 1
                                        ? 'bg-slate-50 border-slate-200 text-slate-900 font-medium'
                                        : 'bg-white border-slate-100 text-slate-300'
                              }`}
                            >
                              {entry}
                            </div>
                          );
                        })}

                        <div className="text-center font-mono text-slate-300 text-xs">
                          {isRowActive ? '=' : ''}
                        </div>

                        {/* S_A cell */}
                        <div
                          className={`h-9 rounded-md border flex items-center justify-center font-mono text-sm font-semibold tabular-nums ${
                            isRowActive
                              ? 'bg-sky-50 border-sky-400 text-sky-900'
                              : sAVal !== null
                                ? 'bg-slate-50 border-slate-200 text-slate-900'
                                : 'bg-white border-dashed border-slate-200 text-slate-300'
                          }`}
                        >
                          {sAVal === null ? '·' : sAVal}
                        </div>

                        {/* S_B cell */}
                        <div
                          className={`h-9 rounded-md border flex items-center justify-center font-mono text-sm font-semibold tabular-nums ${
                            isRowActive
                              ? 'bg-sky-50 border-sky-400 text-sky-900'
                              : sBVal !== null && sAVal !== null && sBVal !== sAVal
                                ? 'bg-rose-50 border-rose-300 text-rose-800'
                                : sBVal !== null
                                  ? 'bg-slate-50 border-slate-200 text-slate-900'
                                  : 'bg-white border-dashed border-slate-200 text-slate-300'
                          }`}
                        >
                          {sBVal === null ? '·' : sBVal}
                        </div>

                        {/* Diff cell */}
                        <div
                          className={`h-9 rounded-md border flex items-center justify-center font-mono text-sm font-semibold tabular-nums ${
                            dVal === 1
                              ? 'bg-amber-100 border-amber-400 text-amber-900'
                              : dVal === 0
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : 'bg-white border-dashed border-slate-200 text-slate-300'
                          }`}
                        >
                          {dVal === null ? '·' : dVal}
                        </div>
                      </div>
                    );
                  })}

                  {/* Divider line */}
                  <div className="col-span-12 border-t border-slate-200 my-1" />

                  {/* Alice codeword row */}
                  <div className="text-xs font-medium text-slate-700 px-2.5">Alice x<sub>A</sub></div>
                  {activeBlock.positions.map((gIdx, col) => {
                    const localPos = col + 1;
                    const isParticipating =
                      step.activeSyndromeRow !== null &&
                      HAMMING_H[step.activeSyndromeRow][col] === 1;
                    const isDiscarded = activeBlock.discardedLocalPositions.includes(localPos);

                    return (
                      <div
                        key={gIdx}
                        className={`h-10 rounded-lg border flex flex-col items-center justify-center font-mono tabular-nums transition-colors ${
                          isDiscarded
                            ? 'bg-slate-100 border-slate-200 text-slate-400 line-through'
                            : isParticipating
                              ? 'bg-sky-50 border-sky-400 text-sky-900 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-800 font-semibold'
                        }`}
                      >
                        <span className="text-sm">{step.aliceBits[gIdx]}</span>
                      </div>
                    );
                  })}
                  <div />
                  <div className="col-span-3 text-[11px] font-mono text-slate-500 pl-1">
                    {activeBlock.alicePreParity !== null
                      ? `Pre-parity P_A = ${activeBlock.alicePreParity}`
                      : '7-bit codeword'}
                  </div>

                  {/* Bob codeword row */}
                  <div className="text-xs font-medium text-slate-700 px-2.5">Bob x<sub>B</sub></div>
                  {activeBlock.positions.map((gIdx, col) => {
                    const localPos = col + 1;
                    const isParticipating =
                      step.activeSyndromeRow !== null &&
                      HAMMING_H[step.activeSyndromeRow][col] === 1;
                    const isTarget =
                      (step.kind === 'syndrome_diff' || step.kind === 'flip_bit') &&
                      targetCol === localPos;
                    const isFlippedNow = step.flippedGlobalIndex === gIdx;
                    const isDiscarded = activeBlock.discardedLocalPositions.includes(localPos);
                    const isErr = step.aliceBits[gIdx] !== step.bobBits[gIdx];

                    let cls = 'bg-slate-50 border-slate-200 text-slate-800';
                    let caption = `b${gIdx}`;
                    let capTone = 'text-slate-400';

                    if (isDiscarded) {
                      cls = 'bg-slate-100 border-slate-200 text-slate-400 line-through';
                      caption = 'DROP';
                      capTone = 'text-slate-500 font-semibold';
                    } else if (isFlippedNow) {
                      cls = 'bg-amber-100 border-amber-500 text-amber-950 animate-bit-flip';
                      caption = 'FLIP';
                      capTone = 'text-amber-700 font-semibold';
                    } else if (isTarget) {
                      cls = 'bg-amber-50 border-amber-400 text-amber-900 ring-2 ring-amber-200';
                      caption = 'TARGET';
                      capTone = 'text-amber-700 font-semibold';
                    } else if (revealErrors && isErr) {
                      cls = 'bg-rose-50 border-rose-400 text-rose-800';
                      caption = 'ERR';
                      capTone = 'text-rose-700 font-semibold';
                    } else if (isParticipating) {
                      cls = 'bg-sky-50 border-sky-400 text-sky-900';
                    } else if (step.initialErrorIndices.includes(gIdx) && !isErr) {
                      cls = 'bg-emerald-50 border-emerald-400 text-emerald-800';
                      caption = 'OK';
                      capTone = 'text-emerald-700 font-semibold';
                    }

                    return (
                      <div key={gIdx} className="flex flex-col items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => onToggleBitError(gIdx)}
                          className={`w-full h-10 rounded-lg border flex items-center justify-center font-mono text-sm font-semibold tabular-nums transition-colors cursor-pointer ${cls}`}
                        >
                          {step.bobBits[gIdx]}
                        </button>
                        <span className={`text-[9px] font-mono leading-none ${capTone}`}>
                          {caption}
                        </span>
                      </div>
                    );
                  })}
                  <div />
                  <div className="col-span-3 text-[11px] font-mono text-slate-500 pl-1">
                    {activeBlock.bobPreParity !== null
                      ? `Pre-parity P_B = ${activeBlock.bobPreParity}`
                      : activeBlock.diffSyndromeDecimal !== null
                        ? `Diff = ${activeBlock.diffSyndromeDecimal}`
                        : 'XOR check'}
                  </div>
                </div>

                {/* Live Syndrome Formula Banner */}
                {activeBlock.diffSyndrome &&
                  (step.kind === 'syndrome_diff' ||
                    step.kind === 'flip_bit' ||
                    step.kind === 'discard_parity_bits') && (
                    <div
                      className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 animate-step-in ${
                        activeBlock.status === 'miscorrected'
                          ? 'bg-rose-50 border-rose-300'
                          : activeBlock.diffSyndromeDecimal === 0
                            ? 'bg-emerald-50 border-emerald-200'
                            : 'bg-amber-50 border-amber-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 text-sm">
                        {activeBlock.status === 'miscorrected' ? (
                          <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0" aria-hidden="true" />
                        ) : (
                          <Check className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                        )}
                        <span className="font-mono font-medium text-slate-900">
                          S<sub>d</sub> = [{activeBlock.aliceSyndrome?.join('')}] ⊕ [
                          {activeBlock.bobSyndrome?.join('')}] = [
                          {activeBlock.diffSyndrome.join('')}]<sub>2</sub> ={' '}
                          {activeBlock.diffSyndromeDecimal}
                        </span>
                      </div>
                      <span
                        className={`text-xs font-semibold ${
                          activeBlock.status === 'miscorrected'
                            ? 'text-rose-800'
                            : activeBlock.diffSyndromeDecimal === 0
                              ? 'text-emerald-800'
                              : 'text-amber-800'
                        }`}
                      >
                        {activeBlock.status === 'miscorrected'
                          ? `Even-error trap: flipped clean pos ${activeBlock.diffSyndromeDecimal}`
                          : activeBlock.diffSyndromeDecimal === 0
                            ? 'No single-bit error detected'
                            : `Points to local position ${activeBlock.diffSyndromeDecimal}`}
                      </span>
                    </div>
                  )}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
