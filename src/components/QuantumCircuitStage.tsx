import { useState } from 'react';
import { BookOpen, RotateCcw, Trash2, Undo2 } from 'lucide-react';
import {
  CircuitOp,
  formatComplex,
  GATE_LIBRARY,
  GATE_ORDER,
  GateCategory,
  GateType,
  QuantumPreset,
  QuantumStep,
} from '../algorithms/quantum';
import { BlochSphere } from './BlochSphere';

interface QuantumCircuitStageProps {
  step: QuantumStep;
  numQubits: number;
  ops: CircuitOp[];
  presets: QuantumPreset[];
  activePresetId: string;
  onSelectPreset: (id: string) => void;
  onChangeNumQubits: (n: number) => void;
  onAddOp: (gate: GateType, target: number, control?: number) => void;
  onUndoOp: () => void;
  onClearOps: () => void;
  onJumpToStep: (stepIdx: number) => void;
}

const GATE_CATEGORY_STYLE: Record<GateCategory, string> = {
  Pauli: 'bg-rose-50 border-rose-300 text-rose-900 hover:bg-rose-100',
  Superposition: 'bg-sky-50 border-sky-400 text-sky-900 hover:bg-sky-100',
  Phase: 'bg-indigo-50 border-indigo-300 text-indigo-900 hover:bg-indigo-100',
  Rotation: 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100',
  'Multi-Qubit': 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100',
};

const GATE_NODE_STYLE: Record<GateCategory, { fill: string; stroke: string; text: string }> = {
  Pauli: { fill: '#FFF1F2', stroke: '#E11D48', text: '#881337' },
  Superposition: { fill: '#F0F9FF', stroke: '#0284C7', text: '#0C4A6E' },
  Phase: { fill: '#EEF2FF', stroke: '#4F46E5', text: '#312E81' },
  Rotation: { fill: '#FFFBEB', stroke: '#D97706', text: '#78350F' },
  'Multi-Qubit': { fill: '#ECFDF5', stroke: '#059669', text: '#064E3B' },
};

function MatrixBracket({ rows, label }: { rows: string[][]; label: string }) {
  return (
    <div className="inline-flex items-center gap-2 font-mono text-xs text-slate-900">
      <span className="font-semibold text-slate-700 whitespace-nowrap">{label}</span>
      <div className="inline-flex items-stretch">
        <span className="w-1.5 border-l-2 border-t-2 border-b-2 border-slate-400 rounded-l-[2px]" />
        <div
          className="grid gap-x-2.5 gap-y-1 px-2 py-1 text-center tabular-nums"
          style={{ gridTemplateColumns: `repeat(${rows[0].length}, minmax(18px, auto))` }}
        >
          {rows.flat().map((cell, i) => (
            <span key={i} className="leading-none">
              {cell}
            </span>
          ))}
        </div>
        <span className="w-1.5 border-r-2 border-t-2 border-b-2 border-slate-400 rounded-r-[2px]" />
      </div>
    </div>
  );
}

