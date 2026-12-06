import React, { useEffect, useState } from 'react';
import { formatLKR } from '../utils/localization';
import { 
  Bed as BedIcon, CheckCircle2, AlertCircle, ArrowRightLeft, 
  LogOut, UserPlus, Filter, ShieldCheck, Clock, Building2, User
} from 'lucide-react';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { api } from '../services/api';
import { Ward, Bed, Admission, Patient, DoctorProfile } from '../types';

export const InpatientBeds: React.FC = () => {
  const [wards, setWards] = useState<Ward[]>([]);
  const [beds, setBeds] = useState<Bed[]>([]);
  const [admissions, setAdmissions] = useState<Admission[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);

  const [loading, setLoading] = useState(true);
  const [selectedWard, setSelectedWard] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [viewMode, setViewMode] = useState<'matrix' | 'admissions'>('matrix');

  // Modals
  const [selectedBedForAdmission, setSelectedBedForAdmission] = useState<Bed | null>(null);
  const [selectedAdmissionForAction, setSelectedAdmissionForAction] = useState<Admission | null>(null);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isDischargeModalOpen, setIsDischargeModalOpen] = useState(false);

  // Forms
  const [admitForm, setAdmitForm] = useState({
    patient_id: '',
    doctor_id: '',
    admission_reason: '',
    diagnosis: '',
    condition_at_admission: 'Stable',
  });

  const [transferTarget, setTransferTarget] = useState({
    new_ward_id: '',
    new_bed_id: '',
  });

  const [dischargeSummary, setDischargeSummary] = useState(
    'Patient clinically evaluated and stabilized. Discharged with home medications and 14-day outpatient follow-up.'
  );

  const fetchAllInpatientData = async () => {
    setLoading(true);
    try {
      const [wardsData, bedsData, admData, patsData, docsData] = await Promise.all([
        api.getWards(),
        api.getBeds({
          ward_id: selectedWard ? parseInt(selectedWard, 10) : undefined,
          status: statusFilter || undefined,
        }),
        api.getAdmissions(),
        api.getPatients({ limit: 50 }),
        api.getDoctors(),
      ]);
      setWards(wardsData);
      setBeds(bedsData);
      setAdmissions(admData);
      setPatients(patsData);
      setDoctors(docsData);

      if (patsData.length > 0 && !admitForm.patient_id) {
        setAdmitForm(prev => ({ ...prev, patient_id: String(patsData[0].id) }));
      }
      if (docsData.length > 0 && !admitForm.doctor_id) {
        setAdmitForm(prev => ({ ...prev, doctor_id: String(docsData[0].user_id) }));
      }
    } catch (err) {
      console.error('Failed to load inpatient data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllInpatientData();
  }, [selectedWard, statusFilter]);

  const handleAdmitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBedForAdmission) return;
    try {
      await api.admitPatient({
        patient_id: parseInt(admitForm.patient_id, 10),
        doctor_id: parseInt(admitForm.doctor_id, 10),
        ward_id: selectedBedForAdmission.ward_id,
        room_id: selectedBedForAdmission.room_id,
        bed_id: selectedBedForAdmission.id,
        admission_reason: admitForm.admission_reason,
        diagnosis: admitForm.diagnosis,
        condition_at_admission: admitForm.condition_at_admission,
      });
      setSelectedBedForAdmission(null);
      setAdmitForm({
        patient_id: patients[0]?.id ? String(patients[0].id) : '',
        doctor_id: doctors[0]?.user_id ? String(doctors[0].user_id) : '',
        admission_reason: '',
        diagnosis: '',
        condition_at_admission: 'Stable',
      });
      fetchAllInpatientData();
    } catch (err: any) {
      alert(`Admission Failed: ${err.message}`);
    }
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdmissionForAction || !transferTarget.new_bed_id) return;
    const targetBed = beds.find(b => String(b.id) === transferTarget.new_bed_id);
    if (!targetBed) return;

    try {
      await api.transferPatient(
        selectedAdmissionForAction.id,
        targetBed.ward_id,
        targetBed.room_id,
        targetBed.id
      );
      setIsTransferModalOpen(false);
      setSelectedAdmissionForAction(null);
      fetchAllInpatientData();
    } catch (err: any) {
      alert(`Transfer Failed: ${err.message}`);
    }
  };

  const handleDischargeConfirm = async () => {
    if (!selectedAdmissionForAction) return;
    try {
      await api.dischargePatient(selectedAdmissionForAction.id, dischargeSummary);
      setIsDischargeModalOpen(false);
      setSelectedAdmissionForAction(null);
      fetchAllInpatientData();
    } catch (err: any) {
      alert(`Discharge Failed: ${err.message}`);
    }
  };

  // Metrics
  const totalBeds = beds.length;
  const availableCount = beds.filter(b => b.status === 'Available').length;
  const occupiedCount = beds.filter(b => b.status === 'Occupied').length;
  const occupancyPercent = totalBeds > 0 ? Math.round((occupiedCount / totalBeds) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy-800 dark:text-white tracking-tight">
            Inpatient & Bed Management (IPD)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real-time Bed Matrix grid, ward transfers, and clinical admission/discharge workflows
          </p>
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-2 bg-slate-100 dark:bg-navy-800 p-1 rounded-xl border border-slate-200 dark:border-navy-700 self-start sm:self-auto">
          <button
            onClick={() => setViewMode('matrix')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              viewMode === 'matrix' ? 'bg-white dark:bg-navy-700 text-vitanex-600 dark:text-white shadow-sm' : 'text-slate-500'
            }`}
          >
            Interactive Bed Matrix
          </button>
          <button
            onClick={() => setViewMode('admissions')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              viewMode === 'admissions' ? 'bg-white dark:bg-navy-700 text-vitanex-600 dark:text-white shadow-sm' : 'text-slate-500'
            }`}
          >
            Admissions Directory
          </button>
        </div>
      </div>

      {/* Capacity Overview Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-navy-800 border border-slate-200 dark:border-navy-700">
          <p className="text-xs text-slate-400 uppercase font-bold">Total Ward Beds</p>
          <p className="text-2xl font-black text-navy-800 dark:text-white mt-1">{totalBeds}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Across 7 specialized wards</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-navy-800 border border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/20 dark:bg-emerald-950/20">
          <p className="text-xs text-emerald-600 dark:text-emerald-400 uppercase font-bold">Available Beds</p>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{availableCount}</p>
          <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">Ready for immediate intake</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-navy-800 border border-rose-200/80 dark:border-rose-800/60 bg-rose-50/20 dark:bg-rose-950/20">
          <p className="text-xs text-rose-600 dark:text-rose-400 uppercase font-bold">Occupied Beds</p>
          <p className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1">{occupiedCount}</p>
          <p className="text-[11px] text-rose-700 dark:text-rose-300 mt-0.5">Active inpatient stays</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-navy-800 border border-slate-200 dark:border-navy-700">
          <p className="text-xs text-slate-400 uppercase font-bold">Overall Occupancy</p>
          <p className="text-2xl font-black text-vitanex-600 mt-1">{occupancyPercent}%</p>
          <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-navy-700 mt-2 overflow-hidden">
            <div className="h-full bg-vitanex-500 rounded-full" style={{ width: `${occupancyPercent}%` }} />
          </div>
        </div>
      </div>

      {/* Filter and Legend Bar */}
      <div className="bg-white dark:bg-navy-800 p-4 rounded-2xl border border-slate-200 dark:border-navy-700 shadow-card flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedWard}
            onChange={e => setSelectedWard(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 text-slate-700 dark:text-slate-200 font-semibold"
          >
            <option value="">All Hospital Wards</option>
            {wards.map(w => (
              <option key={w.id} value={w.id}>{w.name} ({w.floor})</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 text-slate-700 dark:text-slate-200"
          >
            <option value="">All Bed States</option>
            <option value="Available">Available Only</option>
            <option value="Occupied">Occupied Only</option>
            <option value="Reserved">Reserved</option>
            <option value="Maintenance">Maintenance</option>
          </select>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs font-semibold">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-emerald-500" />
            <span className="text-slate-600 dark:text-slate-300">Available</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-rose-500" />
            <span className="text-slate-600 dark:text-slate-300">Occupied</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-amber-500" />
            <span className="text-slate-600 dark:text-slate-300">Reserved</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-slate-400" />
            <span className="text-slate-600 dark:text-slate-300">Maintenance</span>
          </div>
        </div>
      </div>

      {/* Mode 1: Interactive Bed Matrix Grid */}
      {viewMode === 'matrix' && (
        <div className="space-y-6">
          {wards.map(ward => {
            const wardBeds = beds.filter(b => b.ward_id === ward.id);
            if (selectedWard && String(ward.id) !== selectedWard) return null;

            return (
              <div key={ward.id} className="bg-white dark:bg-navy-800 rounded-3xl border border-slate-200 dark:border-navy-700 p-6 shadow-card">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-navy-700">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-vitanex-50 dark:bg-vitanex-950 text-vitanex-600 font-bold">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-navy-800 dark:text-white">
                        {ward.name}
                      </h3>
                      <p className="text-xs text-slate-400">
                        {ward.floor} • Tariff: {formatLKR(ward.daily_rate)}/day • Type: {ward.ward_type}
                      </p>
                    </div>
                  </div>

                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 dark:bg-navy-700 text-slate-700 dark:text-slate-300">
                    {wardBeds.filter(b => b.status === 'Occupied').length} / {wardBeds.length} Occupied
                  </span>
                </div>

                {/* Bed Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 mt-5">
                  {wardBeds.map(bed => {
                    const admission = admissions.find(a => a.id === bed.current_admission_id && a.status === 'Admitted');

                    const statusStyles = {
                      Available: 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 hover:border-emerald-500',
                      Occupied: 'border-rose-300 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/20 hover:border-rose-500',
                      Reserved: 'border-amber-300 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/20',
                      Maintenance: 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-navy-850',
                    }[bed.status] || 'border-slate-200';

                    return (
                      <div
                        key={bed.id}
                        onClick={() => {
                          if (bed.status === 'Available') {
                            setSelectedBedForAdmission(bed);
                          } else if (admission) {
                            setSelectedAdmissionForAction(admission);
                          }
                        }}
                        className={`p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between h-36 ${statusStyles}`}
                        title={bed.status === 'Available' ? 'Click to Admit Patient' : 'Click to View Inpatient / Transfer'}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-xs text-navy-800 dark:text-white">
                            {bed.bed_number}
                          </span>
                          <span className={`w-2.5 h-2.5 rounded-full ${
                            bed.status === 'Available' ? 'bg-emerald-500' :
                            bed.status === 'Occupied' ? 'bg-rose-500 animate-pulse' :
                            bed.status === 'Reserved' ? 'bg-amber-500' : 'bg-slate-400'
                          }`} />
                        </div>

                        <div className="my-1">
                          {bed.status === 'Occupied' && admission ? (
                            <div>
                              <p className="font-bold text-navy-800 dark:text-white truncate text-xs">
                                {admission.patient?.first_name} {admission.patient?.last_name}
                              </p>
                              <p className="text-[10px] text-slate-500 truncate mt-0.5">
                                {admission.diagnosis}
                              </p>
                              <span className="text-[9px] font-bold text-rose-600 block mt-1 uppercase">
                                {admission.condition_at_admission}
                              </span>
                            </div>
                          ) : (
                            <div className="text-center py-2">
                              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                                Ready
                              </span>
                              <span className="block text-[10px] text-slate-400 mt-0.5">
                                {bed.bed_type}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="text-[10px] font-semibold text-right text-slate-400 border-t border-slate-200/60 dark:border-navy-700/60 pt-1">
                          {bed.status === 'Available' ? '+ Admit' : 'Manage Stay'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Mode 2: Admissions Log Table */}
      {viewMode === 'admissions' && (
        <div className="bg-white dark:bg-navy-800 rounded-3xl border border-slate-200 dark:border-navy-700 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-750 text-slate-400 font-semibold uppercase text-[10px]">
                  <th className="py-3 px-4">Admission No</th>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Ward & Bed</th>
                  <th className="py-3 px-4">Attending Doctor</th>
                  <th className="py-3 px-4">Admission Date</th>
                  <th className="py-3 px-4">Diagnosis</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-navy-700">
                {admissions.map(adm => (
                  <tr key={adm.id} className="hover:bg-slate-50/60 dark:hover:bg-navy-750">
                    <td className="py-3 px-4 font-mono font-bold text-navy-800 dark:text-white">
                      {adm.admission_number}
                    </td>

                    <td className="py-3 px-4 font-bold text-navy-800 dark:text-white">
                      {adm.patient?.first_name} {adm.patient?.last_name}
                      <span className="block text-[10px] text-slate-400 font-mono font-normal">
                        {adm.patient?.patient_id}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-700 dark:text-slate-200">
                      <span className="font-bold">{adm.bed?.bed_number}</span>
                      <span className="block text-[10px] text-slate-400">{adm.ward?.name}</span>
                    </td>

                    <td className="py-3 px-4 text-slate-700 dark:text-slate-200 font-medium">
                      {adm.doctor?.full_name}
                    </td>

                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 font-mono">
                      {adm.admission_date?.split('T')[0]}
                    </td>

                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 max-w-[180px] truncate">
                      {adm.diagnosis}
                    </td>

                    <td className="py-3 px-4">
                      <Badge variant={adm.status === 'Admitted' ? 'danger' : 'neutral'} size="sm" dot>
                        {adm.status}
                      </Badge>
                    </td>

                    <td className="py-3 px-4 text-right">
                      {adm.status === 'Admitted' ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedAdmissionForAction(adm);
                              setIsTransferModalOpen(true);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-navy-700 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-semibold text-[10px]"
                          >
                            Transfer
                          </button>
                          <button
                            onClick={() => {
                              setSelectedAdmissionForAction(adm);
                              setIsDischargeModalOpen(true);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-300 font-semibold text-[10px]"
                          >
                            Discharge
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">Discharged</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Admission Modal for an Available Bed */}
      <Modal
        isOpen={!!selectedBedForAdmission}
        onClose={() => setSelectedBedForAdmission(null)}
        title={`Admit Patient to Bed ${selectedBedForAdmission?.bed_number}`}
        subtitle="Formal inpatient admission and bed allocation"
        maxWidth="lg"
      >
        <form onSubmit={handleAdmitSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Select Patient *</label>
            <select
              required
              value={admitForm.patient_id}
              onChange={e => setAdmitForm({ ...admitForm, patient_id: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
            >
              {patients.map(p => (
                <option key={p.id} value={p.id}>
                  {p.first_name} {p.last_name} ({p.patient_id}) - {p.gender}, Blood: {p.blood_group}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Attending Physician *</label>
              <select
                required
                value={admitForm.doctor_id}
                onChange={e => setAdmitForm({ ...admitForm, doctor_id: e.target.value })}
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
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Initial Clinical Condition</label>
              <select
                value={admitForm.condition_at_admission}
                onChange={e => setAdmitForm({ ...admitForm, condition_at_admission: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              >
                <option value="Stable">Stable</option>
                <option value="Serious">Serious</option>
                <option value="Critical">Critical (ICU Monitoring)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Primary Diagnosis *</label>
            <input
              type="text"
              required
              value={admitForm.diagnosis}
              onChange={e => setAdmitForm({ ...admitForm, diagnosis: e.target.value })}
              placeholder="e.g. Acute Coronary Syndrome, NSTEMI"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Reason for Inpatient Admission *</label>
            <textarea
              rows={2}
              required
              value={admitForm.admission_reason}
              onChange={e => setAdmitForm({ ...admitForm, admission_reason: e.target.value })}
              placeholder="e.g. Requires telemetry monitoring, IV anticoagulation, and cardiac enzyme surveillance"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-navy-700">
            <button
              type="button"
              onClick={() => setSelectedBedForAdmission(null)}
              className="px-4 py-2 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 font-bold text-white bg-vitanex-600 hover:bg-vitanex-500 rounded-xl shadow-md"
            >
              Confirm Admission
            </button>
          </div>
        </form>
      </Modal>

      {/* Bed Transfer Modal */}
      <Modal
        isOpen={isTransferModalOpen && !!selectedAdmissionForAction}
        onClose={() => setIsTransferModalOpen(false)}
        title={`Transfer Patient: ${selectedAdmissionForAction?.patient?.first_name} ${selectedAdmissionForAction?.patient?.last_name}`}
        subtitle="Transfer to an available bed in another ward or room"
        maxWidth="md"
      >
        <form onSubmit={handleTransferSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Select Available Target Bed *</label>
            <select
              required
              value={transferTarget.new_bed_id}
              onChange={e => setTransferTarget({ ...transferTarget, new_bed_id: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
            >
              <option value="">Choose an available bed</option>
              {beds
                .filter(b => b.status === 'Available')
                .map(b => {
                  const w = wards.find(ward => ward.id === b.ward_id);
                  return (
                    <option key={b.id} value={b.id}>
                      {b.bed_number} ({w?.name} - {b.bed_type})
                    </option>
                  );
                })}
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-navy-700">
            <button
              type="button"
              onClick={() => setIsTransferModalOpen(false)}
              className="px-4 py-2 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 font-bold text-white bg-teal-600 hover:bg-teal-500 rounded-xl shadow-md"
            >
              Execute Transfer
            </button>
          </div>
        </form>
      </Modal>

      {/* Discharge Patient Modal */}
      <Modal
        isOpen={isDischargeModalOpen && !!selectedAdmissionForAction}
        onClose={() => setIsDischargeModalOpen(false)}
        title={`Discharge Patient: ${selectedAdmissionForAction?.patient?.first_name} ${selectedAdmissionForAction?.patient?.last_name}`}
        subtitle="Finalize inpatient stay, free bed, and record clinical discharge summary"
        maxWidth="md"
      >
        <div className="space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200">
            <p className="font-bold">Bed Release Confirmation</p>
            <p className="mt-0.5">
              Confirming discharge will mark Bed {selectedAdmissionForAction?.bed?.bed_number} as <strong>Available</strong> for new admissions.
            </p>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Discharge Summary & Instructions *</label>
            <textarea
              rows={3}
              value={dischargeSummary}
              onChange={e => setDischargeSummary(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-navy-700">
            <button
              type="button"
              onClick={() => setIsDischargeModalOpen(false)}
              className="px-4 py-2 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDischargeConfirm}
              className="px-5 py-2 font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-xl shadow-md"
            >
              Confirm Discharge
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
