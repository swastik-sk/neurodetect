export type PageView =
  | 'landing'
  | 'dashboard'
  | 'analysis'
  | 'visualization'
  | 'results'
  | 'history'
  | 'patients'
  | 'about'
  | 'settings'
  | 'admin'
  | 'profile';

export type AnalysisStatus = 'Completed' | 'Processing' | 'Failed';

export type ModelResultClass = 'Model Class A' | 'Model Class B' | 'Requires Review';

export interface AnalysisRecord {
  id: string;
  subjectId: string;
  date: string;
  duration: string;
  samplingRate: number;
  channelsCount: number;
  status: AnalysisStatus;
  result: ModelResultClass;
  confidence: number;
  modelName: string;
  notes?: string;
}

export interface EEGChannelData {
  name: string;
  label: string;
  location: string;
  rawSignal: number[];
  filteredSignal: number[];
  impedance?: number;
}

export interface BandPower {
  band: 'Delta (0.5-4Hz)' | 'Theta (4-8Hz)' | 'Alpha (8-13Hz)' | 'Beta (13-30Hz)' | 'Gamma (30-45Hz)';
  patientPower: number;
  cohortMedian: number;
  unit: string;
}

export interface AnalysisResultDetails {
  recordId: string;
  subjectId: string;
  age: number;
  gender: string;
  date: string;
  modelUsed: string;
  predictedClass: ModelResultClass;
  classDescription: string;
  confidenceScore: number;
  classProbabilities: {
    classA: number;
    classB: number;
  };
  features: {
    thetaBetaRatio: number;
    spectralEntropy: number;
    peakAlphaFrequency: number;
    relativeAlphaPower: number;
    meanAmplitude: number;
  };
  bandPowers: BandPower[];
  interpretation: string;
}
