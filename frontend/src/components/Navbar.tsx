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
        backgroundColor: '#EAE2D5',
        borderBottom: '1px solid #DED5C9',
        color: '#302D2A',
      }}
    >
      {/* Mobile Hamburger & Page Title & Breadcrumb */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="md:hidden p-1.5 -ml-1 text-[#302D2A] hover:bg-[#F4E8E2] transition-colors rounded-[2px] cursor-pointer"
            title="Open navigation menu"
            aria-label="Toggle navigation drawer"
          >
            <Menu className="w-5 h-5 text-[#302D2A]" />
          </button>
        )}
        <span
          className="hidden xs:inline-block text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace]"
          style={{ color: '#C77B61' }}
        >
          PLATFORM
        </span>
        <span className="hidden xs:inline-block" style={{ width: '12px', height: '1px', backgroundColor: '#DED5C9' }} />
        <h1
          className="text-base sm:text-lg font-normal tracking-[-0.01em] truncate"
          style={{ fontFamily: "'Cormorant Garamond', serif", color: '#302D2A' }}
        >
          {pageTitle}
        </h1>
        <span
          className="hidden sm:inline-block px-2 py-0.5 text-[8px] font-['JetBrains_Mono',monospace] uppercase tracking-wider shrink-0"
          style={{
            border: '1px solid #E6CEC6',
            color: '#C77B61',
            backgroundColor: '#F4E8E2',
          }}
        >
          Research Protocol
        </span>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 sm:gap-3.5">
        {/* Search Bar */}
        <div className="relative hidden md:block w-56">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: '#81766D' }} />
          <input
            type="text"
            placeholder="Search records, subjects..."
            value={searchValue}
            onChange={(e) => {
              setSearchValue(e.target.value);
              onSearch?.(e.target.value);
            }}
            className="w-full pl-8 pr-3 py-1.5 text-xs text-[#302D2A] placeholder-[#81766D] transition-colors"
            style={{
              backgroundColor: '#FFFCF6',
              border: '1px solid #DED5C9',
              fontFamily: "'Inter', sans-serif",
              outline: 'none',
            }}
            onFocus={(e) => (e.currentTarget.style.borderColor = '#C77B61')}
            onBlur={(e) => (e.currentTarget.style.borderColor = '#DED5C9')}
          />
        </div>

        {/* Date Stamp */}
        <div
          className="hidden lg:flex items-center gap-1.5 text-[10px] font-['JetBrains_Mono',monospace] px-2.5 py-1"
          style={{
            backgroundColor: '#F7F3EA',
            border: '1px solid #DED5C9',
            color: '#81766D',
          }}
        >
          <Calendar className="w-3 h-3 text-[#C77B61]" />
          <span>{currentDate}</span>
        </div>

        {/* Live Python Inference Engine Status Pill */}
        <div
          className="flex items-center gap-1.5 px-2 py-1 text-[8px] sm:text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider shrink-0"
          style={{
            backgroundColor: '#F4E8E2',
            border: '1px solid #E6CEC6',
            color: '#C77B61',
          }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full animate-pulse"
            style={{ backgroundColor: '#C77B61' }}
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
              border: '1px solid #DED5C9',
              backgroundColor: showNotifications ? '#F4E8E2' : '#FFFCF6',
              color: '#302D2A',
            }}
            title="Notifications"
          >
            <Bell className="w-3.5 h-3.5" />
            <span
              className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: '#D9A69A' }}
            />
          </button>

          {showNotifications && (
            <div
              className="absolute right-0 mt-2 w-72 sm:w-80 shadow-md py-2 z-50 animate-in fade-in duration-100"
              style={{
                backgroundColor: '#FFFCF6',
                border: '1px solid #DED5C9',
              }}
            >
              <div
                className="px-3 py-2 flex items-center justify-between"
                style={{ borderBottom: '1px solid #DED5C9' }}
              >
                <span
                  className="text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-[0.16em]"
                  style={{ color: '#C77B61' }}
                >
                  System Notifications
                </span>
                <span className="text-[10px] text-[#81766D]">3 Unread</span>
              </div>
              <div className="divide-y divide-[#F7F3EA] max-h-64 overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-3 transition-colors cursor-pointer hover:bg-[#EAE2D5]"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5">
                        {n.type === 'success' && <CheckCircle2 className="w-3 h-3 text-[#C77B61]" />}
                        {n.type === 'alert' && <AlertCircle className="w-3 h-3 text-[#D9A69A]" />}
                        {n.type === 'info' && <Info className="w-3 h-3 text-[#D9A69A]" />}
                        <span className="text-xs font-medium text-[#302D2A]">{n.title}</span>
                      </div>
                      <span className="text-[9px] font-['JetBrains_Mono',monospace] text-[#81766D]">{n.time}</span>
                    </div>
                    <p className="text-[11px] text-[#81766D] pl-4 leading-relaxed">{n.desc}</p>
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
