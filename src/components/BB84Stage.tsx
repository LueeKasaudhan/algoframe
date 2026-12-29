import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  BB84_PHASE_LIST,
  BB84Phase,
  BB84Preset,
  BB84Step,
  EveMode,
  polarizationSymbol,
  ReconcileMethod,
} from '../algorithms/bb84';
import { AlgorithmId } from '../types/algorithms';
import { BB84OpticalBench } from './BB84OpticalBench';

interface BB84StageProps {
  step: BB84Step;
  presets: BB84Preset[];
  activePresetId: string;
  eveMode: EveMode;
  reconcileMethod: ReconcileMethod;
  revealSecrets: boolean;
  onSelectPreset: (id: string) => void;
  onChangeEveMode: (mode: EveMode) => void;
  onChangeReconcileMethod: (method: ReconcileMethod) => void;
  onToggleRevealSecrets: () => void;
  onJumpToPhase: (phase: BB84Phase) => void;
  onOpenStandaloneAlgorithm: (id: AlgorithmId) => void;
}

export function BB84Stage({
  step,
  presets,
  activePresetId,
  eveMode,
  reconcileMethod,
  revealSecrets,
  onSelectPreset,
  onChangeEveMode,
  onChangeReconcileMethod,
  onToggleRevealSecrets,
  onJumpToPhase,
  onOpenStandaloneAlgorithm,
}: BB84StageProps) {
  const [inspectedQubit, setInspectedQubit] = useState<number | null>(null);

  const selectedQubitIndex =
    inspectedQubit !== null
      ? inspectedQubit
      : step.activeQubitIndex !== null
        ? step.activeQubitIndex
        : 0;
  const activeQubit = step.qubits[selectedQubitIndex] ?? step.qubits[0];

  const isPrepareOrTransmit = step.phase === 'prepare' || step.phase === 'transmit';
  const showSiftOrLater = step.phaseIndex >= 2;

  return (
    <div className="space-y-4">
      {/* Compact Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/60 rounded-lg">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setInspectedQubit(null);
                onSelectPreset(preset.id);
              }}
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
          {/* Eve toggle */}
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg">
            <span className="px-2 text-[11px] font-medium text-slate-600">Eve</span>
            {(['off', 'half', 'full'] as EveMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onChangeEveMode(m)}
                className={`px-2 py-1 text-[11px] font-mono rounded-md transition-colors cursor-pointer ${
                  eveMode === m
                    ? m === 'off'
                      ? 'bg-white text-emerald-700 font-semibold shadow-sm'
                      : 'bg-amber-600 text-white font-semibold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m === 'off' ? 'Off' : m === 'half' ? '50%' : '100%'}
              </button>
            ))}
          </div>

          {/* Reconciliation method */}
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg">
            {(['cascade', 'winnow'] as ReconcileMethod[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onChangeReconcileMethod(m)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors capitalize cursor-pointer ${
                  reconcileMethod === m
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleRevealSecrets}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              revealSecrets
                ? 'bg-white border-slate-300 text-slate-900'
                : 'bg-slate-100 border-slate-200 text-slate-600'
            }`}
          >
            {revealSecrets ? (
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{revealSecrets ? 'Bits Visible' : 'Bits Hidden'}</span>
          </button>
        </div>
      </div>

      {/* Main Visual Canvas */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6 overflow-hidden">
        {/* 7-Phase Interactive Pipeline Stepper */}
        <nav
          aria-label="BB84 protocol phases"
          className="flex items-center gap-1 overflow-x-auto subtle-scroll pb-1 border-b border-slate-100"
        >
          {BB84_PHASE_LIST.map((p) => {
            const isCurrent = step.phaseIndex === p.index && step.phase !== 'complete';
            const isComplete = step.phaseIndex > p.index || step.phase === 'complete';
            const isAbortedHere = step.aborted && p.index > 3;

            return (
              <button
                key={p.id}
                type="button"
                disabled={isAbortedHere}
                onClick={() => {
                  setInspectedQubit(null);
                  onJumpToPhase(p.id);
                }}
                className={`relative px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 rounded-t-lg transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  isCurrent
                    ? 'text-sky-800 bg-sky-50/70'
                    : isComplete
                      ? 'text-slate-700 hover:bg-slate-50'
                      : 'text-slate-400 hover:text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>{p.label}</span>
                {isCurrent && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-sky-700"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone A: All 24 Qubits Register Strip (always visible for global orientation) */}
        <section>
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
            <h3 className="text-sm font-semibold text-slate-900">
              Quantum Register ({step.qubits.length} qubits)
            </h3>
            <span className="text-xs text-slate-500">
              Click any qubit to inspect its polarization on the optical bench
            </span>
          </div>

          <div className="overflow-x-auto subtle-scroll pb-1">
            <div className="min-w-[880px] grid grid-cols-[64px_repeat(24,minmax(0,1fr))] gap-1 items-center text-center font-mono">
              {/* Index */}
              <div className="text-left text-[10px] text-slate-400">Qubit</div>
              {step.qubits.map((q) => (
                <button
                  key={`idx-${q.index}`}
                  type="button"
                  onClick={() => setInspectedQubit(q.index)}
                  className={`text-[10px] tabular-nums py-0.5 rounded cursor-pointer ${
                    selectedQubitIndex === q.index
                      ? 'bg-sky-700 text-white font-semibold'
                      : 'text-slate-400 hover:text-slate-800'
                  }`}
                >
                  {q.index}
                </button>
              ))}

              {/* Alice Basis + Polarization */}
              <div className="text-left text-[10px] font-sans font-medium text-slate-700">Alice</div>
              {step.qubits.map((q) => {
                const siftedChecked = q.index < step.siftRevealedCount;
                const droppedInSift = siftedChecked && !q.basisMatch;
                const isSelected = selectedQubitIndex === q.index;

                return (
                  <button
                    key={`a-${q.index}`}
                    type="button"
                    onClick={() => setInspectedQubit(q.index)}
                    className={`rounded border py-1 text-[10px] leading-tight cursor-pointer transition-colors ${
                      droppedInSift
                        ? 'bg-slate-50 border-slate-100 text-slate-300 line-through'
                        : isSelected
                          ? 'bg-sky-50 border-sky-500 text-sky-900 font-semibold'
                          : q.isSample && step.phaseIndex >= 3
                            ? 'bg-indigo-50 border-indigo-300 text-indigo-900'
                            : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  >
                    <div className="text-[11px]">{polarizationSymbol(q.aliceBit, q.aliceBasis)}</div>
                    <div className="text-[9px] text-slate-500">
                      {revealSecrets ? `${q.aliceBit}${q.aliceBasis}` : q.aliceBasis}
                    </div>
                  </button>
                );
              })}

              {/* Bob Basis + Outcome */}
              <div className="text-left text-[10px] font-sans font-medium text-slate-700">Bob</div>
              {step.qubits.map((q) => {
                const siftedChecked = q.index < step.siftRevealedCount;
                const droppedInSift = siftedChecked && !q.basisMatch;
                const isSelected = selectedQubitIndex === q.index;

                let cls = 'bg-slate-50 border-slate-200 text-slate-800';
                if (droppedInSift || q.discardedInWinnow) {
                  cls = 'bg-slate-50 border-slate-100 text-slate-300 line-through';
                } else if (q.reconcileFlipped) {
                  cls = 'bg-emerald-50 border-emerald-400 text-emerald-900 font-semibold';
                } else if (q.isSample && step.phaseIndex >= 3) {
                  cls = q.isError
                    ? 'bg-rose-50 border-rose-400 text-rose-800 font-semibold'
                    : 'bg-indigo-50 border-indigo-300 text-indigo-900';
                } else if (revealSecrets && q.basisMatch && q.isError && step.phaseIndex >= 1) {
                  cls = 'bg-rose-50 border-rose-300 text-rose-800';
                } else if (isSelected) {
                  cls = 'bg-sky-50 border-sky-500 text-sky-900 font-semibold';
                }

                return (
                  <button
                    key={`b-${q.index}`}
                    type="button"
                    onClick={() => setInspectedQubit(q.index)}
                    className={`rounded border py-1 text-[10px] leading-tight cursor-pointer transition-colors ${cls}`}
                  >
                    <div className="text-[11px]">{q.bobBasis}</div>
                    <div className="text-[9px] tabular-nums">
                      {revealSecrets || (q.isSample && step.phaseIndex >= 3) ? q.bobBit : '·'}
                    </div>
                  </button>
                );
              })}

              {/* Status tag row */}
              <div className="text-left text-[9px] text-slate-400">Role</div>
              {step.qubits.map((q) => {
                let tag = '';
                let tone = 'text-slate-400';

                if (q.discardedInWinnow) {
                  tag = 'DRP';
                  tone = 'text-slate-400';
                } else if (q.reconcileFlipped) {
                  tag = 'FIX';
                  tone = 'text-emerald-700 font-semibold';
                } else if (q.isSample && step.phaseIndex >= 3) {
                  tag = q.isError ? 'ERR' : 'CHK';
                  tone = q.isError ? 'text-rose-700 font-semibold' : 'text-indigo-700 font-semibold';
                } else if (q.index < step.siftRevealedCount) {
                  if (q.basisMatch) {
                    tag = 'OK';
                    tone = 'text-emerald-700';
                  } else {
                    tag = '×';
                    tone = 'text-slate-300';
                  }
                } else if (q.eveDisturbed && step.phaseIndex >= 1 && revealSecrets) {
                  tag = 'EVE';
                  tone = 'text-amber-700 font-semibold';
                }

                return (
                  <div key={`t-${q.index}`} className={`text-[9px] h-3 leading-3 ${tone}`}>
                    {tag}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Zone B: Phase-Specific Interactive Panel */}
        <section className="pt-5 border-t border-slate-100 space-y-4">
          {/* Show optical bench during Prepare/Transmit OR whenever user explicitly clicks a qubit */}
          {(isPrepareOrTransmit || inspectedQubit !== null) && (
            <div className="space-y-2">
              {inspectedQubit !== null && !isPrepareOrTransmit && (
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">
                    Optical Bench Inspector · Qubit q{inspectedQubit}
                  </span>
                  <button
                    type="button"
                    onClick={() => setInspectedQubit(null)}
                    className="text-sky-700 hover:underline cursor-pointer"
                  >
                    Hide bench
                  </button>
                </div>
              )}
              <BB84OpticalBench
                qubit={activeQubit}
                stage={isPrepareOrTransmit && inspectedQubit === null ? (step.photonStage ?? 'alice') : 'at_bob'}
                evePresent={eveMode !== 'off'}
                revealSecrets={revealSecrets}
              />
            </div>
          )}

          {/* Phase 3: Sifting Summary */}
          {step.phase === 'sift' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 animate-step-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-slate-900">
                  Sifted Key Extracted ({step.siftedIndices.length} bits)
                </h4>
                <span className="text-xs font-mono text-slate-500">
                  Only basis (+ / ×) announced publicly
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {step.siftedIndices.map((qi) => {
                  const q = step.qubits[qi];
                  return (
                    <div
                      key={qi}
                      className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs tabular-nums ${
                        revealSecrets && q.isError
                          ? 'bg-rose-50 border-rose-300 text-rose-800'
                          : 'bg-white border-emerald-200 text-slate-800'
                      }`}
                    >
                      <span className="text-[10px] text-slate-400">q{qi}:</span>{' '}
                      <span className="font-semibold">
                        {revealSecrets ? q.bobBit : '•'}
                      </span>{' '}
                      <span className="text-slate-400">{q.aliceBasis}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Phase 4: Parameter Estimation & QBER Threshold Gauge */}
          {step.phase === 'estimate' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-step-in">
              {/* Sample comparison table */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                <h4 className="text-sm font-semibold text-slate-900">
                  Publicly Revealed Sample ({step.sampleIndices.length} bits)
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {step.sampleIndices.map((qi) => {
                    const q = step.qubits[qi];
                    const showOutcome = step.qberEstimate !== null;
                    return (
                      <div
                        key={qi}
                        className={`rounded-lg border p-2.5 text-center font-mono ${
                          !showOutcome
                            ? 'bg-indigo-50 border-indigo-200 text-indigo-900'
                            : q.isError
                              ? 'bg-rose-50 border-rose-400 text-rose-900'
                              : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        }`}
                      >
                        <div className="text-[10px] text-slate-500">q{qi}</div>
                        <div className="text-xs font-semibold mt-1">
                          A:{q.aliceBit} · B:{q.bobBit}
                        </div>
                        <div className="text-[10px] mt-1 font-semibold">
                          {!showOutcome ? 'SAMPLE' : q.isError ? 'MISMATCH' : 'MATCH'}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-slate-500">
                  These {step.sampleIndices.length} bits are discarded immediately so Eve gains zero
                  advantage on the remaining {step.reconcileIndices.length}-bit key.
                </p>
              </div>

              {/* QBER vs 11% Security Threshold */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-slate-900">
                    QBER Security Gauge
                  </h4>
                  {step.qberEstimate !== null && (
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        step.aborted ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {step.aborted ? (
                        <>
                          <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                          ABORT (&gt;11%)
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          SAFE (≤11%)
                        </>
                      )}
                    </span>
                  )}
                </div>

                {/* Scale 0% -> 40% */}
                <div className="pt-2 space-y-1.5">
                  <div className="relative h-4 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="absolute inset-y-0 left-0 bg-emerald-100"
                      style={{ width: `${(11 / 40) * 100}%` }}
                    />
                    <div
                      className="absolute inset-y-0 w-[2px] bg-slate-800 z-10"
                      style={{ left: `${(11 / 40) * 100}%` }}
                    />
                    {step.qberEstimate !== null && (
                      <div
                        className={`h-full transition-all duration-300 ${
                          step.aborted ? 'bg-rose-600' : 'bg-emerald-600'
                        }`}
                        style={{
                          width: `${Math.min(100, ((step.qberEstimate * 100) / 40) * 100)}%`,
                        }}
                      />
                    )}
                  </div>
                  <div className="flex justify-between text-[10px] font-mono text-slate-500">
                    <span>0%</span>
                    <span className="text-slate-900 font-semibold">11% Shor-Preskill</span>
                    <span>25% (Full Eve)</span>
                    <span>40%</span>
                  </div>
                </div>

                <div className="pt-1 flex items-baseline justify-between font-mono text-xs">
                  <span className="text-slate-500">Estimated QBER:</span>
                  <span
                    className={`text-lg font-bold tabular-nums ${
                      step.qberEstimate === null
                        ? 'text-slate-400'
                        : step.aborted
                          ? 'text-rose-700'
                          : 'text-emerald-700'
                    }`}
                  >
                    {step.qberEstimate === null ? '—' : `${(step.qberEstimate * 100).toFixed(1)}%`}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Phase 5: Reconciliation Detail (Cascade or Winnow) */}
          {step.phase === 'reconcile' && step.reconcileDetail && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-4 animate-step-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">
                    {step.reconcileDetail.mode === 'cascade'
                      ? 'Information Reconciliation · Cascade Parity Bisection'
                      : 'Information Reconciliation · Winnow Hamming(7,4)'}
                  </h4>
                  <p className="text-xs text-slate-500">
                    Leaked EC bits so far: {step.reconcileDetail.leakedBits}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenStandaloneAlgorithm(
                      step.reconcileDetail!.mode === 'cascade' ? 'cascade' : 'winnow'
                    )
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-900 cursor-pointer"
                >
                  <span>
                    Open full {step.reconcileDetail.mode === 'cascade' ? 'Cascade' : 'Winnow'} lab
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              {step.reconcileDetail.mode === 'cascade' ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {step.reconcileDetail.blocks.map((blk) => {
                      const isActive = step.reconcileDetail!.mode === 'cascade' && step.reconcileDetail!.activeBlockIndex === blk.index;
                      return (
                        <div
                          key={blk.index}
                          className={`rounded-lg border p-3 flex-1 min-w-[200px] ${
                            blk.status === 'odd'
                              ? 'bg-rose-50 border-rose-400'
                              : blk.status === 'fixed'
                                ? 'bg-emerald-50 border-emerald-400'
                                : blk.status === 'match'
                                  ? 'bg-emerald-50/50 border-emerald-200'
                                  : isActive
                                    ? 'bg-sky-50 border-sky-400'
                                    : 'bg-white border-slate-200'
                          }`}
                        >
                          <div className="flex justify-between text-[11px] font-mono mb-2">
                            <span className="font-semibold text-slate-800">Block {blk.index + 1}</span>
                            <span className="font-semibold">
                              P_A={blk.pA ?? '·'} · P_B={blk.pB ?? '·'}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {Array.from({ length: blk.end - blk.start + 1 }, (_, offset) => {
                              const li = blk.start + offset;
                              const detail = step.reconcileDetail as Extract<typeof step.reconcileDetail, { mode: 'cascade' }>;
                              const inSearch =
                                detail.searchRange &&
                                li >= detail.searchRange[0] &&
                                li <= detail.searchRange[1];
                              const isFlipped = detail.flippedLocalIndex === li;

                              return (
                                <div
                                  key={li}
                                  className={`px-2 py-1 rounded border font-mono text-xs tabular-nums ${
                                    isFlipped
                                      ? 'bg-amber-100 border-amber-500 text-amber-950 font-semibold'
                                      : inSearch
                                        ? 'bg-sky-100 border-sky-400 text-sky-900 font-semibold'
                                        : 'bg-white border-slate-200 text-slate-800'
                                  }`}
                                >
                                  <div className="text-[8px] text-slate-400 leading-none">
                                    q{detail.rawIndices[li]}
                                  </div>
                                  <div>{revealSecrets ? detail.workingBitsBob[li] : '•'}</div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {step.reconcileDetail.workingBitsBob.map((bit, li) => {
                      const detail = step.reconcileDetail as Extract<typeof step.reconcileDetail, { mode: 'winnow' }>;
                      const isInBlock = detail.blockIndices.includes(li);
                      const isDropped = detail.discardedLocalIndices.includes(li);
                      const isFlipped = detail.flippedLocalPos === li + 1;

                      return (
                        <div
                          key={li}
                          className={`min-w-[42px] px-2 py-1.5 rounded-lg border text-center font-mono tabular-nums ${
                            isDropped
                              ? 'bg-slate-100 border-slate-200 text-slate-400 line-through'
                              : isFlipped
                                ? 'bg-amber-100 border-amber-500 text-amber-950 font-semibold'
                                : isInBlock
                                  ? 'bg-white border-sky-300 text-slate-900'
                                  : 'bg-slate-50 border-slate-200 text-slate-600'
                          }`}
                        >
                          <div className="text-[9px] text-slate-400">
                            {isInBlock ? `#${li + 1}` : `ext`}
                          </div>
                          <div className="text-xs font-semibold">
                            {revealSecrets ? bit : '•'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="text-xs font-mono text-slate-700 bg-white border border-slate-200 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      S<sub>A</sub>=[{step.reconcileDetail.aliceSyndrome?.join('') ?? '···'}] · S
                      <sub>B</sub>=[{step.reconcileDetail.bobSyndrome?.join('') ?? '···'}] · S
                      <sub>d</sub>=[{step.reconcileDetail.diffSyndrome?.join('') ?? '···'}]
                    </span>
                    <span className="font-semibold text-sky-700">
                      Position: {step.reconcileDetail.diffDecimal ?? '—'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Phase 6: Verification Tag */}
          {step.phase === 'verify' && step.verifyState && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 flex flex-wrap items-center justify-between gap-4 animate-step-in">
              <div>
                <h4 className="text-sm font-semibold text-slate-900">
                  Polynomial Parity Verification Tag
                </h4>
                <p className="text-xs text-slate-600 mt-0.5">
                  Comparing checksum tag over reconciled keys before hashing.
                </p>
              </div>
              <div className="flex items-center gap-3 font-mono text-sm">
                <div className="px-3 py-2 bg-white border border-slate-200 rounded-lg">
                  Tag<sub>A</sub> = <strong>{step.verifyState.aliceTag}</strong>
                </div>
                <span className="text-slate-400">{step.verifyState.match ? '=' : '≠'}</span>
                <div className="px-3 py-2 bg-white border border-slate-200 rounded-lg">
                  Tag<sub>B</sub> = <strong>{step.verifyState.bobTag}</strong>
                </div>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold ${
                    step.verifyState.match ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {step.verifyState.match ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      VERIFIED
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                      MISMATCH
                    </>
                  )}
                </span>
              </div>
            </div>
          )}

          {/* Phase 7: Toeplitz Privacy Amplification Matrix */}
          {(step.phase === 'amplify' || (step.phase === 'complete' && !step.aborted)) &&
            step.amplifyState && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-4 animate-step-in">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                    <Lock className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    <span>
                      Universal-2 Toeplitz Privacy Amplification ({step.amplifyState.outputLength} ×{' '}
                      {step.amplifyState.inputLength})
                    </span>
                  </h4>
                  <span className="text-xs font-mono text-slate-500">
                    K<sub>secret</sub> = T · K<sub>rec</sub> (mod 2)
                  </span>
                </div>

                <div className="overflow-x-auto subtle-scroll pb-1">
                  <div className="inline-flex items-center gap-4 min-w-max">
                    {/* Toeplitz Matrix T */}
                    <div>
                      <div className="text-[10px] font-mono text-slate-500 text-center mb-1">
                        Toeplitz Matrix T
                      </div>
                      <div className="bg-white border border-slate-200 rounded-lg p-2 space-y-1">
                        {step.amplifyState.toeplitzMatrix.map((row, r) => {
                          const active = step.amplifyState!.activeRow === r;
                          return (
                            <div
                              key={r}
                              className={`flex gap-1 px-1 py-0.5 rounded ${
                                active ? 'bg-sky-100 ring-1 ring-sky-400' : ''
                              }`}
                            >
                              {row.map((val, c) => (
                                <span
                                  key={c}
                                  className={`w-5 h-5 flex items-center justify-center rounded text-[11px] font-mono tabular-nums ${
                                    active && val === 1
                                      ? 'bg-sky-700 text-white font-semibold'
                                      : val === 1
                                        ? 'text-slate-900 font-semibold'
                                        : 'text-slate-300'
                                  }`}
                                >
                                  {val}
                                </span>
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <span className="font-mono text-lg text-slate-400">×</span>

                    {/* Input vector K_rec */}
                    <div>
                      <div className="text-[10px] font-mono text-slate-500 text-center mb-1">
                        K<sub>rec</sub> ({step.amplifyState.inputLength})
                      </div>
                      <div className="bg-white border border-slate-200 rounded-lg p-2 flex flex-wrap max-w-[140px] gap-1">
                        {step.amplifyState.inputBitsAlice.map((b, c) => {
                          const used =
                            step.amplifyState!.activeRow !== null &&
                            step.amplifyState!.toeplitzMatrix[step.amplifyState!.activeRow][c] === 1;
                          return (
                            <span
                              key={c}
                              className={`w-5 h-5 flex items-center justify-center rounded text-[11px] font-mono tabular-nums ${
                                used
                                  ? 'bg-sky-100 text-sky-900 font-semibold border border-sky-300'
                                  : 'bg-slate-50 text-slate-600'
                              }`}
                            >
                              {revealSecrets ? b : '•'}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <span className="font-mono text-lg text-slate-400">=</span>

                    {/* Output secret key vector */}
                    <div>
                      <div className="text-[10px] font-mono text-emerald-700 font-semibold text-center mb-1">
                        Secret Key ({step.amplifyState.outputLength})
                      </div>
                      <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-2 space-y-1">
                        {step.amplifyState.outputBitsAlice.map((val, r) => (
                          <div
                            key={r}
                            className={`h-6 px-2.5 flex items-center justify-between gap-2 rounded font-mono text-xs tabular-nums ${
                              step.amplifyState!.activeRow === r
                                ? 'bg-emerald-700 text-white font-semibold'
                                : val !== null
                                  ? 'bg-white text-emerald-900 font-semibold border border-emerald-200'
                                  : 'text-emerald-300'
                            }`}
                          >
                            <span className="text-[10px] opacity-75">s{r}</span>
                            <span>{val === null ? '·' : revealSecrets ? val : '•'}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

          {/* Complete Summary Funnel */}
          {step.phase === 'complete' && (
            <div
              className={`rounded-xl border p-4 animate-step-in ${
                step.aborted
                  ? 'bg-rose-50 border-rose-300'
                  : 'bg-emerald-50/70 border-emerald-300'
              }`}
            >
              {step.aborted ? (
                <div className="flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <h4 className="text-sm font-semibold text-rose-900">
                      Session Aborted Safely — Eavesdropping Detected
                    </h4>
                    <p className="text-xs text-rose-800 mt-1">
                      Sample QBER reached {((step.qberEstimate ?? 0) * 100).toFixed(1)}% (above the
                      11% security limit). All key bits were discarded before use.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-emerald-900 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      <span>BB84 Key Distillation Funnel</span>
                    </h4>
                    <span className="font-mono text-xs font-semibold text-emerald-800">
                      Secret key:{' '}
                      {revealSecrets
                        ? step.finalKeyAlice.join('') || 'empty'
                        : '•'.repeat(step.finalKeyAlice.length)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs tabular-nums">
                    <div className="bg-white rounded-lg border border-emerald-200/80 p-2.5">
                      <div className="text-[10px] text-slate-500">1. Raw Photons</div>
                      <div className="text-base font-bold text-slate-900">{step.qubits.length}</div>
                    </div>
                    <div className="bg-white rounded-lg border border-emerald-200/80 p-2.5">
                      <div className="text-[10px] text-slate-500">2. After Sifting</div>
                      <div className="text-base font-bold text-slate-900">{step.siftedIndices.length}</div>
                    </div>
                    <div className="bg-white rounded-lg border border-emerald-200/80 p-2.5">
                      <div className="text-[10px] text-slate-500">3. After Sample</div>
                      <div className="text-base font-bold text-slate-900">{step.reconcileIndices.length}</div>
                    </div>
                    <div className="bg-emerald-700 text-white rounded-lg p-2.5">
                      <div className="text-[10px] text-emerald-100">4. Secret Key</div>
                      <div className="text-base font-bold">{step.finalKeyAlice.length} bits</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
