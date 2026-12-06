import React, { useEffect, useState } from 'react';
import { 
  Calendar as CalendarIcon, Clock, Plus, Search, Filter, AlertCircle, 
  CheckCircle2, XCircle, Stethoscope, ChevronLeft, ChevronRight, User
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';
import { api } from '../services/api';
import { Appointment, DoctorProfile, Patient, Department } from '../types';

export const Appointments: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);

  const [loading, setLoading] = useState(true);
  const [selectedDoctor, setSelectedDoctor] = useState<string>('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  const [searchParams] = useSearchParams();
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [conflictError, setConflictError] = useState<string | null>(null);

  // Booking Form State
  const [formData, setFormData] = useState({
    patient_id: '',
    doctor_id: '',
    department_id: '',
    appointment_date: new Date().toISOString().split('T')[0],
    appointment_time: '10:00 AM',
    appointment_type: 'Consultation',
    symptoms: '',
    fee: 120.0,
  });

  const timeSlots = [
    '08:30 AM', '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM',
    '11:30 AM', '01:30 PM', '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM', '04:00 PM'
  ];

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [aptsData, docsData, deptsData, patsData] = await Promise.all([
        api.getAppointments({
          doctor_id: selectedDoctor ? parseInt(selectedDoctor, 10) : undefined,
          department_id: selectedDepartment ? parseInt(selectedDepartment, 10) : undefined,
          status: statusFilter || undefined,
        }),
        api.getDoctors(),
        api.getDepartments(),
        api.getPatients({ limit: 50 }),
      ]);
      setAppointments(aptsData);
      setDoctors(docsData);
      setDepartments(deptsData);
      setPatients(patsData);

      if (docsData.length > 0 && !formData.doctor_id) {
        setFormData(prev => ({
          ...prev,
          doctor_id: String(docsData[0].user_id),
          department_id: String(docsData[0].department_id),
          fee: docsData[0].consultation_fee,
        }));
      }
      if (patsData.length > 0 && !formData.patient_id) {
        setFormData(prev => ({ ...prev, patient_id: String(patsData[0].id) }));
      }
    } catch (err) {
      console.error('Failed to load appointments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [selectedDoctor, selectedDepartment, statusFilter]);

  useEffect(() => {
    if (searchParams.get('new') === 'true') {
      setIsBookModalOpen(true);
    }
  }, [searchParams]);

  const handleDoctorChange = (docUserId: string) => {
    const doc = doctors.find(d => String(d.user_id) === docUserId);
    setFormData({
      ...formData,
      doctor_id: docUserId,
      department_id: doc ? String(doc.department_id) : formData.department_id,
      fee: doc ? doc.consultation_fee : 120.0,
    });
    setConflictError(null);
  };

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setConflictError(null);
    try {
      await api.createAppointment({
        patient_id: parseInt(formData.patient_id, 10),
        doctor_id: parseInt(formData.doctor_id, 10),
        department_id: parseInt(formData.department_id, 10),
        appointment_date: formData.appointment_date,
        appointment_time: formData.appointment_time,
        appointment_type: formData.appointment_type,
        symptoms: formData.symptoms,
        fee: formData.fee,
      });
      setIsBookModalOpen(false);
      fetchAllData();
    } catch (err: any) {
      setConflictError(err.message);
    }
  };

  const handleStatusUpdate = async (aptId: number, newStatus: string) => {
    try {
      await api.updateAppointmentStatus(aptId, newStatus);
      fetchAllData();
    } catch (err: any) {
      alert(`Error updating status: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy-800 dark:text-white tracking-tight">
            Appointment Management & Doctor Scheduling
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real-time consultation booking, slot conflict prevention, and queue check-in
          </p>
        </div>

        <button
          onClick={() => {
            setConflictError(null);
            setIsBookModalOpen(true);
          }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-vitanex-600 hover:bg-vitanex-500 text-white font-bold text-xs shadow-md shadow-vitanex-600/20 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Book Appointment</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-navy-800 p-4 rounded-2xl border border-slate-200 dark:border-navy-700 shadow-card flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          {/* Doctor filter */}
          <select
            value={selectedDoctor}
            onChange={e => setSelectedDoctor(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 text-slate-700 dark:text-slate-200"
          >
            <option value="">All Physicians</option>
            {doctors.map(d => (
              <option key={d.id} value={d.user_id}>
                {d.user?.full_name} ({d.specialization})
              </option>
            ))}
          </select>

          {/* Department filter */}
          <select
            value={selectedDepartment}
            onChange={e => setSelectedDepartment(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 text-slate-700 dark:text-slate-200"
          >
            <option value="">All Departments</option>
            {departments.map(d => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>

          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 text-slate-700 dark:text-slate-200"
          >
            <option value="">All Statuses</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Waiting">Waiting</option>
            <option value="In-Consultation">In-Consultation</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        <div className="text-xs text-slate-400 font-medium">
          Showing <strong className="text-navy-800 dark:text-white">{appointments.length}</strong> appointments
        </div>
      </div>

      {/* Appointments Data Table */}
      <div className="bg-white dark:bg-navy-800 rounded-3xl border border-slate-200 dark:border-navy-700 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-750 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Appointment ID</th>
                <th className="py-3 px-4">Patient</th>
                <th className="py-3 px-4">Attending Doctor</th>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">Type & Fee</th>
                <th className="py-3 px-4">Symptoms / Reason</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-navy-700">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    Loading appointments schedule...
                  </td>
                </tr>
              ) : appointments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No appointments found matching current filters.
                  </td>
                </tr>
              ) : (
                appointments.map(apt => (
                  <tr key={apt.id} className="hover:bg-slate-50/60 dark:hover:bg-navy-750/50 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-navy-800 dark:text-white">
                      {apt.appointment_number}
                    </td>

                    <td className="py-3 px-4 font-bold text-navy-800 dark:text-white">
                      <Link to={`/patients/${apt.patient_id}`} className="hover:text-vitanex-600 dark:hover:text-vitanex-400">
                        {apt.patient?.first_name} {apt.patient?.last_name}
                      </Link>
                      <span className="block text-[10px] text-slate-400 font-mono font-normal">
                        {apt.patient?.patient_id}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-700 dark:text-slate-200 font-medium">
                      <div className="flex items-center gap-1.5">
                        <Stethoscope className="w-3.5 h-3.5 text-vitanex-500 shrink-0" />
                        <span>{apt.doctor?.full_name}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 block ml-5">
                        {apt.department?.name}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-700 dark:text-slate-200">
                      <div className="flex items-center gap-1 font-semibold">
                        <CalendarIcon className="w-3.5 h-3.5 text-slate-400" />
                        <span>{apt.appointment_date}</span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{apt.appointment_time}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      <span className="font-semibold block">{apt.appointment_type}</span>
                      <span className="text-[11px] text-slate-400">${apt.fee.toFixed(2)}</span>
                    </td>

                    <td className="py-3 px-4 text-slate-500 max-w-[200px] truncate">
                      {apt.symptoms || 'Routine clinic consult'}
                    </td>

                    <td className="py-3 px-4">
                      <Badge
                        variant={
                          apt.status === 'Confirmed' ? 'success' :
                          apt.status === 'Waiting' ? 'amber' :
                          apt.status === 'In-Consultation' ? 'purple' :
                          apt.status === 'Cancelled' ? 'danger' : 'info'
                        }
                        size="sm"
                        dot
                      >
                        {apt.status}
                      </Badge>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {apt.status === 'Scheduled' && (
                          <button
                            onClick={() => handleStatusUpdate(apt.id, 'Confirmed')}
                            className="px-2 py-1 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold text-[10px] hover:bg-emerald-100"
                            title="Confirm Booking"
                          >
                            Confirm
                          </button>
                        )}
                        {apt.status === 'Confirmed' && (
                          <button
                            onClick={() => handleStatusUpdate(apt.id, 'Waiting')}
                            className="px-2 py-1 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-semibold text-[10px] hover:bg-amber-100"
                            title="Patient Checked In"
                          >
                            Check In
                          </button>
                        )}
                        {apt.status === 'Waiting' && (
                          <button
                            onClick={() => handleStatusUpdate(apt.id, 'In-Consultation')}
                            className="px-2 py-1 rounded bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 font-semibold text-[10px] hover:bg-purple-100"
                            title="Start Consultation"
                          >
                            Consult
                          </button>
                        )}
                        {apt.status === 'In-Consultation' && (
                          <button
                            onClick={() => handleStatusUpdate(apt.id, 'Completed')}
                            className="px-2 py-1 rounded bg-vitanex-50 dark:bg-vitanex-950/40 text-vitanex-700 dark:text-vitanex-300 font-semibold text-[10px] hover:bg-vitanex-100"
                            title="Mark Completed"
                          >
                            Finish
                          </button>
                        )}
                        {apt.status !== 'Cancelled' && apt.status !== 'Completed' && (
                          <button
                            onClick={() => handleStatusUpdate(apt.id, 'Cancelled')}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 transition-colors"
                            title="Cancel Appointment"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Booking Modal with Conflict Prevention */}
      <Modal
        isOpen={isBookModalOpen}
        onClose={() => setIsBookModalOpen(false)}
        title="Schedule Clinical Appointment"
        subtitle="Automatic doctor schedule verification and overlapping clash prevention"
        maxWidth="lg"
      >
        <form onSubmit={handleBookSubmit} className="space-y-4 text-xs">
          {conflictError && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Booking Conflict Detected</p>
                <p className="text-[11px] mt-0.5">{conflictError}</p>
              </div>
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Select Patient *</label>
            <select
              required
              value={formData.patient_id}
              onChange={e => setFormData({ ...formData, patient_id: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
            >
              {patients.map(p => (
                <option key={p.id} value={p.id}>
                  {p.first_name} {p.last_name} ({p.patient_id}) - {p.phone}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Attending Physician *</label>
              <select
                required
                value={formData.doctor_id}
                onChange={e => handleDoctorChange(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              >
                {doctors.map(d => (
                  <option key={d.id} value={d.user_id}>
                    {d.user?.full_name} ({d.specialization})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Department</label>
              <select
                value={formData.department_id}
                onChange={e => setFormData({ ...formData, department_id: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              >
                {departments.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Appointment Date *</label>
              <input
                type="date"
                required
                value={formData.appointment_date}
                onChange={e => {
                  setFormData({ ...formData, appointment_date: e.target.value });
                  setConflictError(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Time Slot *</label>
              <select
                value={formData.appointment_time}
                onChange={e => {
                  setFormData({ ...formData, appointment_time: e.target.value });
                  setConflictError(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 font-mono"
              >
                {timeSlots.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Appointment Type</label>
              <select
                value={formData.appointment_type}
                onChange={e => setFormData({ ...formData, appointment_type: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              >
                <option value="Consultation">First Consultation</option>
                <option value="Follow-up">Follow-up Review</option>
                <option value="Routine">Routine Annual Check</option>
                <option value="Emergency">Urgent Clinical Review</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Consultation Tariff ($)</label>
              <input
                type="number"
                value={formData.fee}
                onChange={e => setFormData({ ...formData, fee: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Presenting Symptoms / Chief Complaint</label>
            <textarea
              rows={2}
              value={formData.symptoms}
              onChange={e => setFormData({ ...formData, symptoms: e.target.value })}
              placeholder="e.g. Mild shortness of breath, follow-up on lipid panel"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-navy-700">
            <button
              type="button"
              onClick={() => setIsBookModalOpen(false)}
              className="px-4 py-2 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 font-bold text-white bg-vitanex-600 hover:bg-vitanex-500 rounded-xl shadow-md"
            >
              Confirm & Book Slot
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