export function QuantumCircuitStage({
  step,
  numQubits,
  ops,
  presets,
  activePresetId,
  onSelectPreset,
  onChangeNumQubits,
  onAddOp,
  onUndoOp,
  onClearOps,
  onJumpToStep,
}: QuantumCircuitStageProps) {
  const [selectedQubit, setSelectedQubit] = useState(0);
  const [controlQubit, setControlQubit] = useState(0);
  const [showGateRef, setShowGateRef] = useState(false);

  const safeSelected = Math.min(selectedQubit, numQubits - 1);
  const safeControl = Math.min(controlQubit, numQubits - 1);

  const handlePaletteClick = (gate: GateType) => {
    const meta = GATE_LIBRARY[gate];
    if (meta.numQubits === 2) {
      if (numQubits < 2) return;
      const ctrl = safeControl;
      const tgt = ctrl === safeSelected ? (ctrl + 1) % numQubits : safeSelected;
      onAddOp(gate, tgt, ctrl);
    } else {
      onAddOp(gate, safeSelected);
    }
  };

  // Circuit SVG geometry
  const cols = Math.max(ops.length, 6);
  const leftPad = 72;
  const colW = 68;
  const rightPad = 64;
  const rowH = 56;
  const topPad = 36;
  const svgW = leftPad + cols * colW + rightPad;
  const svgH = topPad + numQubits * rowH + 20;

  const wireY = (q: number) => topPad + q * rowH + rowH / 2;
  const colX = (idx: number) => leftPad + idx * colW + colW / 2;

  const activeOpMeta = step.appliedOp ? GATE_LIBRARY[step.appliedOp.gate] : null;

  return (
    <div className="space-y-4">
      {/* Toolbar: Presets + Qubit count + Gate Reference */}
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

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg">
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onChangeNumQubits(n)}
                className={`px-2.5 py-1 text-xs font-mono rounded-md transition-colors cursor-pointer ${
                  numQubits === n
                    ? 'bg-white text-slate-900 font-semibold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {n}Q
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowGateRef((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showGateRef
                ? 'bg-slate-900 border-slate-900 text-white'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showGateRef ? 'Hide Gate Guide' : 'All Gate Matrices'}</span>
          </button>
        </div>
      </div>

      {/* Expandable Full Gate Reference Catalog */}
      {showGateRef && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 animate-step-in">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Quantum Gate Reference & Unitary Matrices
            </h3>
            <span className="text-xs text-slate-500">
              Single-qubit (2×2) and two-qubit entangling (4×4) operators
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {GATE_ORDER.map((gt) => {
              const m = GATE_LIBRARY[gt];
              return (
                <div
                  key={gt}
                  className="rounded-lg border border-slate-200 bg-slate-50/50 p-3.5 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-semibold text-sm text-slate-900">{m.name}</span>
                      <span className="text-[11px] font-mono text-slate-500">{m.category}</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{m.summary}</p>
                  </div>
                  <div className="pt-2.5 border-t border-slate-200/70 space-y-2">
                    <div className="overflow-x-auto">
                      <MatrixBracket rows={m.matrixRows} label={m.matrixLabel} />
                    </div>
                    <div className="text-[11px] font-mono text-slate-500">{m.basisAction}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Visual Canvas */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6 overflow-hidden">
        {/* Interactive Gate Builder Palette */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="font-semibold text-slate-900">Add Gate to Circuit</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <label className="inline-flex items-center gap-1.5 text-slate-600">
                <span>Target</span>
                <select
                  value={safeSelected}
                  onChange={(e) => setSelectedQubit(Number(e.target.value))}
                  className="font-mono text-xs bg-slate-100 border border-slate-200 rounded px-2 py-1 text-slate-900 cursor-pointer"
                >
                  {Array.from({ length: numQubits }, (_, q) => (
                    <option key={q} value={q}>
                      q{q}
                    </option>
                  ))}
                </select>
              </label>

              {numQubits >= 2 && (
                <label className="inline-flex items-center gap-1.5 text-slate-600">
                  <span>Control</span>
                  <select
                    value={safeControl}
                    onChange={(e) => setControlQubit(Number(e.target.value))}
                    className="font-mono text-xs bg-slate-100 border border-slate-200 rounded px-2 py-1 text-slate-900 cursor-pointer"
                  >
                    {Array.from({ length: numQubits }, (_, q) => (
                      <option key={q} value={q}>
                        q{q}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onUndoOp}
                disabled={ops.length === 0}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg disabled:opacity-40 cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                onClick={onClearOps}
                disabled={ops.length === 0}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-rose-700 bg-white border border-slate-200 rounded-lg disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {GATE_ORDER.map((gt) => {
              const meta = GATE_LIBRARY[gt];
              const disabled = meta.numQubits === 2 && numQubits < 2;
              return (
                <button
                  key={gt}
                  type="button"
                  disabled={disabled}
                  onClick={() => handlePaletteClick(gt)}
                  title={`${meta.name}: ${meta.rotationAxis}${disabled ? ' (requires ≥2 qubits)' : ''}`}
                  className={`px-3 py-1.5 text-xs font-mono font-semibold rounded-lg border transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${GATE_CATEGORY_STYLE[meta.category]}`}
                >
                  {meta.symbol}
                </button>
              );
            })}
          </div>
        </section>

        {/* SVG Quantum Circuit Wire Diagram */}
        <section className="pt-4 border-t border-slate-100">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Circuit Diagram ({ops.length} gate{ops.length === 1 ? '' : 's'})
            </h3>
            <span className="text-xs text-slate-500">
              Click any step column to inspect state after that gate
            </span>
          </div>

          <div className="overflow-x-auto subtle-scroll pb-1">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full min-w-[560px] h-auto block rounded-xl border border-slate-200 bg-slate-50/50"
              role="img"
              aria-label="Quantum circuit diagram"
            >
              {/* Initial column clickable band */}
              <g
                onClick={() => onJumpToStep(0)}
                className="cursor-pointer"
              >
                <rect
                  x={12}
                  y={topPad - 16}
                  width={54}
                  height={numQubits * rowH + 22}
                  rx="8"
                  fill={step.opIndex === -1 ? '#E0F2FE' : 'transparent'}
                  stroke={step.opIndex === -1 ? '#0284C7' : 'transparent'}
                  strokeWidth="1.2"
                />
                <text x={39} y={24} textAnchor="middle" className="text-[10px] font-mono" fill="#64748B">
                  Init
                </text>
              </g>

              {/* Step column bands & active cursor */}
              {ops.map((_, idx) => {
                const isActive = step.opIndex === idx;
                const isPast = step.opIndex > idx;
                return (
                  <g
                    key={`col-${idx}`}
                    onClick={() => onJumpToStep(idx + 1)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={colX(idx) - colW / 2 + 4}
                      y={topPad - 14}
                      width={colW - 8}
                      height={numQubits * rowH + 18}
                      rx="8"
                      fill={isActive ? '#E0F2FE' : 'transparent'}
                      stroke={isActive ? '#0284C7' : 'transparent'}
                      strokeWidth="1.5"
                    />
                    <text
                      x={colX(idx)}
                      y={24}
                      textAnchor="middle"
                      className="text-[10px] font-mono tabular-nums"
                      fill={isActive ? '#0369A1' : isPast ? '#334155' : '#94A3B8'}
                      fontWeight={isActive ? '700' : '500'}
                    >
                      t{idx + 1}
                    </text>
                  </g>
                );
              })}

              {/* Horizontal qubit wires */}
              {Array.from({ length: numQubits }, (_, q) => (
                <g key={`wire-${q}`}>
                  <line
                    x1={leftPad - 4}
                    y1={wireY(q)}
                    x2={svgW - rightPad + 10}
                    y2={wireY(q)}
                    stroke="#94A3B8"
                    strokeWidth="1.8"
                  />
                  <text
                    x={39}
                    y={wireY(q) + 4}
                    textAnchor="middle"
                    className="text-[12px] font-mono font-semibold"
                    fill="#0F172A"
                  >
                    q{q}: |0⟩
                  </text>
                  {/* Measurement symbol at right end */}
                  <g transform={`translate(${svgW - rightPad + 22}, ${wireY(q)})`}>
                    <rect
                      x="-13"
                      y="-13"
                      width="26"
                      height="26"
                      rx="5"
                      fill="#FFFFFF"
                      stroke="#64748B"
                      strokeWidth="1.2"
                    />
                    <path
                      d="M -7 5 A 8 8 0 0 1 7 5"
                      fill="none"
                      stroke="#334155"
                      strokeWidth="1.2"
                    />
                    <line x1="0" y1="6" x2="5" y2="-4" stroke="#334155" strokeWidth="1.3" />
                  </g>
                </g>
              ))}

              {/* Gate operations */}
              {ops.map((op, idx) => {
                const cx = colX(idx);
                const meta = GATE_LIBRARY[op.gate];
                const style = GATE_NODE_STYLE[meta.category];
                const isActive = step.opIndex === idx;
                const isFuture = step.opIndex < idx;

                if (meta.numQubits === 2 && op.control !== undefined) {
                  const yC = wireY(op.control);
                  const yT = wireY(op.target);
                  return (
                    <g
                      key={op.id}
                      opacity={isFuture ? 0.45 : 1}
                      onClick={() => onJumpToStep(idx + 1)}
                      className="cursor-pointer"
                    >
                      <line
                        x1={cx}
                        y1={yC}
                        x2={cx}
                        y2={yT}
                        stroke={style.stroke}
                        strokeWidth={isActive ? '3' : '2.2'}
                      />
                      {op.gate === 'CNOT' && (
                        <>
                          <circle cx={cx} cy={yC} r="5.5" fill={style.stroke} />
                          <circle
                            cx={cx}
                            cy={yT}
                            r="14"
                            fill={style.fill}
                            stroke={style.stroke}
                            strokeWidth={isActive ? '2.5' : '1.8'}
                          />
                          <line x1={cx - 8} y1={yT} x2={cx + 8} y2={yT} stroke={style.stroke} strokeWidth="2" />
                          <line x1={cx} y1={yT - 8} x2={cx} y2={yT + 8} stroke={style.stroke} strokeWidth="2" />
                        </>
                      )}
                      {op.gate === 'CZ' && (
                        <>
                          <circle cx={cx} cy={yC} r="6.5" fill={style.stroke} />
                          <circle cx={cx} cy={yT} r="6.5" fill={style.stroke} />
                        </>
                      )}
                      {op.gate === 'SWAP' && (
                        <>
                          <line x1={cx - 7} y1={yC - 7} x2={cx + 7} y2={yC + 7} stroke={style.stroke} strokeWidth="2.2" />
                          <line x1={cx + 7} y1={yC - 7} x2={cx - 7} y2={yC + 7} stroke={style.stroke} strokeWidth="2.2" />
                          <line x1={cx - 7} y1={yT - 7} x2={cx + 7} y2={yT + 7} stroke={style.stroke} strokeWidth="2.2" />
                          <line x1={cx + 7} y1={yT - 7} x2={cx - 7} y2={yT + 7} stroke={style.stroke} strokeWidth="2.2" />
                        </>
                      )}
                    </g>
                  );
                }

                const yt = wireY(op.target);
                return (
                  <g
                    key={op.id}
                    opacity={isFuture ? 0.45 : 1}
                    onClick={() => onJumpToStep(idx + 1)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={cx - 19}
                      y={yt - 19}
                      width="38"
                      height="38"
                      rx="8"
                      fill={style.fill}
                      stroke={style.stroke}
                      strokeWidth={isActive ? '2.6' : '1.6'}
                    />
                    <text
                      x={cx}
                      y={yt + 5}
                      textAnchor="middle"
                      className="text-[13px] font-mono font-bold"
                      fill={style.text}
                    >
                      {meta.symbol}
                    </text>
                  </g>
                );
              })}

              {ops.length === 0 && (
                <text
                  x={svgW / 2}
                  y={svgH / 2 + 4}
                  textAnchor="middle"
                  className="text-[12px] font-sans"
                  fill="#94A3B8"
                >
                  Click any gate button above to build your circuit
                </text>
              )}
            </svg>
          </div>
        </section>

        {/* Live Bloch Spheres + Exact Statevector Panel */}
        <section className="pt-5 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-[auto_minmax(0,1fr)] gap-5 items-start">
          {/* Bloch Sphere(s) */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900">
              Bloch Sphere{numQubits > 1 ? 's (Reduced State)' : ''}
            </h3>
            <div className="flex flex-wrap gap-3">
              {step.blochVectors.map((bv, q) => (
                <BlochSphere
                  key={q}
                  vector={bv}
                  label={`q${q}`}
                  size={numQubits === 1 ? 210 : numQubits === 2 ? 168 : 148}
                />
              ))}
            </div>
          </div>

          {/* Exact Statevector & Phase Wheels */}
          <div className="space-y-3 min-w-0">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Statevector & Measurement Probabilities
              </h3>
              <span className="font-mono text-xs text-slate-600 truncate max-w-full">
                |ψ⟩ = <strong className="text-slate-900">{step.ketString}</strong>
              </span>
            </div>

            <div className="space-y-2">
              {step.amplitudes.map((a) => {
                const pct = a.prob * 100;
                const phaseRad = a.phaseRad;
                const dialX = 12 + Math.cos(phaseRad) * 8.5;
                const dialY = 12 - Math.sin(phaseRad) * 8.5;

                return (
                  <div
                    key={a.label}
                    className="grid grid-cols-[54px_1fr_94px_76px] gap-3 items-center px-3 py-2 rounded-lg bg-slate-50/70 border border-slate-200/80"
                  >
                    <span className="font-mono text-xs font-semibold text-slate-900">
                      |{a.label}⟩
                    </span>

                    <div className="h-2.5 bg-slate-200/70 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-sky-700 transition-all duration-200"
                        style={{ width: `${Math.max(pct, a.prob > 0 ? 1 : 0)}%` }}
                      />
                    </div>

                    <div className="text-right font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                      {formatComplex(a.amp)}{' '}
                      <span className="text-slate-400">({pct.toFixed(0)}%)</span>
                    </div>

                    {/* Phase Wheel Dial */}
                    <div className="flex items-center justify-end gap-1.5">
                      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
                        <circle
                          cx="12"
                          cy="12"
                          r="9.5"
                          fill="#FFFFFF"
                          stroke={a.prob > 1e-4 ? '#94A3B8' : '#E2E8F0'}
                          strokeWidth="1.2"
                        />
                        {a.prob > 1e-4 && (
                          <>
                            <line
                              x1="12"
                              y1="12"
                              x2={dialX}
                              y2={dialY}
                              stroke="#4F46E5"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                            <circle cx={dialX} cy={dialY} r="2" fill="#4F46E5" />
                          </>
                        )}
                      </svg>
                      <span className="font-mono text-[10px] tabular-nums text-slate-500 w-9 text-right">
                        {a.prob > 1e-4 ? `${a.phaseDeg.toFixed(0)}°` : '—'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Active Gate Matrix Spotlight */}
            {activeOpMeta && (
              <div className="pt-2 flex flex-wrap items-center justify-between gap-4 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-slate-900">
                    Active Operator · {activeOpMeta.name}
                  </div>
                  <div className="text-xs text-slate-600 font-mono">
                    {activeOpMeta.basisAction}
                  </div>
                </div>
                <MatrixBracket rows={activeOpMeta.matrixRows} label={activeOpMeta.matrixLabel} />
              </div>
            )}

            {step.opIndex === -1 && (
              <div className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-600">
                  Press <strong>Play</strong> or <strong>Step Forward</strong> to apply each gate and watch the Bloch sphere and phase wheels evolve.
                </span>
                <button
                  type="button"
                  onClick={() => onJumpToStep(Math.min(1, ops.length))}
                  disabled={ops.length === 0}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>First Gate</span>
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
