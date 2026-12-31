import React, { useState, useEffect } from 'react';
import {
  Users,
  ShieldCheck,
  Mail,
  Activity,
  CheckCircle2,
  XCircle,
  Search,
  Filter,
  RefreshCw,
  Clock,
  KeyRound,
  FileText,
  UserCheck,
  UserX,
} from 'lucide-react';
import {
  apiAdminMetrics,
  apiAdminListUsers,
  apiAdminUserDetail,
  apiAdminSetUserStatus,
  apiAdminSetUserRole,
  type AdminMetrics,
  type User,
} from '../api/client';

export const AdminDashboardPage: React.FC = () => {
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedUserDetail, setSelectedUserDetail] = useState<any | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [mRes, uRes] = await Promise.all([
        apiAdminMetrics(),
        apiAdminListUsers({ search, status: statusFilter, limit: 100 }),
      ]);
      if (mRes.metrics) setMetrics(mRes.metrics);
      if (uRes.users) {
        setUsers(uRes.users);
        setTotalUsers(uRes.total);
      }
    } catch {
      // Ignored
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const handleInspectUser = async (userId: number) => {
    const res = await apiAdminUserDetail(userId);
    if (res.user) setSelectedUserDetail(res.user);
  };

  const handleToggleStatus = async (user: User) => {
    const nextStatus = user.account_status === 'disabled' ? 'active' : 'disabled';
    const res = await apiAdminSetUserStatus(user.id, nextStatus as any);
    if (!res.error) {
      setActionNotice(`User ${user.user_id} (${user.email}) marked as ${nextStatus}.`);
      loadData();
      if (selectedUserDetail && selectedUserDetail.id === user.id) {
        handleInspectUser(user.id);
      }
    }
  };

  const handleRoleChange = async (user: User, newRole: 'admin' | 'researcher' | 'demo') => {
    const res = await apiAdminSetUserRole(user.id, newRole);
    if (!res.error) {
      setActionNotice(`User ${user.user_id} role updated to ${newRole}.`);
      loadData();
      if (selectedUserDetail && selectedUserDetail.id === user.id) {
        handleInspectUser(user.id);
      }
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto animate-in fade-in duration-150 text-left">
      {/* Header */}
      <div
        className="p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #C9E7FF',
          boxShadow: '0 1px 3px rgba(11, 32, 56, 0.03)',
        }}
      >
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace] text-[#FF168B]">
            <span style={{ width: '16px', height: '1px', backgroundColor: '#FF168B', display: 'inline-block' }} />
            <span>§ 08 — INSTITUTIONAL ACCESS GOVERNANCE</span>
          </div>
          <h2
            className="text-2xl md:text-3xl font-normal tracking-[-0.01em]"
            style={{ fontFamily: "'Cormorant Garamond', serif", color: '#0B2038' }}
          >
            User Administration &amp; Audit Console
          </h2>
          <p className="text-xs md:text-sm text-[#40566F] max-w-2xl">
            Live database registry of enrolled clinical investigators, real SMTP confirmation status,
            login event histories, and role-based permissions.
          </p>
        </div>

        <button
          onClick={loadData}
          className="nd-btn-outline self-start md:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Records</span>
        </button>
      </div>

      {actionNotice && (
        <div
          className="p-3.5 flex items-center justify-between text-xs animate-in fade-in"
          style={{ backgroundColor: '#F8E6F7', border: '1px solid #F5A6D6', color: '#0B2038' }}
        >
          <span>{actionNotice}</span>
          <button
            onClick={() => setActionNotice(null)}
            className="font-['JetBrains_Mono',monospace] text-[10px] text-[#FF168B] hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white border border-[#C9E7FF] space-y-1">
          <div className="flex items-center justify-between text-[10px] font-['JetBrains_Mono',monospace] uppercase tracking-wider text-[#40566F]">
            <span>Enrolled Accounts</span>
            <Users className="w-3.5 h-3.5 text-[#FF168B]" />
          </div>
          <div className="text-2xl font-serif text-[#0B2038]">
            {metrics?.total_users ?? totalUsers}
          </div>
          <div className="text-[11px] text-[#40566F]">
            {metrics?.active_accounts ?? 0} active · {metrics?.disabled_accounts ?? 0} disabled
          </div>
        </div>

        <div className="p-5 bg-white border border-[#C9E7FF] space-y-1">
          <div className="flex items-center justify-between text-[10px] font-['JetBrains_Mono',monospace] uppercase tracking-wider text-[#40566F]">
            <span>Email Verifications</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-[#FF168B]" />
          </div>
          <div className="text-2xl font-serif text-[#0B2038]">
            {metrics?.verified_users ?? 0}
          </div>
          <div className="text-[11px] text-[#40566F]">
            {metrics?.unverified_users ?? 0} pending confirmation
          </div>
        </div>

        <div className="p-5 bg-white border border-[#C9E7FF] space-y-1">
          <div className="flex items-center justify-between text-[10px] font-['JetBrains_Mono',monospace] uppercase tracking-wider text-[#40566F]">
            <span>SMTP Dispatches</span>
            <Mail className="w-3.5 h-3.5 text-[#FF168B]" />
          </div>
          <div className="text-2xl font-serif text-[#0B2038]">
            {metrics?.emails_sent ?? 0}
          </div>
          <div className="text-[11px] text-[#40566F]">
            {metrics?.emails_failed ?? 0} delivery exceptions
          </div>
        </div>

        <div className="p-5 bg-white border border-[#C9E7FF] space-y-1">
          <div className="flex items-center justify-between text-[10px] font-['JetBrains_Mono',monospace] uppercase tracking-wider text-[#40566F]">
            <span>Authenticated Sessions</span>
            <Activity className="w-3.5 h-3.5 text-[#FF168B]" />
          </div>
          <div className="text-2xl font-serif text-[#0B2038]">
            {metrics?.total_logins ?? 0}
          </div>
          <div className="text-[11px] text-[#40566F]">
            PBKDF2-HMAC-SHA256 audits
          </div>
        </div>
      </div>

      {/* User Management Registry Table */}
      <div className="bg-white border border-[#C9E7FF]">
        {/* Controls Bar */}
        <div className="p-4 border-b border-[#C9E7FF] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#40566F]" />
            <input
              type="text"
              placeholder="Search by investigator name, email, institution, or User ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full text-xs pl-8 pr-3 py-1.5 border border-[#C9E7FF] outline-none"
            />
          </form>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-['JetBrains_Mono',monospace] uppercase tracking-wider text-[#40566F]">
              Status:
            </span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs py-1.5 px-2.5 border border-[#C9E7FF] bg-white outline-none cursor-pointer"
            >
              <option value="">All Accounts</option>
              <option value="active">Active Only</option>
              <option value="disabled">Disabled Only</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#C9E7FF] bg-[#C9E7FF] text-[#40566F] font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider">
                <th className="py-3 px-4">User ID</th>
                <th className="py-3 px-4">Investigator &amp; Institution</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Verified</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Logins</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAF1FA]">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-[#C9E7FF] transition-colors">
                  <td className="py-3 px-4 font-['JetBrains_Mono',monospace] font-semibold text-[#FF168B]">
                    {u.user_id}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#0B2038]">{u.name}</div>
                    <div className="text-[11px] text-[#40566F]">
                      {u.email} · {u.institution || 'Independent Medical Institute'}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className="px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider"
                      style={{
                        backgroundColor: u.role === 'admin' ? '#C9E7FF' : '#F8E6F7',
                        color: u.role === 'admin' ? '#D50078' : '#FF168B',
                        border: `1px solid ${u.role === 'admin' ? '#00D9F5' : '#F5A6D6'}`,
                      }}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    {u.email_verified ? (
                      <span className="inline-flex items-center gap-1 text-[10px] text-[#FF168B]">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Verified</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] text-[#40566F]">
                        <Clock className="w-3 h-3" />
                        <span>Pending</span>
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-block px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase ${
                        u.account_status === 'disabled'
                          ? 'bg-[#FDE7F3] text-[#D50078] border border-[#00D9F5]'
                          : 'bg-[#F8E6F7] text-[#FF168B] border border-[#F5A6D6]'
                      }`}
                    >
                      {u.account_status || 'active'}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-['JetBrains_Mono',monospace]">
                    {u.login_count || 0}
                  </td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      onClick={() => handleInspectUser(u.id)}
                      className="text-[11px] text-[#FF168B] hover:underline cursor-pointer"
                    >
                      Audit
                    </button>
                    <button
                      onClick={() => handleToggleStatus(u)}
                      className={`text-[11px] hover:underline cursor-pointer ${
                        u.account_status === 'disabled' ? 'text-[#FF168B]' : 'text-[#D50078]'
                      }`}
                    >
                      {u.account_status === 'disabled' ? 'Enable' : 'Disable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Individual User Audit Modal / Inspection Drawer */}
      {selectedUserDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2038]/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl bg-white border border-[#C9E7FF] p-6 max-h-[90vh] overflow-y-auto space-y-5 shadow-xl text-left">
            <div className="flex items-center justify-between pb-3 border-b border-[#C9E7FF]">
              <div>
                <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#FF168B]">
                  Account Audit Dossier
                </span>
                <h3 className="text-xl font-serif text-[#0B2038]">
                  {selectedUserDetail.name} ({selectedUserDetail.user_id})
                </h3>
              </div>
              <button
                onClick={() => setSelectedUserDetail(null)}
                className="nd-btn-outline cursor-pointer"
              >
                Close
              </button>
            </div>

            {/* Quick Specs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-[#C9E7FF] p-4 border border-[#C9E7FF]">
              <div>
                <span className="text-[#40566F] block text-[10px]">Email:</span>
                <strong>{selectedUserDetail.email}</strong>
              </div>
              <div>
                <span className="text-[#40566F] block text-[10px]">Institution:</span>
                <span>{selectedUserDetail.institution}</span>
              </div>
              <div>
                <span className="text-[#40566F] block text-[10px]">Role:</span>
                <div className="flex gap-1 mt-0.5">
                  {(['researcher', 'admin', 'demo'] as const).map((r) => (
                    <button
                      key={r}
                      onClick={() => handleRoleChange(selectedUserDetail, r)}
                      className={`px-1.5 py-0.5 text-[9px] font-mono uppercase cursor-pointer ${
                        selectedUserDetail.role === r
                          ? 'bg-[#FF168B] text-white'
                          : 'bg-white border border-[#C9E7FF] text-[#0B2038]'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent Login History */}
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#FF168B] font-mono mb-2">
                Recent Login Attempts &amp; Sessions
              </h4>
              <div className="border border-[#C9E7FF] divide-y divide-[#EAF1FA] text-xs max-h-36 overflow-y-auto">
                {(selectedUserDetail.login_history || []).map((lh: any) => (
                  <div key={lh.id} className="p-2.5 flex items-center justify-between">
                    <div>
                      <span
                        className={`font-mono text-[9px] px-1.5 py-0.5 mr-2 ${
                          lh.outcome === 'SUCCESS' ? 'bg-[#F8E6F7] text-[#FF168B]' : 'bg-[#FDE7F3] text-[#D50078]'
                        }`}
                      >
                        {lh.outcome}
                      </span>
                      <span className="text-[#40566F] text-[11px]">{lh.ip_address || 'Local IP'}</span>
                    </div>
                    <span className="text-[10px] font-mono text-[#40566F]">{lh.timestamp}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Email Activity History */}
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#FF168B] font-mono mb-2">
                Automated SMTP Dispatches
              </h4>
              <div className="border border-[#C9E7FF] divide-y divide-[#EAF1FA] text-xs max-h-36 overflow-y-auto">
                {(selectedUserDetail.email_activity || []).map((ea: any) => (
                  <div key={ea.id} className="p-2.5 flex items-center justify-between">
                    <div>
                      <span
                        className={`font-mono text-[9px] px-1.5 py-0.5 mr-2 ${
                          ea.delivery_status === 'SENT' ? 'bg-[#F8E6F7] text-[#FF168B]' : 'bg-[#FDE7F3] text-[#D50078]'
                        }`}
                      >
                        {ea.delivery_status}
                      </span>
                      <span className="font-medium">{ea.subject}</span>
                    </div>
                    <span className="text-[10px] font-mono text-[#40566F]">{ea.sent_at}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
