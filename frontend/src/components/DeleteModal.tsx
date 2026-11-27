import React from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

interface DeleteModalProps {
  isOpen: boolean;
  recordId: string | null;
  subjectId: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export const DeleteModal: React.FC<DeleteModalProps> = ({
  isOpen,
  recordId,
  subjectId,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-in fade-in duration-100"
      style={{ backgroundColor: 'rgba(53, 58, 54, 0.45)', backdropFilter: 'blur(2px)' }}
    >
      <div
        className="w-full max-w-md p-6 text-left"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2DDD5',
          boxShadow: '0 4px 16px rgba(53, 58, 54, 0.08)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between pb-3.5 mb-4"
          style={{ borderBottom: '1px solid #F6F4EF' }}
        >
          <div className="flex items-center gap-2">
            <span
              className="text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace]"
              style={{ color: '#DDA6A0' }}
            >
              § DELETION CONFIRMATION
            </span>
          </div>
          <button
            onClick={onCancel}
            className="p-1 cursor-pointer transition-colors"
            style={{ color: '#858983' }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#353A36')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#858983')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h3
          className="text-xl font-normal tracking-[-0.01em] mb-2"
          style={{ fontFamily: "'Cormorant Garamond', serif", color: '#353A36' }}
        >
          Purge Record from Cohort Archive?
        </h3>

        <div className="py-2 text-xs leading-relaxed" style={{ color: '#858983', fontFamily: "'Inter', sans-serif" }}>
          You are about to remove record{' '}
          <strong className="font-['JetBrains_Mono',monospace]" style={{ color: '#353A36' }}>
            {recordId}
          </strong>{' '}
          associated with participant{' '}
          <strong style={{ color: '#353A36' }}>{subjectId}</strong>.
          <p className="mt-2 text-[11px] leading-relaxed" style={{ color: '#8C4E48' }}>
            Note: This action removes the calculated spectral biomarkers, band power allocations, and machine learning inference logs for this session.
          </p>
        </div>

        {/* Actions */}
        <div
          className="flex items-center justify-end gap-3 pt-4 mt-4"
          style={{ borderTop: '1px solid #F6F4EF' }}
        >
          <button
            onClick={onCancel}
            className="px-4 py-2 text-xs uppercase tracking-wider font-['JetBrains_Mono',monospace] transition-colors cursor-pointer"
            style={{
              backgroundColor: '#FAF9F6',
              border: '1px solid #E2DDD5',
              color: '#858983',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#E3EBE4';
              e.currentTarget.style.color = '#353A36';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#FAF9F6';
              e.currentTarget.style.color = '#858983';
            }}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 text-xs uppercase tracking-wider font-['JetBrains_Mono',monospace] transition-colors cursor-pointer flex items-center gap-1.5"
            style={{
              backgroundColor: '#DDA6A0',
              border: '1px solid #DDA6A0',
              color: '#FFFFFF',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#BF7E78')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#DDA6A0')}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Confirm Deletion</span>
          </button>
        </div>
      </div>
    </div>
  );
};
