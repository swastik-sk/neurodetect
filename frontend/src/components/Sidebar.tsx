import React from 'react';
import {
  Activity,
  LayoutDashboard,
  Brain,
  Users,
  History,
  FileText,
  Settings,
  LogOut,
  X,
  ShieldCheck,
} from 'lucide-react';
import type { PageView } from '../types';
import { NeuroLogo } from './NeuroLogo';
import type { User } from '../api/client';

interface SidebarProps {
  currentPage: PageView;
  onNavigate: (page: PageView) => void;
  onLogout: () => void;
  user?: User | null;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  onNavigate,
  onLogout,
  user,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const navItems = [
    { id: 'dashboard' as PageView, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'analysis' as PageView, label: 'EEG Analysis', icon: Brain, badge: 'Pipeline' },
    { id: 'visualization' as PageView, label: 'Signal Waves', icon: Activity },
    { id: 'results' as PageView, label: 'Latest Results', icon: FileText },
    { id: 'patients' as PageView, label: 'Cohort Registry', icon: Users },
    { id: 'history' as PageView, label: 'Record Archive', icon: History },
    ...(user?.role === 'admin'
      ? [{ id: 'admin' as PageView, label: 'User Governance', icon: ShieldCheck, badge: 'Admin' }]
      : []),
    { id: 'about' as PageView, label: 'Method & Ethics', icon: FileText },
    { id: 'settings' as PageView, label: 'Parameters', icon: Settings },
  ];

  const handleItemClick = (id: PageView) => {
    onNavigate(id);
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#302D2A]/40 backdrop-blur-xs md:hidden"
          onClick={onCloseMobile}
        />
      )}

      {/* Sidebar Container (Responsive: Drawer on <md, Static on md+) */}
      <aside
        className={`fixed md:sticky top-0 left-0 h-screen w-64 flex flex-col select-none z-50 md:z-30 shrink-0 transition-transform duration-250 ease-in-out md:translate-x-0 ${
          mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
        style={{
          backgroundColor: '#EAE2D5',
          borderRight: '1px solid #DED5C9',
          color: '#302D2A',
          fontFamily: "'Inter', sans-serif",
        }}
      >
        {/* Brand Header */}
        <div
          className="px-5 py-4 flex items-center justify-between"
          style={{ borderBottom: '1px solid #DED5C9' }}
        >
          <button
            onClick={() => handleItemClick('landing')}
            className="flex items-center text-left hover:opacity-85 transition-opacity cursor-pointer"
          >
            <NeuroLogo size="sm" theme="light" />
          </button>

          {/* Close button for mobile drawer */}
          <button
            onClick={onCloseMobile}
            className="md:hidden p-1 text-[#81766D] hover:text-[#302D2A] cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <div
            className="text-[9px] uppercase tracking-[0.2em] px-3 mb-2.5 font-['JetBrains_Mono',monospace]"
            style={{ color: '#C77B61' }}
          >
            Clinical Platform
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleItemClick(item.id)}
                className="w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer text-left"
                style={{
                  fontFamily: "'Inter', sans-serif",
                  color: isActive ? '#302D2A' : '#81766D',
                  backgroundColor: isActive ? '#F4E8E2' : 'transparent',
                  borderLeft: isActive ? '3px solid #C77B61' : '3px solid transparent',
                  fontWeight: isActive ? 500 : 400,
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = '#EAE2D5';
                    e.currentTarget.style.color = '#302D2A';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.color = '#81766D';
                  }
                }}
              >
                <div className="flex items-center gap-2.5">
                  <Icon
                    className="w-4 h-4"
                    style={{
                      color: isActive ? '#C77B61' : '#81766D',
                    }}
                  />
                  <span className="tracking-[-0.01em]">{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className="text-[8px] font-['JetBrains_Mono',monospace] uppercase tracking-wider px-1.5 py-0.5 rounded-[1px]"
                    style={{
                      backgroundColor: isActive ? '#C77B61' : '#F4E8E2',
                      color: isActive ? '#FFFCF6' : '#C77B61',
                      border: '1px solid rgba(199, 123, 97, 0.3)',
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* User Session Footer */}
        <div
          className="p-3"
          style={{ borderTop: '1px solid #DED5C9' }}
        >
          <div
            className="p-3 flex items-center justify-between"
            style={{
              backgroundColor: '#FFFCF6',
              border: '1px solid #DED5C9',
            }}
          >
            <div
              onClick={() => handleItemClick('profile')}
              className="flex items-center gap-2.5 min-w-0 cursor-pointer hover:opacity-80 transition-opacity"
              title="View Investigator Profile"
            >
              <div
                className="w-7 h-7 flex items-center justify-center text-[11px] font-semibold font-['JetBrains_Mono',monospace] shrink-0"
                style={{
                  backgroundColor: '#F4E8E2',
                  color: '#C77B61',
                  border: '1px solid #E6CEC6',
                }}
              >
                {user?.name ? user.name[0].toUpperCase() : 'R'}
              </div>
              <div className="min-w-0">
                <p
                  className="text-xs font-medium truncate"
                  style={{ color: '#302D2A' }}
                >
                  {user?.name ?? 'Dr. S. Vance'}
                </p>
                <p
                  className="text-[10px] font-['JetBrains_Mono',monospace] truncate"
                  style={{ color: '#81766D' }}
                >
                  {user?.user_id ? `${user.user_id} · Profile` : 'Clinical Research'}
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                onLogout();
                if (onCloseMobile) onCloseMobile();
              }}
              title="Sign out of station"
              className="p-1.5 transition-colors cursor-pointer shrink-0"
              style={{ color: '#81766D' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#D9A69A';
                e.currentTarget.style.backgroundColor = '#F9EBE8';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#81766D';
                e.currentTarget.style.backgroundColor = 'transparent';
              }}
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
