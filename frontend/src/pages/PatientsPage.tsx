import React, { useState } from 'react';
import {
  Users,
  Search,
  Plus,
  ArrowRight,
  Activity,
} from 'lucide-react';
import type { PageView } from '../types';
import { SectionBackground3D } from '../components/three/SectionBackground3D';

interface PatientsPageProps {
  onNavigatePage: (page: PageView) => void;
  onSelectSubject: (subjectId: string, age: number, gender: string) => void;
}

export const PatientsPage: React.FC<PatientsPageProps> = ({
  onNavigatePage,
  onSelectSubject,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const cohortPatients = [
    {
      subjectId: 'SUB-OASIS-401',
      age: 72,
      gender: 'F',
      educ: '16 yrs',
      ses: 'Class 1',
      visitsCount: 3,
      latestDate: '2026-11-20',
      lastResult: 'Model Class A (Baseline)',
      lastMmse: '29/30',
    },
    {
      subjectId: 'SUB-OASIS-389',
      age: 78,
      gender: 'M',
      educ: '14 yrs',
      ses: 'Class 2',
      visitsCount: 2,
      latestDate: '2026-11-20',
      lastResult: 'Model Class B (Slowing)',
      lastMmse: '24/30',
    },
    {
      subjectId: 'SUB-OASIS-372',
      age: 69,
      gender: 'F',
      educ: '18 yrs',
      ses: 'Class 1',
      visitsCount: 4,
      latestDate: '2026-11-19',
      lastResult: 'Model Class A (Baseline)',
      lastMmse: '30/30',
    },
    {
      subjectId: 'SUB-OASIS-365',
      age: 82,
      gender: 'M',
      educ: '12 yrs',
      ses: 'Class 3',
      visitsCount: 2,
      latestDate: '2026-11-19',
      lastResult: 'Model Class B (Slowing)',
      lastMmse: '21/30',
    },
    {
      subjectId: 'SUB-OASIS-354',
      age: 75,
      gender: 'F',
      educ: '14 yrs',
      ses: 'Class 2',
      visitsCount: 3,
      latestDate: '2026-11-18',
      lastResult: 'Requires Review',
      lastMmse: '26/30',
    },
    {
      subjectId: 'SUB-OASIS-348',
      age: 71,
      gender: 'M',
      educ: '16 yrs',
      ses: 'Class 1',
      visitsCount: 2,
      latestDate: '2026-11-18',
      lastResult: 'Model Class A (Baseline)',
      lastMmse: '28/30',
    },
  ];

  const filtered = cohortPatients.filter((p) =>
    p.subjectId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-150 text-left">
      {/* Editorial Header with Subtle 3D Depth */}
      <div
        className="relative overflow-hidden p-6 md:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6"
        style={{
          backgroundColor: '#FFFCF6',
          border: '1px solid #DED5C9',
          boxShadow: '0 1px 3px rgba(48, 45, 42, 0.03)',
        }}
      >
        <SectionBackground3D accent="sage" density="low" />
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.22em] text-[#C77B61]">
              § 04 / Longitudinal Registry
            </span>
            <span className="text-[#DED5C9]">·</span>
            <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#81766D]">
              Cohort Directory
            </span>
          </div>
          <h2
            className="text-3xl md:text-4xl font-normal tracking-[-0.01em]"
            style={{ fontFamily: "'Cormorant Garamond', serif", color: '#302D2A' }}
          >
            Research Participants & Cohort Directory
          </h2>
          <p className="font-['Inter',sans-serif] text-xs text-[#81766D] mt-2 max-w-2xl leading-relaxed">
            Longitudinal participant cohorts, baseline Mini-Mental State Examination (MMSE) scores, demographic strata, and resting-state recording history.
          </p>
        </div>

        <button
          onClick={() => onNavigatePage('analysis')}
          className="nd-btn-primary cursor-pointer self-start md:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Subject Screening</span>
        </button>
      </div>

      {/* Search and Summary Bar */}
      <div
        className="p-4 flex flex-wrap items-center justify-between gap-4"
        style={{
          backgroundColor: '#FFFCF6',
          border: '1px solid #DED5C9',
        }}
      >
        <div className="relative flex-1 min-w-[260px] max-w-md">
          <Search className="w-3.5 h-3.5 text-[#81766D] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search participant ID (e.g. SUB-OASIS-401)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs font-['JetBrains_Mono',monospace] text-[#302D2A] placeholder-[#81766D] outline-none"
            style={{
              backgroundColor: '#EAE2D5',
              border: '1px solid #DED5C9',
            }}
            onFocus={(e) => (e.currentTarget.style.borderColor = '#C77B61')}
            onBlur={(e) => (e.currentTarget.style.borderColor = '#DED5C9')}
          />
        </div>

        <div className="font-['JetBrains_Mono',monospace] text-[11px] text-[#81766D]">
          Active Cohort: <strong className="text-[#302D2A]">{filtered.length}</strong> enrolled subjects
        </div>
      </div>

      {/* Cohort Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((p) => (
          <div
            key={p.subjectId}
            className="p-5 flex flex-col justify-between transition-colors"
            style={{
              backgroundColor: '#FFFCF6',
              border: '1px solid #DED5C9',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#C77B61')}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#DED5C9')}
          >
            <div>
              <div
                className="flex items-center justify-between pb-3 mb-3"
                style={{ borderBottom: '1px solid #F7F3EA' }}
              >
                <div>
                  <span className="block font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-wider text-[#C77B61]">
                    Participant ID
                  </span>
                  <span className="font-['JetBrains_Mono',monospace] text-sm font-semibold text-[#302D2A]">
                    {p.subjectId}
                  </span>
                </div>
                <span
                  className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider px-2.5 py-1"
                  style={{
                    backgroundColor: '#EAE2D5',
                    border: '1px solid #DED5C9',
                    color: '#81766D',
                  }}
                >
                  {p.visitsCount} Longitudinal Visits
                </span>
              </div>

              {/* Demographic & Clinical Indicators */}
              <div
                className="grid grid-cols-2 gap-2 text-xs text-[#302D2A] mb-4 p-3"
                style={{
                  backgroundColor: '#EAE2D5',
                  border: '1px solid #DED5C9',
                }}
              >
                <div>
                  <span className="text-[#81766D] block font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-wider">Age / Sex</span>
                  <span className="font-medium">{p.age} yrs · {p.gender}</span>
                </div>
                <div>
                  <span className="text-[#81766D] block font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-wider">Education</span>
                  <span className="font-medium">{p.educ}</span>
                </div>
                <div>
                  <span className="text-[#81766D] block font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-wider">Baseline MMSE</span>
                  <span className="font-['JetBrains_Mono',monospace] font-semibold text-[#C77B61]">{p.lastMmse}</span>
                </div>
                <div>
                  <span className="text-[#81766D] block font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-wider">Latest Session</span>
                  <span className="font-['JetBrains_Mono',monospace] text-[11px] text-[#81766D]">{p.latestDate}</span>
                </div>
              </div>

              {/* Classifier Status */}
              <div className="mb-5">
                <span className="font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-wider text-[#81766D] block mb-1.5">
                  Latest Phenotypic Signature
                </span>
                <span
                  className="inline-block px-2.5 py-1 font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider"
                  style={{
                    backgroundColor: p.lastResult.includes('Class B')
                      ? '#F9EBE8'
                      : p.lastResult.includes('Review')
                      ? '#FBF5E6'
                      : '#F4E8E2',
                    border: `1px solid ${
                      p.lastResult.includes('Class B')
                        ? '#ECCFC9'
                        : p.lastResult.includes('Review')
                        ? '#F3E5C3'
                        : '#E6CEC6'
                    }`,
                    color: p.lastResult.includes('Class B')
                      ? '#8F4435'
                      : p.lastResult.includes('Review')
                      ? '#7B6128'
                      : '#302D2A',
                  }}
                >
                  {p.lastResult}
                </span>
              </div>
            </div>

            <button
              onClick={() => {
                onSelectSubject(p.subjectId, p.age, p.gender);
                onNavigatePage('analysis');
              }}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-['JetBrains_Mono',monospace] uppercase tracking-wider transition-colors cursor-pointer"
              style={{
                backgroundColor: '#EAE2D5',
                border: '1px solid #DED5C9',
                color: '#302D2A',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#F4E8E2';
                e.currentTarget.style.borderColor = '#C77B61';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#EAE2D5';
                e.currentTarget.style.borderColor = '#DED5C9';
              }}
            >
              <Activity className="w-3.5 h-3.5 text-[#C77B61]" />
              <span>Launch EEG Analysis</span>
              <ArrowRight className="w-3 h-3 ml-1 text-[#81766D]" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
