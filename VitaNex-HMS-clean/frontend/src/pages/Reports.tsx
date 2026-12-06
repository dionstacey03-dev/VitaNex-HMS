import React, { useState, useEffect } from 'react';
import { BarChart2, TrendingUp, Users, Calendar, BedDouble, FlaskConical, DollarSign, Download, Filter } from 'lucide-react';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { api } from '../services/api';

const TEAL = '#14B8A6';
const NAVY = '#0B132B';
const BLUE = '#0EA5E9';
const colors = [TEAL, BLUE, '#6366f1', '#f59e0b', '#ef4444', '#10b981', '#ec4899'];

export default function Reports() {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().split('T')[0]);
  const [activeReport, setActiveReport] = useState('overview');
  const [exporting, setExporting] = useState<string | null>(null);

  const loadMetrics = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports/metrics', { params: { date_from: dateFrom, date_to: dateTo } });
      setMetrics(res.data);
    } catch { }
    setLoading(false);
  };

  useEffect(() => { loadMetrics(); }, [dateFrom, dateTo]);

  const handleExport = async (type: string) => {
    setExporting(type);
    try {
      const res = await api.get(`/reports/export/${type}`, {
        params: { date_from: dateFrom, date_to: dateTo },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `vitanex_${type}_report_${dateFrom}_to_${dateTo}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch { }
    setExporting(null);
  };

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'patients', label: 'Patients' },
    { id: 'appointments', label: 'Appointments' },
    { id: 'financial', label: 'Financial' },
    { id: 'clinical', label: 'Clinical' },
  ];

  const exportTypes = ['patients', 'appointments', 'billing', 'laboratory', 'pharmacy'];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Reports & Analytics</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Hospital performance metrics and data exports</p>
        </div>
        <div className="flex items-center gap-3">
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-teal-500" />
          <span className="text-gray-400 text-sm">to</span>
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-teal-500" />
        </div>
      </div>

      {/* Export Buttons */}
      <div className="flex flex-wrap gap-2">
        <span className="text-sm text-gray-500 dark:text-gray-400 self-center mr-1">Export CSV:</span>
        {exportTypes.map(type => (
          <button key={type} onClick={() => handleExport(type)} disabled={exporting === type}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors disabled:opacity-60 capitalize">
            <Download className="w-3.5 h-3.5" />
            {exporting === type ? 'Exporting...' : type}
          </button>
        ))}
      </div>

      {/* Report Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl overflow-x-auto">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveReport(tab.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${activeReport === tab.id ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : !metrics ? (
        <div className="text-center py-16 text-gray-500">Failed to load analytics data</div>
      ) : (
        <>
          {activeReport === 'overview' && (
            <div className="space-y-6">
              {/* KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Total Patients', value: metrics.total_patients || 0, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20' },
                  { label: 'Total Appointments', value: metrics.total_appointments || 0, icon: Calendar, color: 'text-teal-600', bg: 'bg-teal-50 dark:bg-teal-900/20' },
                  { label: 'Inpatient Admissions', value: metrics.total_admissions || 0, icon: BedDouble, color: 'text-purple-600', bg: 'bg-purple-50 dark:bg-purple-900/20' },
                  { label: 'Total Revenue', value: `$${(metrics.total_revenue || 0).toLocaleString()}`, icon: DollarSign, color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/20' },
                ].map(({ label, value, icon: Icon, color, bg }) => (
                  <div key={label} className={`rounded-2xl p-5 ${bg} border border-white/60 dark:border-gray-700`}>
                    <Icon className={`w-6 h-6 ${color} mb-3`} />
                    <div className={`text-2xl font-bold ${color}`}>{value}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">{label}</div>
                  </div>
                ))}
              </div>

              {/* Admissions Trend */}
              {metrics.admissions_trend && metrics.admissions_trend.length > 0 && (
                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Patient Admissions Trend</h3>
                  <ResponsiveContainer width="100%" height={240}>
                    <AreaChart data={metrics.admissions_trend}>
                      <defs>
                        <linearGradient id="admissionsGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={TEAL} stopOpacity={0.2} />
                          <stop offset="95%" stopColor={TEAL} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 24px rgba(0,0,0,0.1)' }} />
                      <Area type="monotone" dataKey="count" stroke={TEAL} strokeWidth={2} fill="url(#admissionsGrad)" name="Admissions" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Department Volume */}
              {metrics.department_volume && metrics.department_volume.length > 0 && (
                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Appointments by Department</h3>
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={metrics.department_volume}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="department" tick={{ fontSize: 10 }} angle={-15} textAnchor="end" height={50} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 24px rgba(0,0,0,0.1)' }} />
                      <Bar dataKey="count" fill={BLUE} radius={[6, 6, 0, 0]} name="Appointments" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

          {activeReport === 'financial' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { label: 'Total Invoiced', value: metrics.total_invoiced || metrics.total_revenue || 0, color: 'text-blue-600' },
                  { label: 'Total Collected', value: metrics.total_collected || metrics.total_payments || 0, color: 'text-green-600' },
                  { label: 'Outstanding', value: metrics.total_outstanding || 0, color: 'text-red-600' },
                ].map(({ label, value, color }) => (
                  <div key={label} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-5">
                    <div className="text-xs text-gray-400 mb-1">{label}</div>
                    <div className={`text-3xl font-bold ${color}`}>${Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                  </div>
                ))}
              </div>

              {/* Revenue Trend */}
              {metrics.revenue_trend && metrics.revenue_trend.length > 0 && (
                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Monthly Revenue</h3>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={metrics.revenue_trend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
                      <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 24px rgba(0,0,0,0.1)' }} formatter={(v: any) => [`$${Number(v).toLocaleString()}`, 'Revenue']} />
                      <Bar dataKey="revenue" fill={TEAL} radius={[6, 6, 0, 0]} name="Revenue" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

          {activeReport === 'patients' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Total Registered', value: metrics.total_patients || 0 },
                  { label: 'Active Inpatients', value: metrics.active_admissions || 0 },
                  { label: 'New This Period', value: metrics.new_patients || 0 },
                  { label: 'Avg Stay (days)', value: (metrics.avg_stay_days || 0).toFixed(1) },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
                    <div className="text-xs text-gray-400 mb-1">{label}</div>
                    <div className="text-3xl font-bold text-gray-900 dark:text-white">{value}</div>
                  </div>
                ))}
              </div>

              {metrics.gender_distribution && (
                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Patient Demographics</h3>
                  <div className="flex flex-col sm:flex-row items-center gap-8">
                    <ResponsiveContainer width={200} height={200}>
                      <PieChart>
                        <Pie data={metrics.gender_distribution} dataKey="count" nameKey="gender" cx="50%" cy="50%" outerRadius={80} innerRadius={50}>
                          {metrics.gender_distribution.map((_: any, i: number) => <Cell key={i} fill={colors[i % colors.length]} />)}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="space-y-2">
                      {metrics.gender_distribution.map((item: any, i: number) => (
                        <div key={item.gender} className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: colors[i % colors.length] }} />
                          <span className="text-sm text-gray-600 dark:text-gray-300 capitalize">{item.gender}: <strong>{item.count}</strong></span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeReport === 'appointments' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Total', value: metrics.total_appointments || 0, color: 'text-blue-600' },
                  { label: 'Confirmed', value: metrics.confirmed_appointments || 0, color: 'text-green-600' },
                  { label: 'Completed', value: metrics.completed_appointments || 0, color: 'text-teal-600' },
                  { label: 'Cancelled', value: metrics.cancelled_appointments || 0, color: 'text-red-600' },
                ].map(({ label, value, color }) => (
                  <div key={label} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
                    <div className="text-xs text-gray-400 mb-1">{label}</div>
                    <div className={`text-3xl font-bold ${color}`}>{value}</div>
                  </div>
                ))}
              </div>

              {metrics.appointment_status_breakdown && (
                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Appointment Status Distribution</h3>
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={metrics.appointment_status_breakdown} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis type="number" tick={{ fontSize: 11 }} />
                      <YAxis dataKey="status" type="category" tick={{ fontSize: 11 }} width={100} />
                      <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 24px rgba(0,0,0,0.1)' }} />
                      <Bar dataKey="count" fill={BLUE} radius={[0, 6, 6, 0]} name="Count" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

          {activeReport === 'clinical' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Lab Tests Ordered', value: metrics.lab_tests_ordered || 0 },
                  { label: 'Tests Completed', value: metrics.lab_tests_completed || 0 },
                  { label: 'Prescriptions', value: metrics.prescriptions_issued || 0 },
                  { label: 'Emergency Cases', value: metrics.emergency_cases || 0 },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
                    <div className="text-xs text-gray-400 mb-1">{label}</div>
                    <div className="text-3xl font-bold text-gray-900 dark:text-white">{value}</div>
                  </div>
                ))}
              </div>

              {metrics.top_diagnoses && metrics.top_diagnoses.length > 0 && (
                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Top Diagnoses / Conditions</h3>
                  <div className="space-y-3">
                    {metrics.top_diagnoses.map((item: any, i: number) => (
                      <div key={i} className="flex items-center gap-3">
                        <div className="w-6 h-6 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                          style={{ background: colors[i % colors.length] }}>
                          {i + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm text-gray-700 dark:text-gray-300 truncate">{item.diagnosis}</span>
                            <span className="text-sm font-semibold text-gray-900 dark:text-white ml-2">{item.count}</span>
                          </div>
                          <div className="h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${(item.count / (metrics.top_diagnoses[0]?.count || 1)) * 100}%`, background: colors[i % colors.length] }} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
