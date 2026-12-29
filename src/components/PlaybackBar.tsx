import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';

export interface ScrubberMarker {
  stepIndex: number;
  label: string;
}

interface PlaybackBarProps {
  currentStep: number;
  totalSteps: number;
  isPlaying: boolean;
  speed: number;
  markers: ScrubberMarker[];
  onTogglePlay: () => void;
  onStepBack: () => void;
  onStepForward: () => void;
  onReset: () => void;
  onJumpTo: (stepIndex: number) => void;
  onChangeSpeed: (speed: number) => void;
}

const SPEED_OPTIONS = [0.5, 1, 1.5, 2];

export function PlaybackBar({
  currentStep,
  totalSteps,
  isPlaying,
  speed,
  markers,
  onTogglePlay,
  onStepBack,
  onStepForward,
  onReset,
  onJumpTo,
  onChangeSpeed,
}: PlaybackBarProps) {
  const maxIndex = Math.max(0, totalSteps - 1);
  const progressPct = maxIndex === 0 ? 0 : (currentStep / maxIndex) * 100;

  return (
    <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 space-y-3">
      {/* Interactive scrubber track */}
      <div className="relative pt-1 pb-4">
        <div className="relative h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-sky-700 transition-transform duration-150 ease-out origin-left"
            style={{ transform: `scaleX(${progressPct / 100})` }}
          />
        </div>

        {/* Range input for smooth accessible scrubbing */}
        <input
          type="range"
          min={0}
          max={maxIndex}
          value={currentStep}
          onChange={(e) => onJumpTo(Number(e.target.value))}
          aria-label="Animation step scrubber"
          className="absolute inset-x-0 top-0 h-4 w-full opacity-0 cursor-pointer"
        />

        {/* Pass / block milestone markers */}
        <div className="relative mt-2 h-4">
          {markers.map((m) => {
            const leftPct = maxIndex === 0 ? 0 : (m.stepIndex / maxIndex) * 100;
            const isPastOrCurrent = currentStep >= m.stepIndex;
            return (
              <button
                key={`${m.stepIndex}-${m.label}`}
                type="button"
                onClick={() => onJumpTo(m.stepIndex)}
                style={{ left: `${Math.min(Math.max(leftPct, 0), 96)}%` }}
                className={`absolute top-0 -translate-x-1/2 text-[11px] font-mono tabular-nums whitespace-nowrap transition-colors cursor-pointer ${
                  isPastOrCurrent ? 'text-slate-900 font-semibold' : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Transport buttons */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            title="Restart animation"
            aria-label="Restart animation"
            className="h-10 w-10 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onStepBack}
            disabled={currentStep <= 0}
            title="Previous step (Left arrow)"
            aria-label="Previous step"
            className="h-10 w-10 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            className="h-10 px-5 inline-flex items-center gap-2 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-sky-700"
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>{currentStep >= maxIndex ? 'Replay' : 'Play'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onStepForward}
            disabled={currentStep >= maxIndex}
            title="Next step (Right arrow)"
            aria-label="Next step"
            className="h-10 w-10 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-5">
          <div className="text-sm text-slate-600 font-mono tabular-nums whitespace-nowrap">
            Step <span className="font-semibold text-slate-900">{currentStep + 1}</span>
            <span className="text-slate-400"> / {totalSteps}</span>
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            role="group"
            aria-label="Playback speed"
          >
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => onChangeSpeed(opt)}
                className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  speed === opt
                    ? 'bg-white text-slate-900 font-semibold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt}×
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
