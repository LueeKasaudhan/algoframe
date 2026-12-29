import { BlochVector } from '../algorithms/quantum';

interface BlochSphereProps {
  vector: BlochVector;
  label: string;
  size?: number;
}

// Simple isometric-like 3D projection to 2D SVG coordinates
// x comes forward-left, y goes right, z goes straight up
function project(x: number, y: number, z: number, r: number, cx: number, cy: number) {
  const px = cx + (y * 0.92 - x * 0.42) * r;
  const py = cy + (-z * 0.96 + x * 0.28) * r;
  return { px, py };
}

export function BlochSphere({ vector, label, size = 188 }: BlochSphereProps) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.34;

  const pZPos = project(0, 0, 1, r, cx, cy);
  const pZNeg = project(0, 0, -1, r, cx, cy);
  const pXPos = project(1, 0, 0, r, cx, cy);
  const pXNeg = project(-1, 0, 0, r, cx, cy);
  const pYPos = project(0, 1, 0, r, cx, cy);
  const pYNeg = project(0, -1, 0, r, cx, cy);

  const tip = project(vector.x, vector.y, vector.z, r, cx, cy);
  const eqProj = project(vector.x, vector.y, 0, r, cx, cy);

  const isEntangled = vector.purity < 0.98;

  // Build projected equator ellipse path
  const eqPts = Array.from({ length: 48 }, (_, i) => {
    const theta = (i / 48) * Math.PI * 2;
    const p = project(Math.cos(theta), Math.sin(theta), 0, r, cx, cy);
    return `${i === 0 ? 'M' : 'L'}${p.px.toFixed(1)},${p.py.toFixed(1)}`;
  }).join(' ') + ' Z';

  // Meridian XZ
  const merPts = Array.from({ length: 48 }, (_, i) => {
    const theta = (i / 48) * Math.PI * 2;
    const p = project(Math.cos(theta), 0, Math.sin(theta), r, cx, cy);
    return `${i === 0 ? 'M' : 'L'}${p.px.toFixed(1)},${p.py.toFixed(1)}`;
  }).join(' ') + ' Z';

  return (
    <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-3 flex flex-col items-center">
      <div className="w-full flex items-center justify-between text-[11px] font-mono mb-1 px-1">
        <span className="font-semibold text-slate-800">{label}</span>
        <span className={isEntangled ? 'text-amber-700 font-semibold' : 'text-emerald-700'}>
          {isEntangled ? `|r|=${vector.purity.toFixed(2)} Entangled` : 'Pure'}
        </span>
      </div>

      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible"
        role="img"
        aria-label={`Bloch sphere for ${label}: x=${vector.x.toFixed(2)}, y=${vector.y.toFixed(2)}, z=${vector.z.toFixed(2)}`}
      >
        {/* Outer sphere silhouette */}
        <circle cx={cx} cy={cy} r={r} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />

        {/* Equator & XZ meridian */}
        <path d={eqPts} fill="none" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="3 3" />
        <path d={merPts} fill="none" stroke="#E2E8F0" strokeWidth="1" />

        {/* Axes */}
        <line x1={pZNeg.px} y1={pZNeg.py} x2={pZPos.px} y2={pZPos.py} stroke="#94A3B8" strokeWidth="1" />
        <line x1={pXNeg.px} y1={pXNeg.py} x2={pXPos.px} y2={pXPos.py} stroke="#94A3B8" strokeWidth="1" />
        <line x1={pYNeg.px} y1={pYNeg.py} x2={pYPos.px} y2={pYPos.py} stroke="#94A3B8" strokeWidth="1" />

        {/* Axis labels */}
        <text x={pZPos.px} y={pZPos.py - 8} textAnchor="middle" className="text-[10px] font-mono font-semibold" fill="#0F172A">
          |0⟩
        </text>
        <text x={pZNeg.px} y={pZNeg.py + 14} textAnchor="middle" className="text-[10px] font-mono font-semibold" fill="#0F172A">
          |1⟩
        </text>
        <text x={pXPos.px - 10} y={pXPos.py + 12} textAnchor="end" className="text-[9px] font-mono" fill="#64748B">
          |+⟩
        </text>
        <text x={pXNeg.px + 8} y={pXNeg.py - 4} textAnchor="start" className="text-[9px] font-mono" fill="#64748B">
          |−⟩
        </text>
        <text x={pYPos.px + 8} y={pYPos.py + 3} textAnchor="start" className="text-[9px] font-mono" fill="#64748B">
          |+i⟩
        </text>
        <text x={pYNeg.px - 8} y={pYNeg.py + 3} textAnchor="end" className="text-[9px] font-mono" fill="#64748B">
          |−i⟩
        </text>

        {/* Drop-line projection onto equator */}
        {vector.purity > 0.05 && (
          <>
            <line
              x1={tip.px}
              y1={tip.py}
              x2={eqProj.px}
              y2={eqProj.py}
              stroke="#0369A1"
              strokeWidth="1"
              strokeDasharray="2 2"
              opacity="0.55"
            />
            <line
              x1={cx}
              y1={cy}
              x2={eqProj.px}
              y2={eqProj.py}
              stroke="#0369A1"
              strokeWidth="1"
              strokeDasharray="2 2"
              opacity="0.45"
            />
          </>
        )}

        {/* State vector arrow */}
        <line
          x1={cx}
          y1={cy}
          x2={tip.px}
          y2={tip.py}
          stroke={isEntangled ? '#B45309' : '#0369A1'}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <circle
          cx={tip.px}
          cy={tip.py}
          r={isEntangled ? 4.5 : 5}
          fill={isEntangled ? '#B45309' : '#0369A1'}
          stroke="#FFFFFF"
          strokeWidth="1.5"
        />
        <circle cx={cx} cy={cy} r="2.2" fill="#334155" />
      </svg>

      <div className="text-[10px] font-mono tabular-nums text-slate-500 mt-0.5">
        ({vector.x.toFixed(2)}, {vector.y.toFixed(2)}, {vector.z.toFixed(2)})
      </div>
    </div>
  );
}
