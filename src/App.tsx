import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Basis,
  BB84_PHASE_LIST,
  BB84_PRESETS,
  BB84Phase,
  BB84Step,
  EveMode,
  generateRandomBB84Config,
  ReconcileMethod,
  runBB84Protocol,
} from './algorithms/bb84';
import {
  CASCADE_PRESETS,
  CascadeStep,
  generateSeededPermutation,
  runCascadeProtocol,
} from './algorithms/cascade';
import {
  CircuitOp,
  GateType,
  QUANTUM_PRESETS,
  QuantumStep,
  runQuantumCircuit,
} from './algorithms/quantum';
import { ALGORITHM_CATALOG } from './algorithms/registry';
import {
  runWinnowProtocol,
  WINNOW_PRESETS,
  WinnowStep,
} from './algorithms/winnow';
import { BB84Stage } from './components/BB84Stage';
import { CascadeStage } from './components/CascadeStage';
import { GuideView } from './components/GuideView';
import { LibraryView } from './components/LibraryView';
import { PlaybackBar, ScrubberMarker } from './components/PlaybackBar';
import { QuantumCircuitStage } from './components/QuantumCircuitStage';
import {
  InspectorMetric,
  StepInspector,
  TimelineEntry,
} from './components/StepInspector';
import { TopBar } from './components/TopBar';
import { WinnowStage } from './components/WinnowStage';
import { AlgorithmId, AppView } from './types/algorithms';

function randomBits(length: number): number[] {
  return Array.from({ length }, () => (Math.random() < 0.5 ? 0 : 1));
}

