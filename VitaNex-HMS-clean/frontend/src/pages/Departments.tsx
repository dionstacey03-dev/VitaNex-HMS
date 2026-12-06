import React, { useState, useEffect } from 'react';
import { Building2, Users, BedDouble, Stethoscope, MapPin, Plus, Edit2, ChevronRight } from 'lucide-react';
import { api } from '../services/api';

interface Department {
  id: number;
  name: string;
  description?: string;
  department_type: string;
  head_doctor_name?: string;
  phone?: string;
  location?: string;
  is_active: boolean;
  beds_count?: number;
  staff_count?: number;
}

const typeColors: Record<string, string> = {
  clinical: 'bg-blue-100 text-blue-700',
  surgical: 'bg-red-100 text-red-700',
  diagnostic: 'bg-purple-100 text-purple-700',
  emergency: 'bg-orange-100 text-orange-700',
  support: 'bg-gray-100 text-gray-700',
  administrative: 'bg-yellow-100 text-yellow-700',
};

const typeIcons: Record<string, string> = {
  clinical: '🏥',
  surgical: '🔬',
  diagnostic: '🧪',
  emergency: '🚨',
  support: '🏪',
  administrative: '🏢',
};

export default function Departments() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [form, setForm] = useState({ name: '', department_type: 'clinical', description: '', phone: '', location: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [deptRes, docRes] = await Promise.all([
          api.get('/departments'),
          api.get('/staff/doctors'),
        ]);
        setDepartments(Array.isArray(deptRes.data) ? deptRes.data : deptRes.data.items || []);
        setDoctors(Array.isArray(docRes.data) ? docRes.data : docRes.data.items || []);
      } catch { }
      setLoading(false);
    };
    load();
  }, []);

  const types = [...new Set(departments.map(d => d.department_type))].filter(Boolean);

  const filtered = departments.filter(d => {
    const q = search.toLowerCase();
    const matchSearch = !q || d.name.toLowerCase().includes(q) || (d.description || '').toLowerCase().includes(q);
    const matchType = !typeFilter || d.department_type === typeFilter;
    return matchSearch && matchType;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/departments', { ...form, code: form.name.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 20), location_floor: form.location || undefined });
      setShowNew(false);
      setForm({ name: '', department_type: 'clinical', description: '', phone: '', location: '' });
      const res = await api.get('/departments');
      setDepartments(Array.isArray(res.data) ? res.data : res.data.items || []);
    } catch { }
    setSubmitting(false);
  };

  const activeDepts = departments.filter(d => d.is_active);
  const clinicalDepts = departments.filter(d => d.department_type === 'clinical');
  const surgicalDepts = departments.filter(d => d.department_type === 'surgical');

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Departments & Facilities</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Hospital clinical and operational departments</p>
        </div>
        <button onClick={() => setShowNew(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-white text-sm font-medium"
          style={{ background: 'linear-gradient(135deg, #0EA5E9, #14B8A6)' }}>
          <Plus className="w-4 h-4" /> Add Department
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Departments', value: departments.length, color: 'text-blue-600' },
          { label: 'Active', value: activeDepts.length, color: 'text-green-600' },
          { label: 'Clinical', value: clinicalDepts.length, color: 'text-teal-600' },
          { label: 'Surgical', value: surgicalDepts.length, color: 'text-red-600' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
            <div className="text-xs text-gray-400 mb-1">{label}</div>
            <div className={`text-3xl font-bold ${color}`}>{value}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <input type="text" placeholder="Search departments..." value={search} onChange={e => setSearch(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-500" />
        </div>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="">All Types</option>
          {types.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map(dept => (
            <div key={dept.id} className={`bg-white dark:bg-gray-900 rounded-2xl border p-5 transition-all hover:shadow-md ${dept.is_active ? 'border-gray-200 dark:border-gray-700' : 'border-red-200 dark:border-red-900 opacity-60'}`}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-xl bg-gradient-to-br from-blue-50 to-teal-50 dark:from-blue-900/30 dark:to-teal-900/30 flex-shrink-0">
                    {typeIcons[dept.department_type] || '🏥'}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white text-sm leading-tight">{dept.name}</h3>
                    <span className={`inline-flex px-2 py-0.5 rounded-md text-xs font-medium mt-0.5 ${typeColors[dept.department_type] || 'bg-gray-100 text-gray-700'}`}>
                      {dept.department_type}
                    </span>
                  </div>
                </div>
                <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${dept.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${dept.is_active ? 'bg-green-500' : 'bg-red-500'}`} />
                  {dept.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>

              {dept.description && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-3 leading-relaxed line-clamp-2">{dept.description}</p>
              )}

              <div className="space-y-1.5">
                {dept.head_doctor_name && (
                  <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                    <Stethoscope className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>Head: Dr. {dept.head_doctor_name}</span>
                  </div>
                )}
                {dept.phone && (
                  <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                    <span>📞 {dept.phone}</span>
                  </div>
                )}
                {dept.location && (
                  <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                    <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{dept.location}</span>
                  </div>
                )}
              </div>

              {(dept.beds_count !== undefined || dept.staff_count !== undefined) && (
                <div className="flex gap-3 mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                  {dept.beds_count !== undefined && (
                    <div className="flex items-center gap-1 text-xs text-gray-400">
                      <BedDouble className="w-3.5 h-3.5" /> {dept.beds_count} beds
                    </div>
                  )}
                  {dept.staff_count !== undefined && (
                    <div className="flex items-center gap-1 text-xs text-gray-400">
                      <Users className="w-3.5 h-3.5" /> {dept.staff_count} staff
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-3 text-center py-16 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700">
              <Building2 className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 dark:text-gray-400">No departments found</p>
            </div>
          )}
        </div>
      )}

      {/* Add Department Modal */}
      {showNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md">
            <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Add Department</h2>
              <button onClick={() => setShowNew(false)} className="text-gray-400 hover:text-gray-600 text-xl">×</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Department Name *</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="e.g. Cardiology" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Type</label>
                <select value={form.department_type} onChange={e => setForm(f => ({ ...f, department_type: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500">
                  {['clinical', 'surgical', 'diagnostic', 'emergency', 'support', 'administrative'].map(t => (
                    <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                  placeholder="Brief description of the department..." />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone</label>
                  <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="+1 (555) 000-0000" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Location / Floor</label>
                  <input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="e.g. Floor 3, Wing B" />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowNew(false)} className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
                <button type="submit" disabled={submitting} className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-60" style={{ background: 'linear-gradient(135deg, #0EA5E9, #14B8A6)' }}>
                  {submitting ? 'Creating...' : 'Create Department'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
