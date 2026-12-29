import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowDownLeft, ArrowDownRight, Check, CornerUpLeft, Eye, EyeOff, RotateCcw } from 'lucide-react';
import { CascadeBlockState, CascadePreset, CascadeStep } from '../algorithms/cascade';

interface CascadeStageProps {
  step: CascadeStep;
  presets: CascadePreset[];
  activePresetId: string;
  revealErrors: boolean;
  onToggleRevealErrors: () => void;
  onSelectPreset: (presetId: string) => void;
  onToggleBitError: (bitIndex: number) => void;
  onClearErrors: () => void;
}

interface ArcCoords {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  cx1: number;
  cy1: number;
  cx2: number;
  cy2: number;
  labelX: number;
  labelY: number;
}

function getBlockClasses(block: CascadeBlockState, isActive: boolean, revealErrors: boolean): string {
  if (block.status === 'reopened') {
    return isActive
      ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-200'
      : 'bg-amber-50/70 border-amber-400';
  }
  if (block.status === 'odd') {
    return isActive
      ? 'bg-rose-50 border-rose-500 ring-2 ring-rose-200'
      : 'bg-rose-50/70 border-rose-300';
  }
  if (block.status === 'fixed') {
    return isActive
      ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-200'
      : 'bg-emerald-50/60 border-emerald-300';
  }
  if (block.status === 'match') {
    if (revealErrors && block.hiddenErrorCount > 0) {
      return isActive
        ? 'bg-rose-50/40 border-rose-400 border-dashed ring-2 ring-sky-200'
        : 'bg-slate-50 border-rose-300 border-dashed';
    }
    return isActive
      ? 'bg-emerald-50/60 border-emerald-400 ring-2 ring-sky-200'
      : 'bg-emerald-50/35 border-emerald-200';
  }
  if (isActive) {
    return 'bg-sky-50 border-sky-500 ring-2 ring-sky-200';
  }
  return 'bg-slate-50/70 border-slate-200';
}

function getBlockStatusText(block: CascadeBlockState, revealErrors: boolean): { text: string; tone: string } {
  if (block.status === 'reopened') return { text: 'REOPENED', tone: 'text-amber-800' };
  if (block.status === 'odd') return { text: 'ODD', tone: 'text-rose-700' };
  if (block.status === 'fixed') return { text: 'FIXED', tone: 'text-emerald-700' };
  if (block.status === 'match') {
    if (revealErrors && block.hiddenErrorCount > 0) {
      return { text: `EVEN (${block.hiddenErrorCount}!)`, tone: 'text-rose-700' };
    }
    return { text: 'EVEN', tone: 'text-emerald-700' };
  }
  if (block.status === 'checking') return { text: 'CHECK', tone: 'text-sky-700' };
  return { text: 'WAIT', tone: 'text-slate-400' };
}

