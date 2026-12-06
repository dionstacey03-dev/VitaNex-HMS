import React, { useEffect, useState } from 'react';
import { 
  Users, UserPlus, Search, Filter, Eye, Edit, Trash2, Heart, 
  ShieldAlert, Phone, Mail, FileText, ChevronRight, CheckCircle2 
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { api } from '../services/api';
import { Patient } from '../types';

export const Patients: React.FC = () => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [genderFilter, setGenderFilter] = useState('');

  const [searchParams, setSearchParams] = useSearchParams();
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [selectedPatientForEdit, setSelectedPatientForEdit] = useState<Patient | null>(null);
  const [patientToDelete, setPatientToDelete] = useState<Patient | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    gender: 'Male',
    date_of_birth: '1985-05-15',
    blood_group: 'O+',
    marital_status: 'Single',
    phone: '',
    email: '',
    address: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    emergency_contact_relation: 'Spouse',
    national_id: '',
    insurance_provider: '',
    insurance_policy_no: '',
    allergies: '',
    chronic_conditions: '',
    medical_history_summary: '',
  });

  const fetchPatients = async () => {
    setLoading(true);
    try {
      const data = await api.getPatients({
        search: search || undefined,
        status: statusFilter || undefined,
        gender: genderFilter || undefined,
      });
      setPatients(data);
    } catch (err) {
      console.error('Failed to fetch patients:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, [search, statusFilter, genderFilter]);

  useEffect(() => {
    if (searchParams.get('new') === 'true') {
      setIsRegisterOpen(true);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (selectedPatientForEdit) {
        await api.updatePatient(selectedPatientForEdit.id, formData);
      } else {
        await api.createPatient(formData);
      }
      setIsRegisterOpen(false);
      setSelectedPatientForEdit(null);
      resetForm();
      fetchPatients();
    } catch (err: any) {
      alert(`Error saving patient: ${err.message}`);
    }
  };

  const resetForm = () => {
    setFormData({
      first_name: '',
      last_name: '',
      gender: 'Male',
      date_of_birth: '1985-05-15',
      blood_group: 'O+',
      marital_status: 'Single',
      phone: '',
      email: '',
      address: '',
      emergency_contact_name: '',
      emergency_contact_phone: '',
      emergency_contact_relation: 'Spouse',
      national_id: '',
      insurance_provider: '',
      insurance_policy_no: '',
      allergies: '',
      chronic_conditions: '',
      medical_history_summary: '',
    });
  };

  const openEditModal = (p: Patient) => {
    setSelectedPatientForEdit(p);
    setFormData({
      first_name: p.first_name,
      last_name: p.last_name,
      gender: p.gender,
      date_of_birth: p.date_of_birth,
      blood_group: p.blood_group || 'O+',
      marital_status: p.marital_status || 'Single',
      phone: p.phone,
      email: p.email || '',
      address: p.address || '',
      emergency_contact_name: p.emergency_contact_name || '',
      emergency_contact_phone: p.emergency_contact_phone || '',
      emergency_contact_relation: p.emergency_contact_relation || 'Spouse',
      national_id: p.national_id || '',
      insurance_provider: p.insurance_provider || '',
      insurance_policy_no: p.insurance_policy_no || '',
      allergies: p.allergies || '',
      chronic_conditions: p.chronic_conditions || '',
      medical_history_summary: p.medical_history_summary || '',
    });
    setIsRegisterOpen(true);
  };

  const handleDeactivate = async () => {
    if (!patientToDelete) return;
    try {
      await api.deletePatient(patientToDelete.id);
      setPatientToDelete(null);
      fetchPatients();
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy-800 dark:text-white tracking-tight">
            Patient Management (EHR / Demographic Records)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Registered patients, clinical profiles, emergency contacts, and active admissions
          </p>
        </div>

        <button
          onClick={() => {
            resetForm();
            setSelectedPatientForEdit(null);
            setIsRegisterOpen(true);
          }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-vitanex-600 hover:bg-vitanex-500 text-white font-bold text-xs shadow-md shadow-vitanex-600/20 transition-all self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          <span>Register New Patient</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-white dark:bg-navy-800 p-4 rounded-2xl border border-slate-200 dark:border-navy-700 shadow-card flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, Patient ID, phone, national ID..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-vitanex-500/40"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="w-full md:w-auto px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 text-slate-700 dark:text-slate-200 focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inpatient">Inpatient (Admitted)</option>
            <option value="Discharged">Discharged</option>
          </select>

          <select
            value={genderFilter}
            onChange={e => setGenderFilter(e.target.value)}
            className="w-full md:w-auto px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 text-slate-700 dark:text-slate-200 focus:outline-none"
          >
            <option value="">All Genders</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      {/* Patient Directory Table */}
      <div className="bg-white dark:bg-navy-800 rounded-3xl border border-slate-200 dark:border-navy-700 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-750 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Patient ID & Name</th>
                <th className="py-3 px-4">Demographics</th>
                <th className="py-3 px-4">Contact Info</th>
                <th className="py-3 px-4">Medical Alert / Allergies</th>
                <th className="py-3 px-4">Insurance</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-navy-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Loading verified patient directory...
                  </td>
                </tr>
              ) : patients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No matching patient records found.
                  </td>
                </tr>
              ) : (
                patients.map(p => (
                  <tr key={p.id} className="hover:bg-slate-50/60 dark:hover:bg-navy-750/50 transition-colors">
                    <td className="py-3 px-4 font-bold text-navy-800 dark:text-white">
                      <Link to={`/patients/${p.id}`} className="hover:text-vitanex-600 dark:hover:text-vitanex-400 flex flex-col">
                        <span>{p.first_name} {p.last_name}</span>
                        <span className="text-[10px] text-slate-400 font-mono font-normal">
                          {p.patient_id}
                        </span>
                      </Link>
                    </td>

                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      <span>{p.gender}, DOB: {p.date_of_birth}</span>
                      <span className="block text-[11px] font-bold text-rose-600">
                        Blood: {p.blood_group || 'N/A'}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      <div className="flex items-center gap-1 font-mono text-[11px]">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span>{p.phone}</span>
                      </div>
                      {p.email && (
                        <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-0.5">
                          <Mail className="w-3 h-3 text-slate-400" />
                          <span className="truncate max-w-[140px]">{p.email}</span>
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      {p.allergies && p.allergies !== 'None known' ? (
                        <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-bold bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-md text-[10px]">
                          <ShieldAlert className="w-3 h-3" /> {p.allergies}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[11px]">No known allergies</span>
                      )}
                      {p.chronic_conditions && (
                        <span className="block text-[10px] text-slate-400 truncate max-w-[150px] mt-0.5">
                          {p.chronic_conditions}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 text-[11px]">
                      {p.insurance_provider ? (
                        <div>
                          <p className="font-semibold text-navy-800 dark:text-slate-200">{p.insurance_provider}</p>
                          <p className="text-[10px] font-mono text-slate-400">{p.insurance_policy_no}</p>
                        </div>
                      ) : (
                        <span className="text-slate-400">Self-Pay</span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <Badge
                        variant={
                          p.status === 'Inpatient' ? 'danger' :
                          p.status === 'Active' ? 'success' : 'neutral'
                        }
                        size="sm"
                        dot
                      >
                        {p.status || 'Active'}
                      </Badge>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/patients/${p.id}`}
                          className="p-1.5 rounded-lg text-vitanex-600 hover:bg-vitanex-50 dark:hover:bg-vitanex-950 transition-colors"
                          title="Patient 360 View"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => openEditModal(p)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-navy-700 transition-colors"
                          title="Edit Patient"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setPatientToDelete(p)}
                          className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                          title="Deactivate Patient"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Patient Registration / Edit Modal */}
      <Modal
        isOpen={isRegisterOpen}
        onClose={() => {
          setIsRegisterOpen(false);
          setSelectedPatientForEdit(null);
        }}
        title={selectedPatientForEdit ? `Edit Patient: ${selectedPatientForEdit.patient_id}` : 'Register New Hospital Patient'}
        subtitle="Complete demographic, emergency contacts, allergies, and insurance details"
        maxWidth="2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Names */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">First Name *</label>
              <input
                type="text"
                required
                value={formData.first_name}
                onChange={e => setFormData({ ...formData, first_name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Last Name *</label>
              <input
                type="text"
                required
                value={formData.last_name}
                onChange={e => setFormData({ ...formData, last_name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              />
            </div>
          </div>

          {/* Demographics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Gender *</label>
              <select
                value={formData.gender}
                onChange={e => setFormData({ ...formData, gender: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Date of Birth *</label>
              <input
                type="date"
                required
                value={formData.date_of_birth}
                onChange={e => setFormData({ ...formData, date_of_birth: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Blood Group</label>
              <select
                value={formData.blood_group}
                onChange={e => setFormData({ ...formData, blood_group: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              >
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Marital Status</label>
              <select
                value={formData.marital_status}
                onChange={e => setFormData({ ...formData, marital_status: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              >
                <option value="Single">Single</option>
                <option value="Married">Married</option>
                <option value="Divorced">Divorced</option>
                <option value="Widowed">Widowed</option>
              </select>
            </div>
          </div>

          {/* Contact */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Phone Number *</label>
              <input
                type="tel"
                required
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+1 (555) 000-0000"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Email Address</label>
              <input
                type="email"
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                placeholder="patient@example.com"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Residential Address</label>
            <input
              type="text"
              value={formData.address}
              onChange={e => setFormData({ ...formData, address: e.target.value })}
              placeholder="Street Address, City, State, ZIP"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
            />
          </div>

          {/* Emergency Contact */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-850 border border-slate-200 dark:border-navy-700 space-y-3">
            <h4 className="font-bold text-navy-800 dark:text-white uppercase tracking-wider text-[11px]">
              Emergency Contact Information
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Name</label>
                <input
                  type="text"
                  value={formData.emergency_contact_name}
                  onChange={e => setFormData({ ...formData, emergency_contact_name: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Relationship</label>
                <input
                  type="text"
                  value={formData.emergency_contact_relation}
                  onChange={e => setFormData({ ...formData, emergency_contact_relation: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Contact Phone</label>
                <input
                  type="tel"
                  value={formData.emergency_contact_phone}
                  onChange={e => setFormData({ ...formData, emergency_contact_phone: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800"
                />
              </div>
            </div>
          </div>

          {/* Medical Alerts & Allergies */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-rose-600 dark:text-rose-400 mb-1">Allergies (Critical Alert)</label>
              <input
                type="text"
                value={formData.allergies}
                onChange={e => setFormData({ ...formData, allergies: e.target.value })}
                placeholder="e.g. Penicillin, Latex, Peanuts"
                className="w-full px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/30 dark:bg-rose-950/20 font-semibold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Chronic Conditions</label>
              <input
                type="text"
                value={formData.chronic_conditions}
                onChange={e => setFormData({ ...formData, chronic_conditions: e.target.value })}
                placeholder="e.g. Hypertension, Diabetes Type 2"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              />
            </div>
          </div>

          {/* Insurance */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Insurance Provider</label>
              <input
                type="text"
                value={formData.insurance_provider}
                onChange={e => setFormData({ ...formData, insurance_provider: e.target.value })}
                placeholder="e.g. BlueCross BlueShield"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Policy / Member ID</label>
              <input
                type="text"
                value={formData.insurance_policy_no}
                onChange={e => setFormData({ ...formData, insurance_policy_no: e.target.value })}
                placeholder="e.g. BCBS-994820"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              />
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-navy-700">
            <button
              type="button"
              onClick={() => {
                setIsRegisterOpen(false);
                setSelectedPatientForEdit(null);
              }}
              className="px-4 py-2 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-750 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 font-bold text-white bg-vitanex-600 hover:bg-vitanex-500 rounded-xl shadow-md"
            >
              {selectedPatientForEdit ? 'Save Changes' : 'Complete Registration'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete / Deactivate Confirm Dialog */}
      <ConfirmDialog
        isOpen={!!patientToDelete}
        onClose={() => setPatientToDelete(null)}
        onConfirm={handleDeactivate}
        title="Deactivate Patient Record"
        message={`Are you sure you want to deactivate patient ${patientToDelete?.first_name} ${patientToDelete?.last_name} (${patientToDelete?.patient_id})? The record will be archived for clinical audit compliance.`}
        confirmText="Deactivate"
        variant="danger"
      />
    </div>
  );
};
