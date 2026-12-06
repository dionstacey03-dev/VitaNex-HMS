import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  ArrowLeft, Calendar, FileText, Pill, FlaskConical, Bed, 
  Receipt, Upload, Printer, ShieldAlert, Phone, Mail, 
  HeartPulse, User, CheckCircle2, Clock, AlertTriangle, Plus
} from 'lucide-react';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';
import { PrintPatientSummary } from '../components/PrintPatientSummary';
import { api } from '../services/api';
import { Patient, Appointment, EMRRecord, Admission, Prescription, LabOrder, Invoice, PatientDocument } from '../types';

export const PatientDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<{
    patient: Patient;
    appointments: Appointment[];
    emr_records: EMRRecord[];
    admissions: Admission[];
    prescriptions: Prescription[];
    lab_orders: LabOrder[];
    invoices: Invoice[];
    documents: PatientDocument[];
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'appointments' | 'emr' | 'prescriptions' | 'lab' | 'admissions' | 'billing' | 'documents'>('overview');
  const [showPrintSummary, setShowPrintSummary] = useState(false);
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);

  // Document Upload Form
  const [docForm, setDocForm] = useState({
    file_name: '',
    document_category: 'Discharge Summary',
    description: '',
  });

  const fetchPatientData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await api.getPatient360(parseInt(id, 10));
      setData(res);
    } catch (err) {
      console.error('Error fetching patient 360 profile:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatientData();
  }, [id]);

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !docForm.file_name) return;
    try {
      await api.uploadPatientDocument(parseInt(id, 10), {
        file_name: docForm.file_name,
        file_type: 'PDF',
        file_size: '1.8 MB',
        document_category: docForm.document_category,
        description: docForm.description,
      });
      setIsDocModalOpen(false);
      setDocForm({ file_name: '', document_category: 'Discharge Summary', description: '' });
      fetchPatientData();
    } catch (err: any) {
      alert(`Error uploading document: ${err.message}`);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-44 bg-slate-200 dark:bg-navy-800 rounded-3xl" />
        <div className="h-96 bg-slate-200 dark:bg-navy-800 rounded-3xl" />
      </div>
    );
  }

  if (!data || !data.patient) {
    return (
      <div className="text-center py-16">
        <h2 className="text-xl font-bold text-navy-800 dark:text-white">Patient Record Not Found</h2>
        <Link to="/patients" className="mt-4 inline-flex items-center gap-2 text-vitanex-600 hover:underline text-xs font-bold">
          <ArrowLeft className="w-4 h-4" /> Back to Patients
        </Link>
      </div>
    );
  }

  const { patient, appointments, emr_records, admissions, prescriptions, lab_orders, invoices, documents } = data;

  const tabs = [
    { id: 'overview', label: 'Clinical 360', icon: HeartPulse, count: null },
    { id: 'appointments', label: 'Appointments', icon: Calendar, count: appointments?.length },
    { id: 'emr', label: 'Consultations (EMR)', icon: FileText, count: emr_records?.length },
    { id: 'prescriptions', label: 'Prescriptions', icon: Pill, count: prescriptions?.length },
    { id: 'lab', label: 'Lab Orders', icon: FlaskConical, count: lab_orders?.length },
    { id: 'admissions', label: 'Inpatient Stay', icon: Bed, count: admissions?.length },
    { id: 'billing', label: 'Invoices & Billing', icon: Receipt, count: invoices?.length },
    { id: 'documents', label: 'Documents', icon: Upload, count: documents?.length },
  ];

  return (
    <div className="space-y-6">
      {/* Back button & top navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/patients"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-navy-800 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Patient Directory
        </Link>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowPrintSummary(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-navy-750 dark:hover:bg-navy-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span>Print Patient Summary</span>
          </button>
          <button
            onClick={() => setIsDocModalOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-vitanex-600 hover:bg-vitanex-500 text-white text-xs font-bold shadow-md shadow-vitanex-600/20 transition-all"
          >
            <Upload className="w-4 h-4" />
            <span>Attach Document</span>
          </button>
        </div>
      </div>

      {/* Patient Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-white dark:bg-navy-800 border border-slate-200 dark:border-navy-700 shadow-card p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-vitanex-600 to-teal-400 flex items-center justify-center text-white text-2xl font-black shadow-md shrink-0">
              {patient.first_name[0]}{patient.last_name[0]}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-black text-navy-800 dark:text-white tracking-tight">
                  {patient.first_name} {patient.last_name}
                </h1>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-navy-700 text-slate-600 dark:text-slate-300">
                  {patient.patient_id}
                </span>
                <Badge
                  variant={patient.status === 'Inpatient' ? 'danger' : 'success'}
                  size="sm"
                  dot
                >
                  {patient.status || 'Active'}
                </Badge>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{patient.gender} • Born {patient.date_of_birth}</span>
                <span className="font-bold text-rose-600">Blood: {patient.blood_group || 'Unknown'}</span>
                <span>Phone: {patient.phone}</span>
                {patient.email && <span>Email: {patient.email}</span>}
              </div>

              {/* Critical Medical Warning Pill */}
              <div className="flex flex-wrap items-center gap-2 mt-3">
                {patient.allergies && patient.allergies !== 'None known' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Allergies: {patient.allergies}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="w-3 h-3" /> No Known Drug Allergies
                  </span>
                )}

                {patient.chronic_conditions && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900">
                    <span>Chronic: {patient.chronic_conditions}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick Details Box */}
          <div className="bg-slate-50 dark:bg-navy-850 p-4 rounded-2xl border border-slate-200 dark:border-navy-700 text-xs shrink-0 md:w-72">
            <h4 className="font-bold text-navy-800 dark:text-white uppercase tracking-wider text-[10px] mb-2">
              Insurance & Emergency
            </h4>
            <div className="space-y-1.5">
              <p><span className="text-slate-400">Insurance:</span> <span className="font-semibold text-slate-800 dark:text-slate-200">{patient.insurance_provider || 'Self-Pay'}</span></p>
              {patient.insurance_policy_no && <p><span className="text-slate-400">Policy No:</span> <span className="font-mono text-slate-800 dark:text-slate-200">{patient.insurance_policy_no}</span></p>}
              <p className="pt-1.5 border-t border-slate-200 dark:border-navy-700">
                <span className="text-slate-400">Contact:</span> <span className="font-medium text-slate-800 dark:text-slate-200">{patient.emergency_contact_name} ({patient.emergency_contact_relation})</span>
              </p>
              <p><span className="text-slate-400">Tel:</span> <span className="font-mono text-slate-800 dark:text-slate-200">{patient.emergency_contact_phone}</span></p>
            </div>
          </div>
        </div>

        {/* Tab Navigation Buttons */}
        <div className="flex items-center gap-2 overflow-x-auto mt-6 pt-4 border-t border-slate-100 dark:border-navy-700">
          {tabs.map(t => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as any)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-vitanex-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
                {t.count !== null && (
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-navy-700 text-slate-700 dark:text-slate-300'
                  }`}>
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Contents */}
      <div className="bg-white dark:bg-navy-800 rounded-3xl border border-slate-200 dark:border-navy-700 shadow-card p-6 min-h-[400px]">
        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Clinical Notes Summary */}
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-navy-850 border border-slate-200 dark:border-navy-700">
                <h3 className="text-xs font-bold uppercase tracking-wider text-navy-800 dark:text-white mb-3">
                  Medical History & Baseline
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {patient.medical_history_summary || 'No chronic background history documented.'}
                </p>
                <div className="mt-4 pt-3 border-t border-slate-200 dark:border-navy-700 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 block">Registered Since:</span>
                    <span className="font-semibold">{patient.created_at?.split('T')[0] || '2026'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Residential Address:</span>
                    <span className="font-medium truncate block">{patient.address || 'N/A'}</span>
                  </div>
                </div>
              </div>

              {/* Latest Vital Signs from EMR */}
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-navy-850 border border-slate-200 dark:border-navy-700">
                <h3 className="text-xs font-bold uppercase tracking-wider text-navy-800 dark:text-white mb-3">
                  Latest Recorded Vital Signs
                </h3>
                {emr_records && emr_records.length > 0 ? (
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="p-2.5 rounded-xl bg-white dark:bg-navy-800 border border-slate-200 dark:border-navy-700">
                      <span className="text-[10px] text-slate-400 block">Blood Pressure</span>
                      <span className="text-base font-black text-navy-800 dark:text-white">{emr_records[0].vital_bp}</span>
                      <span className="text-[10px] text-slate-400 block">mmHg</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white dark:bg-navy-800 border border-slate-200 dark:border-navy-700">
                      <span className="text-[10px] text-slate-400 block">Heart Rate</span>
                      <span className="text-base font-black text-rose-600">{emr_records[0].vital_hr}</span>
                      <span className="text-[10px] text-slate-400 block">bpm</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white dark:bg-navy-800 border border-slate-200 dark:border-navy-700">
                      <span className="text-[10px] text-slate-400 block">SpO2 Oxygen</span>
                      <span className="text-base font-black text-vitanex-600">{emr_records[0].vital_spo2}%</span>
                      <span className="text-[10px] text-slate-400 block">Room air</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white dark:bg-navy-800 border border-slate-200 dark:border-navy-700">
                      <span className="text-[10px] text-slate-400 block">Temperature</span>
                      <span className="text-base font-black text-slate-700 dark:text-slate-200">{emr_records[0].vital_temp}°F</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white dark:bg-navy-800 border border-slate-200 dark:border-navy-700">
                      <span className="text-[10px] text-slate-400 block">Weight</span>
                      <span className="text-base font-black text-slate-700 dark:text-slate-200">{emr_records[0].vital_weight} kg</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white dark:bg-navy-800 border border-slate-200 dark:border-navy-700">
                      <span className="text-[10px] text-slate-400 block">BMI</span>
                      <span className="text-base font-black text-slate-700 dark:text-slate-200">{emr_records[0].vital_bmi}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">No vitals logged yet.</p>
                )}
              </div>
            </div>

            {/* Recent Diagnoses Timeline */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-navy-800 dark:text-white mb-3">
                Active Diagnoses & Treatment Timeline
              </h3>
              <div className="space-y-3">
                {emr_records?.map(emr => (
                  <div key={emr.id} className="p-4 rounded-2xl border border-slate-200 dark:border-navy-700 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-navy-800 dark:text-white text-sm">
                          {emr.diagnosis_description}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-vitanex-50 text-vitanex-700 dark:bg-vitanex-950 dark:text-vitanex-300 font-mono text-[10px] font-bold">
                          {emr.diagnosis_icd}
                        </span>
                      </div>
                      <p className="text-slate-500 mt-1"><span className="font-semibold text-slate-700 dark:text-slate-300">Plan:</span> {emr.treatment_plan}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-slate-400 block font-mono">{emr.visit_date?.split('T')[0]}</span>
                      <span className="text-[11px] text-slate-500 font-medium">Attending: {emr.doctor?.full_name}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Appointments */}
        {activeTab === 'appointments' && (
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-800 dark:text-white mb-2">
              Appointment History
            </h3>
            {appointments?.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No appointments scheduled.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-navy-700 text-slate-400 uppercase text-[10px]">
                      <th className="py-2.5 px-3 font-semibold">Appointment No</th>
                      <th className="py-2.5 px-3 font-semibold">Doctor</th>
                      <th className="py-2.5 px-3 font-semibold">Date & Time</th>
                      <th className="py-2.5 px-3 font-semibold">Type</th>
                      <th className="py-2.5 px-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-navy-700">
                    {appointments?.map(apt => (
                      <tr key={apt.id} className="hover:bg-slate-50 dark:hover:bg-navy-750">
                        <td className="py-3 px-3 font-mono font-bold text-navy-800 dark:text-white">{apt.appointment_number}</td>
                        <td className="py-3 px-3 font-medium text-slate-700 dark:text-slate-200">{apt.doctor?.full_name}</td>
                        <td className="py-3 px-3 text-slate-600 dark:text-slate-300">{apt.appointment_date} at {apt.appointment_time}</td>
                        <td className="py-3 px-3 text-slate-500">{apt.appointment_type}</td>
                        <td className="py-3 px-3">
                          <Badge variant={apt.status === 'Completed' ? 'success' : 'info'} size="sm">
                            {apt.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Consultations EMR */}
        {activeTab === 'emr' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-navy-800 dark:text-white">
                Clinical Consultations & SOAP Notes
              </h3>
              <Link to="/emr" className="text-xs font-bold text-vitanex-600 hover:underline">
                Open Full EMR Console →
              </Link>
            </div>
            {emr_records?.map(rec => (
              <div key={rec.id} className="p-5 rounded-2xl border border-slate-200 dark:border-navy-700 space-y-3 text-xs">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-sm text-navy-800 dark:text-white">{rec.diagnosis_description}</h4>
                    <p className="text-slate-500 text-[11px]">ICD-10 Code: {rec.diagnosis_icd} • Physician: {rec.doctor?.full_name}</p>
                  </div>
                  <span className="font-mono text-slate-400">{rec.visit_date?.split('T')[0]}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-850 border border-slate-100 dark:border-navy-700">
                  <p><span className="font-semibold text-slate-700 dark:text-slate-300">Chief Complaint:</span> {rec.chief_complaint}</p>
                  <p className="mt-1"><span className="font-semibold text-slate-700 dark:text-slate-300">Clinical Notes:</span> {rec.clinical_notes}</p>
                  <p className="mt-1"><span className="font-semibold text-slate-700 dark:text-slate-300">Treatment Plan:</span> {rec.treatment_plan}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 4: Prescriptions */}
        {activeTab === 'prescriptions' && (
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-800 dark:text-white">
              Prescriptions & Dispensed Medications
            </h3>
            {prescriptions?.map(rx => (
              <div key={rx.id} className="p-4 rounded-2xl border border-slate-200 dark:border-navy-700 text-xs">
                <div className="flex justify-between items-center mb-3">
                  <div>
                    <span className="font-mono font-bold text-navy-800 dark:text-white">{rx.prescription_number}</span>
                    <span className="text-slate-400 ml-2">Prescribed by {rx.doctor?.full_name}</span>
                  </div>
                  <Badge variant={rx.status === 'Fully_Dispensed' ? 'success' : 'amber'} size="sm">
                    {rx.status.replace('_', ' ')}
                  </Badge>
                </div>
                <div className="space-y-2">
                  {rx.items?.map(it => (
                    <div key={it.id} className="flex justify-between items-center p-2.5 rounded-xl bg-slate-50 dark:bg-navy-850">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">{it.medicine?.name || 'Medicine'}</span>
                        <span className="text-slate-500 ml-2">({it.dosage} • {it.frequency} for {it.duration})</span>
                        <p className="text-[11px] text-slate-400 mt-0.5">{it.instructions}</p>
                      </div>
                      <Badge variant={it.status === 'Dispensed' ? 'success' : 'neutral'} size="sm">
                        {it.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 5: Lab Orders */}
        {activeTab === 'lab' && (
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-800 dark:text-white">
              Laboratory Tests & Results
            </h3>
            {lab_orders?.map(ord => (
              <div key={ord.id} className="p-4 rounded-2xl border border-slate-200 dark:border-navy-700 text-xs space-y-3">
                <div className="flex justify-between items-center">
                  <div>
                    <span className="font-mono font-bold text-navy-800 dark:text-white">{ord.order_number}</span>
                    <span className="text-slate-400 ml-2">Ordered: {ord.order_date?.split('T')[0]}</span>
                  </div>
                  <Badge variant={ord.status === 'Completed' ? 'success' : 'amber'} size="sm">
                    {ord.status}
                  </Badge>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-navy-700">
                  {ord.results?.map(r => (
                    <div key={r.id} className="py-2 flex justify-between items-center">
                      <span className="font-medium text-slate-800 dark:text-slate-200">{r.parameter_name}</span>
                      <div className="flex items-center gap-3">
                        <span className={r.is_abnormal ? 'text-rose-600 font-bold' : 'text-slate-700 dark:text-slate-300'}>
                          {r.measured_value} {r.unit}
                        </span>
                        <span className="text-slate-400 text-[10px]">(Ref: {r.reference_range})</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 6: Admissions */}
        {activeTab === 'admissions' && (
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-800 dark:text-white">
              Inpatient Bed Admissions
            </h3>
            {admissions?.map(adm => (
              <div key={adm.id} className="p-5 rounded-2xl border border-slate-200 dark:border-navy-700 text-xs space-y-3">
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="font-bold text-sm text-navy-800 dark:text-white">{adm.diagnosis}</h4>
                    <p className="text-slate-400">Admission No: {adm.admission_number}</p>
                  </div>
                  <Badge variant={adm.status === 'Admitted' ? 'danger' : 'neutral'} size="sm">
                    {adm.status}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-navy-850">
                  <p><span className="text-slate-400 font-medium">Bed Assigned:</span> <span className="font-bold text-navy-800 dark:text-white">{adm.bed?.bed_number}</span></p>
                  <p><span className="text-slate-400 font-medium">Ward:</span> <span className="font-bold text-navy-800 dark:text-white">{adm.ward?.name}</span></p>
                  <p><span className="text-slate-400 font-medium">Admission Date:</span> {adm.admission_date?.split('T')[0]}</p>
                  <p><span className="text-slate-400 font-medium">Discharge Date:</span> {adm.discharge_date?.split('T')[0] || 'Active Stay'}</p>
                </div>
                {adm.discharge_summary && (
                  <p className="text-slate-600 dark:text-slate-300"><span className="font-semibold">Discharge Summary:</span> {adm.discharge_summary}</p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Tab 7: Billing */}
        {activeTab === 'billing' && (
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-800 dark:text-white">
              Invoices & Outstanding Balances
            </h3>
            {invoices?.map(inv => (
              <div key={inv.id} className="p-4 rounded-2xl border border-slate-200 dark:border-navy-700 text-xs flex justify-between items-center">
                <div>
                  <span className="font-mono font-bold text-navy-800 dark:text-white">{inv.invoice_number}</span>
                  <p className="text-slate-400 mt-0.5">Issued: {inv.issue_date} • Due: {inv.due_date}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-sm text-navy-800 dark:text-white">${inv.grand_total?.toFixed(2)}</p>
                  <p className="text-[11px] text-slate-500">Balance: <span className="font-semibold text-rose-600">${inv.balance_amount?.toFixed(2)}</span></p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 8: Documents */}
        {activeTab === 'documents' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-navy-800 dark:text-white">
                Uploaded Medical Records & Documents
              </h3>
              <button
                onClick={() => setIsDocModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-vitanex-600 text-white font-bold text-xs"
              >
                <Plus className="w-4 h-4" /> Add Document
              </button>
            </div>
            {documents?.map(doc => (
              <div key={doc.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-navy-700 flex justify-between items-center text-xs">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-vitanex-50 dark:bg-vitanex-950 text-vitanex-600">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="font-bold text-navy-800 dark:text-white">{doc.file_name}</h5>
                    <p className="text-slate-400 text-[11px]">{doc.document_category} • {doc.file_size} • Uploaded {doc.upload_date?.split('T')[0]}</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-navy-700 text-slate-700 dark:text-slate-200 font-mono text-[10px]">
                  {doc.file_type}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Attach Document Modal */}
      <Modal
        isOpen={isDocModalOpen}
        onClose={() => setIsDocModalOpen(false)}
        title="Attach Patient Medical Document"
        subtitle="Upload official medical reports, insurance approvals, or imaging files"
        maxWidth="md"
      >
        <form onSubmit={handleUploadDocument} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Document Title / File Name *</label>
            <input
              type="text"
              required
              value={docForm.file_name}
              onChange={e => setDocForm({ ...docForm, file_name: e.target.value })}
              placeholder="e.g. Echo_Color_Doppler_Report_2026.pdf"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Category</label>
            <select
              value={docForm.document_category}
              onChange={e => setDocForm({ ...docForm, document_category: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
            >
              <option value="Discharge Summary">Discharge Summary</option>
              <option value="Diagnostic Lab Report">Diagnostic Lab Report</option>
              <option value="Radiology Imaging Scan">Radiology Imaging Scan</option>
              <option value="Insurance Claim & Authorization">Insurance Claim & Authorization</option>
              <option value="Operative / Surgical Report">Operative / Surgical Report</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Description / Clinical Notes</label>
            <textarea
              rows={3}
              value={docForm.description}
              onChange={e => setDocForm({ ...docForm, description: e.target.value })}
              placeholder="Optional summary notes for the medical file..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-navy-700">
            <button
              type="button"
              onClick={() => setIsDocModalOpen(false)}
              className="px-4 py-2 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 font-bold text-white bg-vitanex-600 hover:bg-vitanex-500 rounded-xl shadow-md"
            >
              Attach Document
            </button>
          </div>
        </form>
      </Modal>

      {/* Print Summary View */}
      {showPrintSummary && (
        <PrintPatientSummary
          patient={patient}
          emrRecords={emr_records}
          appointments={appointments}
          prescriptions={prescriptions}
          onClose={() => setShowPrintSummary(false)}
        />
      )}
    </div>
  );
};
