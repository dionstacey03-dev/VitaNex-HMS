import React, { useState, useEffect } from 'react';
import { Radio, Plus, Search, Clock, CheckCircle, Image, FileText, Calendar } from 'lucide-react';
import { api } from '../services/api';

interface RadiologyRequest {
  id: number;
  patient_id: number;
  patient_name?: string;
  doctor_id?: number;
  doctor_name?: string;
  study_type: string;
  body_part?: string;
  priority: string;
  status: string;
  scheduled_date?: string;
  completed_date?: string;
  findings?: string;
  impression?: string;
  radiologist_id?: number;
  radiologist_name?: string;
  report_available: boolean;
  created_at: string;
}

interface RadiologyCatalog {
  id: number;
  name: string;
  modality: string;
  price?: number;
}

const studyTypeColors: Record<string, string> = {
  'X-Ray': 'bg-blue-100 text-blue-700',
  'CT Scan': 'bg-purple-100 text-purple-700',
  'MRI': 'bg-indigo-100 text-indigo-700',
  'Ultrasound': 'bg-teal-100 text-teal-700',
  'PET Scan': 'bg-orange-100 text-orange-700',
  'Mammography': 'bg-pink-100 text-pink-700',
};

const priorityColors: Record<string, string> = {
  routine: 'bg-gray-100 text-gray-600',
  urgent: 'bg-orange-100 text-orange-700',
  emergency: 'bg-red-100 text-red-700',
  stat: 'bg-red-200 text-red-800',
};

const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
  requested: { label: 'Requested', color: 'text-gray-600', bg: 'bg-gray-100' },
  scheduled: { label: 'Scheduled', color: 'text-blue-600', bg: 'bg-blue-100' },
  in_progress: { label: 'In Progress', color: 'text-yellow-700', bg: 'bg-yellow-100' },
  completed: { label: 'Completed', color: 'text-green-700', bg: 'bg-green-100' },
  reported: { label: 'Reported', color: 'text-teal-700', bg: 'bg-teal-100' },
  cancelled: { label: 'Cancelled', color: 'text-red-600', bg: 'bg-red-100' },
};

