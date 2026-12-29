import { Shuffle } from 'lucide-react';
import { AlgorithmId, AppView } from '../types/algorithms';

interface TopBarProps {
  activeView: AppView;
  activeAlgorithm: AlgorithmId;
  onNavigate: (view: AppView, algorithm?: AlgorithmId) => void;
  onPrimaryAction: () => void;
}

export function TopBar({
  activeView,
  activeAlgorithm,
  onNavigate,
  onPrimaryAction,
}: TopBarProps) {
  const navItems: { label: string; view: AppView; algorithm?: AlgorithmId; active: boolean }[] = [
    { label: 'Library', view: 'library', active: activeView === 'library' },
    {
      label: 'Cascade',
      view: 'stage',
      algorithm: 'cascade',
      active: activeView === 'stage' && activeAlgorithm === 'cascade',
    },
    {
      label: 'Winnow',
      view: 'stage',
      algorithm: 'winnow',
      active: activeView === 'stage' && activeAlgorithm === 'winnow',
    },
    {
      label: 'BB84',
      view: 'stage',
      algorithm: 'bb84',
      active: activeView === 'stage' && activeAlgorithm === 'bb84',
    },
    {
      label: 'Circuits',
      view: 'stage',
      algorithm: 'quantum',
      active: activeView === 'stage' && activeAlgorithm === 'quantum',
    },
    { label: 'Compare', view: 'guide', active: activeView === 'guide' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200/90">
      <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('stage', activeAlgorithm)}
          className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded"
        >
          AlgoFrames
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="flex items-center gap-6 overflow-x-auto" aria-label="Primary navigation">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.view, item.algorithm)}
              className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded ${
                item.active ? 'text-slate-900' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {item.label}
              {item.active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-slate-900"
                />
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 active:bg-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-slate-900"
          >
            <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{activeView === 'stage' ? 'Randomize Keys' : 'Open Studio'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
