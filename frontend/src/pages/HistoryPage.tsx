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
          border: '1px solid #DDD6FE',
          boxShadow: '0 1px 3px rgba(24, 24, 27, 0.03)',
        }}
      >
        <SectionBackground3D accent="lavender" density="low" />
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.22em] text-[#7C3AED]">
              § 03 / Longitudinal Archive
            </span>
            <span className="text-[#DDD6FE]">·</span>
            <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#4B5563]">
              Audit Registry
            </span>
          </div>
          <h2
            className="text-3xl md:text-4xl font-normal tracking-[-0.01em]"
            style={{ fontFamily: "'Cormorant Garamond', serif", color: '#18181B' }}
          >
            Electrophysiological Analysis Records
          </h2>
          <p className="font-['Inter',sans-serif] text-xs text-[#4B5563] mt-2 max-w-2xl leading-relaxed">
            Historical audit log of resting-state electroencephalographic screening sessions, feature extraction checkpoints, and classifier confidence scores across research cohorts.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div
            className="px-4 py-2 text-right"
            style={{
              backgroundColor: '#DDD6FE',
              border: '1px solid #DDD6FE',
            }}
          >
            <span className="block font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-[0.16em] text-[#4B5563]">
              Total Records
            </span>
            <span
              className="text-2xl font-normal"
              style={{ fontFamily: "'Cormorant Garamond', serif", color: '#18181B' }}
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
          border: '1px solid #DDD6FE',
        }}
      >
        {/* Search */}
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-3.5 h-3.5 text-[#4B5563] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search record ID, subject ID, or classification..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-9 pr-3 py-1.5 text-xs font-['JetBrains_Mono',monospace] text-[#18181B] placeholder-[#4B5563] outline-none"
            style={{
              backgroundColor: '#DDD6FE',
              border: '1px solid #DDD6FE',
            }}
            onFocus={(e) => (e.currentTarget.style.borderColor = '#7C3AED')}
            onBlur={(e) => (e.currentTarget.style.borderColor = '#DDD6FE')}
          />
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2">
          <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.14em] text-[#4B5563]">
            Status:
          </span>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 text-xs font-['JetBrains_Mono',monospace] text-[#18181B] outline-none cursor-pointer"
            style={{
              backgroundColor: '#DDD6FE',
              border: '1px solid #DDD6FE',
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
          <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.14em] text-[#4B5563]">
            Classification:
          </span>
          <select
            value={resultFilter}
            onChange={(e) => {
              setResultFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 text-xs font-['JetBrains_Mono',monospace] text-[#18181B] outline-none cursor-pointer"
            style={{
              backgroundColor: '#DDD6FE',
              border: '1px solid #DDD6FE',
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
            className="px-3 py-1.5 text-xs font-['JetBrains_Mono',monospace] text-[#18181B] outline-none cursor-pointer"
            style={{
              backgroundColor: '#DDD6FE',
              border: '1px solid #DDD6FE',
            }}
          >
            <option value="date">Sort: Date</option>
            <option value="subject">Sort: Subject ID</option>
            <option value="confidence">Sort: Confidence</option>
          </select>
          <button
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
            className="p-1.5 text-[#18181B] transition-colors cursor-pointer"
            style={{
              backgroundColor: '#DDD6FE',
              border: '1px solid #DDD6FE',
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
          border: '1px solid #DDD6FE',
        }}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr
                className="font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-[0.16em]"
                style={{
                  backgroundColor: '#DDD6FE',
                  color: '#4B5563',
                  borderBottom: '1px solid #DDD6FE',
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
            <tbody className="divide-y divide-[#F8F7FC] font-['Inter',sans-serif] text-[#18181B]">
              {paginatedRecords.length > 0 ? (
                paginatedRecords.map((r) => (
                  <tr key={r.id} className="hover:bg-[#DDD6FE] transition-colors">
                    <td className="py-3.5 px-5 font-['JetBrains_Mono',monospace] text-xs font-semibold text-[#18181B]">
                      {r.id}
                    </td>
                    <td className="py-3.5 px-5 font-['JetBrains_Mono',monospace] text-xs text-[#18181B]">
                      {r.subjectId}
                    </td>
                    <td className="py-3.5 px-5 font-['JetBrains_Mono',monospace] text-[11px] text-[#4B5563]">
                      {r.date}
                    </td>
                    <td className="py-3.5 px-5 font-['JetBrains_Mono',monospace] text-[10px] text-[#4B5563]">
                      {r.modelName}
                    </td>
                    <td className="py-3.5 px-5">
                      {r.result === 'Model Class A' && (
                        <span
                          className="inline-flex items-center px-2 py-0.5 font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-wider"
                          style={{
                            backgroundColor: '#F3E8FF',
                            border: '1px solid #DDD6FE',
                            color: '#18181B',
                          }}
                        >
                          Class A (Baseline)
                        </span>
                      )}
                      {r.result === 'Model Class B' && (
                        <span
                          className="inline-flex items-center px-2 py-0.5 font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-wider"
                          style={{
                            backgroundColor: '#FCE7F3',
                            border: '1px solid #DDD6FE',
                            color: '#6D28D9',
                          }}
                        >
                          Class B (Slowing)
                        </span>
                      )}
                      {r.result === 'Requires Review' && (
                        <span
                          className="inline-flex items-center px-2 py-0.5 font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-wider"
                          style={{
                            backgroundColor: '#ECE1FF',
                            border: '1px solid #ECE1FF',
                            color: '#18181B',
                          }}
                        >
                          Requires Review
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 font-['JetBrains_Mono',monospace] text-xs font-semibold text-[#18181B]">
                      {r.confidence > 0 ? `${(r.confidence * 100).toFixed(1)}%` : '—'}
                    </td>
                    <td className="py-3.5 px-5">
                      <span
                        className="inline-flex items-center px-2 py-0.5 font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-wider"
                        style={{
                          backgroundColor: r.status === 'Completed' ? '#F3E8FF' : '#ECE1FF',
                          color: r.status === 'Completed' ? '#7C3AED' : '#18181B',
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
                            border: '1px solid #DDD6FE',
                            color: '#7C3AED',
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F3E8FF')}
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
                            border: '1px solid #DDD6FE',
                            color: '#06B6D4',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = '#FCE7F3';
                            e.currentTarget.style.color = '#6D28D9';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = '#FFFFFF';
                            e.currentTarget.style.color = '#06B6D4';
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
                  <td colSpan={8} className="py-12 text-center text-[#4B5563] font-['JetBrains_Mono',monospace] text-xs">
                    No analysis records found matching your filter parameters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div
          className="p-4 flex items-center justify-between text-xs font-['JetBrains_Mono',monospace] text-[#4B5563]"
          style={{
            backgroundColor: '#DDD6FE',
            borderTop: '1px solid #DDD6FE',
          }}
        >
          <span>
            Page <strong className="text-[#18181B]">{currentPage}</strong> of <strong className="text-[#18181B]">{totalPages}</strong> (Filtered: {processedRecords.length} records)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 text-[#18181B] transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #DDD6FE',
              }}
              title="Previous Page"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 text-[#18181B] transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #DDD6FE',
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
