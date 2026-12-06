import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { Plus, UserPlus, CalendarPlus, AlertCircle, FilePlus2, X } from 'lucide-react';
import { Modal } from './Modal';
import { api } from '../services/api';

export const Layout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('vitanex_sidebar') === 'collapsed');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isQuickActionOpen, setIsQuickActionOpen] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    localStorage.setItem('vitanex_sidebar', collapsed ? 'collapsed' : 'expanded');
  }, [collapsed]);

  const quickActions = [
    {
      title: 'Register New Patient',
      desc: 'Create patient record with demographics & allergies',
      icon: UserPlus,
      color: 'bg-vitanex-500 text-white',
      action: () => {
        setIsQuickActionOpen(false);
        navigate('/patients?new=true');
      },
    },
    {
      title: 'Book Appointment',
      desc: 'Schedule consultation with doctor availability check',
      icon: CalendarPlus,
      color: 'bg-teal-500 text-white',
      action: () => {
        setIsQuickActionOpen(false);
        navigate('/appointments?new=true');
      },
    },
    {
      title: 'Emergency Triage Admission',
      desc: 'Rapid intake with Level 1-5 triage priority',
      icon: AlertCircle,
      color: 'bg-rose-500 text-white',
      action: () => {
        setIsQuickActionOpen(false);
        navigate('/emergency?new=true');
      },
    },
    {
      title: 'Generate Patient Invoice',
      desc: 'Itemize consultation, lab, pharmacy, and bed charges',
      icon: FilePlus2,
      color: 'bg-purple-500 text-white',
      action: () => {
        setIsQuickActionOpen(false);
        navigate('/billing?new=true');
      },
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-navy-900 transition-colors">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />

      <div className={`flex flex-col min-h-screen transition-all duration-300 ${collapsed ? 'lg:pl-20' : 'lg:pl-64'}`}>
        <Navbar onMenuToggle={() => setMobileOpen(true)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-in fade-in duration-200">
          <Outlet />
        </main>
      </div>

      {/* Floating Quick Action Button */}
      <button
        onClick={() => setIsQuickActionOpen(true)}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 px-4 py-3 rounded-2xl bg-vitanex-600 hover:bg-vitanex-500 text-white font-bold shadow-xl shadow-vitanex-600/30 hover:scale-105 active:scale-95 transition-all"
        title="Quick Hospital Actions"
      >
        <Plus className="w-5 h-5" />
        <span className="hidden sm:inline text-xs font-semibold">Quick Action</span>
      </button>

      {/* Quick Action Modal */}
      <Modal
        isOpen={isQuickActionOpen}
        onClose={() => setIsQuickActionOpen(false)}
        title="Quick Hospital Actions"
        subtitle="Fast-track administrative and clinical intake workflows"
        maxWidth="md"
      >
        <div className="grid grid-cols-1 gap-3 py-2">
          {quickActions.map(qa => {
            const Icon = qa.icon;
            return (
              <button
                key={qa.title}
                onClick={qa.action}
                className="flex items-center gap-4 p-3.5 rounded-xl border border-slate-200 dark:border-navy-700 hover:border-vitanex-500 hover:bg-slate-50 dark:hover:bg-navy-750 text-left transition-all group"
              >
                <div className={`p-3 rounded-xl ${qa.color} shadow-sm group-hover:scale-110 transition-transform`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-navy-800 dark:text-white">
                    {qa.title}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {qa.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </Modal>
    </div>
  );
};
