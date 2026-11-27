import type { AnalysisRecord, AnalysisResultDetails, EEGChannelData } from '../types';

export const INITIAL_RECORDS: AnalysisRecord[] = [
  {
    id: 'REC-2026-0981',
    subjectId: 'SUB-OASIS-401',
    date: '2026-11-20 14:32',
    duration: '10 min',
    samplingRate: 256,
    channelsCount: 16,
    status: 'Completed',
    result: 'Model Class A',
    confidence: 0.942,
    modelName: 'EEG-RF-SpectralEnsemble-v2.1',
    notes: 'Age-appropriate baseline rhythm observed.',
  },
  {
    id: 'REC-2026-0980',
    subjectId: 'SUB-OASIS-389',
    date: '2026-11-20 11:15',
    duration: '15 min',
    samplingRate: 256,
    channelsCount: 16,
    status: 'Completed',
    result: 'Model Class B',
    confidence: 0.887,
    modelName: 'EEG-RF-SpectralEnsemble-v2.1',
    notes: 'Elevated temporal theta power detected.',
  },
  {
    id: 'REC-2026-0979',
    subjectId: 'SUB-OASIS-372',
    date: '2026-11-19 16:45',
    duration: '10 min',
    samplingRate: 512,
    channelsCount: 32,
    status: 'Completed',
    result: 'Model Class A',
    confidence: 0.961,
    modelName: 'EEG-RF-SpectralEnsemble-v2.1',
    notes: 'High alpha rhythm consistency in occipital leads.',
  },
  {
    id: 'REC-2026-0978',
    subjectId: 'SUB-OASIS-365',
    date: '2026-11-19 09:20',
    duration: '20 min',
    samplingRate: 256,
    channelsCount: 16,
    status: 'Completed',
    result: 'Model Class B',
    confidence: 0.915,
    modelName: 'EEG-RF-SpectralEnsemble-v2.1',
    notes: 'Diffuse spectral slowing with alpha attenuation.',
  },
  {
    id: 'REC-2026-0977',
    subjectId: 'SUB-OASIS-354',
    date: '2026-11-18 15:10',
    duration: '12 min',
    samplingRate: 256,
    channelsCount: 16,
    status: 'Completed',
    result: 'Requires Review',
    confidence: 0.542,
    modelName: 'EEG-RF-SpectralEnsemble-v2.1',
    notes: 'Mild ocular blink artifacts present in frontal channels.',
  },
  {
    id: 'REC-2026-0976',
    subjectId: 'SUB-OASIS-348',
    date: '2026-11-18 10:04',
    duration: '15 min',
    samplingRate: 512,
    channelsCount: 32,
    status: 'Completed',
    result: 'Model Class A',
    confidence: 0.928,
    modelName: 'EEG-RF-SpectralEnsemble-v2.1',
    notes: 'Normal posterior dominant rhythm (10.2 Hz).',
  },
  {
    id: 'REC-2026-0975',
    subjectId: 'SUB-OASIS-331',
    date: '2026-11-17 14:18',
    duration: '10 min',
    samplingRate: 256,
    channelsCount: 16,
    status: 'Completed',
    result: 'Model Class B',
    confidence: 0.879,
    modelName: 'EEG-RF-SpectralEnsemble-v2.1',
    notes: 'Parieto-temporal power displacement into theta band.',
  },
  {
    id: 'REC-2026-0974',
    subjectId: 'SUB-OASIS-319',
    date: '2026-11-16 11:40',
    duration: '10 min',
    samplingRate: 256,
    channelsCount: 16,
    status: 'Failed',
    result: 'Requires Review',
    confidence: 0.0,
    modelName: 'EEG-RF-SpectralEnsemble-v2.1',
    notes: 'Electrode impedance exceeded 25 kOhm threshold.',
  },
];

// Generates smooth, realistic EEG waveform points
export function generateChannelSignal(
  channel: string,
  numPoints: number = 240,
  isClassB: boolean = false
): { raw: number[]; filtered: number[] } {
  const raw: number[] = [];
  const filtered: number[] = [];

  // Seed variation per channel
  const chOffset = channel.charCodeAt(0) * 0.15 + (channel.charCodeAt(1) || 0) * 0.08;

  for (let i = 0; i < numPoints; i++) {
    const t = i / 30; // normalized time

    // Physiological rhythms
    const alphaHz = isClassB ? 8.2 : 10.4;
    const thetaHz = isClassB ? 5.8 : 6.0;
    const betaHz = 19.5;

    const alphaAmp = isClassB ? 12.0 : 28.0;
    const thetaAmp = isClassB ? 26.0 : 9.0;
    const betaAmp = 7.0;

    // Filtered physiological component
    const clean =
      alphaAmp * Math.sin(2 * Math.PI * alphaHz * t + chOffset) +
      thetaAmp * Math.sin(2 * Math.PI * thetaHz * t + chOffset * 1.5) +
      betaAmp * Math.cos(2 * Math.PI * betaHz * t + chOffset * 0.7);

    // Noise components (50Hz line noise + slow drift + random micro-fluctuations)
    const lineNoise = 8.0 * Math.sin(2 * Math.PI * 50 * t);
    const baselineDrift = 15.0 * Math.sin(2 * Math.PI * 0.25 * t + chOffset);
    const highFreqJitter = (Math.random() - 0.5) * 6.0;

    filtered.push(Number(clean.toFixed(2)));
    raw.push(Number((clean + lineNoise + baselineDrift + highFreqJitter).toFixed(2)));
  }

  return { raw, filtered };
}