function randomErrors(length: number, count: number): number[] {
  const pool = Array.from({ length }, (_, i) => i);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count).sort((a, b) => a - b);
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('stage');
  const [activeAlgorithm, setActiveAlgorithm] = useState<AlgorithmId>('cascade');
  const [revealErrors, setRevealErrors] = useState(true);

  // Playback state
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  // Cascade scenario state
  const [cascadePresetId, setCascadePresetId] = useState(CASCADE_PRESETS[0].id);
  const [cascadeAlice, setCascadeAlice] = useState<number[]>(CASCADE_PRESETS[0].aliceBits);
  const [cascadeErrors, setCascadeErrors] = useState<number[]>(CASCADE_PRESETS[0].errorIndices);
  const [cascadePerms, setCascadePerms] = useState<number[][]>(CASCADE_PRESETS[0].permutations);

  // Winnow scenario state
  const [winnowPresetId, setWinnowPresetId] = useState(WINNOW_PRESETS[0].id);
  const [winnowAlice, setWinnowAlice] = useState<number[]>(WINNOW_PRESETS[0].aliceBits);
  const [winnowErrors, setWinnowErrors] = useState<number[]>(WINNOW_PRESETS[0].errorIndices);
  const [winnowPreParity, setWinnowPreParity] = useState<boolean>(WINNOW_PRESETS[0].usePreParity);

  // BB84 scenario state
  const [bb84PresetId, setBb84PresetId] = useState(BB84_PRESETS[0].id);
  const [bb84AliceBits, setBb84AliceBits] = useState<(0 | 1)[]>(BB84_PRESETS[0].aliceBits);
  const [bb84AliceBases, setBb84AliceBases] = useState<Basis[]>(BB84_PRESETS[0].aliceBases);
  const [bb84BobBases, setBb84BobBases] = useState<Basis[]>(BB84_PRESETS[0].bobBases);
  const [bb84EveMode, setBb84EveMode] = useState<EveMode>(BB84_PRESETS[0].eveMode);
  const [bb84NoiseIndices, setBb84NoiseIndices] = useState<number[]>(BB84_PRESETS[0].noiseIndices);
  const [bb84ReconcileMethod, setBb84ReconcileMethod] = useState<ReconcileMethod>(
    BB84_PRESETS[0].reconcileMethod
  );
  const [bb84Seed, setBb84Seed] = useState<number>(BB84_PRESETS[0].seed);

  // Quantum circuit state
  const [quantumPresetId, setQuantumPresetId] = useState(QUANTUM_PRESETS[0].id);
  const [quantumNumQubits, setQuantumNumQubits] = useState(QUANTUM_PRESETS[0].numQubits);
  const [quantumOps, setQuantumOps] = useState<CircuitOp[]>(() =>
    QUANTUM_PRESETS[0].ops.map((op, i) => ({ ...op, id: `init-${i}` }))
  );

  const cascadeSteps: CascadeStep[] = useMemo(
    () =>
      runCascadeProtocol({
        aliceBits: cascadeAlice,
        errorIndices: cascadeErrors,
        permutations: cascadePerms,
        blockSizes: [4, 8, cascadeAlice.length],
      }),
    [cascadeAlice, cascadeErrors, cascadePerms]
  );

  const winnowSteps: WinnowStep[] = useMemo(
    () =>
      runWinnowProtocol({
        aliceBits: winnowAlice,
        errorIndices: winnowErrors,
        usePreParity: winnowPreParity,
      }),
    [winnowAlice, winnowErrors, winnowPreParity]
  );

  const bb84Steps: BB84Step[] = useMemo(
    () =>
      runBB84Protocol({
        aliceBits: bb84AliceBits,
        aliceBases: bb84AliceBases,
        bobBases: bb84BobBases,
        eveMode: bb84EveMode,
        noiseIndices: bb84NoiseIndices,
        reconcileMethod: bb84ReconcileMethod,
        seed: bb84Seed,
      }),
    [
      bb84AliceBits,
      bb84AliceBases,
      bb84BobBases,
      bb84EveMode,
      bb84NoiseIndices,
      bb84ReconcileMethod,
      bb84Seed,
    ]
  );

  const quantumSteps: QuantumStep[] = useMemo(
    () => runQuantumCircuit(quantumNumQubits, quantumOps),
    [quantumNumQubits, quantumOps]
  );

  const totalSteps =
    activeAlgorithm === 'cascade'
      ? cascadeSteps.length
      : activeAlgorithm === 'winnow'
        ? winnowSteps.length
        : activeAlgorithm === 'bb84'
          ? bb84Steps.length
          : quantumSteps.length;
  const safeStepIdx = Math.min(currentStep, Math.max(0, totalSteps - 1));

  // Playback timer
  useEffect(() => {
    if (!isPlaying || activeView !== 'stage') return;
    const baseMs = activeAlgorithm === 'bb84' ? 1850 : activeAlgorithm === 'cascade' ? 1450 : 1650;
    const interval = window.setInterval(() => {
      setCurrentStep((prev) => {
        if (prev >= totalSteps - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, baseMs / speed);

    return () => window.clearInterval(interval);
  }, [isPlaying, speed, totalSteps, activeAlgorithm, activeView]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeView !== 'stage') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => {
          if (!p && safeStepIdx >= totalSteps - 1) {
            setCurrentStep(0);
          }
          return !p;
        });
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        setIsPlaying(false);
        setCurrentStep((prev) => Math.min(totalSteps - 1, prev + 1));
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setIsPlaying(false);
        setCurrentStep((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'r' || e.key === 'R') {
        setIsPlaying(false);
        setCurrentStep(0);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView, safeStepIdx, totalSteps]);

  const resetPlayback = useCallback(() => {
    setIsPlaying(false);
    setCurrentStep(0);
  }, []);

  const handleNavigate = (view: AppView, algorithm?: AlgorithmId) => {
    setActiveView(view);
    if (algorithm && algorithm !== activeAlgorithm) {
      setActiveAlgorithm(algorithm);
      resetPlayback();
    } else if (view !== 'stage') {
      setIsPlaying(false);
    }
  };

  const handleRandomize = () => {
    if (activeView !== 'stage') {
      setActiveView('stage');
      return;
    }

    if (activeAlgorithm === 'cascade') {
      const seed2 = Math.floor(Math.random() * 10000);
      const seed3 = Math.floor(Math.random() * 10000);
      setCascadePresetId('custom');
      setCascadeAlice(randomBits(16));
      setCascadeErrors(randomErrors(16, 4));
      setCascadePerms([
        Array.from({ length: 16 }, (_, i) => i),
        generateSeededPermutation(16, seed2),
        generateSeededPermutation(16, seed3),
      ]);
    } else if (activeAlgorithm === 'winnow') {
      setWinnowPresetId('custom');
      setWinnowAlice(randomBits(21));
      setWinnowErrors(randomErrors(21, 3));
    } else if (activeAlgorithm === 'bb84') {
      const newSeed = Math.floor(Math.random() * 100000);
      const cfg = generateRandomBB84Config({
        length: 24,
        seed: newSeed,
        eveMode: bb84EveMode,
        reconcileMethod: bb84ReconcileMethod,
      });
      setBb84PresetId('custom');
      setBb84Seed(newSeed);
      setBb84AliceBits(cfg.aliceBits);
      setBb84AliceBases(cfg.aliceBases);
      setBb84BobBases(cfg.bobBases);
      setBb84NoiseIndices(cfg.noiseIndices);
    } else {
      // Pick random interesting preset or generate random 4-gate circuit
      const pool: GateType[] = quantumNumQubits >= 2 ? ['H', 'X', 'Y', 'Z', 'S', 'T', 'CNOT', 'CZ'] : ['H', 'X', 'Y', 'Z', 'S', 'T', 'RX', 'RY'];
      const ops: CircuitOp[] = Array.from({ length: 5 }, (_, i) => {
        const g = pool[Math.floor(Math.random() * pool.length)];
        if (g === 'CNOT' || g === 'CZ') {
          const ctrl = Math.floor(Math.random() * quantumNumQubits);
          const tgt = (ctrl + 1) % quantumNumQubits;
          return { id: `rnd-${Date.now()}-${i}`, gate: g, control: ctrl, target: tgt };
        }
        return {
          id: `rnd-${Date.now()}-${i}`,
          gate: g,
          target: Math.floor(Math.random() * quantumNumQubits),
        };
      });
      setQuantumPresetId('custom');
      setQuantumOps(ops);
    }
    resetPlayback();
  };

  // Cascade handlers
  const handleSelectCascadePreset = (presetId: string) => {
    const preset = CASCADE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setCascadePresetId(preset.id);
    setCascadeAlice(preset.aliceBits);
    setCascadeErrors(preset.errorIndices);
    setCascadePerms(preset.permutations);
    resetPlayback();
  };

  const handleToggleCascadeError = (bitIndex: number) => {
    setCascadePresetId('custom');
    setCascadeErrors((prev) =>
      prev.includes(bitIndex)
        ? prev.filter((i) => i !== bitIndex)
        : [...prev, bitIndex].sort((a, b) => a - b)
    );
    resetPlayback();
  };

  // Winnow handlers
  const handleSelectWinnowPreset = (presetId: string) => {
    const preset = WINNOW_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setWinnowPresetId(preset.id);
    setWinnowAlice(preset.aliceBits);
    setWinnowErrors(preset.errorIndices);
    setWinnowPreParity(preset.usePreParity);
    resetPlayback();
  };

  const handleToggleWinnowError = (globalBitIndex: number) => {
    setWinnowPresetId('custom');
    setWinnowErrors((prev) =>
      prev.includes(globalBitIndex)
        ? prev.filter((i) => i !== globalBitIndex)
        : [...prev, globalBitIndex].sort((a, b) => a - b)
    );
    resetPlayback();
  };

  // BB84 handlers
  const handleSelectBB84Preset = (presetId: string) => {
    const preset = BB84_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setBb84PresetId(preset.id);
    setBb84AliceBits(preset.aliceBits);
    setBb84AliceBases(preset.aliceBases);
    setBb84BobBases(preset.bobBases);
    setBb84EveMode(preset.eveMode);
    setBb84NoiseIndices(preset.noiseIndices);
    setBb84ReconcileMethod(preset.reconcileMethod);
    setBb84Seed(preset.seed);
    resetPlayback();
  };

  const handleJumpToBB84Phase = (phase: BB84Phase) => {
    const idx = bb84Steps.findIndex((s) => s.phase === phase);
    if (idx >= 0) {
      setIsPlaying(false);
      setCurrentStep(idx);
    }
  };

  // Quantum circuit handlers
  const handleSelectQuantumPreset = (presetId: string) => {
    const preset = QUANTUM_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setQuantumPresetId(preset.id);
    setQuantumNumQubits(preset.numQubits);
    setQuantumOps(preset.ops.map((op, i) => ({ ...op, id: `${preset.id}-${i}-${Date.now()}` })));
    resetPlayback();
  };

  const handleChangeNumQubits = (n: number) => {
    setQuantumPresetId('custom');
    setQuantumNumQubits(n);
    setQuantumOps((prev) =>
      prev.filter(
        (op) => op.target < n && (op.control === undefined || op.control < n)
      )
    );
    resetPlayback();
  };

  const handleAddQuantumOp = (gate: GateType, target: number, control?: number) => {
    setQuantumPresetId('custom');
    const nextIdx = quantumOps.length + 1;
    setQuantumOps((prev) => [
      ...prev,
      { id: `op-${Date.now()}-${prev.length}`, gate, target, control },
    ]);
    setCurrentStep(nextIdx);
    setIsPlaying(false);
  };

  const handleUndoQuantumOp = () => {
    setQuantumPresetId('custom');
    setQuantumOps((prev) => prev.slice(0, -1));
    setCurrentStep((c) => Math.max(0, Math.min(c, quantumOps.length - 1)));
    setIsPlaying(false);
  };

  const handleTogglePlay = () => {
    if (!isPlaying && safeStepIdx >= totalSteps - 1) {
      setCurrentStep(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((p) => !p);
    }
  };

  // Current step pointers
  const cascadeStep = cascadeSteps[safeStepIdx] ?? cascadeSteps[0];
  const winnowStep = winnowSteps[safeStepIdx] ?? winnowSteps[0];
  const bb84Step = bb84Steps[safeStepIdx] ?? bb84Steps[0];
  const quantumStep = quantumSteps[safeStepIdx] ?? quantumSteps[0];

  // Markers
  const cascadeMarkers: ScrubberMarker[] = useMemo(() => {
    const markers: ScrubberMarker[] = [{ stepIndex: 0, label: 'Start' }];
    cascadeSteps.forEach((s, i) => {
      if (s.kind === 'pass_start') {
        markers.push({ stepIndex: i, label: `P${s.passIndex + 1}` });
      } else if (s.kind === 'complete') {
        markers.push({ stepIndex: i, label: 'Done' });
      }
    });
    return markers;
  }, [cascadeSteps]);

  const winnowMarkers: ScrubberMarker[] = useMemo(() => {
    const markers: ScrubberMarker[] = [{ stepIndex: 0, label: 'Start' }];
    winnowSteps.forEach((s, i) => {
      if (s.kind === 'block_focus') {
        markers.push({ stepIndex: i, label: `B${s.activeBlockIndex + 1}` });
      } else if (s.kind === 'complete') {
        markers.push({ stepIndex: i, label: 'Done' });
      }
    });
    return markers;
  }, [winnowSteps]);

  const bb84Markers: ScrubberMarker[] = useMemo(() => {
    const seen = new Set<string>();
    const markers: ScrubberMarker[] = [];
    bb84Steps.forEach((s, i) => {
      if (!seen.has(s.phase)) {
        seen.add(s.phase);
        const meta = BB84_PHASE_LIST.find((p) => p.id === s.phase);
        if (meta) {
          markers.push({ stepIndex: i, label: meta.short });
        } else if (s.phase === 'complete') {
          markers.push({ stepIndex: i, label: 'Done' });
        }
      }
    });
    return markers;
  }, [bb84Steps]);

  // Timelines
  const cascadeTimeline: TimelineEntry[] = useMemo(
    () =>
      cascadeSteps.map((s, i) => {
        let groupLabel = 'Setup';
        if (s.kind === 'complete') groupLabel = 'Result';
        else if (s.isCascadePhase) groupLabel = `Cascade → Pass ${s.passIndex + 1}`;
        else if (s.passIndex >= 0) groupLabel = `Pass ${s.passIndex + 1}`;

        let tone: TimelineEntry['tone'] = 'neutral';
        if (s.kind === 'cascade_trigger') tone = 'cascade';
        else if (s.kind === 'cascade_resolved') tone = 'match';
        else if (s.kind === 'flip_bit') tone = s.isCascadePhase ? 'cascade' : 'match';
        else if (s.kind === 'binary_search') tone = 'active';
        else if (s.kind === 'block_parity') tone = s.blockParityMismatch ? 'error' : 'match';
        else if (s.kind === 'complete') tone = s.keyMatch ? 'match' : 'error';

        return { stepIndex: i, title: s.title, groupLabel, subtitle: s.subtitle, tone };
      }),
    [cascadeSteps]
  );

  const winnowTimeline: TimelineEntry[] = useMemo(
    () =>
      winnowSteps.map((s, i) => {
        let groupLabel = 'Setup';
        if (s.kind === 'complete') groupLabel = 'Result';
        else if (s.activeBlockIndex >= 0) groupLabel = `Block ${s.activeBlockIndex + 1}`;

        let tone: TimelineEntry['tone'] = 'neutral';
        if (s.kind === 'syndrome_row') tone = 'active';
        else if (s.kind === 'syndrome_diff') {
          const blk = s.activeBlockIndex >= 0 ? s.blocks[s.activeBlockIndex] : null;
          tone = blk?.diffSyndromeDecimal === 0 ? 'match' : 'cascade';
        } else if (s.kind === 'flip_bit') {
          const blk = s.activeBlockIndex >= 0 ? s.blocks[s.activeBlockIndex] : null;
          tone = blk?.status === 'miscorrected' ? 'error' : 'match';
        } else if (s.kind === 'discard_parity_bits' || s.kind === 'discard_pre_parity') {
          tone = 'discard';
        } else if (s.kind === 'complete') {
          tone = s.remainingErrorIndices.length === 0 ? 'match' : 'error';
        }

        return { stepIndex: i, title: s.title, groupLabel, subtitle: s.subtitle, tone };
      }),
    [winnowSteps]
  );

  const bb84Timeline: TimelineEntry[] = useMemo(
    () =>
      bb84Steps.map((s, i) => {
        const meta = BB84_PHASE_LIST.find((p) => p.id === s.phase);
        const groupLabel = s.phase === 'complete' ? 'Result' : meta?.label ?? 'Protocol';

        let tone: TimelineEntry['tone'] = 'neutral';
        if (s.phase === 'transmit' && s.showEveActive) tone = 'cascade';
        else if (s.phase === 'transmit') tone = 'active';
        else if (s.phase === 'sift') tone = 'match';
        else if (s.phase === 'estimate') tone = s.aborted ? 'error' : s.qberEstimate !== null ? 'match' : 'active';
        else if (s.phase === 'reconcile') tone = 'active';
        else if (s.phase === 'verify') tone = s.verifyState?.match ? 'match' : 'error';
        else if (s.phase === 'amplify') tone = 'match';
        else if (s.phase === 'complete') tone = s.aborted ? 'error' : 'match';

        return { stepIndex: i, title: s.title, groupLabel, subtitle: s.subtitle, tone };
      }),
    [bb84Steps]
  );

  const quantumMarkers: ScrubberMarker[] = useMemo(() => {
    const markers: ScrubberMarker[] = [{ stepIndex: 0, label: 'Init' }];
    quantumSteps.forEach((s, i) => {
      if (s.appliedOp) {
        markers.push({ stepIndex: i, label: s.appliedOp.gate });
      }
    });
    return markers;
  }, [quantumSteps]);

  const quantumTimeline: TimelineEntry[] = useMemo(
    () =>
      quantumSteps.map((s, i) => {
        const groupLabel = s.appliedOp ? 'Gate Sequence' : 'Setup';
        let tone: TimelineEntry['tone'] = 'neutral';
        if (s.appliedOp) {
          if (['X', 'Y', 'Z'].includes(s.appliedOp.gate)) tone = 'error';
          else if (s.appliedOp.gate === 'H') tone = 'active';
          else if (['CNOT', 'CZ', 'SWAP'].includes(s.appliedOp.gate)) tone = 'match';
          else tone = 'cascade';
        }
        return { stepIndex: i, title: s.title, groupLabel, subtitle: s.subtitle, tone };
      }),
    [quantumSteps]
  );

  // Metrics
  const cascadeMetrics: InspectorMetric[] = [
    {
      label: 'Remaining Errors',
      value: `${cascadeStep.remainingErrorIndices.length} / ${cascadeStep.initialErrorIndices.length}`,
      tone: cascadeStep.remainingErrorIndices.length === 0 ? 'good' : 'bad',
    },
    { label: 'Parity Bits Leaked', value: `${cascadeStep.parityBitsLeaked}`, tone: 'default' },
    { label: 'Bits Flipped', value: `${cascadeStep.correctionsMade}`, tone: 'default' },
    {
      label: 'Cascade Fixes',
      value: `${cascadeStep.cascadeCorrections}`,
      tone: cascadeStep.cascadeCorrections > 0 ? 'warn' : 'default',
    },
  ];

  const winnowMetrics: InspectorMetric[] = [
    {
      label: 'Kept Errors',
      value: `${winnowStep.remainingErrorIndices.length}`,
      tone: winnowStep.remainingErrorIndices.length === 0 ? 'good' : 'bad',
    },
    {
      label: 'Key Bits Kept',
      value: `${winnowStep.keptKeyLength} / ${winnowStep.aliceBits.length}`,
      tone: 'default',
    },
    { label: 'Syndrome Bits Leaked', value: `${winnowStep.leakedBits}`, tone: 'default' },
    {
      label: 'Miscorrections',
      value: `${winnowStep.miscorrections}`,
      tone: winnowStep.miscorrections > 0 ? 'bad' : 'good',
    },
  ];

  const bb84Metrics: InspectorMetric[] = [
    {
      label: 'Sifted Key',
      value: `${bb84Step.siftedIndices.length || '—'}`,
      tone: 'default',
    },
    {
      label: 'Sample QBER',
      value:
        bb84Step.qberEstimate === null ? '—' : `${(bb84Step.qberEstimate * 100).toFixed(1)}%`,
      tone:
        bb84Step.qberEstimate === null
          ? 'default'
          : bb84Step.aborted
            ? 'bad'
            : 'good',
    },
    {
      label: 'Leaked Public Bits',
      value: `${bb84Step.leakedTotal}`,
      tone: 'default',
    },
    {
      label: 'Secret Key Length',
      value: bb84Step.aborted ? 'ABORT' : `${bb84Step.finalKeyAlice.length || '—'}`,
      tone: bb84Step.aborted ? 'bad' : bb84Step.finalKeyAlice.length > 0 ? 'good' : 'default',
    },
  ];

  const quantumMetrics: InspectorMetric[] = [
    { label: 'Qubits', value: `${quantumNumQubits}`, tone: 'default' },
    { label: 'Gates Applied', value: `${Math.max(0, quantumStep.opIndex + 1)} / ${quantumOps.length}`, tone: 'default' },
    {
      label: 'State Purity',
      value: quantumStep.isEntangled ? 'Entangled' : 'Separable',
      tone: quantumStep.isEntangled ? 'warn' : 'good',
    },
    {
      label: 'Active Gate',
      value: quantumStep.appliedOp ? quantumStep.appliedOp.gate : 'Init',
      tone: 'default',
    },
  ];

  const activeCatalogMeta = ALGORITHM_CATALOG.find((a) => a.id === activeAlgorithm)!;

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-slate-900 flex flex-col">
      <TopBar
        activeView={activeView}
        activeAlgorithm={activeAlgorithm}
        onNavigate={handleNavigate}
        onPrimaryAction={handleRandomize}
      />

      <main className="flex-1">
        {activeView === 'library' && (
          <LibraryView
            onSelectAlgorithm={(id) => {
              setActiveAlgorithm(id);
              setActiveView('stage');
              resetPlayback();
            }}
          />
        )}

        {activeView === 'guide' && (
          <GuideView
            onOpenAlgorithm={(id) => {
              setActiveAlgorithm(id);
              setActiveView('stage');
              resetPlayback();
            }}
          />
        )}

        {activeView === 'stage' && (
          <div className="max-w-[1440px] mx-auto px-6 py-6 space-y-5">
            {/* Workspace Header with segmented algorithm switcher */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-200/80">
              <div className="space-y-1.5">
                <div className="text-xs text-slate-500">
                  <span>
                    {activeCatalogMeta.index}. {activeCatalogMeta.category}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span>{activeCatalogMeta.complexityNote}</span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  {activeCatalogMeta.title}
                </h1>
              </div>

              <div
                className="inline-flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg self-start lg:self-auto"
                role="tablist"
                aria-label="Algorithm animations"
              >
                {ALGORITHM_CATALOG.map((algo) => {
                  const isActive = activeAlgorithm === algo.id;
                  return (
                    <button
                      key={algo.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        if (algo.id !== activeAlgorithm) {
                          setActiveAlgorithm(algo.id);
                          resetPlayback();
                        }
                      }}
                      className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {algo.index}. {algo.shortTitle}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Two-Zone Sandbox Layout */}
            <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
              <div className="space-y-4 min-w-0">
                {activeAlgorithm === 'cascade' && (
                  <CascadeStage
                    step={cascadeStep}
                    presets={CASCADE_PRESETS}
                    activePresetId={cascadePresetId}
                    revealErrors={revealErrors}
                    onToggleRevealErrors={() => setRevealErrors((r) => !r)}
                    onSelectPreset={handleSelectCascadePreset}
                    onToggleBitError={handleToggleCascadeError}
                    onClearErrors={() => {
                      setCascadePresetId('custom');
                      setCascadeErrors([]);
                      resetPlayback();
                    }}
                  />
                )}

                {activeAlgorithm === 'winnow' && (
                  <WinnowStage
                    step={winnowStep}
                    presets={WINNOW_PRESETS}
                    activePresetId={winnowPresetId}
                    usePreParity={winnowPreParity}
                    revealErrors={revealErrors}
                    onToggleRevealErrors={() => setRevealErrors((r) => !r)}
                    onTogglePreParity={() => {
                      setWinnowPreParity((p) => !p);
                      resetPlayback();
                    }}
                    onSelectPreset={handleSelectWinnowPreset}
                    onToggleBitError={handleToggleWinnowError}
                    onClearErrors={() => {
                      setWinnowPresetId('custom');
                      setWinnowErrors([]);
                      resetPlayback();
                    }}
                  />
                )}

                {activeAlgorithm === 'bb84' && (
                  <BB84Stage
                    step={bb84Step}
                    presets={BB84_PRESETS}
                    activePresetId={bb84PresetId}
                    eveMode={bb84EveMode}
                    reconcileMethod={bb84ReconcileMethod}
                    revealSecrets={revealErrors}
                    onSelectPreset={handleSelectBB84Preset}
                    onChangeEveMode={(mode) => {
                      setBb84PresetId('custom');
                      setBb84EveMode(mode);
                      resetPlayback();
                    }}
                    onChangeReconcileMethod={(method) => {
                      setBb84ReconcileMethod(method);
                      resetPlayback();
                    }}
                    onToggleRevealSecrets={() => setRevealErrors((r) => !r)}
                    onJumpToPhase={handleJumpToBB84Phase}
                    onOpenStandaloneAlgorithm={(id) => {
                      setActiveAlgorithm(id);
                      resetPlayback();
                    }}
                  />
                )}

                {activeAlgorithm === 'quantum' && (
                  <QuantumCircuitStage
                    step={quantumStep}
                    numQubits={quantumNumQubits}
                    ops={quantumOps}
                    presets={QUANTUM_PRESETS}
                    activePresetId={quantumPresetId}
                    onSelectPreset={handleSelectQuantumPreset}
                    onChangeNumQubits={handleChangeNumQubits}
                    onAddOp={handleAddQuantumOp}
                    onUndoOp={handleUndoQuantumOp}
                    onClearOps={() => {
                      setQuantumPresetId('custom');
                      setQuantumOps([]);
                      resetPlayback();
                    }}
                    onJumpToStep={(idx) => {
                      setIsPlaying(false);
                      setCurrentStep(idx);
                    }}
                  />
                )}

                <PlaybackBar
                  currentStep={safeStepIdx}
                  totalSteps={totalSteps}
                  isPlaying={isPlaying}
                  speed={speed}
                  markers={
                    activeAlgorithm === 'cascade'
                      ? cascadeMarkers
                      : activeAlgorithm === 'winnow'
                        ? winnowMarkers
                        : activeAlgorithm === 'bb84'
                          ? bb84Markers
                          : quantumMarkers
                  }
                  onTogglePlay={handleTogglePlay}
                  onStepBack={() => {
                    setIsPlaying(false);
                    setCurrentStep((prev) => Math.max(0, prev - 1));
                  }}
                  onStepForward={() => {
                    setIsPlaying(false);
                    setCurrentStep((prev) => Math.min(totalSteps - 1, prev + 1));
                  }}
                  onReset={resetPlayback}
                  onJumpTo={(idx) => {
                    setIsPlaying(false);
                    setCurrentStep(idx);
                  }}
                  onChangeSpeed={setSpeed}
                />
              </div>

              {activeAlgorithm === 'cascade' && (
                <StepInspector
                  stepNumber={cascadeStep.stepNumber}
                  totalSteps={cascadeSteps.length}
                  kicker={
                    cascadeStep.isCascadePhase
                      ? 'Cascade Back-Propagation'
                      : cascadeStep.passIndex >= 0
                        ? `Pass ${cascadeStep.passIndex + 1}`
                        : 'Setup'
                  }
                  title={cascadeStep.title}
                  subtitle={cascadeStep.subtitle}
                  explanation={cascadeStep.explanation}
                  formula={cascadeStep.formula}
                  formulaResult={cascadeStep.formulaResult}
                  metrics={cascadeMetrics}
                  timeline={cascadeTimeline}
                  currentStepIndex={safeStepIdx}
                  onJumpToStep={(idx) => {
                    setIsPlaying(false);
                    setCurrentStep(idx);
                  }}
                />
              )}

              {activeAlgorithm === 'winnow' && (
                <StepInspector
                  stepNumber={winnowStep.stepNumber}
                  totalSteps={winnowSteps.length}
                  kicker={
                    winnowStep.activeBlockIndex >= 0
                      ? `Block ${winnowStep.activeBlockIndex + 1} · Hamming(7,4)`
                      : 'Winnow Protocol'
                  }
                  title={winnowStep.title}
                  subtitle={winnowStep.subtitle}
                  explanation={winnowStep.explanation}
                  formula={winnowStep.formula}
                  formulaResult={winnowStep.formulaResult}
                  metrics={winnowMetrics}
                  timeline={winnowTimeline}
                  currentStepIndex={safeStepIdx}
                  onJumpToStep={(idx) => {
                    setIsPlaying(false);
                    setCurrentStep(idx);
                  }}
                />
              )}

              {activeAlgorithm === 'bb84' && (
                <StepInspector
                  stepNumber={bb84Step.stepNumber}
                  totalSteps={bb84Steps.length}
                  kicker={
                    bb84Step.phase === 'complete'
                      ? bb84Step.aborted
                        ? 'Protocol Aborted'
                        : 'Complete'
                      : BB84_PHASE_LIST.find((p) => p.id === bb84Step.phase)?.label ?? 'BB84'
                  }
                  title={bb84Step.title}
                  subtitle={bb84Step.subtitle}
                  explanation={bb84Step.explanation}
                  formula={bb84Step.formula}
                  formulaResult={bb84Step.formulaResult}
                  metrics={bb84Metrics}
                  timeline={bb84Timeline}
                  currentStepIndex={safeStepIdx}
                  onJumpToStep={(idx) => {
                    setIsPlaying(false);
                    setCurrentStep(idx);
                  }}
                />
              )}

              {activeAlgorithm === 'quantum' && (
                <StepInspector
                  stepNumber={quantumStep.stepNumber}
                  totalSteps={quantumSteps.length}
                  kicker={quantumStep.appliedOp ? `Gate ${quantumStep.appliedOp.gate}` : 'Initial State'}
                  title={quantumStep.title}
                  subtitle={quantumStep.subtitle}
                  explanation={quantumStep.explanation}
                  formula={quantumStep.formula}
                  formulaResult={quantumStep.formulaResult}
                  metrics={quantumMetrics}
                  timeline={quantumTimeline}
                  currentStepIndex={safeStepIdx}
                  onJumpToStep={(idx) => {
                    setIsPlaying(false);
                    setCurrentStep(idx);
                  }}
                />
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
