import { ArrowRight, Plus } from 'lucide-react';
import { ALGORITHM_CATALOG } from '../algorithms/registry';
import { AlgorithmId } from '../types/algorithms';

interface LibraryViewProps {
  onSelectAlgorithm: (id: AlgorithmId) => void;
}

export function LibraryView({ onSelectAlgorithm }: LibraryViewProps) {
  return (
    <div className="max-w-[1120px] mx-auto px-6 py-12 space-y-10">
      <div className="max-w-2xl space-y-3">
        <h1 className="font-display text-4xl font-bold tracking-tight text-slate-900 text-balance">
          Algorithm Animation Library
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">
          Interactive, step-by-step visual walkthroughs built from real underlying protocol math.
          Select any animation below to explore every pass, matrix check, and decision branch —
          new algorithms added over time appear directly in this catalog.
        </p>
      </div>

      <div className="border-t border-slate-200 divide-y divide-slate-200">
        {ALGORITHM_CATALOG.map((algo) => (
          <article
            key={algo.id}
            className="py-8 grid grid-cols-1 md:grid-cols-[120px_1fr_auto] gap-6 items-start group"
          >
            <div className="font-mono text-sm text-slate-400 tabular-nums pt-1">
              {algo.index} / {algo.protocolYear}
            </div>

            <div className="space-y-2.5">
              <div className="text-xs text-slate-500">
                <span>{algo.category}</span>
                <span aria-hidden="true"> · </span>
                <span>{algo.stepCountLabel}</span>
              </div>

              <h2 className="font-display text-2xl font-semibold text-slate-900">
                <button
                  type="button"
                  onClick={() => onSelectAlgorithm(algo.id)}
                  className="text-left hover:text-sky-700 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded"
                >
                  {algo.title}
                </button>
              </h2>

              <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                {algo.summary}
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                {algo.keyConcepts.map((concept, idx) => (
                  <span key={concept} className="inline-flex items-center gap-3">
                    <span>{concept}</span>
                    {idx < algo.keyConcepts.length - 1 && (
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </div>

            <div className="md:pt-2 shrink-0">
              <button
                type="button"
                onClick={() => onSelectAlgorithm(algo.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Open Animation</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </article>
        ))}

        {/* Clean upcoming slot */}
        <div className="py-8 grid grid-cols-1 md:grid-cols-[120px_1fr_auto] gap-6 items-center">
          <div className="font-mono text-sm text-slate-300 tabular-nums">
            0{ALGORITHM_CATALOG.length + 1} / Next
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-slate-400 shrink-0 mt-0.5">
              <Plus className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-display text-lg font-medium text-slate-700">
                Ready for Your Next Algorithm
              </h3>
              <p className="text-sm text-slate-500 mt-0.5">
                Provide the next protocol or algorithm whenever you are ready, and its interactive
                pass-by-pass animation will be added right here.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
