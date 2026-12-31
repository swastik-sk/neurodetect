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
      style={{ backgroundColor: 'rgba(48, 45, 42, 0.45)', backdropFilter: 'blur(2px)' }}
    >
      <div
        className="w-full max-w-md p-6 text-left"
        style={{
          backgroundColor: '#FFFCF6',
          border: '1px solid #DED5C9',
          boxShadow: '0 4px 16px rgba(48, 45, 42, 0.08)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between pb-3.5 mb-4"
          style={{ borderBottom: '1px solid #F7F3EA' }}
        >
          <div className="flex items-center gap-2">
            <span
              className="text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace]"
              style={{ color: '#D9A69A' }}
            >
              § DELETION CONFIRMATION
            </span>
          </div>
          <button
            onClick={onCancel}
            className="p-1 cursor-pointer transition-colors"
            style={{ color: '#81766D' }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#302D2A')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#81766D')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h3
          className="text-xl font-normal tracking-[-0.01em] mb-2"
          style={{ fontFamily: "'Cormorant Garamond', serif", color: '#302D2A' }}
        >
          Purge Record from Cohort Archive?
        </h3>

        <div className="py-2 text-xs leading-relaxed" style={{ color: '#81766D', fontFamily: "'Inter', sans-serif" }}>
          You are about to remove record{' '}
          <strong className="font-['JetBrains_Mono',monospace]" style={{ color: '#302D2A' }}>
            {recordId}
          </strong>{' '}
          associated with participant{' '}
          <strong style={{ color: '#302D2A' }}>{subjectId}</strong>.
          <p className="mt-2 text-[11px] leading-relaxed" style={{ color: '#8F4435' }}>
            Note: This action removes the calculated spectral biomarkers, band power allocations, and machine learning inference logs for this session.
          </p>
        </div>

        {/* Actions */}
        <div
          className="flex items-center justify-end gap-3 pt-4 mt-4"
          style={{ borderTop: '1px solid #F7F3EA' }}
        >
          <button
            onClick={onCancel}
            className="px-4 py-2 text-xs uppercase tracking-wider font-['JetBrains_Mono',monospace] transition-colors cursor-pointer"
            style={{
              backgroundColor: '#EAE2D5',
              border: '1px solid #DED5C9',
              color: '#81766D',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#F4E8E2';
              e.currentTarget.style.color = '#302D2A';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#EAE2D5';
              e.currentTarget.style.color = '#81766D';
            }}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 text-xs uppercase tracking-wider font-['JetBrains_Mono',monospace] transition-colors cursor-pointer flex items-center gap-1.5"
            style={{
              backgroundColor: '#D9A69A',
              border: '1px solid #D9A69A',
              color: '#FFFCF6',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#B86B5B')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#D9A69A')}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Confirm Deletion</span>
          </button>
        </div>
      </div>
    </div>
  );
};
