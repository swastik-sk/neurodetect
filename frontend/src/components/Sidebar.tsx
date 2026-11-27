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
} from 'lucide-react';
import type { PageView } from '../types';
import { NeuroLogo } from './NeuroLogo';
import type { User } from '../api/client';

interface SidebarProps {
  currentPage: PageView;
  onNavigate: (page: PageView) => void;
  onLogout: () => void;
  user?: User | null;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  onNavigate,
  onLogout,
  user,
}) => {
  const navItems = [
    { id: 'dashboard' as PageView, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'analysis' as PageView, label: 'EEG Analysis', icon: Brain, badge: 'Pipeline' },
    { id: 'visualization' as PageView, label: 'Signal Waves', icon: Activity },
    { id: 'results' as PageView, label: 'Latest Results', icon: FileText },
    { id: 'patients' as PageView, label: 'Cohort Registry', icon: Users },
    { id: 'history' as PageView, label: 'Record Archive', icon: History },
    { id: 'about' as PageView, label: 'Method & Ethics', icon: FileText },
    { id: 'settings' as PageView, label: 'Parameters', icon: Settings },
  ];

  return (
    <aside
      className="w-64 flex flex-col h-screen sticky top-0 select-none z-30 shrink-0"
      style={{
        backgroundColor: '#FAF9F6',
        borderRight: '1px solid #E2DDD5',
        color: '#353A36',
        fontFamily: "'Inter', sans-serif",
      }}
    >
      {/* Brand Header */}
      <div
        className="px-5 py-4 flex items-center justify-between"
        style={{ borderBottom: '1px solid #E2DDD5' }}
      >
        <button
          onClick={() => onNavigate('landing')}
          className="flex items-center text-left hover:opacity-85 transition-opacity cursor-pointer"
        >
          <NeuroLogo size="sm" theme="light" />
        </button>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div
          className="text-[9px] uppercase tracking-[0.2em] px-3 mb-2.5 font-['JetBrains_Mono',monospace]"
          style={{ color: '#789483' }}
        >
          Clinical Platform
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className="w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer text-left"
              style={{
                fontFamily: "'Inter', sans-serif",
                color: isActive ? '#353A36' : '#6F7570',
                backgroundColor: isActive ? '#E3EBE4' : 'transparent',
                borderLeft: isActive ? '3px solid #5D8277' : '3px solid transparent',
                fontWeight: isActive ? 500 : 400,
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.backgroundColor = '#F2EFE9';
                  e.currentTarget.style.color = '#353A36';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.backgroundColor = 'transparent';
                  e.currentTarget.style.color = '#6F7570';
                }
              }}
            >
              <div className="flex items-center gap-2.5">
                <Icon
                  className="w-4 h-4"
                  style={{
                    color: isActive ? '#5D8277' : '#858983',
                  }}
                />
                <span className="tracking-[-0.01em]">{item.label}</span>
              </div>
              {item.badge && (
                <span
                  className="text-[8px] font-['JetBrains_Mono',monospace] uppercase tracking-wider px-1.5 py-0.5 rounded-[1px]"
                  style={{
                    backgroundColor: isActive ? '#5D8277' : '#E3EBE4',
                    color: isActive ? '#FFFFFF' : '#5D8277',
                    border: '1px solid rgba(93, 130, 119, 0.3)',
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
        style={{ borderTop: '1px solid #E2DDD5' }}
      >
        <div
          className="p-3 flex items-center justify-between"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2DDD5',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-7 h-7 flex items-center justify-center text-[11px] font-semibold font-['JetBrains_Mono',monospace] shrink-0"
              style={{
                backgroundColor: '#E3EBE4',
                color: '#5D8277',
                border: '1px solid #D1DCD3',
              }}
            >
              {user?.name ? user.name[0].toUpperCase() : 'R'}
            </div>
            <div className="min-w-0">
              <p
                className="text-xs font-medium truncate"
                style={{ color: '#353A36' }}
              >
                {user?.name ?? 'Dr. S. Vance'}
              </p>
              <p
                className="text-[10px] font-['JetBrains_Mono',monospace] truncate"
                style={{ color: '#858983' }}
              >
                {user?.email ?? 'Clinical Research'}
              </p>
            </div>
          </div>
          <button
            onClick={onLogout}
            title="Sign out of station"
            className="p-1.5 transition-colors cursor-pointer shrink-0"
            style={{ color: '#858983' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#DDA6A0';
              e.currentTarget.style.backgroundColor = '#FDF3F2';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#858983';
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
};
