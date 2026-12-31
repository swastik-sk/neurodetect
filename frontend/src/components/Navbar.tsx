import React, { useState } from 'react';
import { Search, Bell, Calendar, ChevronDown, CheckCircle2, AlertCircle, Info, Menu } from 'lucide-react';
import type { User } from '../api/client';

interface NavbarProps {
  pageTitle: string;
  onSearch?: (query: string) => void;
  user?: User | null;
  onToggleMobileMenu?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ pageTitle, onSearch, user, onToggleMobileMenu }) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchValue, setSearchValue] = useState('');

  const notifications = [
    {
      id: 1,
      title: 'Batch Analysis Finished',
      desc: '16-channel resting EEG for SUB-OASIS-401 completed.',
      time: '12m ago',
      type: 'success',
    },
    {
      id: 2,
      title: 'Spectral Slowing Flag',
      desc: 'Significant theta elevation identified in SUB-OASIS-389.',
      time: '1h ago',
      type: 'alert',
    },
    {
      id: 3,
      title: 'Model Update Available',
      desc: 'Candidate Random Forest v2.2 ready for validation review.',
      time: '4h ago',
      type: 'info',
    },
  ];

  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <header
      className="h-14 sm:h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-20 select-none"
      style={{
        backgroundColor: '#E5F0FF',
        borderBottom: '1px solid #DCE7F3',
        color: '#102638',
      }}
    >
      {/* Mobile Hamburger & Page Title & Breadcrumb */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="md:hidden p-1.5 -ml-1 text-[#102638] hover:bg-[#FDF2F8] transition-colors rounded-[2px] cursor-pointer"
            title="Open navigation menu"
            aria-label="Toggle navigation drawer"
          >
            <Menu className="w-5 h-5 text-[#102638]" />
          </button>
        )}
        <span
          className="hidden xs:inline-block text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace]"
          style={{ color: '#E83E91' }}
        >
          PLATFORM
        </span>
        <span className="hidden xs:inline-block" style={{ width: '12px', height: '1px', backgroundColor: '#DCE7F3' }} />
        <h1
          className="text-base sm:text-lg font-normal tracking-[-0.01em] truncate"
          style={{ fontFamily: "'Cormorant Garamond', serif", color: '#102638' }}
        >
          {pageTitle}
        </h1>
        <span
          className="hidden sm:inline-block px-2 py-0.5 text-[8px] font-['JetBrains_Mono',monospace] uppercase tracking-wider shrink-0"
          style={{
            border: '1px solid #FBCFE8',
            color: '#E83E91',
            backgroundColor: '#FDF2F8',
          }}
        >
          Research Protocol
        </span>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 sm:gap-3.5">
        {/* Search Bar */}
        <div className="relative hidden md:block w-56">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: '#64748B' }} />
          <input
            type="text"
            placeholder="Search records, subjects..."
            value={searchValue}
            onChange={(e) => {
              setSearchValue(e.target.value);
              onSearch?.(e.target.value);
            }}
            className="w-full pl-8 pr-3 py-1.5 text-xs text-[#102638] placeholder-[#64748B] transition-colors"
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #DCE7F3',
              fontFamily: "'Inter', sans-serif",
              outline: 'none',
            }}
            onFocus={(e) => (e.currentTarget.style.borderColor = '#E83E91')}
            onBlur={(e) => (e.currentTarget.style.borderColor = '#DCE7F3')}
          />
        </div>

        {/* Date Stamp */}
        <div
          className="hidden lg:flex items-center gap-1.5 text-[10px] font-['JetBrains_Mono',monospace] px-2.5 py-1"
          style={{
            backgroundColor: '#F1F5F9',
            border: '1px solid #DCE7F3',
            color: '#64748B',
          }}
        >
          <Calendar className="w-3 h-3 text-[#E83E91]" />
          <span>{currentDate}</span>
        </div>

        {/* Live Python Inference Engine Status Pill */}
        <div
          className="flex items-center gap-1.5 px-2 py-1 text-[8px] sm:text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider shrink-0"
          style={{
            backgroundColor: '#FDF2F8',
            border: '1px solid #FBCFE8',
            color: '#E83E91',
          }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full animate-pulse"
            style={{ backgroundColor: '#E83E91' }}
          />
          <span className="hidden xs:inline">API 8000</span>
          <span>LIVE</span>
        </div>

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-1.5 sm:p-2 transition-colors relative cursor-pointer"
            style={{
              border: '1px solid #DCE7F3',
              backgroundColor: showNotifications ? '#FDF2F8' : '#FFFFFF',
              color: '#102638',
            }}
            title="Notifications"
          >
            <Bell className="w-3.5 h-3.5" />
            <span
              className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: '#56C6D8' }}
            />
          </button>

          {showNotifications && (
            <div
              className="absolute right-0 mt-2 w-72 sm:w-80 shadow-md py-2 z-50 animate-in fade-in duration-100"
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #DCE7F3',
              }}
            >
              <div
                className="px-3 py-2 flex items-center justify-between"
                style={{ borderBottom: '1px solid #DCE7F3' }}
              >
                <span
                  className="text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-[0.16em]"
                  style={{ color: '#E83E91' }}
                >
                  System Notifications
                </span>
                <span className="text-[10px] text-[#64748B]">3 Unread</span>
              </div>
              <div className="divide-y divide-[#F1F5F9] max-h-64 overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-3 transition-colors cursor-pointer hover:bg-[#E5F0FF]"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5">
                        {n.type === 'success' && <CheckCircle2 className="w-3 h-3 text-[#E83E91]" />}
                        {n.type === 'alert' && <AlertCircle className="w-3 h-3 text-[#56C6D8]" />}
                        {n.type === 'info' && <Info className="w-3 h-3 text-[#56C6D8]" />}
                        <span className="text-xs font-medium text-[#102638]">{n.title}</span>
                      </div>
                      <span className="text-[9px] font-['JetBrains_Mono',monospace] text-[#64748B]">{n.time}</span>
                    </div>
                    <p className="text-[11px] text-[#64748B] pl-4 leading-relaxed">{n.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
