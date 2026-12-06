import React, { useState, useEffect } from 'react';
import { FileText, Search, Plus, ChevronDown, Heart, Thermometer, Activity, Wind, Weight, Ruler, Clipboard, AlertCircle } from 'lucide-react';
import { api } from '../services/api';

interface EMRRecord {
  id: number;
  patient_id: number;
  patient_name?: string;
  doctor_id: number;
  doctor_name?: string;
  visit_date: string;
  chief_complaint?: string;
  subjective?: string;
  objective?: string;
  assessment?: string;
  plan?: string;
  diagnosis_codes?: string[];
  vital_signs?: Record<string, any>;
  follow_up_date?: string;
}

const VitalField = ({ label, value, unit, icon: Icon, normal }: { label: string; value: any; unit: string; icon: any; normal: string }) => (
  <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3">
    <div className="flex items-center gap-1.5 mb-1">
      <Icon className="w-3.5 h-3.5 text-teal-500" />
      <span className="text-xs text-gray-400">{label}</span>
    </div>
    <div className="text-lg font-bold text-gray-900 dark:text-white">{value || '—'}<span className="text-xs font-normal text-gray-400 ml-1">{unit}</span></div>
    <div className="text-xs text-gray-400 mt-0.5">Normal: {normal}</div>
  </div>
);

