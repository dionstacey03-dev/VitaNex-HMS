import React, { useState, useEffect } from 'react';
import { Shield, Search, Filter, ChevronDown, User, Clock, Tag, FileText } from 'lucide-react';
import { api } from '../services/api';

interface AuditLog {
  id: number;
  user_id?: number;
  user_name?: string;
  action: string;
  module: string;
  resource_type?: string;
  resource_id?: number;
  details?: string;
  ip_address?: string;
  timestamp: string;
  severity: string;
}

const severityConfig: Record<string, { color: string; bg: string; dot: string }> = {
  info: { color: 'text-blue-700', bg: 'bg-blue-100', dot: 'bg-blue-500' },
  warning: { color: 'text-yellow-700', bg: 'bg-yellow-100', dot: 'bg-yellow-500' },
  critical: { color: 'text-red-700', bg: 'bg-red-100', dot: 'bg-red-600' },
  success: { color: 'text-green-700', bg: 'bg-green-100', dot: 'bg-green-500' },
};

const actionColors: Record<string, string> = {
  create: 'text-green-600',
  update: 'text-blue-600',
  delete: 'text-red-600',
  login: 'text-teal-600',
  logout: 'text-gray-500',
  view: 'text-gray-500',
  export: 'text-purple-600',
};

const modules = ['auth', 'patients', 'appointments', 'emr', 'billing', 'pharmacy', 'laboratory', 'inpatient', 'emergency', 'settings', 'admin'];

export default function AuditLogs() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [page, setPage] = useState(1);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const limit = 25;

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/audit-logs', {
        params: {
          skip: (page - 1) * limit,
          limit,
          module: moduleFilter || undefined,
          severity: severityFilter || undefined,
          search: search || undefined,
        },
      });
      const data = res.data;
      if (Array.isArray(data)) {
        setLogs(data);
        setTotal(data.length);
      } else {
        setLogs(data.items || []);
        setTotal(data.total || 0);
      }
    } catch { setLogs([]); }
    setLoading(false);
  };

  useEffect(() => { loadLogs(); }, [page, moduleFilter, severityFilter]);
  useEffect(() => { setPage(1); loadLogs(); }, [search]);

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Shield className="w-6 h-6 text-teal-600" /> Audit Logs
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Security and clinical governance trail — immutable record of all system actions</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Entries', value: total, color: 'text-gray-900 dark:text-white' },
          { label: 'Critical Events', value: logs.filter(l => l.severity === 'critical').length, color: 'text-red-600' },
          { label: 'Warnings', value: logs.filter(l => l.severity === 'warning').length, color: 'text-yellow-600' },
          { label: 'Unique Users', value: new Set(logs.map(l => l.user_id)).size, color: 'text-blue-600' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
            <div className="text-xs text-gray-400 mb-1">{label}</div>
            <div className={`text-2xl font-bold ${color}`}>{value}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Search by user, action, or resource..." value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-500" />
        </div>
        <select value={moduleFilter} onChange={e => { setModuleFilter(e.target.value); setPage(1); }}
          className="px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="">All Modules</option>
          {modules.map(m => <option key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>)}
        </select>
        <select value={severityFilter} onChange={e => { setSeverityFilter(e.target.value); setPage(1); }}
          className="px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="">All Severities</option>
          <option value="info">Info</option>
          <option value="warning">Warning</option>
          <option value="critical">Critical</option>
          <option value="success">Success</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center"><div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" /><p className="text-gray-500">Loading audit trail...</p></div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center">
            <Shield className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400 font-medium">No audit log entries found</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-800">
                    {['Timestamp', 'User', 'Action', 'Module', 'Resource', 'Severity', 'Details'].map(h => (
                      <th key={h} className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-4">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                  {logs.map(log => {
                    const sc = severityConfig[log.severity] || { color: 'text-gray-600', bg: 'bg-gray-100', dot: 'bg-gray-400' };
                    return (
                      <tr key={log.id} onClick={() => setSelectedLog(log)}
                        className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors cursor-pointer">
                        <td className="px-5 py-3">
                          <div className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                            {new Date(log.timestamp).toLocaleDateString()} <span className="font-mono">{new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                            <span className="text-sm text-gray-700 dark:text-gray-300">{log.user_name || `User #${log.user_id}`}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <span className={`text-sm font-medium ${actionColors[log.action.toLowerCase()] || 'text-gray-600'} capitalize`}>{log.action}</span>
                        </td>
                        <td className="px-5 py-3">
                          <span className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-xs text-gray-600 dark:text-gray-400 capitalize">{log.module}</span>
                        </td>
                        <td className="px-5 py-3 text-sm text-gray-500 dark:text-gray-400">
                          {log.resource_type ? `${log.resource_type}${log.resource_id ? ` #${log.resource_id}` : ''}` : '—'}
                        </td>
                        <td className="px-5 py-3">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${sc.color} ${sc.bg}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                            {log.severity.charAt(0).toUpperCase() + log.severity.slice(1)}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-sm text-gray-500 dark:text-gray-400 max-w-xs truncate">
                          {log.details || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 dark:border-gray-800">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Showing {((page - 1) * limit) + 1}–{Math.min(page * limit, total)} of {total} entries
                </p>
                <div className="flex gap-2">
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                    className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-sm text-gray-600 dark:text-gray-300 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                    Previous
                  </button>
                  <span className="flex items-center px-3 text-sm text-gray-600 dark:text-gray-300">{page} / {totalPages}</span>
                  <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                    className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-sm text-gray-600 dark:text-gray-300 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Log Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg">
            <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Audit Entry Details</h2>
              <button onClick={() => setSelectedLog(null)} className="text-gray-400 hover:text-gray-600 text-xl w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">×</button>
            </div>
            <div className="p-6 space-y-3">
              {[
                { label: 'Timestamp', value: new Date(selectedLog.timestamp).toLocaleString() },
                { label: 'User', value: selectedLog.user_name || `User #${selectedLog.user_id}` },
                { label: 'Action', value: selectedLog.action },
                { label: 'Module', value: selectedLog.module },
                { label: 'Resource', value: selectedLog.resource_type ? `${selectedLog.resource_type} #${selectedLog.resource_id || '—'}` : '—' },
                { label: 'Severity', value: selectedLog.severity.charAt(0).toUpperCase() + selectedLog.severity.slice(1) },
                { label: 'IP Address', value: selectedLog.ip_address || '—' },
                { label: 'Details', value: selectedLog.details || '—' },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-start gap-3">
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider w-24 flex-shrink-0 pt-0.5">{label}</span>
                  <span className="text-sm text-gray-800 dark:text-gray-200 break-all">{value}</span>
                </div>
              ))}
            </div>
            <div className="px-6 pb-6">
              <button onClick={() => setSelectedLog(null)} className="w-full py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
