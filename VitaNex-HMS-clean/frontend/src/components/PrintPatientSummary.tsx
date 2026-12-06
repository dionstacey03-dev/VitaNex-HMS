import React from 'react';
import { Patient, EMRRecord, Appointment, Prescription } from '../types';
import { Printer, X, Activity, User, ShieldAlert, HeartPulse } from 'lucide-react';

interface PrintPatientSummaryProps {
  patient: Patient;
  emrRecords: EMRRecord[];
  appointments: Appointment[];
  prescriptions: Prescription[];
  onClose: () => void;
}

export const PrintPatientSummary: React.FC<PrintPatientSummaryProps> = ({
  patient,
  emrRecords,
  appointments,
  prescriptions,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-navy-950/70 backdrop-blur-sm p-4 sm:p-8 flex items-center justify-center">
      <div className="relative w-full max-w-4xl bg-white text-slate-800 rounded-2xl shadow-2xl p-8 border border-slate-200">
        {/* Controls */}
        <div className="no-print flex items-center justify-between pb-4 mb-4 border-b border-slate-200">
          <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">
            Patient Health Summary & Clinical Record
          </span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-vitanex-600 hover:bg-vitanex-700 text-white font-semibold text-xs shadow-sm"
            >
              <Printer className="w-4 h-4" />
              <span>Print Summary</span>
            </button>
            <button onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Letterhead */}
        <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-vitanex-600 text-white flex items-center justify-center font-bold">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-black text-slate-900">
                VitaNex Memorial Hospital & Research Center
              </h1>
              <p className="text-xs text-slate-500">Comprehensive Clinical Patient Record</p>
            </div>
          </div>
          <div className="text-right text-xs">
            <p className="font-mono font-bold text-base text-vitanex-600">{patient.patient_id}</p>
            <p className="text-slate-500">Generated: {new Date().toLocaleDateString()}</p>
          </div>
        </div>

        {/* Demographics & Critical Alerts */}
        <div className="grid grid-cols-2 gap-4 my-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">{patient.first_name} {patient.last_name}</h3>
            <p className="text-slate-600">DOB: {patient.date_of_birth} • Gender: {patient.gender} • Blood Group: <span className="font-bold text-rose-600">{patient.blood_group || 'Unknown'}</span></p>
            <p className="text-slate-600">Phone: {patient.phone} • Email: {patient.email || 'N/A'}</p>
            <p className="text-slate-600">Address: {patient.address}</p>
          </div>
          <div>
            <p className="text-rose-600 font-bold flex items-center gap-1">
              <ShieldAlert className="w-4 h-4" /> Allergies:
            </p>
            <p className="text-rose-700 font-semibold mb-2">{patient.allergies || 'No Known Allergies'}</p>
            
            <p className="text-amber-700 font-bold flex items-center gap-1">
              <HeartPulse className="w-4 h-4" /> Chronic Conditions:
            </p>
            <p className="text-slate-700">{patient.chronic_conditions || 'None reported'}</p>
          </div>
        </div>

        {/* Recent EMR Visits */}
        <div className="my-5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 border-b pb-1">
            Recent Clinical Consultations & Diagnoses
          </h4>
          {emrRecords.length === 0 ? (
            <p className="text-xs text-slate-400">No previous consultations recorded.</p>
          ) : (
            <div className="space-y-3">
              {emrRecords.slice(0, 3).map(emr => (
                <div key={emr.id} className="p-3 rounded-lg border border-slate-200 text-xs">
                  <div className="flex justify-between font-bold text-slate-800">
                    <span>{emr.diagnosis_description} ({emr.diagnosis_icd})</span>
                    <span className="text-slate-500">{emr.visit_date?.split('T')[0]}</span>
                  </div>
                  <p className="text-slate-600 mt-1"><span className="font-semibold">Chief Complaint:</span> {emr.chief_complaint}</p>
                  <p className="text-slate-600 mt-0.5"><span className="font-semibold">Treatment Plan:</span> {emr.treatment_plan}</p>
                  <p className="text-slate-500 text-[11px] mt-1 font-mono">
                    Vitals: BP {emr.vital_bp} | HR {emr.vital_hr} bpm | Temp {emr.vital_temp}°F | SpO2 {emr.vital_spo2}% | BMI {emr.vital_bmi}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active Prescriptions */}
        <div className="my-5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 border-b pb-1">
            Prescribed Medications
          </h4>
          {prescriptions.length === 0 ? (
            <p className="text-xs text-slate-400">No current prescriptions on file.</p>
          ) : (
            <div className="space-y-2">
              {prescriptions.slice(0, 2).flatMap(p => p.items || []).map((item, i) => (
                <div key={i} className="flex justify-between items-center p-2 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                  <span className="font-bold text-slate-800">{item.medicine?.name || 'Medication'}</span>
                  <span className="text-slate-600">{item.dosage} • {item.frequency} • {item.duration}</span>
                  <span className="text-slate-500 italic">{item.instructions}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-8 border-t border-slate-200 flex justify-between items-end text-[11px] text-slate-400">
          <p>Confidential Medical Record • For Clinical & Healthcare Operations Use Only</p>
          <p>VitaNex Smart Hospital System</p>
        </div>
      </div>
    </div>
  );
};