export default function Radiology() {
  const [requests, setRequests] = useState<RadiologyRequest[]>([]);
  const [catalog, setCatalog] = useState<RadiologyCatalog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [selectedRequest, setSelectedRequest] = useState<RadiologyRequest | null>(null);
  const [showNewOrder, setShowNewOrder] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportForm, setReportForm] = useState({ findings: '', impression: '' });
  const [patients, setPatients] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [form, setForm] = useState({ patient_id: '', doctor_id: '', catalog_id: '', study_type: '', body_part: '', priority: 'routine', scheduled_date: '', clinical_indication: '' });
  const [submitting, setSubmitting] = useState(false);

  const loadRequests = async () => {
    try {
      const res = await api.get('/radiology/requests');
      setRequests(Array.isArray(res.data) ? res.data : res.data.items || []);
    } catch { setRequests([]); }
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await loadRequests();
      try {
        const [catRes, patRes, docRes] = await Promise.all([
          api.get('/radiology/catalog'),
          api.get('/patients', { params: { limit: 200 } }),
          api.get('/staff/doctors'),
        ]);
        setCatalog(Array.isArray(catRes.data) ? catRes.data : catRes.data.items || []);
        const pd = patRes.data; setPatients(Array.isArray(pd) ? pd : pd.items || []);
        setDoctors(Array.isArray(docRes.data) ? docRes.data : docRes.data.items || []);
      } catch { }
      setLoading(false);
    };
    load();
  }, []);

  const filtered = requests.filter(r => {
    const q = search.toLowerCase();
    const matchSearch = !q || (r.patient_name || '').toLowerCase().includes(q) || r.study_type.toLowerCase().includes(q);
    const matchStatus = !statusFilter || r.status === statusFilter;
    const matchType = !typeFilter || r.study_type === typeFilter;
    return matchSearch && matchStatus && matchType;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/radiology/requests', {
        patient_id: parseInt(form.patient_id),
        doctor_id: parseInt(form.doctor_id),
        test_id: Number(form.catalog_id) || (catalog.find((item: RadiologyCatalog) => item.name.toLowerCase().includes(form.study_type.toLowerCase()) || form.study_type.toLowerCase().includes(item.modality.toLowerCase()))?.id ?? catalog[0]?.id),
        priority: form.priority.charAt(0).toUpperCase() + form.priority.slice(1),
        clinical_indication: form.clinical_indication || form.study_type || 'Imaging requested',
      });
      setShowNewOrder(false);
      setForm({ patient_id: '', doctor_id: '', catalog_id: '', study_type: '', body_part: '', priority: 'routine', scheduled_date: '', clinical_indication: '' });
      loadRequests();
    } catch { }
    setSubmitting(false);
  };

  const submitReport = async () => {
    if (!selectedRequest) return;
    setSubmitting(true);
    try {
      await api.put(`/radiology/requests/${selectedRequest.id}/report`, reportForm);
      setShowReport(false);
      setReportForm({ findings: '', impression: '' });
      loadRequests();
      setSelectedRequest(null);
    } catch { }
    setSubmitting(false);
  };

  const studyTypes = ['X-Ray', 'CT Scan', 'MRI', 'Ultrasound', 'PET Scan', 'Mammography', 'Fluoroscopy', 'Nuclear Medicine'];

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Radiology & Imaging</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Manage imaging requests, scheduling, and radiological reports</p>
        </div>
        <button onClick={() => setShowNewOrder(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-white text-sm font-medium"
          style={{ background: 'linear-gradient(135deg, #0EA5E9, #14B8A6)' }}>
          <Plus className="w-4 h-4" /> New Imaging Order
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Requested', count: requests.filter(r => r.status === 'requested').length, color: 'text-gray-600', bg: 'bg-gray-50 dark:bg-gray-800', border: 'border-gray-200 dark:border-gray-700' },
          { label: 'Scheduled', count: requests.filter(r => r.status === 'scheduled').length, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20', border: 'border-blue-200 dark:border-blue-800' },
          { label: 'In Progress', count: requests.filter(r => r.status === 'in_progress').length, color: 'text-yellow-700', bg: 'bg-yellow-50 dark:bg-yellow-900/20', border: 'border-yellow-200 dark:border-yellow-800' },
          { label: 'Reports Ready', count: requests.filter(r => r.report_available).length, color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/20', border: 'border-green-200 dark:border-green-800' },
        ].map(({ label, count, color, bg, border }) => (
          <div key={label} className={`rounded-2xl p-4 ${bg} border ${border}`}>
            <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">{label}</div>
            <div className={`text-3xl font-bold ${color}`}>{count}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Search patient or study type..." value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-500" />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="">All Statuses</option>
          {Object.entries(statusConfig).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="">All Types</option>
          {studyTypes.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center"><div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" /><p className="text-gray-500">Loading imaging requests...</p></div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center"><Radio className="w-10 h-10 text-gray-300 mx-auto mb-3" /><p className="text-gray-500 dark:text-gray-400 font-medium">No imaging orders found</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  {['Patient', 'Study Type', 'Body Part', 'Priority', 'Referring Doctor', 'Scheduled', 'Status', 'Report'].map(h => (
                    <th key={h} className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-4">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                {filtered.map(req => {
                  const sc = statusConfig[req.status] || { label: req.status, color: 'text-gray-600', bg: 'bg-gray-100' };
                  return (
                    <tr key={req.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                      <td className="px-5 py-4">
                        <div className="font-medium text-gray-900 dark:text-white text-sm">{req.patient_name || `#${req.patient_id}`}</div>
                        <div className="text-xs text-gray-400">{new Date(req.created_at).toLocaleDateString()}</div>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium ${studyTypeColors[req.study_type] || 'bg-gray-100 text-gray-700'}`}>
                          <Image className="w-3 h-3" />{req.study_type}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">{req.body_part || '—'}</td>
                      <td className="px-5 py-4">
                        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${priorityColors[req.priority] || 'bg-gray-100 text-gray-600'}`}>
                          {req.priority.charAt(0).toUpperCase() + req.priority.slice(1)}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">{req.doctor_name || '—'}</td>
                      <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">
                        {req.scheduled_date ? new Date(req.scheduled_date).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-5 py-4">
                        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${sc.color} ${sc.bg}`}>{sc.label}</span>
                      </td>
                      <td className="px-5 py-4">
                        {req.report_available ? (
                          <button onClick={() => { setSelectedRequest(req); }}
                            className="flex items-center gap-1 text-xs text-teal-600 hover:text-teal-700 font-medium">
                            <FileText className="w-3.5 h-3.5" /> View
                          </button>
                        ) : (req.status === 'in_progress' || req.status === 'completed') ? (
                          <button onClick={() => { setSelectedRequest(req); setReportForm({ findings: req.findings || '', impression: req.impression || '' }); setShowReport(true); }}
                            className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium">
                            <Plus className="w-3.5 h-3.5" /> Add Report
                          </button>
                        ) : <span className="text-xs text-gray-400">Pending</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Report Detail Modal */}
      {selectedRequest && !showReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg">
            <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Radiology Report</h2>
              <button onClick={() => setSelectedRequest(null)} className="text-gray-400 hover:text-gray-600 text-xl">×</button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
                <Image className="w-4 h-4 text-blue-600" />
                <div>
                  <div className="text-sm font-medium text-blue-800 dark:text-blue-200">{selectedRequest.study_type}{selectedRequest.body_part ? ` — ${selectedRequest.body_part}` : ''}</div>
                  <div className="text-xs text-blue-600 dark:text-blue-400">Patient: {selectedRequest.patient_name}</div>
                </div>
              </div>
              {selectedRequest.findings && (
                <div>
                  <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Findings</h4>
                  <p className="text-sm text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 rounded-xl p-3 whitespace-pre-wrap">{selectedRequest.findings}</p>
                </div>
              )}
              {selectedRequest.impression && (
                <div>
                  <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Impression / Conclusion</h4>
                  <p className="text-sm text-gray-800 dark:text-gray-200 bg-teal-50 dark:bg-teal-900/20 rounded-xl p-3 whitespace-pre-wrap border border-teal-200 dark:border-teal-800">{selectedRequest.impression}</p>
                </div>
              )}
              {selectedRequest.radiologist_name && (
                <div className="text-xs text-gray-400">Reported by: Dr. {selectedRequest.radiologist_name}</div>
              )}
            </div>
            <div className="px-6 pb-6">
              <button onClick={() => setSelectedRequest(null)} className="w-full py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Add Report Modal */}
      {showReport && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg">
            <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Enter Radiological Report</h2>
              <button onClick={() => setShowReport(false)} className="text-gray-400 hover:text-gray-600 text-xl">×</button>
            </div>
            <div className="p-6 space-y-4">
              <div className="text-sm text-gray-600 dark:text-gray-300">{selectedRequest.study_type}{selectedRequest.body_part ? ` — ${selectedRequest.body_part}` : ''} for {selectedRequest.patient_name}</div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Findings *</label>
                <textarea value={reportForm.findings} onChange={e => setReportForm(f => ({ ...f, findings: e.target.value }))} rows={4} required
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                  placeholder="Describe the radiological findings in detail..." />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Impression / Conclusion</label>
                <textarea value={reportForm.impression} onChange={e => setReportForm(f => ({ ...f, impression: e.target.value }))} rows={3}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                  placeholder="Overall clinical impression and recommendations..." />
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowReport(false)} className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
                <button onClick={submitReport} disabled={submitting || !reportForm.findings}
                  className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-60"
                  style={{ background: 'linear-gradient(135deg, #0EA5E9, #14B8A6)' }}>
                  {submitting ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Imaging Order Modal */}
      {showNewOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 dark:border-gray-800 sticky top-0 bg-white dark:bg-gray-900 z-10 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">New Imaging Order</h2>
              <button onClick={() => setShowNewOrder(false)} className="text-gray-400 hover:text-gray-600 text-xl">×</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Patient *</label>
                <select value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))} required
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500">
                  <option value="">Select patient</option>
                  {patients.map(p => <option key={p.id} value={p.id}>{p.full_name} — {p.patient_id}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Study Type *</label>
                  <select value={form.study_type} onChange={e => setForm(f => ({ ...f, study_type: e.target.value }))} required
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500">
                    <option value="">Select type</option>
                    {studyTypes.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Body Part</label>
                  <input value={form.body_part} onChange={e => setForm(f => ({ ...f, body_part: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="e.g. Chest, Brain..." />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Priority</label>
                  <select value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500">
                    <option value="routine">Routine</option>
                    <option value="urgent">Urgent</option>
                    <option value="emergency">Emergency</option>
                    <option value="stat">STAT</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Scheduled Date</label>
                  <input type="datetime-local" value={form.scheduled_date} onChange={e => setForm(f => ({ ...f, scheduled_date: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Referring Doctor</label>
                <select value={form.doctor_id} onChange={e => setForm(f => ({ ...f, doctor_id: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500">
                  <option value="">Select doctor</option>
                  {doctors.map(d => <option key={d.id} value={d.user_id ?? d.id}>Dr. {d.full_name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Clinical Indication</label>
                <textarea value={form.clinical_indication} onChange={e => setForm(f => ({ ...f, clinical_indication: e.target.value }))} rows={2}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                  placeholder="Clinical reason for imaging..." />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowNewOrder(false)} className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
                <button type="submit" disabled={submitting} className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-60" style={{ background: 'linear-gradient(135deg, #0EA5E9, #14B8A6)' }}>
                  {submitting ? 'Ordering...' : 'Place Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