export function CascadeStage({
  step,
  presets,
  activePresetId,
  revealErrors,
  onToggleRevealErrors,
  onSelectPreset,
  onToggleBitError,
  onClearErrors,
}: CascadeStageProps) {
  const lanesContainerRef = useRef<HTMLDivElement | null>(null);
  const blockRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const bitRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [arcCoords, setArcCoords] = useState<ArcCoords | null>(null);

  // Measure SVG connector coordinates for Cascade back-propagation arc
  useLayoutEffect(() => {
    const arc = step.cascadeArc;
    const container = lanesContainerRef.current;
    if (!arc || !container) {
      setArcCoords(null);
      return;
    }

    const fromKey = `p${arc.fromPassIndex}-bit${arc.bitIndex}`;
    const toKey = `p${arc.toPassIndex}-b${arc.targetBlockIndex}`;
    const fromEl = bitRefs.current[fromKey];
    const toEl = blockRefs.current[toKey];

    if (!fromEl || !toEl) {
      setArcCoords(null);
      return;
    }

    const cRect = container.getBoundingClientRect();
    const fRect = fromEl.getBoundingClientRect();
    const tRect = toEl.getBoundingClientRect();

    const x1 = fRect.left - cRect.left + fRect.width / 2;
    const y1 = fRect.top - cRect.top;
    const x2 = tRect.left - cRect.left + tRect.width / 2;
    const y2 = tRect.bottom - cRect.top;

    const midY = (y1 + y2) / 2;
    setArcCoords({
      x1,
      y1,
      x2,
      y2,
      cx1: x1,
      cy1: midY,
      cx2: x2,
      cy2: midY,
      labelX: (x1 + x2) / 2,
      labelY: midY,
    });
  }, [step]);

  const activeSearch = step.activeSearch;

  return (
    <div className="space-y-4">
      {/* Compact scenario toolbar directly above stage */}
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

        <div className="flex items-center gap-3">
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
        {/* Zone A: Sifted Key Registers (Alice vs Bob) */}
        <section>
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Sifted Key Registers ({step.aliceBits.length} bits)
            </h3>
            <span className="text-xs text-slate-500">
              Click any bit in Bob’s row to toggle an error
            </span>
          </div>

          <div className="overflow-x-auto subtle-scroll pb-1">
            <div className="min-w-[620px]">
              {/* Index header */}
              <div className="grid grid-cols-[68px_repeat(16,minmax(0,1fr))] gap-1 mb-1">
                <div className="text-[11px] font-mono text-slate-400 self-center">Index</div>
                {step.aliceBits.map((_, idx) => (
                  <div
                    key={idx}
                    className={`text-[11px] font-mono tabular-nums text-center ${
                      step.flippedBitIndex === idx
                        ? 'text-amber-700 font-semibold'
                        : 'text-slate-400'
                    }`}
                  >
                    {idx}
                  </div>
                ))}
              </div>

              {/* Alice row */}
              <div className="grid grid-cols-[68px_repeat(16,minmax(0,1fr))] gap-1 mb-1.5">
                <div className="text-xs font-medium text-slate-700 self-center">Alice</div>
                {step.aliceBits.map((bit, idx) => {
                  const inActiveSearch = activeSearch?.searchPositions.includes(idx);
                  return (
                    <div
                      key={idx}
                      className={`h-9 rounded-md border flex items-center justify-center font-mono text-sm font-semibold tabular-nums transition-colors ${
                        step.flippedBitIndex === idx
                          ? 'bg-amber-50 border-amber-400 text-amber-900'
                          : inActiveSearch
                            ? 'bg-sky-50 border-sky-300 text-sky-900'
                            : 'bg-slate-50 border-slate-200 text-slate-800'
                      }`}
                    >
                      {bit}
                    </div>
                  );
                })}
              </div>

              {/* Bob row (interactive error toggles) */}
              <div className="grid grid-cols-[68px_repeat(16,minmax(0,1fr))] gap-1">
                <div className="text-xs font-medium text-slate-700 self-center">Bob</div>
                {step.bobBits.map((bit, idx) => {
                  const isErrorNow = step.aliceBits[idx] !== bit;
                  const wasInitialError = step.initialErrorIndices.includes(idx);
                  const isCorrected = wasInitialError && !isErrorNow;
                  const isJustFlipped = step.flippedBitIndex === idx;
                  const inActiveSearch = activeSearch?.searchPositions.includes(idx);

                  let tileClass = 'bg-slate-50 border-slate-200 text-slate-800 hover:border-slate-400';
                  let marker = '';
                  let markerTone = '';

                  if (isJustFlipped) {
                    tileClass = 'bg-amber-100 border-amber-500 text-amber-950 animate-bit-flip';
                    marker = 'FLIP';
                    markerTone = 'text-amber-700';
                  } else if (revealErrors && isErrorNow) {
                    tileClass = 'bg-rose-50 border-rose-400 text-rose-800 hover:border-rose-500';
                    marker = 'ERR';
                    markerTone = 'text-rose-700';
                  } else if (isCorrected) {
                    tileClass = 'bg-emerald-50 border-emerald-400 text-emerald-800';
                    marker = 'OK';
                    markerTone = 'text-emerald-700';
                  } else if (inActiveSearch) {
                    tileClass = 'bg-sky-50 border-sky-400 text-sky-900';
                  }

                  return (
                    <div key={idx} className="flex flex-col items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => onToggleBitError(idx)}
                        title={`Toggle channel error on bit b${idx}`}
                        aria-label={`Bit ${idx}, Bob value ${bit}${revealErrors && isErrorNow ? ', error' : ''}. Click to toggle error.`}
                        className={`w-full h-9 rounded-md border flex items-center justify-center font-mono text-sm font-semibold tabular-nums transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${tileClass}`}
                      >
                        {bit}
                      </button>
                      <span className={`text-[9px] font-mono font-semibold h-3 leading-3 ${markerTone}`}>
                        {marker}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Zone B: Stacked Pass Lanes with SVG Back-Propagation Arc */}
        <section className="pt-5 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Cascade Pass Structure
            </h3>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
              <span>Match: <strong className="text-emerald-700">EVEN</strong></span>
              <span aria-hidden="true">·</span>
              <span>Mismatch: <strong className="text-rose-700">ODD</strong></span>
              <span aria-hidden="true">·</span>
              <span>Cascade: <strong className="text-amber-700">REOPENED</strong></span>
            </div>
          </div>

          <div className="overflow-x-auto subtle-scroll pb-1">
            <div ref={lanesContainerRef} className="relative min-w-[640px] space-y-4">
              {step.passes.map((pass) => {
                const isRevealed = pass.revealed;
                const isActivePass = step.passIndex === pass.passIndex;

                return (
                  <div
                    key={pass.passIndex}
                    className={`rounded-xl border p-3.5 transition-opacity duration-200 ${
                      isRevealed
                        ? isActivePass
                          ? 'bg-slate-50/70 border-slate-300 opacity-100'
                          : 'bg-white border-slate-200 opacity-100'
                        : 'bg-slate-50/40 border-dashed border-slate-200 opacity-50'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-display font-semibold text-slate-900">
                          Pass {pass.passIndex + 1}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="font-mono text-slate-600 tabular-nums">
                          Block size k{pass.passIndex + 1} = {pass.blockSize}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="text-slate-500">
                          {pass.passIndex === 0 ? 'Original order' : `Permuted π${pass.passIndex + 1}`}
                        </span>
                      </div>
                      {!isRevealed && (
                        <span className="text-[11px] text-slate-400">Upcoming pass</span>
                      )}
                    </div>

                    {/* Horizontal grid of blocks sized proportionally to block count */}
                    <div
                      className="grid gap-2"
                      style={{
                        gridTemplateColumns: `repeat(${pass.blocks.length}, minmax(0, 1fr))`,
                      }}
                    >
                      {pass.blocks.map((blk) => {
                        const isActiveBlk =
                          step.activeBlock?.passIndex === pass.passIndex &&
                          step.activeBlock?.blockIndex === blk.blockIndex;
                        const statusMeta = getBlockStatusText(blk, revealErrors);

                        return (
                          <div
                            key={blk.id}
                            ref={(el) => {
                              blockRefs.current[blk.id] = el;
                            }}
                            className={`rounded-lg border p-2 transition-colors ${getBlockClasses(
                              blk,
                              isActiveBlk,
                              revealErrors
                            )}`}
                          >
                            {/* Block header */}
                            <div className="flex items-center justify-between gap-1 text-[10px] font-mono mb-1.5">
                              <span className="font-semibold text-slate-700">
                                B{blk.blockIndex + 1}
                              </span>
                              <span className={`font-semibold ${statusMeta.tone}`}>
                                {statusMeta.text}
                              </span>
                            </div>

                            {/* Bits inside block */}
                            <div className="flex flex-wrap gap-1 justify-center">
                              {blk.positions.map((origIdx) => {
                                const errHere = step.aliceBits[origIdx] !== step.bobBits[origIdx];
                                const wasFlippedHere = step.flippedBitIndex === origIdx;
                                const isInActiveBlkSearch =
                                  isActiveBlk && activeSearch?.searchPositions.includes(origIdx);
                                const isTarget =
                                  isActiveBlk && activeSearch?.targetBitIndex === origIdx;

                                let chipClass = 'bg-white border-slate-200 text-slate-700';
                                if (wasFlippedHere || isTarget) {
                                  chipClass = 'bg-amber-100 border-amber-500 text-amber-950 font-semibold';
                                } else if (revealErrors && errHere) {
                                  chipClass = 'bg-rose-100 border-rose-400 text-rose-800 font-semibold';
                                } else if (isInActiveBlkSearch) {
                                  chipClass = 'bg-sky-100 border-sky-400 text-sky-900 font-semibold';
                                } else if (
                                  step.initialErrorIndices.includes(origIdx) &&
                                  !errHere
                                ) {
                                  chipClass = 'bg-emerald-100/80 border-emerald-400 text-emerald-900';
                                }

                                return (
                                  <div
                                    key={origIdx}
                                    ref={(el) => {
                                      bitRefs.current[`p${pass.passIndex}-bit${origIdx}`] = el;
                                    }}
                                    className={`min-w-[26px] px-1 py-0.5 rounded border text-center leading-tight font-mono tabular-nums ${chipClass}`}
                                    title={`Original bit b${origIdx}: Alice=${step.aliceBits[origIdx]}, Bob=${step.bobBits[origIdx]}`}
                                  >
                                    <div className="text-[8px] text-slate-400 leading-none">
                                      {origIdx}
                                    </div>
                                    <div className="text-[11px] leading-tight mt-0.5">
                                      {step.bobBits[origIdx]}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {/* Parity footer */}
                            <div className="mt-1.5 pt-1 border-t border-slate-200/70 flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-500">
                              <span>
                                P<sub>A</sub>={blk.aliceParity === null ? '·' : blk.aliceParity}
                              </span>
                              <span>
                                P<sub>B</sub>={blk.bobParity === null ? '·' : blk.bobParity}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* SVG Back-Propagation Arc Overlay */}
              {arcCoords && step.cascadeArc && (
                <svg
                  className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                  aria-hidden="true"
                >
                  <defs>
                    <marker
                      id="cascade-arrow-amber"
                      markerWidth="8"
                      markerHeight="8"
                      refX="6"
                      refY="4"
                      orient="auto"
                    >
                      <path d="M0,1 L7,4 L0,7 Z" fill="#B45309" />
                    </marker>
                    <marker
                      id="cascade-arrow-emerald"
                      markerWidth="8"
                      markerHeight="8"
                      refX="6"
                      refY="4"
                      orient="auto"
                    >
                      <path d="M0,1 L7,4 L0,7 Z" fill="#047857" />
                    </marker>
                  </defs>
                  <path
                    d={`M ${arcCoords.x1} ${arcCoords.y1} C ${arcCoords.cx1} ${arcCoords.cy1}, ${arcCoords.cx2} ${arcCoords.cy2}, ${arcCoords.x2} ${arcCoords.y2}`}
                    fill="none"
                    stroke={step.cascadeArc.kind === 'cascade' ? '#B45309' : '#047857'}
                    strokeWidth="2.5"
                    pathLength={1}
                    className="animate-arc-draw"
                    markerEnd={
                      step.cascadeArc.kind === 'cascade'
                        ? 'url(#cascade-arrow-amber)'
                        : 'url(#cascade-arrow-emerald)'
                    }
                  />
                  <g transform={`translate(${arcCoords.labelX}, ${arcCoords.labelY})`}>
                    <rect
                      x="-62"
                      y="-12"
                      width="124"
                      height="24"
                      rx="6"
                      fill={step.cascadeArc.kind === 'cascade' ? '#FFFBEB' : '#ECFDF5'}
                      stroke={step.cascadeArc.kind === 'cascade' ? '#D97706' : '#059669'}
                      strokeWidth="1.2"
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="text-[10px] font-mono font-semibold"
                      fill={step.cascadeArc.kind === 'cascade' ? '#92400E' : '#065F46'}
                    >
                      {step.cascadeArc.kind === 'cascade' ? 'CASCADE → ODD' : 'PARITY EVEN ✓'}
                    </text>
                  </g>
                </svg>
              )}
            </div>
          </div>
        </section>

        {/* Zone C: Active Binary Search Halving Tray */}
        {activeSearch && (
          <section className="pt-5 border-t border-slate-100 animate-step-in">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                {step.isCascadePhase && (
                  <CornerUpLeft className="w-4 h-4 text-amber-700" aria-hidden="true" />
                )}
                <span>
                  {activeSearch.direction === 'found'
                    ? `Bit Isolated · b${activeSearch.targetBitIndex}`
                    : `Binary Search Bisection · Pass ${activeSearch.passIndex + 1}, Block ${activeSearch.blockIndex + 1}`}
                </span>
              </h3>
              <span className="text-xs font-mono text-slate-500">
                Window size: {activeSearch.searchPositions.length} bit
                {activeSearch.searchPositions.length === 1 ? '' : 's'}
              </span>
            </div>

            {activeSearch.direction === 'found' ? (
              <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-lg bg-amber-100 border border-amber-400 flex items-center justify-center font-mono text-lg font-bold text-amber-900">
                    {step.bobBits[activeSearch.targetBitIndex!]}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      Flipped Bob’s bit b{activeSearch.targetBitIndex} to match parity
                    </div>
                    <div className="text-xs font-mono text-slate-600">
                      Alice b{activeSearch.targetBitIndex} = {step.aliceBits[activeSearch.targetBitIndex!]} · Bob b{activeSearch.targetBitIndex} = {step.bobBits[activeSearch.targetBitIndex!]}
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <Check className="w-4 h-4" aria-hidden="true" />
                  Bit Flipped
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Left Half */}
                <div
                  className={`rounded-xl border p-3.5 transition-colors ${
                    activeSearch.direction === 'left'
                      ? 'bg-rose-50/70 border-rose-400'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-mono mb-2">
                    <span className="font-semibold text-slate-800">Left Half</span>
                    <span
                      className={`font-semibold ${
                        activeSearch.direction === 'left' ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {activeSearch.direction === 'left' ? 'ODD · SEARCH HERE' : 'EVEN · SKIP'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-2.5">
                    {activeSearch.leftHalf.map((idx) => (
                      <div
                        key={idx}
                        className="px-2.5 py-1 rounded-md bg-white border border-slate-200 font-mono text-xs tabular-nums"
                      >
                        <span className="text-slate-400">b{idx}:</span>{' '}
                        <span className="font-semibold text-slate-900">{step.bobBits[idx]}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-xs font-mono text-slate-600">
                    <span>
                      P<sub>A</sub> = {activeSearch.leftAliceParity} · P<sub>B</sub> = {activeSearch.leftBobParity}
                    </span>
                    {activeSearch.direction === 'left' && (
                      <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                        <ArrowDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        Recurse Left
                      </span>
                    )}
                  </div>
                </div>

                {/* Right Half */}
                <div
                  className={`rounded-xl border p-3.5 transition-colors ${
                    activeSearch.direction === 'right'
                      ? 'bg-sky-50/80 border-sky-400'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-mono mb-2">
                    <span className="font-semibold text-slate-800">Right Half</span>
                    <span
                      className={`font-semibold ${
                        activeSearch.direction === 'right' ? 'text-sky-700' : 'text-slate-400'
                      }`}
                    >
                      {activeSearch.direction === 'right' ? 'MUST BE ODD · SEARCH' : 'DEFER'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-2.5">
                    {activeSearch.rightHalf.map((idx) => (
                      <div
                        key={idx}
                        className="px-2.5 py-1 rounded-md bg-white border border-slate-200 font-mono text-xs tabular-nums"
                      >
                        <span className="text-slate-400">b{idx}:</span>{' '}
                        <span className="font-semibold text-slate-900">{step.bobBits[idx]}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-xs font-mono text-slate-600">
                    <span>Inferred from block odd parity</span>
                    {activeSearch.direction === 'right' && (
                      <span className="inline-flex items-center gap-1 font-semibold text-sky-700">
                        <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
                        Recurse Right
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