export const EEG_CHANNELS: string[] = [
  'Fp1',
  'Fp2',
  'F3',
  'F4',
  'C3',
  'C4',
  'P3',
  'P4',
  'O1',
  'O2',
  'F7',
  'F8',
  'T3',
  'T4',
  'T5',
  'T6',
];

export function getFullEEGDataset(isClassB: boolean = false): EEGChannelData[] {
  return EEG_CHANNELS.map((ch) => {
    const sig = generateChannelSignal(ch, 260, isClassB);
    return {
      name: ch,
      label: `Channel ${ch}`,
      location: ch.startsWith('F')
        ? 'Frontal Cortex'
        : ch.startsWith('C')
        ? 'Central Region'
        : ch.startsWith('P')
        ? 'Parietal Cortex'
        : ch.startsWith('O')
        ? 'Occipital Cortex'
        : 'Temporal Lobe',
      rawSignal: sig.raw,
      filteredSignal: sig.filtered,
    };
  });
}

export const SAMPLE_RESULT_CLASS_A: AnalysisResultDetails = {
  recordId: 'REC-2026-0981',
  subjectId: 'SUB-OASIS-401',
  age: 72,
  gender: 'Female',
  date: '2026-11-20 14:32 UTC',
  modelUsed: 'EEG-RandomForest-SpectralEnsemble v2.1',
  predictedClass: 'Model Class A',
  classDescription: 'Age-Appropriate / Nondemented Baseline Electrophysiological Pattern',
  confidenceScore: 0.942,
  classProbabilities: {
    classA: 0.942,
    classB: 0.058,
  },
  features: {
    thetaBetaRatio: 1.42,
    spectralEntropy: 0.89,
    peakAlphaFrequency: 10.4,
    relativeAlphaPower: 0.46,
    meanAmplitude: 34.2,
  },
  bandPowers: [
    { band: 'Delta (0.5-4Hz)', patientPower: 18.2, cohortMedian: 19.5, unit: 'µV²' },
    { band: 'Theta (4-8Hz)', patientPower: 14.8, cohortMedian: 16.2, unit: 'µV²' },
    { band: 'Alpha (8-13Hz)', patientPower: 45.6, cohortMedian: 42.1, unit: 'µV²' },
    { band: 'Beta (13-30Hz)', patientPower: 16.1, cohortMedian: 17.0, unit: 'µV²' },
    { band: 'Gamma (30-45Hz)', patientPower: 5.3, cohortMedian: 5.2, unit: 'µV²' },
  ],
  interpretation:
    'The subject exhibits strong posterior dominant rhythm (peak at 10.4 Hz) with prominent alpha synchronization across occipital and parietal derivations. Theta/Beta power ratio (1.42) remains well within the age-stratified normative baseline. No diffuse spectral slowing or anterior power displacement detected.',
};

export const SAMPLE_RESULT_CLASS_B: AnalysisResultDetails = {
  recordId: 'REC-2026-0980',
  subjectId: 'SUB-OASIS-389',
  age: 78,
  gender: 'Male',
  date: '2026-11-20 11:15 UTC',
  modelUsed: 'EEG-RandomForest-SpectralEnsemble v2.1',
  predictedClass: 'Model Class B',
  classDescription: 'Electrophysiological Slowing & Spectral Shift Impairment Pattern',
  confidenceScore: 0.887,
  classProbabilities: {
    classA: 0.113,
    classB: 0.887,
  },
  features: {
    thetaBetaRatio: 3.18,
    spectralEntropy: 0.68,
    peakAlphaFrequency: 8.2,
    relativeAlphaPower: 0.21,
    meanAmplitude: 48.6,
  },
  bandPowers: [
    { band: 'Delta (0.5-4Hz)', patientPower: 29.4, cohortMedian: 19.5, unit: 'µV²' },
    { band: 'Theta (4-8Hz)', patientPower: 38.6, cohortMedian: 16.2, unit: 'µV²' },
    { band: 'Alpha (8-13Hz)', patientPower: 21.0, cohortMedian: 42.1, unit: 'µV²' },
    { band: 'Beta (13-30Hz)', patientPower: 8.2, cohortMedian: 17.0, unit: 'µV²' },
    { band: 'Gamma (30-45Hz)', patientPower: 2.8, cohortMedian: 5.2, unit: 'µV²' },
  ],
  interpretation:
    'The electrophysiological signature displays significant spectral slowing characterized by marked elevation in theta band power (38.6 µV²) and concomitant suppression of posterior alpha power (21.0 µV²). Peak Alpha Frequency has shifted downward to 8.2 Hz. Elevated Theta/Beta Ratio (3.18) aligns with patterns commonly documented in early-stage cognitive impairment cohorts.',
};
