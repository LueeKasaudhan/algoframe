import { AlgorithmCatalogItem } from '../types/algorithms';

export const ALGORITHM_CATALOG: AlgorithmCatalogItem[] = [
  {
    id: 'cascade',
    index: '01',
    title: 'Cascade Error Correction',
    shortTitle: 'Cascade',
    category: 'QKD Reconciliation',
    protocolYear: '1994',
    summary:
      'Interactive multi-pass protocol combining random permutations, block parity checks, binary search bisection, and cascading back-propagation to uncover hidden even-parity errors.',
    keyConcepts: [
      'Multi-pass permutations',
      'Block parity comparison',
      'Binary search bisection',
      'Back-propagation cascade',
    ],
    complexityNote: 'Doubling block sizes across passes (k₁, k₂, k₃)',
    stepCountLabel: 'Pass-by-pass reconciliation',
  },
  {
    id: 'winnow',
    index: '02',
    title: 'Winnow Error Correction',
    shortTitle: 'Winnow',
    category: 'QKD Reconciliation',
    protocolYear: '2003',
    summary:
      'Non-interactive error reconciliation using Hamming(7,4) parity-check matrices and syndrome XOR differences, followed by privacy-preserving bit discarding.',
    keyConcepts: [
      'Hamming(7,4) matrix H',
      'Syndrome XOR difference',
      'Single-bit correction',
      'Parity bit discarding',
    ],
    complexityNote: 'Fixed 3-bit syndrome exchange per 7-bit block',
    stepCountLabel: 'Step-by-step syndrome decoding',
  },
  {
    id: 'bb84',
    index: '03',
    title: 'BB84 Quantum Key Distribution',
    shortTitle: 'BB84',
    category: 'Full QKD Protocol',
    protocolYear: '1984',
    summary:
      'Complete end-to-end quantum key distribution walkthrough: photon polarization, Eve intercept-resend attacks, basis sifting, QBER parameter estimation, error correction (Cascade or Winnow), verification, and Toeplitz privacy amplification.',
    keyConcepts: [
      'Photon polarization & bases',
      'Eve intercept-resend',
      'Basis sifting & QBER',
      'Reconciliation & Toeplitz hashing',
    ],
    complexityNote: '7 phases from raw qubits to secret key',
    stepCountLabel: 'End-to-end protocol',
  },
  {
    id: 'quantum',
    index: '04',
    title: 'Quantum Circuits & Gates',
    shortTitle: 'Circuits',
    category: 'Quantum Computing',
    protocolYear: 'Interactive',
    summary:
      'Step-by-step quantum circuit simulator covering Pauli-X, Y, Z, Hadamard, S, T, Rx, Ry, CNOT, CZ, and SWAP gates with live Bloch spheres, exact complex statevector amplitudes, quantum phase wheels, and unitary matrices.',
    keyConcepts: [
      'Pauli X, Y, Z & Hadamard',
      'Phase & rotation gates (S, T, Rx, Ry)',
      'Entanglement (CNOT, CZ, SWAP)',
      'Live Bloch sphere & statevector',
    ],
    complexityNote: '1–3 qubits · exact complex linear algebra',
    stepCountLabel: 'Gate-by-gate simulation',
  },
];
