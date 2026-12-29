import { useEffect, useRef } from 'react';

export interface TimelineEntry {
  stepIndex: number;
  title: string;
  groupLabel: string;
  subtitle: string;
  tone: 'neutral' | 'match' | 'error' | 'cascade' | 'active' | 'discard';
}

export interface InspectorMetric {
  label: string;
  value: string;
  tone?: 'default' | 'good' | 'warn' | 'bad';
}

interface StepInspectorProps {
  stepNumber: number;
  totalSteps: number;
  kicker: string;
  title: string;
  subtitle: string;
  explanation: string;
  formula?: string;
  formulaResult?: string;
  metrics: InspectorMetric[];
  timeline: TimelineEntry[];
  currentStepIndex: number;
  onJumpToStep: (idx: number) => void;
}

const TONE_MARKER: Record<TimelineEntry['tone'], string> = {
  neutral: 'text-slate-400',
  match: 'text-emerald-700',
  error: 'text-rose-700',
  cascade: 'text-amber-700',
  active: 'text-sky-700',
  discard: 'text-slate-500',
};

const TONE_GLYPH: Record<TimelineEntry['tone'], string> = {
  neutral: '○',
  match: '✓',
  error: '!',
  cascade: '↩',
  active: '›',
  discard: '×',
};

export function StepInspector({
  stepNumber,
  totalSteps,
  kicker,
  title,
  subtitle,
  explanation,
  formula,
  formulaResult,
  metrics,
  timeline,
  currentStepIndex,
  onJumpToStep,
}: StepInspectorProps) {
  const activeItemRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (activeItemRef.current) {
      activeItemRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [currentStepIndex]);

  // Group consecutive timeline entries by groupLabel
  const grouped: { label: string; items: TimelineEntry[] }[] = [];
  for (const entry of timeline) {
    const last = grouped[grouped.length - 1];
    if (last && last.label === entry.groupLabel) {
      last.items.push(entry);
    } else {
      grouped.push({ label: entry.groupLabel, items: [entry] });
    }
  }

  return (
    <aside className="flex flex-col gap-4 h-full">
      {/* Active Step Explanation */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 animate-step-in" key={stepNumber}>
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
          <span className="font-medium text-slate-700">{kicker}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {stepNumber} of {totalSteps}
          </span>
        </div>

        <h2 className="font-display text-xl font-semibold text-slate-900 leading-snug">
          {title}
        </h2>
        <p className="mt-1 text-xs font-mono text-slate-500">{subtitle}</p>

        <p className="mt-3.5 text-sm leading-relaxed text-slate-700">
          {explanation}
        </p>

        {formula && (
          <div className="mt-4 pt-3.5 border-t border-slate-100">
            <div className="text-xs font-mono text-slate-900 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2.5 overflow-x-auto whitespace-nowrap">
              {formula}
            </div>
            {formulaResult && (
              <p className="mt-1.5 text-xs font-medium text-slate-600">
                {formulaResult}
              </p>
            )}
          </div>
        )}

        {/* Metrics row separated cleanly with hairlines */}
        <div className="mt-4 pt-3.5 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-x-4 gap-y-3">
          {metrics.map((m) => (
            <div key={m.label}>
              <div className="text-[11px] text-slate-500">{m.label}</div>
              <div
                className={`text-base font-mono font-semibold tabular-nums mt-0.5 ${
                  m.tone === 'good'
                    ? 'text-emerald-700'
                    : m.tone === 'bad'
                      ? 'text-rose-700'
                      : m.tone === 'warn'
                        ? 'text-amber-700'
                        : 'text-slate-900'
                }`}
              >
                {m.value}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Step-by-Step Timeline List */}
      <section className="bg-white border border-slate-200 rounded-xl flex flex-col min-h-[260px] max-h-[460px] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">Step Sequence</h3>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {timeline.length} steps
          </span>
        </div>

        <div className="overflow-y-auto subtle-scroll p-2 space-y-3">
          {grouped.map((group) => (
            <div key={`${group.label}-${group.items[0].stepIndex}`}>
              <div className="px-3 py-1 text-[11px] font-semibold text-slate-500">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const isCurrent = item.stepIndex === currentStepIndex;
                  const isPast = item.stepIndex < currentStepIndex;
                  return (
                    <button
                      key={item.stepIndex}
                      ref={isCurrent ? activeItemRef : null}
                      type="button"
                      onClick={() => onJumpToStep(item.stepIndex)}
                      className={`w-full text-left px-3 py-2 rounded-lg flex items-start gap-2.5 transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-sky-50 text-slate-900'
                          : isPast
                            ? 'text-slate-600 hover:bg-slate-50'
                            : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`font-mono text-xs w-3.5 shrink-0 text-center mt-0.5 font-semibold ${
                          isCurrent ? 'text-sky-700' : TONE_MARKER[item.tone]
                        }`}
                      >
                        {TONE_GLYPH[item.tone]}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className={`text-xs truncate ${
                              isCurrent ? 'font-semibold text-slate-900' : 'font-medium'
                            }`}
                          >
                            {item.title}
                          </span>
                          <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                            {item.stepIndex + 1}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </aside>
  );
}
