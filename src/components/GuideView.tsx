import { ArrowRight } from 'lucide-react';
import { AlgorithmId } from '../types/algorithms';

interface GuideViewProps {
  onOpenAlgorithm: (id: AlgorithmId) => void;
}

const ROWS = [
  {
    property: 'Core Mechanism',
    cascade: 'Multi-pass parity checks + binary search bisection + backtracking',
    winnow: 'Hamming(7,4) parity-check matrix + syndrome XOR difference',
  },
  {
    property: 'Interactivity (Rounds)',
    cascade: 'High — requires back-and-forth parity exchanges during every bisection',
    winnow: 'Low — fixed syndrome exchange per block (non-interactive per pass)',
  },
  {
    property: 'Handling Even Errors',
    cascade: 'Parity masks even counts in Pass 1; shuffling + cascade catches them later',
    winnow: 'Without pre-parity check, 2 errors miscorrect a 3rd bit; pre-parity skips even blocks',
  },
  {
    property: 'Privacy Maintenance',
    cascade: 'Tracks total parity bits leaked for downstream privacy amplification',
    winnow: 'Explicitly discards 3 parity bits {1, 2, 4} (or 1 bit for pre-parity) per block',
  },
  {
    property: 'Best QBER Regime',
    cascade: 'Strong efficiency across low-to-moderate error rates (1% – 10%)',
    winnow: 'Best when low communication latency matters and QBER is very low',
  },
];

export function GuideView({ onOpenAlgorithm }: GuideViewProps) {
  return (
    <div className="max-w-[1120px] mx-auto px-6 py-12 space-y-10">
      <div className="max-w-2xl space-y-3">
        <h1 className="font-display text-4xl font-bold tracking-tight text-slate-900 text-balance">
          Cascade vs. Winnow
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">
          Both protocols solve quantum key distribution (QKD) information reconciliation — bringing
          Bob’s noisy sifted key into exact agreement with Alice’s — while minimizing the
          information leaked over the authenticated public channel.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80">
                <th className="py-4 px-6 text-xs font-semibold text-slate-500 w-[220px]">
                  Dimension
                </th>
                <th className="py-4 px-6 font-display text-base font-semibold text-slate-900">
                  01. Cascade (1994)
                </th>
                <th className="py-4 px-6 font-display text-base font-semibold text-slate-900">
                  02. Winnow (2003)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {ROWS.map((row) => (
                <tr key={row.property} className="hover:bg-slate-50/50">
                  <td className="py-4 px-6 font-medium text-slate-900 align-top">
                    {row.property}
                  </td>
                  <td className="py-4 px-6 text-slate-600 leading-relaxed align-top">
                    {row.cascade}
                  </td>
                  <td className="py-4 px-6 text-slate-600 leading-relaxed align-top">
                    {row.winnow}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              Try Cascade Back-Propagation
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              Watch two errors mask each other inside Pass 1, then trigger a curved back-propagation
              check as soon as Pass 2 splits them apart.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onOpenAlgorithm('cascade')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700 hover:text-sky-900 cursor-pointer"
            >
              <span>Launch Cascade</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              Inspect Winnow Syndrome Math
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              Step through row-by-row Hamming(7,4) matrix multiplication and compare direct syndrome
              decoding against the Buttler pre-parity check.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onOpenAlgorithm('winnow')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700 hover:text-sky-900 cursor-pointer"
            >
              <span>Launch Winnow</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              Run Full BB84 Pipeline
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              See how photon polarization, sifting, QBER estimation, Cascade/Winnow, and Toeplitz
              privacy amplification combine into one secure key.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onOpenAlgorithm('bb84')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700 hover:text-sky-900 cursor-pointer"
            >
              <span>Launch BB84</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
