import React, { useState } from 'react';
import {
  User as UserIcon,
  Mail,
  Building2,
  Shield,
  CheckCircle2,
  Clock,
  RotateCw,
  Send,
  KeyRound,
  FileCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiResendVerification, apiUpdateProfile } from '../api/client';

export const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [institution, setInstitution] = useState(user?.institution || '');
  const [designation, setDesignation] = useState(user?.designation || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isSendingVerify, setIsSendingVerify] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setMessage(null);
    try {
      const res = await apiUpdateProfile({ name, institution, designation });
      if (!res.error) {
        await refreshUser();
        setIsEditing(false);
        setMessage('Institutional profile updated successfully.');
      } else {
        setMessage(res.error);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleResendVerification = async () => {
    setIsSendingVerify(true);
    setMessage(null);
    try {
      const res = await apiResendVerification();
      setMessage(res.message);
    } finally {
      setIsSendingVerify(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in duration-150 text-left">
      <div
        className="p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2DDD5',
          boxShadow: '0 1px 3px rgba(53, 58, 54, 0.03)',
        }}
      >
        <div>
          <div className="text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace] text-[#789483] mb-1">
            § 07 — CLINICAL CREDENTIALS &amp; IDENTITY
          </div>
          <h2
            className="text-2xl md:text-3xl font-normal tracking-[-0.01em]"
            style={{ fontFamily: "'Cormorant Garamond', serif", color: '#353A36' }}
          >
            Investigator Profile &amp; Protocol Verification
          </h2>
          <p className="text-xs text-[#858983] mt-1">
            Institutional account record, email verification status, and audit permissions.
          </p>
        </div>

        <button
          onClick={() => setIsEditing(!isEditing)}
          className="nd-btn-outline self-start md:self-auto cursor-pointer"
        >
          {isEditing ? 'Cancel Editing' : 'Edit Credentials'}
        </button>
      </div>

      {message && (
        <div
          className="p-3.5 text-xs flex items-center justify-between animate-in fade-in"
          style={{ backgroundColor: '#E3EBE4', border: '1px solid #D1DCD3', color: '#353A36' }}
        >
          <span>{message}</span>
          <button
            onClick={() => setMessage(null)}
            className="text-[10px] text-[#5D8277] underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Account Card */}
      <div className="bg-white border border-[#E2DDD5] p-6 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-[#ECE7DF]">
          <div className="flex items-center gap-3.5">
            <div
              className="w-12 h-12 flex items-center justify-center text-lg font-semibold font-['JetBrains_Mono',monospace]"
              style={{
                backgroundColor: '#E3EBE4',
                color: '#5D8277',
                border: '1px solid #D1DCD3',
              }}
            >
              {user?.name ? user.name[0].toUpperCase() : 'R'}
            </div>
            <div>
              <h3 className="text-lg font-serif text-[#353A36]">{user?.name || 'Investigator'}</h3>
              <p className="text-xs text-[#858983] font-['JetBrains_Mono',monospace]">
                User ID: <span className="text-[#5D8277] font-semibold">{user?.user_id || 'ND-DEMO-001'}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className="px-2.5 py-1 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider"
              style={{
                backgroundColor: '#E3EBE4',
                color: '#5D8277',
                border: '1px solid #D1DCD3',
              }}
            >
              Role: {user?.role || 'researcher'}
            </span>
            <span
              className="px-2.5 py-1 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider"
              style={{
                backgroundColor: user?.account_status === 'disabled' ? '#FDF3F2' : '#E3EBE4',
                color: user?.account_status === 'disabled' ? '#8C4E48' : '#5D8277',
                border: `1px solid ${user?.account_status === 'disabled' ? '#DDA6A0' : '#D1DCD3'}`,
              }}
            >
              Status: {user?.account_status || 'active'}
            </span>
          </div>
        </div>

        {/* Form or Display */}
        {isEditing ? (
          <form onSubmit={handleSave} className="space-y-4 max-w-lg">
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-mono text-[#858983] mb-1">
                Full Name &amp; Title
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full text-xs p-2 border border-[#E2DDD5] outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-mono text-[#858983] mb-1">
                Institution or Affiliated Center
              </label>
              <input
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="w-full text-xs p-2 border border-[#E2DDD5] outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-mono text-[#858983] mb-1">
                Clinical Designation
              </label>
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className="w-full text-xs p-2 border border-[#E2DDD5] outline-none"
              />
            </div>
            <button type="submit" disabled={isSaving} className="nd-btn-primary cursor-pointer">
              {isSaving ? 'Saving Changes...' : 'Save Profile Details'}
            </button>
          </form>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 bg-[#FAF9F6] border border-[#E2DDD5] space-y-1">
              <span className="text-[#858983] text-[10px] font-mono uppercase block">Registered Institutional Email</span>
              <div className="font-mono text-sm text-[#353A36]">{user?.email}</div>
            </div>

            <div className="p-4 bg-[#FAF9F6] border border-[#E2DDD5] space-y-1">
              <span className="text-[#858983] text-[10px] font-mono uppercase block">Affiliated Institution</span>
              <div className="text-sm text-[#353A36]">{user?.institution || 'Independent Medical Institute'}</div>
            </div>

            <div className="p-4 bg-[#FAF9F6] border border-[#E2DDD5] space-y-1">
              <span className="text-[#858983] text-[10px] font-mono uppercase block">Clinical Role &amp; Title</span>
              <div className="text-sm text-[#353A36]">{user?.designation || 'Clinical Researcher'}</div>
            </div>

            <div className="p-4 bg-[#FAF9F6] border border-[#E2DDD5] space-y-1">
              <span className="text-[#858983] text-[10px] font-mono uppercase block">Email Verification</span>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs text-[#5D8277]">
                  {user?.email_verified ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Verified</span>
                    </>
                  ) : (
                    <>
                      <Clock className="w-3.5 h-3.5 text-[#858983]" />
                      <span className="text-[#858983]">Pending Verification</span>
                    </>
                  )}
                </span>
                {!user?.email_verified && (
                  <button
                    onClick={handleResendVerification}
                    disabled={isSendingVerify}
                    className="text-[10px] font-mono text-[#5D8277] underline cursor-pointer"
                  >
                    {isSendingVerify ? 'Sending...' : 'Resend Email'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
