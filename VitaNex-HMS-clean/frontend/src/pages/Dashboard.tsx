import React, { useEffect, useState } from 'react';
import { 
  Users, Bed, Calendar, Stethoscope, AlertTriangle, FlaskConical, 
  Pill, DollarSign, TrendingUp, Clock, ArrowRight, ShieldAlert,
  Activity, CheckCircle2, RefreshCw
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  BarChart, Bar, PieChart, Pie, Cell, LineChart, Line, Legend 
} from 'recharts';
import { Link } from 'react-router-dom';
import { StatCard } from '../components/StatCard';
import { Badge } from '../components/Badge';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { DashboardStats } from '../types';
import { formatLKR } from '../utils/localization';

export const Dashboard: React.FC = () => {
  const { user, role } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStats = async () => {
    try {
      const data = await api.getDashboardStats();
      setStats(data);
    } catch (err) {
      console.error('Failed to load dashboard stats:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchStats();
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-20 bg-slate-200 dark:bg-navy-800 rounded-2xl w-full" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-32 bg-slate-200 dark:bg-navy-800 rounded-2xl" />
          ))}
        </div>
        <div className="h-80 bg-slate-200 dark:bg-navy-800 rounded-2xl" />
      </div>
    );
  }

  const COLORS = ['#0EA5E9', '#14B8A6', '#F59E0B', '#8B5CF6', '#F43F5E', '#10B981'];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-navy-800 via-navy-700 to-vitanex-900 text-white p-6 sm:p-8 shadow-xl border border-navy-700">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-vitanex-300">
              <Activity className="w-4 h-4 text-vitanex-400 animate-pulse" />
              <span>VitaNex Hospital Operating System • Live Command Center</span>
            </div>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome back, {user?.full_name || 'Healthcare Professional'}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-300 max-w-2xl">
              Logged in as <span className="font-bold text-vitanex-300 capitalize">{role.replace('_', ' ')}</span>. Demonstration workspace configured for Sri Lanka. Metrics reflect records entered into this demo environment.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold backdrop-blur-sm border border-white/10 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh Metrics</span>
            </button>
            <Link
              to="/emergency"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all shadow-lg shadow-rose-600/30"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Emergency Center</span>
            </Link>
          </div>
        </div>

        {/* Ambient Decorative Glow */}
        <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-vitanex-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-16 w-64 h-64 rounded-full bg-teal-500/10 blur-3xl pointer-events-none" />
      </div>

      {/* Critical Alert Ticker (if any low stock or urgent cases) */}
      {(stats?.pharmacy_low_stock_count > 0 || stats?.emergency_cases_count > 0) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs">
          <div className="flex items-center gap-2.5 font-medium">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Operational Alerts:</strong> {stats.emergency_cases_count} patient(s) in Emergency triage. {stats.pharmacy_low_stock_count} medication(s) reached reorder threshold.
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0 font-semibold">
            <Link to="/pharmacy" className="text-vitanex-700 dark:text-vitanex-300 hover:underline">
              Check Pharmacy →
            </Link>
            <Link to="/emergency" className="text-rose-700 dark:text-rose-300 hover:underline">
              View ER →
            </Link>
          </div>
        </div>
      )}

      {/* Metric Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Registered Patients"
          value={stats?.total_patients || 0}
          subtitle="Electronic health records on file"
          icon={Users}
          colorTheme="vitanex"
          trend={{ value: 12.4, isPositive: true }}
        />
        <StatCard
          title="Inpatient Admissions"
          value={`${stats?.active_inpatient_admissions || 0} / ${((stats?.occupied_beds || 0) + (stats?.available_beds || 0))}`}
          subtitle={`${stats?.available_beds || 0} beds currently available`}
          icon={Bed}
          colorTheme="emerald"
          trend={{ value: 4.8, isPositive: true }}
        />
        <StatCard
          title="Today's Appointments"
          value={stats?.today_appointments || 0}
          subtitle="Scheduled across all clinics"
          icon={Calendar}
          colorTheme="purple"
          trend={{ value: 8.1, isPositive: true }}
        />
        <StatCard
          title="Monthly Revenue"
          value={formatLKR(stats?.total_revenue_month || 0)}
          subtitle={`${formatLKR(stats?.total_outstanding || 0)} pending collections`}
          icon={DollarSign}
          colorTheme="navy"
          trend={{ value: 15.2, isPositive: true }}
        />
      </div>

      {/* Second Row Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-navy-800 p-4 rounded-2xl border border-slate-200 dark:border-navy-700 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-600 border border-teal-100 dark:border-teal-800">
            <Stethoscope className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xl font-bold text-navy-800 dark:text-white">{stats?.doctors_on_duty || 0}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Doctors on Duty</p>
          </div>
        </div>

        <div className="bg-white dark:bg-navy-800 p-4 rounded-2xl border border-slate-200 dark:border-navy-700 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-sky-600 border border-sky-100 dark:border-sky-800">
            <FlaskConical className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xl font-bold text-navy-800 dark:text-white">{stats?.pending_lab_tests || 0}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Pending Lab Tests</p>
          </div>
        </div>

        <div className="bg-white dark:bg-navy-800 p-4 rounded-2xl border border-slate-200 dark:border-navy-700 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 border border-rose-100 dark:border-rose-800">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xl font-bold text-navy-800 dark:text-white">{stats?.emergency_cases_count || 0}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Active ER Cases</p>
          </div>
        </div>

        <div className="bg-white dark:bg-navy-800 p-4 rounded-2xl border border-slate-200 dark:border-navy-700 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 border border-amber-100 dark:border-amber-800">
            <Pill className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xl font-bold text-navy-800 dark:text-white">{stats?.pharmacy_near_expiry_count || 0}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Near-Expiry Batches</p>
          </div>
        </div>
      </div>

      {/* Main Interactive Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Admissions & Discharges Area Chart (2 Cols) */}
        <div className="lg:col-span-2 bg-white dark:bg-navy-800 rounded-3xl p-6 border border-slate-200 dark:border-navy-700 shadow-card">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-navy-700">
            <div>
              <h3 className="text-sm font-bold text-navy-800 dark:text-white uppercase tracking-wider">
                Patient Admissions & Discharges Trend
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Past 7 days inpatient intake flow vs discharge turnover
              </p>
            </div>
            <Badge variant="primary" dot>Demo Metrics</Badge>
          </div>

          <div className="h-72 mt-4 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.admission_trend || []}>
                <defs>
                  <linearGradient id="colorAdm" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorDis" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#94A3B8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0B132B', borderColor: '#1C2541', borderRadius: '12px', color: '#fff', fontSize: '12px' }} 
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Area type="monotone" dataKey="admissions" name="Admissions" stroke="#0EA5E9" fillOpacity={1} fill="url(#colorAdm)" strokeWidth={2} />
                <Area type="monotone" dataKey="discharges" name="Discharges" stroke="#10B981" fillOpacity={1} fill="url(#colorDis)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bed Occupancy by Ward (1 Col) */}
        <div className="bg-white dark:bg-navy-800 rounded-3xl p-6 border border-slate-200 dark:border-navy-700 shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-navy-700">
              <h3 className="text-sm font-bold text-navy-800 dark:text-white uppercase tracking-wider">
                Bed Capacity by Ward
              </h3>
              <Link to="/inpatient" className="text-xs text-vitanex-600 dark:text-vitanex-400 hover:underline font-semibold">
                Bed Matrix →
              </Link>
            </div>
            <p className="text-xs text-slate-400 mt-1">Real-time ward occupancy allocation</p>
          </div>

          <div className="h-56 mt-2 relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats?.bed_occupancy_by_ward || []}
                  dataKey="occupied_beds"
                  nameKey="ward_name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={4}
                >
                  {(stats?.bed_occupancy_by_ward || []).map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0B132B', borderColor: '#1C2541', borderRadius: '12px', color: '#fff', fontSize: '11px' }} 
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Ward Legend Table */}
          <div className="space-y-1.5 mt-2 border-t border-slate-100 dark:border-navy-700 pt-3 text-xs">
            {(stats?.bed_occupancy_by_ward || []).slice(0, 4).map((w, idx) => (
              <div key={w.ward_name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                  <span className="text-slate-600 dark:text-slate-300 truncate max-w-[150px]">{w.ward_name}</span>
                </div>
                <span className="font-bold text-navy-800 dark:text-white">{w.occupancy_rate}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Revenue & Department Performance Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 6 Months Financial Revenue */}
        <div className="bg-white dark:bg-navy-800 rounded-3xl p-6 border border-slate-200 dark:border-navy-700 shadow-card">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-navy-700">
            <div>
              <h3 className="text-sm font-bold text-navy-800 dark:text-white uppercase tracking-wider">
                Financial Revenue vs Operational Expenses
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Historical multi-month financial performance (LKR)</p>
            </div>
            <Link to="/billing" className="text-xs text-vitanex-600 dark:text-vitanex-400 hover:underline font-semibold">
              Billing Hub →
            </Link>
          </div>

          <div className="h-64 mt-4 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.revenue_trend || []}>
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} tickFormatter={val => `LKR ${(val/1000).toFixed(0)}k`} />
                <Tooltip 
                  formatter={(val: number) => formatLKR(val)}
                  contentStyle={{ backgroundColor: '#0B132B', borderColor: '#1C2541', borderRadius: '12px', color: '#fff', fontSize: '11px' }} 
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="revenue" name="Gross Revenue" fill="#0EA5E9" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expenses" name="Operating Expenses" fill="#94A3B8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Clinical Department Volume */}
        <div className="bg-white dark:bg-navy-800 rounded-3xl p-6 border border-slate-200 dark:border-navy-700 shadow-card">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-navy-700">
            <div>
              <h3 className="text-sm font-bold text-navy-800 dark:text-white uppercase tracking-wider">
                Department Clinical Volume
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Active outpatient & consult volume per department</p>
            </div>
            <Link to="/departments" className="text-xs text-vitanex-600 dark:text-vitanex-400 hover:underline font-semibold">
              View All →
            </Link>
          </div>

          <div className="h-64 mt-4 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.department_performance || []} layout="vertical">
                <XAxis type="number" stroke="#94A3B8" fontSize={11} />
                <YAxis type="category" dataKey="code" stroke="#94A3B8" fontSize={11} width={50} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0B132B', borderColor: '#1C2541', borderRadius: '12px', color: '#fff', fontSize: '11px' }} 
                />
                <Bar dataKey="patients" name="Consultations" fill="#14B8A6" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Section: Today's Appointments & Recent Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Appointments Table (2 Cols) */}
        <div className="lg:col-span-2 bg-white dark:bg-navy-800 rounded-3xl p-6 border border-slate-200 dark:border-navy-700 shadow-card">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-navy-700">
            <div>
              <h3 className="text-sm font-bold text-navy-800 dark:text-white uppercase tracking-wider">
                Upcoming Doctor Consultations
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Next scheduled clinic appointments</p>
            </div>
            <Link to="/appointments" className="text-xs text-vitanex-600 dark:text-vitanex-400 hover:underline font-semibold">
              Appointments Calendar →
            </Link>
          </div>

          <div className="overflow-x-auto mt-3">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-navy-700 text-slate-400">
                  <th className="py-2.5 px-3 font-semibold">Patient</th>
                  <th className="py-2.5 px-3 font-semibold">Doctor</th>
                  <th className="py-2.5 px-3 font-semibold">Time</th>
                  <th className="py-2.5 px-3 font-semibold">Type</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-navy-700">
                {(stats?.upcoming_appointments || []).length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-400">
                      No upcoming appointments scheduled for this session.
                    </td>
                  </tr>
                ) : (
                  (stats?.upcoming_appointments || []).map(apt => (
                    <tr key={apt.id} className="hover:bg-slate-50/60 dark:hover:bg-navy-750 transition-colors">
                      <td className="py-3 px-3 font-bold text-navy-800 dark:text-white">
                        {apt.patient?.first_name} {apt.patient?.last_name}
                        <span className="block text-[10px] text-slate-400 font-mono font-normal">
                          {apt.patient?.patient_id}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-600 dark:text-slate-300 font-medium">
                        {apt.doctor?.full_name}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-600 dark:text-slate-300">
                        {apt.appointment_time}
                      </td>
                      <td className="py-3 px-3 text-slate-500">
                        {apt.appointment_type}
                      </td>
                      <td className="py-3 px-3">
                        <Badge
                          variant={
                            apt.status === 'Confirmed' ? 'success' :
                            apt.status === 'Waiting' ? 'amber' :
                            apt.status === 'In-Consultation' ? 'purple' : 'info'
                          }
                          size="sm"
                        >
                          {apt.status}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Audit Activities (1 Col) */}
        <div className="bg-white dark:bg-navy-800 rounded-3xl p-6 border border-slate-200 dark:border-navy-700 shadow-card">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-navy-700">
            <div>
              <h3 className="text-sm font-bold text-navy-800 dark:text-white uppercase tracking-wider">
                Live Audit Activity
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Verified system & clinical events</p>
            </div>
            <Link to="/audit-logs" className="text-xs text-vitanex-600 dark:text-vitanex-400 hover:underline font-semibold">
              Full Log →
            </Link>
          </div>

          <div className="space-y-3 mt-4 max-h-72 overflow-y-auto">
            {(stats?.recent_activities || []).map(act => (
              <div key={act.id} className="flex items-start gap-3 text-xs p-2.5 rounded-xl bg-slate-50/70 dark:bg-navy-750 border border-slate-100 dark:border-navy-700">
                <div className="p-1.5 rounded-lg bg-vitanex-50 dark:bg-vitanex-950 text-vitanex-600 dark:text-vitanex-400 shrink-0 mt-0.5">
                  <Activity className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-navy-800 dark:text-white truncate">
                      {act.action.replace('_', ' ')}
                    </span>
                    <span className="text-[10px] text-slate-400 shrink-0">{act.time}</span>
                  </div>
                  <p className="text-slate-500 dark:text-slate-400 text-[11px] truncate mt-0.5">
                    {act.details}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    User: <span className="font-medium text-slate-600 dark:text-slate-300">{act.user}</span> ({act.role})
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
