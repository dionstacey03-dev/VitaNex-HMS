import React, { useState, useEffect, useRef } from 'react';
import { 
  Bell, Moon, Sun, Search, User, ShieldAlert, LogOut, CheckCircle2, 
  AlertTriangle, PhoneCall, ChevronDown, Check, Sparkles
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { api } from '../services/api';
import { Notification } from '../types';

export const Navbar: React.FC<{ onMenuToggle: () => void }> = ({ onMenuToggle }) => {
  const { user, role, logout, switchRole } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isRoleMenuOpen, setIsRoleMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const notifRef = useRef<HTMLDivElement>(null);
  const roleRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    try {
      const data = await api.getNotifications();
      setNotifications(data);
      const countRes = await api.getUnreadNotificationsCount();
      setUnreadCount(countRes.unread_count);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 20000);
    return () => clearInterval(interval);
  }, []);

  // Close menus on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setIsNotifOpen(false);
      if (roleRef.current && !roleRef.current.contains(e.target as Node)) setIsRoleMenuOpen(false);
      if (userRef.current && !userRef.current.contains(e.target as Node)) setIsUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch {
      // ignore
    }
  };

  const rolesList = [
    { id: 'super_admin', label: 'Super Administrator', subtitle: 'N. Perera' },
    { id: 'hospital_admin', label: 'Hospital Administrator', subtitle: 'S. Fernando' },
    { id: 'doctor', label: 'Doctor / Cardiologist', subtitle: 'Dr. A. Perera' },
    { id: 'nurse', label: 'Registered Nurse (ER)', subtitle: 'N. Jayasinghe, RN' },
    { id: 'receptionist', label: 'Front Desk Receptionist', subtitle: 'K. Silva' },
    { id: 'pharmacist', label: 'Chief Pharmacist', subtitle: 'D. Fernando, Pharmacist' },
    { id: 'lab_technician', label: 'Laboratory Tech', subtitle: 'R. Perera, Lab Technologist' },
    { id: 'radiology_technician', label: 'Radiology Tech', subtitle: 'S. Bandara, Radiographer' },
    { id: 'accountant', label: 'Hospital Accountant', subtitle: 'M. Jayawardena, Accountant' },
  ];

  return (
    <header className={`sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b backdrop-blur-md px-4 sm:px-6 transition-colors ${theme === 'dark' ? 'border-[#24324B] bg-[#0D172B]/95 text-slate-100' : 'border-slate-200/80 bg-white/90 text-slate-800'}`}>
      {/* Left: Mobile Menu + Hospital Brand */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuToggle}
          className="lg:hidden p-2 rounded-xl text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-navy-750 transition-colors"
          aria-label="Toggle navigation menu"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div className="hidden sm:flex items-center gap-2 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Demo Environment</span>
        </div>

        <div className="hidden md:flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 font-semibold bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-2.5 py-1 rounded-full">
          <PhoneCall className="w-3.5 h-3.5" />
          <span>Ambulance: 1990 · Suwa Seriya</span>
        </div>
      </div>

      {/* Center: Global Search Bar */}
      <div className="flex-1 max-w-md mx-4 hidden lg:block">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search patients, medical records, invoices... (Press / to focus)"
            className="w-full pl-9 pr-4 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-vitanex-500/40 focus:border-vitanex-500 transition-all placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Role Switcher Pill (Evaluator Convenience) */}
        <div className="relative" ref={roleRef}>
          <button
            onClick={() => setIsRoleMenuOpen(!isRoleMenuOpen)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-vitanex-50 text-vitanex-700 dark:bg-vitanex-950/50 dark:text-vitanex-300 border border-vitanex-200 dark:border-vitanex-800 hover:bg-vitanex-100 dark:hover:bg-vitanex-900 transition-colors shadow-sm"
            title="Switch demo role to experience different hospital permissions"
          >
            <Sparkles className="w-3.5 h-3.5 text-vitanex-500" />
            <span className="capitalize">{role.replace('_', ' ')}</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          {isRoleMenuOpen && (
            <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-navy-800 shadow-2xl border border-slate-200 dark:border-navy-700 p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3 py-2 border-b border-slate-100 dark:border-navy-700">
                <p className="text-xs font-bold text-navy-800 dark:text-white uppercase tracking-wider">
                  Switch Active Role
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Instantly test role-based access control and modules
                </p>
              </div>
              <div className="max-h-64 overflow-y-auto mt-1 space-y-1">
                {rolesList.map(r => (
                  <button
                    key={r.id}
                    onClick={async () => {
                      setIsRoleMenuOpen(false);
                      await switchRole(r.id);
                    }}
                    className={`w-full flex items-center justify-between text-left px-3 py-2 rounded-xl text-xs transition-colors ${
                      role === r.id
                        ? 'bg-vitanex-500 text-white font-bold'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-700'
                    }`}
                  >
                    <div>
                      <p>{r.label}</p>
                      <p className={`text-[10px] ${role === r.id ? 'text-vitanex-100' : 'text-slate-400'}`}>
                        {r.subtitle}
                      </p>
                    </div>
                    {role === r.id && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Accessible Light / Dark Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 px-2.5 py-2 text-slate-600 dark:text-slate-200 shadow-sm hover:bg-slate-50 dark:hover:bg-navy-700 hover:border-vitanex-300 dark:hover:border-vitanex-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-vitanex-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-navy-900 transition-colors"
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          aria-pressed={theme === 'dark'}
          title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} mode`}
        >
          {theme === 'light'
            ? <Moon className="w-4 h-4" aria-hidden="true" />
            : <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />}
          <span className="hidden sm:inline text-xs font-semibold">{theme === 'light' ? 'Dark mode' : 'Light mode'}</span>
        </button>

        {/* Notifications Bell */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setIsNotifOpen(!isNotifOpen)}
            className="relative p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-navy-700 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white ring-2 ring-white dark:ring-navy-800">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {isNotifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-navy-800 shadow-2xl border border-slate-200 dark:border-navy-700 p-3 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-navy-700">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-navy-800 dark:text-white uppercase tracking-wider">
                    Notifications
                  </h4>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 text-[10px] font-bold">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-[11px] text-vitanex-600 dark:text-vitanex-400 hover:underline font-medium"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-navy-700 mt-1">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    No new notifications
                  </div>
                ) : (
                  notifications.map(n => (
                    <div
                      key={n.id}
                      className={`p-3 text-xs transition-colors rounded-xl ${
                        n.is_read ? 'opacity-70' : 'bg-vitanex-50/50 dark:bg-vitanex-950/30'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          {n.priority === 'critical' ? (
                            <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 text-vitanex-500 shrink-0 mt-0.5" />
                          )}
                          <div>
                            <p className="font-semibold text-navy-800 dark:text-white">
                              {n.title}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-normal">
                              {n.message}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Menu */}
        <div className="relative" ref={userRef}>
          <button
            onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
            className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-navy-700 transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-vitanex-600 to-teal-400 flex items-center justify-center text-white font-bold text-xs shadow-sm">
              {user?.full_name ? user.full_name.charAt(0) : 'U'}
            </div>
            <div className="hidden xl:block text-left">
              <p className="text-xs font-bold text-navy-800 dark:text-white leading-tight">
                {user?.full_name || 'Staff Member'}
              </p>
              <p className="text-[10px] text-slate-400 capitalize">
                {role.replace('_', ' ')}
              </p>
            </div>
          </button>

          {isUserMenuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-navy-800 shadow-2xl border border-slate-200 dark:border-navy-700 p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3 py-2 border-b border-slate-100 dark:border-navy-700">
                <p className="text-xs font-bold text-navy-800 dark:text-white">
                  {user?.full_name}
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  {user?.email}
                </p>
              </div>
              <div className="mt-1 space-y-1">
                <button
                  onClick={logout}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors font-medium"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Log Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
