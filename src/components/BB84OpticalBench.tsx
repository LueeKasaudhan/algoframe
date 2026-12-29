import { BB84Qubit, polarizationSymbol } from '../algorithms/bb84';

interface BB84OpticalBenchProps {
  qubit: BB84Qubit;
  stage: 'alice' | 'to_eve' | 'at_eve' | 'to_bob' | 'at_bob' | 'batch';
  evePresent: boolean;
  revealSecrets: boolean;
}

function PhotonArrow({
  x,
  y,
  angle,
  color,
  size = 18,
}: {
  x: number;
  y: number;
  angle: number;
  color: string;
  size?: number;
}) {
  return (
    <g transform={`translate(${x}, ${y}) rotate(${angle})`}>
      <line
        x1={0}
        y1={size}
        x2={0}
        y2={-size}
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <polygon points={`0,${-size - 6} -5,${-size + 3} 5,${-size + 3}`} fill={color} />
      <polygon points={`0,${size + 6} -4,${size - 2} 4,${size - 2}`} fill={color} opacity="0.4" />
    </g>
  );
}

export function BB84OpticalBench({
  qubit,
  stage,
  evePresent,
  revealSecrets,
}: BB84OpticalBenchProps) {
  const showEveNode = evePresent || qubit.eveIntercepted;
  const photonX =
    stage === 'alice'
      ? 148
      : stage === 'at_eve'
        ? 390
        : stage === 'to_bob'
          ? 520
          : stage === 'at_bob'
            ? 646
            : 390;

  const activePhotonAngle =
    stage === 'at_bob'
      ? qubit.bobAngle
      : (stage === 'at_eve' || stage === 'to_bob') && qubit.eveIntercepted && qubit.eveAngle !== null
        ? qubit.eveAngle
        : qubit.channelNoiseFlip && stage !== 'alice'
          ? (qubit.aliceAngle + 90) % 180
          : qubit.aliceAngle;

  const photonColor =
    stage === 'at_bob' && qubit.basisMatch && qubit.isError
      ? '#BE123C'
      : qubit.eveDisturbed && (stage === 'at_eve' || stage === 'to_bob')
        ? '#B45309'
        : '#0369A1';

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 overflow-x-auto subtle-scroll">
        <svg
          viewBox="0 0 780 190"
          className="w-full min-w-[600px] h-auto block"
          role="img"
          aria-label={`Optical fiber transmission diagram for photon q${qubit.index}`}
        >
          {/* Fiber track */}
          <line
            x1="120"
            y1="96"
            x2="660"
            y2="96"
            stroke="#CBD5E1"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <line
            x1="120"
            y1="96"
            x2="660"
            y2="96"
            stroke="#E2E8F0"
            strokeWidth="2"
            strokeDasharray="6 6"
          />

          {/* Channel label */}
          <text
            x="262"
            y="148"
            textAnchor="middle"
            className="text-[10px] font-mono"
            fill="#64748B"
          >
            QUANTUM FIBER
          </text>
          <text
            x="522"
            y="148"
            textAnchor="middle"
            className="text-[10px] font-mono"
            fill="#64748B"
          >
            {qubit.channelNoiseFlip ? 'NOISE FLIP DETECTED' : 'POLARIZED PHOTON'}
          </text>

          {/* Alice station */}
          <g transform="translate(24, 34)">
            <rect
              x="0"
              y="0"
              width="124"
              height="124"
              rx="12"
              fill="#FFFFFF"
              stroke="#0F172A"
              strokeWidth="1.5"
            />
            <text x="62" y="22" textAnchor="middle" className="text-[12px] font-semibold" fill="#0F172A">
              Alice (Sender)
            </text>
            <circle cx="62" cy="64" r="28" fill="#F0F9FF" stroke="#0284C7" strokeWidth="1.5" />
            <PhotonArrow x={62} y={64} angle={qubit.aliceAngle} color="#0369A1" size={14} />
            <text x="62" y="109" textAnchor="middle" className="text-[11px] font-mono" fill="#334155">
              {revealSecrets
                ? `bit ${qubit.aliceBit} · ${qubit.aliceBasis} (${qubit.aliceAngle}°)`
                : `basis ${qubit.aliceBasis}`}
            </text>
          </g>

          {/* Eve intercept-resend station (if active) */}
          {showEveNode ? (
            <g transform="translate(328, 30)">
              <rect
                x="0"
                y="0"
                width="124"
                height="132"
                rx="12"
                fill={qubit.eveDisturbed ? '#FFFBEB' : '#FFFFFF'}
                stroke={qubit.eveIntercepted ? (qubit.eveDisturbed ? '#D97706' : '#64748B') : '#CBD5E1'}
                strokeWidth="1.5"
                strokeDasharray={qubit.eveIntercepted ? undefined : '5 4'}
              />
              <text
                x="62"
                y="21"
                textAnchor="middle"
                className="text-[12px] font-semibold"
                fill={qubit.eveDisturbed ? '#92400E' : '#334155'}
              >
                Eve (Spy)
              </text>
              <circle
                cx="62"
                cy="66"
                r="26"
                fill={qubit.eveIntercepted ? '#FEF3C7' : '#F8FAFC'}
                stroke={qubit.eveIntercepted ? '#D97706' : '#CBD5E1'}
                strokeWidth="1.4"
              />
              {qubit.eveIntercepted && qubit.eveAngle !== null ? (
                <PhotonArrow
                  x={62}
                  y={66}
                  angle={qubit.eveAngle}
                  color={qubit.eveDisturbed ? '#B45309' : '#475569'}
                  size={13}
                />
              ) : (
                <text x="62" y="70" textAnchor="middle" className="text-[10px] font-mono" fill="#94A3B8">
                  SKIP
                </text>
              )}
              <text
                x="62"
                y="109"
                textAnchor="middle"
                className="text-[10px] font-mono"
                fill={qubit.eveDisturbed ? '#92400E' : '#475569'}
              >
                {qubit.eveIntercepted
                  ? `basis ${qubit.eveBasis} · read ${revealSecrets ? qubit.eveBit : '?'}`
                  : 'not tapped'}
              </text>
              {qubit.eveDisturbed && (
                <text
                  x="62"
                  y="123"
                  textAnchor="middle"
                  className="text-[9px] font-mono font-semibold"
                  fill="#B45309"
                >
                  STATE DISTURBED
                </text>
              )}
            </g>
          ) : (
            <g transform="translate(328, 66)">
              <rect
                x="0"
                y="0"
                width="124"
                height="60"
                rx="10"
                fill="#FFFFFF"
                stroke="#E2E8F0"
                strokeWidth="1.2"
              />
              <text x="62" y="27" textAnchor="middle" className="text-[11px] font-medium" fill="#475569">
                No Eavesdropper
              </text>
              <text x="62" y="44" textAnchor="middle" className="text-[10px] font-mono" fill="#94A3B8">
                {qubit.channelNoiseFlip ? 'fiber noise flip' : 'clean channel'}
              </text>
            </g>
          )}

          {/* Bob station */}
          <g transform="translate(632, 34)">
            <rect
              x="0"
              y="0"
              width="124"
              height="124"
              rx="12"
              fill={stage === 'at_bob' && qubit.basisMatch && qubit.isError ? '#FFF1F2' : '#FFFFFF'}
              stroke={
                stage === 'at_bob' && qubit.basisMatch
                  ? qubit.isError
                    ? '#BE123C'
                    : '#059669'
                  : '#0F172A'
              }
              strokeWidth="1.5"
            />
            <text x="62" y="22" textAnchor="middle" className="text-[12px] font-semibold" fill="#0F172A">
              Bob (Receiver)
            </text>
            <circle
              cx="62"
              cy="64"
              r="28"
              fill={
                stage === 'at_bob' && qubit.basisMatch
                  ? qubit.isError
                    ? '#FFE4E6'
                    : '#ECFDF5'
                  : '#F8FAFC'
              }
              stroke={
                stage === 'at_bob' && qubit.basisMatch
                  ? qubit.isError
                    ? '#BE123C'
                    : '#059669'
                  : '#64748B'
              }
              strokeWidth="1.5"
            />
            <PhotonArrow
              x={62}
              y={64}
              angle={qubit.bobAngle}
              color={
                stage === 'at_bob' && qubit.basisMatch
                  ? qubit.isError
                    ? '#BE123C'
                    : '#047857'
                  : '#334155'
              }
              size={14}
            />
            <text x="62" y="109" textAnchor="middle" className="text-[11px] font-mono" fill="#334155">
              {revealSecrets
                ? `bit ${qubit.bobBit} · ${qubit.bobBasis} (${qubit.bobAngle}°)`
                : `basis ${qubit.bobBasis}`}
            </text>
          </g>

          {/* Moving photon indicator packet */}
          {stage !== 'batch' && (
            <g
              style={{
                transform: `translate(${photonX}px, 96px)`,
                transition: 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              <circle r="19" fill="#FFFFFF" stroke={photonColor} strokeWidth="2.5" />
              <PhotonArrow x={0} y={0} angle={activePhotonAngle} color={photonColor} size={10} />
              <text
                y="-26"
                textAnchor="middle"
                className="text-[10px] font-mono font-semibold"
                fill={photonColor}
              >
                q{qubit.index}
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Polarization Encoding Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 px-1">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono">
          <span>
            Basis <strong className="text-slate-900">+</strong>: 0 ={' '}
            {polarizationSymbol(0, '+')} (0°), 1 = {polarizationSymbol(1, '+')} (90°)
          </span>
          <span aria-hidden="true" className="text-slate-300">|</span>
          <span>
            Basis <strong className="text-slate-900">×</strong>: 0 ={' '}
            {polarizationSymbol(0, '×')} (45°), 1 = {polarizationSymbol(1, '×')} (135°)
          </span>
        </div>
        <span className="font-mono text-[11px] text-slate-500">
          Inspecting q{qubit.index}
        </span>
      </div>
    </div>
  );
}
