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
        backgroundColor: '#FAF9F6',
        borderBottom: '1px solid #E2DDD5',
        color: '#353A36',
      }}
    >
      {/* Mobile Hamburger & Page Title & Breadcrumb */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="md:hidden p-1.5 -ml-1 text-[#353A36] hover:bg-[#E3EBE4] transition-colors rounded-[2px] cursor-pointer"
            title="Open navigation menu"
            aria-label="Toggle navigation drawer"
          >
            <Menu className="w-5 h-5 text-[#353A36]" />
          </button>
        )}
        <span
          className="hidden xs:inline-block text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace]"
          style={{ color: '#789483' }}
        >
          PLATFORM
        </span>
        <span className="hidden xs:inline-block" style={{ width: '12px', height: '1px', backgroundColor: '#D9D4CB' }} />
        <h1
          className="text-base sm:text-lg font-normal tracking-[-0.01em] truncate"
          style={{ fontFamily: "'Cormorant Garamond', serif", color: '#353A36' }}
        >
          {pageTitle}
        </h1>
        <span
          className="hidden sm:inline-block px-2 py-0.5 text-[8px] font-['JetBrains_Mono',monospace] uppercase tracking-wider shrink-0"
          style={{
            border: '1px solid #D1DCD3',
            color: '#5D8277',
            backgroundColor: '#E3EBE4',
          }}
        >
          Research Protocol
        </span>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 sm:gap-3.5">
        {/* Search Bar */}
        <div className="relative hidden md:block w-56">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: '#858983' }} />
          <input
            type="text"
            placeholder="Search records, subjects..."
            value={searchValue}
            onChange={(e) => {
              setSearchValue(e.target.value);
              onSearch?.(e.target.value);
            }}
            className="w-full pl-8 pr-3 py-1.5 text-xs text-[#353A36] placeholder-[#858983] transition-colors"
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E2DDD5',
              fontFamily: "'Inter', sans-serif",
              outline: 'none',
            }}
            onFocus={(e) => (e.currentTarget.style.borderColor = '#5D8277')}
            onBlur={(e) => (e.currentTarget.style.borderColor = '#E2DDD5')}
          />
        </div>

        {/* Date Stamp */}
        <div
          className="hidden lg:flex items-center gap-1.5 text-[10px] font-['JetBrains_Mono',monospace] px-2.5 py-1"
          style={{
            backgroundColor: '#F6F4EF',
            border: '1px solid #E2DDD5',
            color: '#858983',
          }}
        >
          <Calendar className="w-3 h-3 text-[#789483]" />
          <span>{currentDate}</span>
        </div>

        {/* Live Python Inference Engine Status Pill */}
        <div
          className="flex items-center gap-1.5 px-2 py-1 text-[8px] sm:text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider shrink-0"
          style={{
            backgroundColor: '#E3EBE4',
            border: '1px solid #D1DCD3',
            color: '#5D8277',
          }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full animate-pulse"
            style={{ backgroundColor: '#5D8277' }}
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
              border: '1px solid #E2DDD5',
              backgroundColor: showNotifications ? '#E3EBE4' : '#FFFFFF',
              color: '#353A36',
            }}
            title="Notifications"
          >
            <Bell className="w-3.5 h-3.5" />
            <span
              className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: '#DDA6A0' }}
            />
          </button>

          {showNotifications && (
            <div
              className="absolute right-0 mt-2 w-72 sm:w-80 shadow-md py-2 z-50 animate-in fade-in duration-100"
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E2DDD5',
              }}
            >
              <div
                className="px-3 py-2 flex items-center justify-between"
                style={{ borderBottom: '1px solid #E2DDD5' }}
              >
                <span
                  className="text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-[0.16em]"
                  style={{ color: '#789483' }}
                >
                  System Notifications
                </span>
                <span className="text-[10px] text-[#858983]">3 Unread</span>
              </div>
              <div className="divide-y divide-[#F6F4EF] max-h-64 overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-3 transition-colors cursor-pointer hover:bg-[#FAF9F6]"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5">
                        {n.type === 'success' && <CheckCircle2 className="w-3 h-3 text-[#5D8277]" />}
                        {n.type === 'alert' && <AlertCircle className="w-3 h-3 text-[#DDA6A0]" />}
                        {n.type === 'info' && <Info className="w-3 h-3 text-[#B9A9CF]" />}
                        <span className="text-xs font-medium text-[#353A36]">{n.title}</span>
                      </div>
                      <span className="text-[9px] font-['JetBrains_Mono',monospace] text-[#858983]">{n.time}</span>
                    </div>
                    <p className="text-[11px] text-[#858983] pl-4 leading-relaxed">{n.desc}</p>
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
