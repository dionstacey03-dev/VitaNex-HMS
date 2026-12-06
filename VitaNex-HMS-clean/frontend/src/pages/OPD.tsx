import React, { useState, useEffect } from 'react';
import { Users, Clock, CheckCircle, UserCheck, RefreshCw, Plus, ChevronRight } from 'lucide-react';
import { api } from '../services/api';

interface OPDEntry {
  id: number;
  token_number: string;
  patient_id: number;
  patient_name: string;
  doctor_id?: number;
  doctor_name?: string;
  department?: string;
  status: string;
  check_in_time: string;
  reason?: string;
}

interface Doctor {
  id: number;
  user_id?: number;
  full_name: string;
  specialization?: string;
  department?: string;
  department_id?: number;
}

const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
  waiting: { label: 'Waiting', color: 'text-yellow-700', bg: 'bg-yellow-100' },
  called: { label: 'Called', color: 'text-blue-700', bg: 'bg-blue-100' },
  in_consultation: { label: 'In Consultation', color: 'text-teal-700', bg: 'bg-teal-100' },
  completed: { label: 'Completed', color: 'text-green-700', bg: 'bg-green-100' },
  no_show: { label: 'No Show', color: 'text-gray-500', bg: 'bg-gray-100' },
};

export default function OPD() {
  const [queue, setQueue] = useState<OPDEntry[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCheckin, setShowCheckin] = useState(false);
  const [patients, setPatients] = useState<any[]>([]);
  const [form, setForm] = useState({ patient_id: '', doctor_id: '', reason: '' });
  const [submitting, setSubmitting] = useState(false);
  const [filter, setFilter] = useState<string>('all');
  const [autoRefresh, setAutoRefresh] = useState(true);

  const fetchQueue = async () => {
    try {
      const res = await api.get('/opd/queue');
      setQueue(Array.isArray(res.data) ? res.data : res.data.items || []);
    } catch { setQueue([]); }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await fetchQueue();
      try {
        const [docRes, patRes] = await Promise.all([
          api.get('/staff/doctors'),
          api.get('/patients', { params: { limit: 200 } }),
        ]);
        setDoctors(Array.isArray(docRes.data) ? docRes.data : docRes.data.items || []);
        const patData = patRes.data;
        setPatients(Array.isArray(patData) ? patData : patData.items || []);
      } catch { }
      setLoading(false);
    };
    loadData();
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(fetchQueue, 15000);
    return () => clearInterval(interval);
  }, [autoRefresh]);

  const advanceStatus = async (entry: OPDEntry) => {
    const nextMap: Record<string, string> = {
      waiting: 'called',
      called: 'in_consultation',
      in_consultation: 'completed',
    };
    const next = nextMap[entry.status];
    if (!next) return;
    try {
      await api.put(`/opd/queue/${entry.id}/status`, { status: next });
      fetchQueue();
    } catch { }
  };

  const handleCheckin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/opd/checkin', {
        patient_id: parseInt(form.patient_id),
        doctor_id: form.doctor_id ? parseInt(form.doctor_id) : undefined,
        department_id: doctors.find((doctor: any) => String(doctor.user_id) === form.doctor_id)?.department_id || doctors[0]?.department_id,
        priority: 'Normal',
      });
      setShowCheckin(false);
      setForm({ patient_id: '', doctor_id: '', reason: '' });
      fetchQueue();
    } catch { }
    setSubmitting(false);
  };

  const filtered = filter === 'all' ? queue : queue.filter(q => q.status === filter);
  const waiting = queue.filter(q => q.status === 'waiting').length;
  const inConsult = queue.filter(q => q.status === 'in_consultation').length;
  const called = queue.filter(q => q.status === 'called').length;
  const completed = queue.filter(q => q.status === 'completed').length;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">OPD Queue</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Outpatient Department — Live Token Board</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setAutoRefresh(a => !a)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition-all ${autoRefresh ? 'bg-teal-50 border-teal-200 text-teal-700' : 'bg-gray-50 border-gray-200 text-gray-600'} dark:bg-gray-800 dark:border-gray-700`}
          >
            <RefreshCw className={`w-4 h-4 ${autoRefresh ? 'animate-spin' : ''}`} style={autoRefresh ? { animationDuration: '3s' } : {}} />
            {autoRefresh ? 'Live' : 'Paused'}
          </button>
          <button
            onClick={() => setShowCheckin(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-white text-sm font-medium"
            style={{ background: 'linear-gradient(135deg, #0EA5E9, #14B8A6)' }}
          >
            <Plus className="w-4 h-4" /> Check-In Patient
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Waiting', count: waiting, icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-50 dark:bg-yellow-900/20', border: 'border-yellow-200 dark:border-yellow-800' },
          { label: 'Called', count: called, icon: ChevronRight, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20', border: 'border-blue-200 dark:border-blue-800' },
          { label: 'In Consultation', count: inConsult, icon: UserCheck, color: 'text-teal-600', bg: 'bg-teal-50 dark:bg-teal-900/20', border: 'border-teal-200 dark:border-teal-800' },
          { label: 'Completed Today', count: completed, icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/20', border: 'border-green-200 dark:border-green-800' },
        ].map(({ label, count, icon: Icon, color, bg, border }) => (
          <div key={label} className={`rounded-2xl p-4 ${bg} border ${border}`}>
            <div className="flex items-center gap-2 mb-2">
              <Icon className={`w-5 h-5 ${color}`} />
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{label}</span>
            </div>
            <div className={`text-3xl font-bold ${color}`}>{count}</div>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {['all', 'waiting', 'called', 'in_consultation', 'completed'].map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${filter === s ? 'bg-teal-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'}`}
          >
            {s === 'all' ? 'All' : statusConfig[s]?.label || s}
          </button>
        ))}
      </div>

      {/* Queue Table */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-gray-500">Loading OPD queue...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400 font-medium">No patients in queue</p>
            <p className="text-gray-400 text-sm mt-1">Check-in a patient to get started</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-6 py-4">Token</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-6 py-4">Patient</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-6 py-4">Doctor</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-6 py-4">Reason</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-6 py-4">Check-In</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-6 py-4">Status</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-6 py-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                {filtered.map(entry => {
                  const sc = statusConfig[entry.status] || { label: entry.status, color: 'text-gray-600', bg: 'bg-gray-100' };
                  const nextLabel: Record<string, string> = { waiting: 'Call', called: 'Start Consult', in_consultation: 'Complete' };
                  return (
                    <tr key={entry.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl font-bold text-sm bg-gradient-to-br from-teal-500 to-blue-500 text-white">
                          {entry.token_number}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900 dark:text-white text-sm">{entry.patient_name}</div>
                        <div className="text-xs text-gray-400">ID #{entry.patient_id}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-700 dark:text-gray-300">{entry.doctor_name || '—'}</div>
                        {entry.department && <div className="text-xs text-gray-400">{entry.department}</div>}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-600 dark:text-gray-400 max-w-xs truncate">{entry.reason || '—'}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          {new Date(entry.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium ${sc.color} ${sc.bg}`}>
                          {sc.label}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {nextLabel[entry.status] && (
                          <button
                            onClick={() => advanceStatus(entry)}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-teal-600 hover:bg-teal-700 transition-colors"
                          >
                            {nextLabel[entry.status]} <ChevronRight className="w-3 h-3" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Check-In Modal */}
      {showCheckin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md">
            <div className="p-6 border-b border-gray-100 dark:border-gray-800">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">OPD Check-In</h2>
            </div>
            <form onSubmit={handleCheckin} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Patient *</label>
                <select
                  value={form.patient_id}
                  onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))}
                  required
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">Select patient</option>
                  {patients.map(p => (
                    <option key={p.id} value={p.id}>{p.full_name} — {p.patient_id}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Doctor (optional)</label>
                <select
                  value={form.doctor_id}
                  onChange={e => setForm(f => ({ ...f, doctor_id: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">Any available doctor</option>
                  {doctors.map(d => (
                    <option key={d.id} value={d.user_id ?? d.id}>Dr. {d.full_name}{d.specialization ? ` — ${d.specialization}` : ''}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Chief Complaint / Reason</label>
                <textarea
                  value={form.reason}
                  onChange={e => setForm(f => ({ ...f, reason: e.target.value }))}
                  rows={3}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                  placeholder="Describe the patient's chief complaint..."
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowCheckin(false)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={submitting}
                  className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-60"
                  style={{ background: 'linear-gradient(135deg, #0EA5E9, #14B8A6)' }}>
                  {submitting ? 'Registering...' : 'Generate Token'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
