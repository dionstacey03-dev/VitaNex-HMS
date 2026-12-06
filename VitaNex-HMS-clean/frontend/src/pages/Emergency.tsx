import React, { useEffect, useState } from 'react';
import { 
  AlertTriangle, Siren, Flame, HeartPulse, UserPlus, Search, 
  Activity, Clock, Phone, Stethoscope, CheckCircle2, ChevronRight 
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';
import { api } from '../services/api';
import { EmergencyCase, DoctorProfile, StaffProfile } from '../types';

export const Emergency: React.FC = () => {
  const [cases, setCases] = useState<EmergencyCase[]>([]);
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [nurses, setNurses] = useState<StaffProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const [triageFilter, setTriageFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [searchParams] = useSearchParams();
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [selectedCaseForStatus, setSelectedCaseForStatus] = useState<EmergencyCase | null>(null);

  // Rapid Intake Form State
  const [formData, setFormData] = useState({
    patient_name: '',
    patient_age: 35,
    patient_gender: 'Male',
    triage_level: 'Level 2 - Emergent',
    arrival_mode: 'Ambulance',
    chief_complaint: '',
    bed_number: 'ER-Bay-01',
    vitals_summary: 'BP: 130/85, HR: 88, SpO2: 96%',
    notes: '',
  });

  const fetchEmergencyData = async () => {
    setLoading(true);
    try {
      const [casesData, docsData, staffData] = await Promise.all([
        api.getEmergencyCases({
          status: statusFilter || undefined,
          triage_level: triageFilter || undefined,
        }),
        api.getDoctors(),
        api.getAllStaff(),
      ]);
      setCases(casesData);
      setDoctors(docsData);
      setNurses(staffData.filter(s => s.job_title.toLowerCase().includes('nurse')));
    } catch (err) {
      console.error('Failed to load emergency cases:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmergencyData();
  }, [triageFilter, statusFilter]);

  useEffect(() => {
    if (searchParams.get('new') === 'true') {
      setIsRegisterOpen(true);
    }
  }, [searchParams]);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createEmergencyCase({
        patient_name: formData.patient_name,
        patient_age: formData.patient_age,
        patient_gender: formData.patient_gender,
        triage_level: formData.triage_level,
        arrival_mode: formData.arrival_mode,
        chief_complaint: formData.chief_complaint,
        bed_number: formData.bed_number,
        vitals_summary: formData.vitals_summary,
        notes: formData.notes,
        assigned_doctor_id: doctors[0]?.user_id,
        assigned_nurse_id: nurses[0]?.user_id,
      });
      setIsRegisterOpen(false);
      setFormData({
        patient_name: '',
        patient_age: 35,
        patient_gender: 'Male',
        triage_level: 'Level 2 - Emergent',
        arrival_mode: 'Ambulance',
        chief_complaint: '',
        bed_number: 'ER-Bay-01',
        vitals_summary: 'BP: 130/85, HR: 88, SpO2: 96%',
        notes: '',
      });
      fetchEmergencyData();
    } catch (err: any) {
      alert(`Emergency registration error: ${err.message}`);
    }
  };

  const handleUpdateStatus = async (caseId: number, newStatus: string) => {
    try {
      await api.updateEmergencyStatus(caseId, { status: newStatus });
      setSelectedCaseForStatus(null);
      fetchEmergencyData();
    } catch (err: any) {
      alert(`Error updating case status: ${err.message}`);
    }
  };

  const getTriageBadge = (level: string) => {
    if (level.includes('Level 1')) {
      return <span className="px-2.5 py-1 rounded-full text-xs font-black bg-rose-600 text-white animate-pulse">L1 - RESUSCITATION</span>;
    }
    if (level.includes('Level 2')) {
      return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-orange-500 text-white">L2 - EMERGENT</span>;
    }
    if (level.includes('Level 3')) {
      return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-400 text-amber-950">L3 - URGENT</span>;
    }
    if (level.includes('Level 4')) {
      return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500 text-white">L4 - LESS URGENT</span>;
    }
    return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-sky-500 text-white">L5 - NON-URGENT</span>;
  };

  const urgentCount = cases.filter(c => c.triage_level.includes('Level 1') || c.triage_level.includes('Level 2')).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-bold text-xs uppercase tracking-wider">
            <Flame className="w-4 h-4 animate-bounce" />
            <span>Emergency Department & Level 1 Trauma Resuscitation</span>
          </div>
          <h1 className="text-2xl font-black text-navy-800 dark:text-white tracking-tight mt-1">
            Emergency Cases & Triage Management
          </h1>
        </div>

        <button
          onClick={() => setIsRegisterOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs shadow-lg shadow-rose-600/30 transition-all self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          <span>Rapid ER Intake</span>
        </button>
      </div>

      {/* Urgent Alert Banner */}
      {urgentCount > 0 && (
        <div className="flex items-center justify-between p-4 rounded-2xl bg-gradient-to-r from-rose-600 to-rose-700 text-white text-xs font-medium shadow-md">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-white/20">
              <Siren className="w-5 h-5 animate-spin" />
            </div>
            <div>
              <p className="font-extrabold text-sm">{urgentCount} High-Priority Triage Case(s) Active</p>
              <p className="text-rose-100 text-[11px] mt-0.5">Resuscitation and Emergent bays require continuous hemodynamic surveillance.</p>
            </div>
          </div>
          <span className="font-mono text-xs font-bold bg-white/20 px-3 py-1 rounded-full">
            PRIORITY 1 & 2
          </span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white dark:bg-navy-800 p-4 rounded-2xl border border-slate-200 dark:border-navy-700 shadow-card flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={triageFilter}
            onChange={e => setTriageFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 text-slate-700 dark:text-slate-200 font-semibold"
          >
            <option value="">All Triage Levels</option>
            <option value="Level 1 - Resuscitation">Level 1 - Resuscitation (Red)</option>
            <option value="Level 2 - Emergent">Level 2 - Emergent (Orange)</option>
            <option value="Level 3 - Urgent">Level 3 - Urgent (Yellow)</option>
            <option value="Level 4 - Less Urgent">Level 4 - Less Urgent (Green)</option>
            <option value="Level 5 - Non-Urgent">Level 5 - Non-Urgent (Blue)</option>
          </select>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 text-slate-700 dark:text-slate-200"
          >
            <option value="">All Statuses</option>
            <option value="Triage">In Triage</option>
            <option value="In-Bed">In ER Bed</option>
            <option value="In-Treatment">Under Active Treatment</option>
            <option value="Stabilized">Stabilized</option>
            <option value="Admitted_to_ICU">Admitted to ICU</option>
            <option value="Discharged">Discharged</option>
          </select>
        </div>

        <span className="text-xs text-slate-400">
          Tracking <strong className="text-navy-800 dark:text-white">{cases.length}</strong> emergency encounters
        </span>
      </div>

      {/* Cases List Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cases.map(emg => {
          const isL1 = emg.triage_level.includes('Level 1');
          return (
            <div
              key={emg.id}
              className={`p-5 rounded-3xl bg-white dark:bg-navy-800 border-2 shadow-card transition-all flex flex-col justify-between ${
                isL1 ? 'border-rose-500/80 dark:border-rose-700' : 'border-slate-200 dark:border-navy-700'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-navy-700">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-extrabold text-navy-800 dark:text-white">
                        {emg.patient_name}
                      </h3>
                      <span className="text-xs text-slate-400 font-mono">
                        ({emg.patient_age}y / {emg.patient_gender})
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 block mt-0.5">
                      {emg.emergency_number} • Bay: <strong>{emg.bed_number}</strong> • Mode: {emg.arrival_mode}
                    </span>
                  </div>

                  <div>{getTriageBadge(emg.triage_level)}</div>
                </div>

                <div className="my-3 space-y-2 text-xs">
                  <p className="text-slate-700 dark:text-slate-200">
                    <span className="font-bold text-slate-900 dark:text-white">Complaint:</span> {emg.chief_complaint}
                  </p>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-navy-850 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                    <strong>Vitals:</strong> {emg.vitals_summary}
                  </div>
                  {emg.notes && (
                    <p className="text-[11px] text-slate-500 italic">
                      Notes: {emg.notes}
                    </p>
                  )}
                </div>
              </div>

              {/* Status and Action Controls */}
              <div className="pt-3 border-t border-slate-100 dark:border-navy-700 flex items-center justify-between text-xs">
                <Badge
                  variant={
                    emg.status === 'Triage' ? 'warning' :
                    emg.status === 'In-Bed' ? 'info' :
                    emg.status === 'In-Treatment' ? 'purple' :
                    emg.status === 'Stabilized' ? 'success' : 'neutral'
                  }
                  size="sm"
                  dot
                >
                  {emg.status.replace('_', ' ')}
                </Badge>

                <div className="flex items-center gap-1.5">
                  {emg.status === 'Triage' && (
                    <button
                      onClick={() => handleUpdateStatus(emg.id, 'In-Bed')}
                      className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300 font-bold text-[10px]"
                    >
                      Assign Bed
                    </button>
                  )}
                  {emg.status === 'In-Bed' && (
                    <button
                      onClick={() => handleUpdateStatus(emg.id, 'In-Treatment')}
                      className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 font-bold text-[10px]"
                    >
                      Start Treatment
                    </button>
                  )}
                  {emg.status === 'In-Treatment' && (
                    <button
                      onClick={() => handleUpdateStatus(emg.id, 'Stabilized')}
                      className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 font-bold text-[10px]"
                    >
                      Mark Stabilized
                    </button>
                  )}
                  {emg.status === 'Stabilized' && (
                    <>
                      <button
                        onClick={() => handleUpdateStatus(emg.id, 'Admitted_to_ICU')}
                        className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 font-bold text-[10px]"
                      >
                        ICU Admit
                      </button>
                      <button
                        onClick={() => handleUpdateStatus(emg.id, 'Discharged')}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px]"
                      >
                        Discharge
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Rapid Intake Modal */}
      <Modal
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
        title="Rapid Emergency Intake & Triage"
        subtitle="Quick registration for trauma, acute resuscitation, and walk-in arrivals"
        maxWidth="lg"
      >
        <form onSubmit={handleRegisterSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Patient Full Name *</label>
            <input
              type="text"
              required
              value={formData.patient_name}
              onChange={e => setFormData({ ...formData, patient_name: e.target.value })}
              placeholder="e.g. John Doe / Trauma Male #1"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 font-bold"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Age</label>
              <input
                type="number"
                value={formData.patient_age}
                onChange={e => setFormData({ ...formData, patient_age: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Gender</label>
              <select
                value={formData.patient_gender}
                onChange={e => setFormData({ ...formData, patient_gender: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Unknown">Unknown</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Triage Priority Level *</label>
              <select
                value={formData.triage_level}
                onChange={e => setFormData({ ...formData, triage_level: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border-2 border-rose-300 dark:border-rose-800 bg-rose-50/30 dark:bg-rose-950/20 font-bold text-rose-700 dark:text-rose-300"
              >
                <option value="Level 1 - Resuscitation">Level 1 - Resuscitation (Immediate)</option>
                <option value="Level 2 - Emergent">Level 2 - Emergent (&lt; 15 min)</option>
                <option value="Level 3 - Urgent">Level 3 - Urgent (&lt; 30 min)</option>
                <option value="Level 4 - Less Urgent">Level 4 - Less Urgent (&lt; 60 min)</option>
                <option value="Level 5 - Non-Urgent">Level 5 - Non-Urgent (&lt; 120 min)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Arrival Mode</label>
              <select
                value={formData.arrival_mode}
                onChange={e => setFormData({ ...formData, arrival_mode: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              >
                <option value="Ambulance">Ambulance (EMS 911)</option>
                <option value="Walk-in">Walk-in / Private Vehicle</option>
                <option value="Referral">Physician / Hospital Referral</option>
                <option value="Police">Police Escort</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Chief Complaint / Trauma Description *</label>
            <textarea
              rows={2}
              required
              value={formData.chief_complaint}
              onChange={e => setFormData({ ...formData, chief_complaint: e.target.value })}
              placeholder="e.g. Acute severe chest pain radiating to left arm with diaphoresis"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">ER Bay / Bed</label>
              <input
                type="text"
                value={formData.bed_number}
                onChange={e => setFormData({ ...formData, bed_number: e.target.value })}
                placeholder="e.g. ER-Resus-01"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Initial Vitals Summary</label>
              <input
                type="text"
                value={formData.vitals_summary}
                onChange={e => setFormData({ ...formData, vitals_summary: e.target.value })}
                placeholder="e.g. BP: 120/80, HR: 80, SpO2: 98%"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-navy-700">
            <button
              type="button"
              onClick={() => setIsRegisterOpen(false)}
              className="px-4 py-2 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-xl shadow-md"
            >
              Admit to ER
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
