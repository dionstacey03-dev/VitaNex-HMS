import React, { useState, useEffect } from 'react';
import { Users, Stethoscope, Star, Phone, Mail, Calendar, Plus, Search, Filter, ChevronDown, Clock, CheckCircle } from 'lucide-react';
import { api } from '../services/api';
import { formatLKR } from '../utils/localization';

interface Doctor {
  id: number;
  full_name: string;
  email: string;
  phone?: string;
  specialization?: string;
  department?: string;
  department_id?: number;
  consultation_fee?: number;
  is_available: boolean;
  qualification?: string;
  experience_years?: number;
  doctor_profile?: any;
}

interface StaffMember {
  id: number;
  full_name: string;
  email: string;
  phone?: string;
  role: string;
  department?: string;
  is_active: boolean;
}

interface Department {
  id: number;
  name: string;
}

export default function DoctorsStaff() {
  const [activeTab, setActiveTab] = useState<'doctors' | 'staff'>('doctors');
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [availFilter, setAvailFilter] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [docRes, staffRes, deptRes] = await Promise.all([
          api.get('/staff/doctors'),
          api.get('/staff'),
          api.get('/departments'),
        ]);
        setDoctors(Array.isArray(docRes.data) ? docRes.data : docRes.data.items || []);
        setStaff(Array.isArray(staffRes.data) ? staffRes.data : staffRes.data.items || []);
        setDepartments(Array.isArray(deptRes.data) ? deptRes.data : deptRes.data.items || []);
      } catch { }
      setLoading(false);
    };
    loadData();
  }, []);

  const filteredDoctors = doctors.filter(d => {
    const matchSearch = !search || d.full_name.toLowerCase().includes(search.toLowerCase()) || (d.specialization || '').toLowerCase().includes(search.toLowerCase());
    const matchDept = !deptFilter || d.department === deptFilter;
    const matchAvail = !availFilter || (availFilter === 'available' ? d.is_available : !d.is_available);
    return matchSearch && matchDept && matchAvail;
  });

  const filteredStaff = staff.filter(s => {
    const matchSearch = !search || s.full_name.toLowerCase().includes(search.toLowerCase()) || s.role.toLowerCase().includes(search.toLowerCase());
    const matchDept = !deptFilter || s.department === deptFilter;
    return matchSearch && matchDept;
  });

  const roleColors: Record<string, string> = {
    doctor: 'bg-blue-100 text-blue-700',
    nurse: 'bg-green-100 text-green-700',
    receptionist: 'bg-yellow-100 text-yellow-700',
    pharmacist: 'bg-orange-100 text-orange-700',
    lab_technician: 'bg-pink-100 text-pink-700',
    radiology_technician: 'bg-purple-100 text-purple-700',
    accountant: 'bg-indigo-100 text-indigo-700',
    hospital_admin: 'bg-red-100 text-red-700',
    admin: 'bg-gray-100 text-gray-700',
  };

  const roleLabel = (role: string) => role.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Doctors & Staff</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            {doctors.length} doctors · {staff.length} total staff members
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl w-fit">
        {(['doctors', 'staff'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === tab ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'}`}
          >
            {tab === 'doctors' ? `Doctors (${doctors.length})` : `All Staff (${staff.length})`}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder={activeTab === 'doctors' ? "Search by name or specialization..." : "Search by name or role..."}
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <select
          value={deptFilter}
          onChange={e => setDeptFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
        >
          <option value="">All Departments</option>
          {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
        </select>
        {activeTab === 'doctors' && (
          <select
            value={availFilter}
            onChange={e => setAvailFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="">All Status</option>
            <option value="available">Available</option>
            <option value="unavailable">Unavailable</option>
          </select>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : activeTab === 'doctors' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredDoctors.map(doctor => (
            <div
              key={doctor.id}
              onClick={() => setSelectedDoctor(doctor)}
              className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 hover:shadow-md hover:border-teal-300 dark:hover:border-teal-700 transition-all cursor-pointer group"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-white text-lg flex-shrink-0"
                    style={{ background: 'linear-gradient(135deg, #0EA5E9, #14B8A6)' }}>
                    {doctor.full_name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white text-sm group-hover:text-teal-600 transition-colors">
                      Dr. {doctor.full_name}
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{doctor.specialization || 'General Practice'}</p>
                  </div>
                </div>
                <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${doctor.is_available ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${doctor.is_available ? 'bg-green-500' : 'bg-gray-400'}`} />
                  {doctor.is_available ? 'Available' : 'Off Duty'}
                </span>
              </div>

              <div className="space-y-2 mb-4">
                {doctor.department && (
                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                    <Stethoscope className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{doctor.department}</span>
                  </div>
                )}
                {doctor.email && (
                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                    <Mail className="w-3.5 h-3.5 flex-shrink-0" />
                    <span className="truncate">{doctor.email}</span>
                  </div>
                )}
                {doctor.phone && (
                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                    <Phone className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{doctor.phone}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-gray-800">
                <div>
                  <div className="text-xs text-gray-400">Consultation Fee</div>
                  <div className="text-sm font-semibold text-teal-600">
                    {doctor.consultation_fee ? formatLKR(doctor.consultation_fee) : '—'}
                  </div>
                </div>
                {doctor.experience_years && (
                  <div className="text-right">
                    <div className="text-xs text-gray-400">Experience</div>
                    <div className="text-sm font-medium text-gray-700 dark:text-gray-300">{doctor.experience_years} yrs</div>
                  </div>
                )}
              </div>
            </div>
          ))}

          {filteredDoctors.length === 0 && (
            <div className="col-span-3 text-center py-16">
              <Stethoscope className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 dark:text-gray-400 font-medium">No doctors found</p>
              <p className="text-gray-400 text-sm mt-1">Try adjusting your search filters</p>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          {filteredStaff.length === 0 ? (
            <div className="p-12 text-center">
              <Users className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 dark:text-gray-400">No staff members found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-800">
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-6 py-4">Name</th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-6 py-4">Role</th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-6 py-4">Department</th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-6 py-4">Contact</th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-6 py-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                  {filteredStaff.map(member => (
                    <tr key={member.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white text-sm flex-shrink-0"
                            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
                            {member.full_name.charAt(0)}
                          </div>
                          <div>
                            <div className="font-medium text-gray-900 dark:text-white text-sm">{member.full_name}</div>
                            <div className="text-xs text-gray-400">{member.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${roleColors[member.role] || 'bg-gray-100 text-gray-700'}`}>
                          {roleLabel(member.role)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">{member.department || '—'}</td>
                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">{member.phone || member.email}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${member.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${member.is_active ? 'bg-green-500' : 'bg-red-500'}`} />
                          {member.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Doctor Detail Modal */}
      {selectedDoctor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg">
            <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Doctor Profile</h2>
              <button onClick={() => setSelectedDoctor(null)} className="text-gray-400 hover:text-gray-600 text-xl">×</button>
            </div>
            <div className="p-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center font-bold text-white text-2xl"
                  style={{ background: 'linear-gradient(135deg, #0EA5E9, #14B8A6)' }}>
                  {selectedDoctor.full_name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">Dr. {selectedDoctor.full_name}</h3>
                  <p className="text-teal-600 font-medium">{selectedDoctor.specialization || 'General Practice'}</p>
                  <p className="text-gray-500 text-sm">{selectedDoctor.department}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'Email', value: selectedDoctor.email },
                  { label: 'Phone', value: selectedDoctor.phone || '—' },
                  { label: 'Qualification', value: selectedDoctor.qualification || '—' },
                  { label: 'Experience', value: selectedDoctor.experience_years ? `${selectedDoctor.experience_years} years` : '—' },
                  { label: 'Consultation Fee', value: selectedDoctor.consultation_fee ? formatLKR(selectedDoctor.consultation_fee) : '—' },
                  { label: 'Status', value: selectedDoctor.is_available ? 'Available' : 'Off Duty' },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3">
                    <div className="text-xs text-gray-400 mb-0.5">{label}</div>
                    <div className="text-sm font-medium text-gray-900 dark:text-white">{value}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="px-6 pb-6">
              <button onClick={() => setSelectedDoctor(null)}
                className="w-full py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