export default function EMR() {
  const [records, setRecords] = useState<EMRRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<EMRRecord | null>(null);
  const [showNewRecord, setShowNewRecord] = useState(false);
  const [patients, setPatients] = useState<any[]>([]);
  const [form, setForm] = useState({
    patient_id: '', chief_complaint: '', subjective: '', objective: '',
    assessment: '', plan: '', follow_up_date: '',
    bp_systolic: '', bp_diastolic: '', heart_rate: '', temperature: '',
    respiratory_rate: '', oxygen_saturation: '', weight: '', height: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [emrRes, patRes] = await Promise.all([
          api.get('/emr'),
          api.get('/patients', { params: { limit: 200 } }),
        ]);
        const data = emrRes.data;
        setRecords(Array.isArray(data) ? data : data.items || []);
        const pd = patRes.data;
        setPatients(Array.isArray(pd) ? pd : pd.items || []);
      } catch { setRecords([]); }
      setLoading(false);
    };
    load();
  }, []);

  const filtered = records.filter(r => {
    const q = search.toLowerCase();
    return !q || (r.patient_name || '').toLowerCase().includes(q) || (r.chief_complaint || '').toLowerCase().includes(q) || (r.assessment || '').toLowerCase().includes(q);
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const vitals: Record<string, any> = {};
      if (form.bp_systolic) vitals.bp_systolic = parseInt(form.bp_systolic);
      if (form.bp_diastolic) vitals.bp_diastolic = parseInt(form.bp_diastolic);
      if (form.heart_rate) vitals.heart_rate = parseInt(form.heart_rate);
      if (form.temperature) vitals.temperature = parseFloat(form.temperature);
      if (form.respiratory_rate) vitals.respiratory_rate = parseInt(form.respiratory_rate);
      if (form.oxygen_saturation) vitals.oxygen_saturation = parseInt(form.oxygen_saturation);
      if (form.weight) vitals.weight = parseFloat(form.weight);
      if (form.height) vitals.height = parseFloat(form.height);

      await api.post('/emr', {
        patient_id: parseInt(form.patient_id),
        chief_complaint: form.chief_complaint || undefined,
        subjective: form.subjective || undefined,
        objective: form.objective || undefined,
        assessment: form.assessment || undefined,
        plan: form.plan || undefined,
        follow_up_date: form.follow_up_date || undefined,
        vital_signs: Object.keys(vitals).length ? vitals : undefined,
      });
      setShowNewRecord(false);
      setForm({ patient_id: '', chief_complaint: '', subjective: '', objective: '', assessment: '', plan: '', follow_up_date: '', bp_systolic: '', bp_diastolic: '', heart_rate: '', temperature: '', respiratory_rate: '', oxygen_saturation: '', weight: '', height: '' });
      const res = await api.get('/emr');
      setRecords(Array.isArray(res.data) ? res.data : res.data.items || []);
    } catch { }
    setSubmitting(false);
  };

  const bmi = (r: EMRRecord) => {
    const v = r.vital_signs || {};
    if (v.weight && v.height) {
      const h = v.height / 100;
      return (v.weight / (h * h)).toFixed(1);
    }
    return null;
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Electronic Medical Records</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">SOAP clinical consultation notes and patient histories</p>
        </div>
        <button
          onClick={() => setShowNewRecord(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-white text-sm font-medium"
          style={{ background: 'linear-gradient(135deg, #0EA5E9, #14B8A6)' }}
        >
          <Plus className="w-4 h-4" /> New Consultation Note
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search by patient, complaint, or assessment..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
      </div>

      {/* Records list */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(record => (
            <div
              key={record.id}
              onClick={() => setSelectedRecord(record)}
              className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 hover:shadow-md hover:border-teal-300 dark:hover:border-teal-700 transition-all cursor-pointer"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-900/30 flex items-center justify-center flex-shrink-0">
                      <FileText className="w-5 h-5 text-teal-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">{record.patient_name || `Patient #${record.patient_id}`}</h3>
                      <p className="text-xs text-gray-400">Dr. {record.doctor_name} · {new Date(record.visit_date).toLocaleDateString()}</p>
                    </div>
                  </div>
                  {record.chief_complaint && (
                    <p className="text-sm text-gray-600 dark:text-gray-300 mb-1">
                      <span className="font-medium text-gray-500">CC:</span> {record.chief_complaint}
                    </p>
                  )}
                  {record.assessment && (
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                      <span className="font-medium text-gray-500">Assessment:</span> {record.assessment}
                    </p>
                  )}
                </div>
                <div className="text-right flex-shrink-0">
                  {record.follow_up_date && (
                    <div className="text-xs text-teal-600 dark:text-teal-400 font-medium">
                      Follow-up: {new Date(record.follow_up_date).toLocaleDateString()}
                    </div>
                  )}
                  {record.vital_signs && Object.keys(record.vital_signs).length > 0 && (
                    <div className="flex items-center gap-1 mt-1 justify-end">
                      <Activity className="w-3.5 h-3.5 text-green-500" />
                      <span className="text-xs text-green-600">Vitals recorded</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="text-center py-16 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700">
              <FileText className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 dark:text-gray-400 font-medium">No EMR records found</p>
              <p className="text-gray-400 text-sm mt-1">Create a new consultation note to get started</p>
            </div>
          )}
        </div>
      )}

      {/* Record Detail Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 dark:border-gray-800 sticky top-0 bg-white dark:bg-gray-900 z-10 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">SOAP Note</h2>
                <p className="text-sm text-gray-500">{selectedRecord.patient_name} · {new Date(selectedRecord.visit_date).toLocaleDateString()}</p>
              </div>
              <button onClick={() => setSelectedRecord(null)} className="text-gray-400 hover:text-gray-600 text-xl w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">×</button>
            </div>
            <div className="p-6 space-y-5">
              {/* Doctor info */}
              <div className="flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
                <Clipboard className="w-4 h-4 text-blue-600" />
                <span className="text-sm text-blue-800 dark:text-blue-300">Attending: <strong>Dr. {selectedRecord.doctor_name}</strong> · Visit {new Date(selectedRecord.visit_date).toLocaleString()}</span>
              </div>

              {/* Chief Complaint */}
              {selectedRecord.chief_complaint && (
                <div>
                  <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5"><AlertCircle className="w-3.5 h-3.5" /> Chief Complaint</h4>
                  <p className="text-sm text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 rounded-xl p-3">{selectedRecord.chief_complaint}</p>
                </div>
              )}

              {/* SOAP */}
              {[
                { label: 'S — Subjective', value: selectedRecord.subjective, color: 'blue' },
                { label: 'O — Objective', value: selectedRecord.objective, color: 'teal' },
                { label: 'A — Assessment', value: selectedRecord.assessment, color: 'purple' },
                { label: 'P — Plan', value: selectedRecord.plan, color: 'green' },
              ].filter(s => s.value).map(({ label, value, color }) => (
                <div key={label}>
                  <h4 className={`text-xs font-semibold text-${color}-600 dark:text-${color}-400 uppercase tracking-wider mb-2`}>{label}</h4>
                  <p className="text-sm text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 rounded-xl p-3 whitespace-pre-wrap">{value}</p>
                </div>
              ))}

              {/* Vital Signs */}
              {selectedRecord.vital_signs && Object.keys(selectedRecord.vital_signs).length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-1.5"><Activity className="w-3.5 h-3.5" /> Vital Signs</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {selectedRecord.vital_signs.bp_systolic && (
                      <VitalField label="Blood Pressure" value={`${selectedRecord.vital_signs.bp_systolic}/${selectedRecord.vital_signs.bp_diastolic}`} unit="mmHg" icon={Heart} normal="< 120/80" />
                    )}
                    {selectedRecord.vital_signs.heart_rate && (
                      <VitalField label="Heart Rate" value={selectedRecord.vital_signs.heart_rate} unit="bpm" icon={Activity} normal="60–100" />
                    )}
                    {selectedRecord.vital_signs.temperature && (
                      <VitalField label="Temperature" value={selectedRecord.vital_signs.temperature} unit="°C" icon={Thermometer} normal="36.1–37.2" />
                    )}
                    {selectedRecord.vital_signs.respiratory_rate && (
                      <VitalField label="Resp. Rate" value={selectedRecord.vital_signs.respiratory_rate} unit="/min" icon={Wind} normal="12–20" />
                    )}
                    {selectedRecord.vital_signs.oxygen_saturation && (
                      <VitalField label="SpO₂" value={selectedRecord.vital_signs.oxygen_saturation} unit="%" icon={Activity} normal="95–100" />
                    )}
                    {selectedRecord.vital_signs.weight && (
                      <VitalField label="Weight" value={selectedRecord.vital_signs.weight} unit="kg" icon={Weight} normal="Varies" />
                    )}
                    {selectedRecord.vital_signs.height && (
                      <VitalField label="Height" value={selectedRecord.vital_signs.height} unit="cm" icon={Ruler} normal="Varies" />
                    )}
                    {bmi(selectedRecord) && (
                      <div className="bg-teal-50 dark:bg-teal-900/20 rounded-xl p-3 border border-teal-200 dark:border-teal-800">
                        <div className="text-xs text-teal-400 mb-1">BMI (calculated)</div>
                        <div className="text-lg font-bold text-teal-700 dark:text-teal-300">{bmi(selectedRecord)}<span className="text-xs font-normal text-teal-400 ml-1">kg/m²</span></div>
                        <div className="text-xs text-teal-400 mt-0.5">Normal: 18.5–24.9</div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {selectedRecord.follow_up_date && (
                <div className="p-3 bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-200 dark:border-amber-800">
                  <div className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-0.5">Follow-Up Scheduled</div>
                  <div className="text-sm text-amber-800 dark:text-amber-300">{new Date(selectedRecord.follow_up_date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
                </div>
              )}
            </div>
            <div className="px-6 pb-6">
              <button onClick={() => setSelectedRecord(null)} className="w-full py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* New Record Modal */}
      {showNewRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 dark:border-gray-800 sticky top-0 bg-white dark:bg-gray-900 z-10 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">New Consultation Note</h2>
              <button onClick={() => setShowNewRecord(false)} className="text-gray-400 hover:text-gray-600 text-xl">×</button>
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
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Chief Complaint</label>
                <input value={form.chief_complaint} onChange={e => setForm(f => ({ ...f, chief_complaint: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Patient's chief complaint..." />
              </div>
              {[
                { label: 'S — Subjective (Patient\'s History)', key: 'subjective', placeholder: 'History of present illness, symptoms, patient-reported information...' },
                { label: 'O — Objective (Physical Findings)', key: 'objective', placeholder: 'Physical examination findings, lab results, vitals...' },
                { label: 'A — Assessment (Diagnosis)', key: 'assessment', placeholder: 'Clinical impression, diagnosis, differential diagnoses...' },
                { label: 'P — Plan (Treatment Plan)', key: 'plan', placeholder: 'Medications, investigations, follow-up, referrals...' },
              ].map(({ label, key, placeholder }) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
                  <textarea value={(form as any)[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} rows={3}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                    placeholder={placeholder} />
                </div>
              ))}
              <div className="border-t border-gray-100 dark:border-gray-800 pt-4">
                <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-1.5"><Activity className="w-4 h-4 text-teal-500" /> Vital Signs</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Systolic BP', key: 'bp_systolic', placeholder: '120', unit: 'mmHg' },
                    { label: 'Diastolic BP', key: 'bp_diastolic', placeholder: '80', unit: 'mmHg' },
                    { label: 'Heart Rate', key: 'heart_rate', placeholder: '72', unit: 'bpm' },
                    { label: 'Temperature', key: 'temperature', placeholder: '37.0', unit: '°C' },
                    { label: 'Resp. Rate', key: 'respiratory_rate', placeholder: '16', unit: '/min' },
                    { label: 'SpO₂', key: 'oxygen_saturation', placeholder: '98', unit: '%' },
                    { label: 'Weight', key: 'weight', placeholder: '70', unit: 'kg' },
                    { label: 'Height', key: 'height', placeholder: '170', unit: 'cm' },
                  ].map(({ label, key, placeholder, unit }) => (
                    <div key={key}>
                      <label className="block text-xs font-medium text-gray-500 mb-1">{label} ({unit})</label>
                      <input type="number" step="any" value={(form as any)[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                        placeholder={placeholder} />
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Follow-Up Date</label>
                <input type="date" value={form.follow_up_date} onChange={e => setForm(f => ({ ...f, follow_up_date: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowNewRecord(false)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
                <button type="submit" disabled={submitting}
                  className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-60"
                  style={{ background: 'linear-gradient(135deg, #0EA5E9, #14B8A6)' }}>
                  {submitting ? 'Saving...' : 'Save SOAP Note'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
