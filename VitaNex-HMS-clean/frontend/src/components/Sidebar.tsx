import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, Users, Calendar, Clock, Bed, AlertTriangle, 
  FileText, FlaskConical, Scan, Pill, Receipt, Package, 
  Stethoscope, Building2, BarChart3, Settings, ShieldCheck,
  ChevronLeft, ChevronRight, Activity
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onMobileClose,
}) => {
  const { role } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const navSections = [
    {
      title: 'Clinical & Patient Care',
      items: [
        { name: 'Dashboard', to: '/', icon: LayoutDashboard },
        { name: 'Patients', to: '/patients', icon: Users },
        { name: 'Appointments', to: '/appointments', icon: Calendar },
        { name: 'Outpatient (OPD)', to: '/opd', icon: Clock },
        { name: 'Inpatient & Beds', to: '/inpatient', icon: Bed },
        { name: 'Emergency Dept', to: '/emergency', icon: AlertTriangle, badge: 'ER' },
        { name: 'Medical Records', to: '/emr', icon: FileText },
      ],
    },
    {
      title: 'Diagnostics & Pharmacy',
      items: [
        { name: 'Laboratory', to: '/laboratory', icon: FlaskConical },
        { name: 'Radiology & Imaging', to: '/radiology', icon: Scan },
        { name: 'Pharmacy Formulary', to: '/pharmacy', icon: Pill },
      ],
    },
    {
      title: 'Financial & Facilities',
      items: [
        { name: 'Billing & Invoices', to: '/billing', icon: Receipt },
        { name: 'Inventory & Supplies', to: '/inventory', icon: Package },
        { name: 'Doctors & Staff', to: '/staff', icon: Stethoscope },
        { name: 'Departments', to: '/departments', icon: Building2 },
        { name: 'Reports & Analytics', to: '/reports', icon: BarChart3 },
      ],
    },
    {
      title: 'Governance & Security',
      items: [
        { name: 'Hospital Settings', to: '/settings', icon: Settings },
        { name: 'Audit Logs', to: '/audit-logs', icon: ShieldCheck },
      ],
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-navy-950/60 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={onMobileClose}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col border-r transition-all duration-300 ease-in-out ${isDark ? 'border-[#24324B] bg-[#0D172B] text-slate-100' : 'border-slate-200/80 bg-white text-slate-800'} ${
          collapsed ? 'w-20' : 'w-64'
        } ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className={`flex h-16 items-center justify-between border-b px-4 ${isDark ? 'border-[#24324B]' : 'border-slate-200/80'}`}>
          <div className="flex items-center gap-3 overflow-hidden">
            {/* SVG Logo */}
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-vitanex-600 to-teal-400 text-white shadow-md shadow-vitanex-500/20">
              <Activity className="h-6 w-6 animate-pulse" />
            </div>

            {!collapsed && (
              <div className="flex flex-col">
                <span className={`text-base font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-navy-800'}`}>
                  VitaNex <span className="text-vitanex-500">HMS</span>
                </span>
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">
                  Smart Hospital
                </span>
              </div>
            )}
          </div>

          <button
            onClick={onToggleCollapse}
            className={`hidden lg:flex p-1.5 rounded-lg transition-colors ${isDark ? 'text-slate-400 hover:text-white hover:bg-[#1A2942]' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'}`}
            title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {navSections.map(section => (
            <div key={section.title}>
              {!collapsed && (
                <p className={`px-3 text-[10px] font-bold uppercase tracking-wider mb-2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                  {section.title}
                </p>
              )}
              <div className="space-y-1">
                {section.items.map(item => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => onMobileClose()}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all group ${
                          isActive
                            ? 'bg-vitanex-500 text-white shadow-md shadow-vitanex-500/25'
                            : isDark ? 'text-slate-300 hover:bg-[#1A2942] hover:text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-navy-800'
                        } ${collapsed ? 'justify-center px-0' : ''}`
                      }
                      title={collapsed ? item.name : undefined}
                    >
                      <Icon className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
                      {!collapsed && (
                        <div className="flex flex-1 items-center justify-between">
                          <span className="truncate">{item.name}</span>
                          {item.badge && (
                            <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white">
                              {item.badge}
                            </span>
                          )}
                        </div>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Footer info */}
        {!collapsed && (
          <div className={`p-3 border-t text-[11px] text-center ${isDark ? 'border-[#24324B] bg-[#111E34] text-slate-500' : 'border-slate-100 bg-slate-50/50 text-slate-400'}`}>
            <p className={`font-medium ${isDark ? 'text-slate-300' : 'text-slate-500'}`}>VitaNex HMS v1.0</p>
            <p className="text-[10px] text-slate-400">“Smarter Care. Connected Health.”</p>
          </div>
        )}
      </aside>
    </>
  );
};
