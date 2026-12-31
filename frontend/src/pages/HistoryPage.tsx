import React, { useState, useMemo } from 'react';
import {
  Search,
  Trash2,
  Eye,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { AnalysisRecord, PageView } from '../types';
import { DeleteModal } from '../components/DeleteModal';
import { SectionBackground3D } from '../components/three/SectionBackground3D';

interface HistoryPageProps {
  records: AnalysisRecord[];
  onSelectRecord: (record: AnalysisRecord) => void;
  onDeleteRecord: (id: string) => void;
  onNavigatePage: (page: PageView) => void;
}

export const HistoryPage: React.FC<HistoryPageProps> = ({
  records,
  onSelectRecord,
  onDeleteRecord,
  onNavigatePage,
}) => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [resultFilter, setResultFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date' | 'subject' | 'confidence'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 8;

  // Delete modal state
  const [deleteTarget, setDeleteTarget] = useState<AnalysisRecord | null>(null);

  // Filtered & Sorted Records
  const processedRecords = useMemo(() => {
    return records
      .filter((r) => {
        const matchesSearch =
          r.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
          r.subjectId.toLowerCase().includes(searchTerm.toLowerCase()) ||
          r.result.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
        const matchesResult = resultFilter === 'all' || r.result === resultFilter;

        return matchesSearch && matchesStatus && matchesResult;
      })
      .sort((a, b) => {
        let diff = 0;
        if (sortBy === 'date') diff = new Date(b.date).getTime() - new Date(a.date).getTime();
        else if (sortBy === 'subject') diff = a.subjectId.localeCompare(b.subjectId);
        else if (sortBy === 'confidence') diff = b.confidence - a.confidence;

        return sortOrder === 'desc' ? diff : -diff;
      });
  }, [records, searchTerm, statusFilter, resultFilter, sortBy, sortOrder]);

  const totalPages = Math.ceil(processedRecords.length / itemsPerPage) || 1;
  const paginatedRecords = processedRecords.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-150 text-left">
      {/* Editorial Header with Subtle 3D Particle Depth */}
      <div
        className="relative overflow-hidden p-6 md:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #C9E7FF',
          boxShadow: '0 1px 3px rgba(11, 32, 56, 0.03)',
        }}
      >
        <SectionBackground3D accent="lavender" density="low" />
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.22em] text-[#FF168B]">
              § 03 / Longitudinal Archive
            </span>
            <span className="text-[#C9E7FF]">·</span>
            <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#40566F]">
              Audit Registry
            </span>
          </div>
          <h2
            className="text-3xl md:text-4xl font-normal tracking-[-0.01em]"
            style={{ fontFamily: "'Cormorant Garamond', serif", color: '#0B2038' }}
          >
            Electrophysiological Analysis Records
          </h2>
          <p className="font-['Inter',sans-serif] text-xs text-[#40566F] mt-2 max-w-2xl leading-relaxed">
            Historical audit log of resting-state electroencephalographic screening sessions, feature extraction checkpoints, and classifier confidence scores across research cohorts.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div
            className="px-4 py-2 text-right"
            style={{
              backgroundColor: '#C9E7FF',
              border: '1px solid #C9E7FF',
            }}
          >
            <span className="block font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-[0.16em] text-[#40566F]">
              Total Records
            </span>
            <span
              className="text-2xl font-normal"
              style={{ fontFamily: "'Cormorant Garamond', serif", color: '#0B2038' }}
            >
              {records.length}
            </span>
          </div>
        </div>
      </div>

      {/* Filter and Query Bar */}
      <div
        className="p-4 flex flex-wrap items-center justify-between gap-3"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #C9E7FF',
        }}
      >
        {/* Search */}
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-3.5 h-3.5 text-[#40566F] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search record ID, subject ID, or classification..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-9 pr-3 py-1.5 text-xs font-['JetBrains_Mono',monospace] text-[#0B2038] placeholder-[#40566F] outline-none"
            style={{
              backgroundColor: '#C9E7FF',
              border: '1px solid #C9E7FF',
            }}
            onFocus={(e) => (e.currentTarget.style.borderColor = '#FF168B')}
            onBlur={(e) => (e.currentTarget.style.borderColor = '#C9E7FF')}
          />
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2">
          <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.14em] text-[#40566F]">
            Status:
          </span>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 text-xs font-['JetBrains_Mono',monospace] text-[#0B2038] outline-none cursor-pointer"
            style={{
              backgroundColor: '#C9E7FF',
              border: '1px solid #C9E7FF',
            }}
          >
            <option value="all">All Statuses</option>
            <option value="Completed">Completed</option>
            <option value="Processing">Processing</option>
            <option value="Failed">Failed</option>
          </select>
        </div>

        {/* Result Filter */}
        <div className="flex items-center gap-2">
          <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.14em] text-[#40566F]">
            Classification:
          </span>
          <select
            value={resultFilter}
            onChange={(e) => {
              setResultFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 text-xs font-['JetBrains_Mono',monospace] text-[#0B2038] outline-none cursor-pointer"
            style={{
              backgroundColor: '#C9E7FF',
              border: '1px solid #C9E7FF',
            }}
          >
            <option value="all">All Classifications</option>
            <option value="Model Class A">Class A (Baseline)</option>
            <option value="Model Class B">Class B (Slowing)</option>
            <option value="Requires Review">Requires Review</option>
          </select>
        </div>

        {/* Sort Controls */}
        <div className="flex items-center gap-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'date' | 'subject' | 'confidence')}
            className="px-3 py-1.5 text-xs font-['JetBrains_Mono',monospace] text-[#0B2038] outline-none cursor-pointer"
            style={{
              backgroundColor: '#C9E7FF',
              border: '1px solid #C9E7FF',
            }}
          >
            <option value="date">Sort: Date</option>
            <option value="subject">Sort: Subject ID</option>
            <option value="confidence">Sort: Confidence</option>
          </select>
          <button
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
            className="p-1.5 text-[#0B2038] transition-colors cursor-pointer"
            style={{
              backgroundColor: '#C9E7FF',
              border: '1px solid #C9E7FF',
            }}
            title="Toggle sort direction"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Records Table */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #C9E7FF',
        }}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr
                className="font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-[0.16em]"
                style={{
                  backgroundColor: '#C9E7FF',
                  color: '#40566F',
                  borderBottom: '1px solid #C9E7FF',
                }}
              >
                <th className="py-3 px-5">Analysis ID</th>
                <th className="py-3 px-5">Subject ID</th>
                <th className="py-3 px-5">Timestamp</th>
                <th className="py-3 px-5">Pipeline Architecture</th>
                <th className="py-3 px-5">Classifier Output</th>
                <th className="py-3 px-5">Confidence</th>
                <th className="py-3 px-5">Integrity</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAF1FA] font-['Inter',sans-serif] text-[#0B2038]">
              {paginatedRecords.length > 0 ? (
                paginatedRecords.map((r) => (
                  <tr key={r.id} className="hover:bg-[#C9E7FF] transition-colors">
                    <td className="py-3.5 px-5 font-['JetBrains_Mono',monospace] text-xs font-semibold text-[#0B2038]">
                      {r.id}
                    </td>
                    <td className="py-3.5 px-5 font-['JetBrains_Mono',monospace] text-xs text-[#0B2038]">
                      {r.subjectId}
                    </td>
                    <td className="py-3.5 px-5 font-['JetBrains_Mono',monospace] text-[11px] text-[#40566F]">
                      {r.date}
                    </td>
                    <td className="py-3.5 px-5 font-['JetBrains_Mono',monospace] text-[10px] text-[#40566F]">
                      {r.modelName}
                    </td>
                    <td className="py-3.5 px-5">
                      {r.result === 'Model Class A' && (
                        <span
                          className="inline-flex items-center px-2 py-0.5 font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-wider"
                          style={{
                            backgroundColor: '#F8E6F7',
                            border: '1px solid #F5A6D6',
                            color: '#0B2038',
                          }}
                        >
                          Class A (Baseline)
                        </span>
                      )}
                      {r.result === 'Model Class B' && (
                        <span
                          className="inline-flex items-center px-2 py-0.5 font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-wider"
                          style={{
                            backgroundColor: '#FDE7F3',
                            border: '1px solid #F5A6D6',
                            color: '#D50078',
                          }}
                        >
                          Class B (Slowing)
                        </span>
                      )}
                      {r.result === 'Requires Review' && (
                        <span
                          className="inline-flex items-center px-2 py-0.5 font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-wider"
                          style={{
                            backgroundColor: '#E6C9F5',
                            border: '1px solid #E6C9F5',
                            color: '#0B2038',
                          }}
                        >
                          Requires Review
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 font-['JetBrains_Mono',monospace] text-xs font-semibold text-[#0B2038]">
                      {r.confidence > 0 ? `${(r.confidence * 100).toFixed(1)}%` : '—'}
                    </td>
                    <td className="py-3.5 px-5">
                      <span
                        className="inline-flex items-center px-2 py-0.5 font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-wider"
                        style={{
                          backgroundColor: r.status === 'Completed' ? '#F8E6F7' : '#E6C9F5',
                          color: r.status === 'Completed' ? '#FF168B' : '#0B2038',
                        }}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => {
                            onSelectRecord(r);
                            onNavigatePage('results');
                          }}
                          title="Inspect Analysis Results"
                          className="p-1.5 transition-colors cursor-pointer"
                          style={{
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #C9E7FF',
                            color: '#FF168B',
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8E6F7')}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#FFFFFF')}
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(r)}
                          title="Purge Record"
                          className="p-1.5 transition-colors cursor-pointer"
                          style={{
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #C9E7FF',
                            color: '#00D9F5',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = '#FDE7F3';
                            e.currentTarget.style.color = '#D50078';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = '#FFFFFF';
                            e.currentTarget.style.color = '#00D9F5';
                          }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-[#40566F] font-['JetBrains_Mono',monospace] text-xs">
                    No analysis records found matching your filter parameters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div
          className="p-4 flex items-center justify-between text-xs font-['JetBrains_Mono',monospace] text-[#40566F]"
          style={{
            backgroundColor: '#C9E7FF',
            borderTop: '1px solid #C9E7FF',
          }}
        >
          <span>
            Page <strong className="text-[#0B2038]">{currentPage}</strong> of <strong className="text-[#0B2038]">{totalPages}</strong> (Filtered: {processedRecords.length} records)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 text-[#0B2038] transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #C9E7FF',
              }}
              title="Previous Page"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 text-[#0B2038] transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #C9E7FF',
              }}
              title="Next Page"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <DeleteModal
        isOpen={deleteTarget !== null}
        recordId={deleteTarget?.id || null}
        subjectId={deleteTarget?.subjectId || null}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteRecord(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
