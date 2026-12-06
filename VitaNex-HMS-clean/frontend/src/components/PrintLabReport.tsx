import React from 'react';
import { LabOrder } from '../types';
import { Printer, X, FlaskConical, AlertTriangle } from 'lucide-react';

interface PrintLabReportProps {
  order: LabOrder;
  onClose: () => void;
}

export const PrintLabReport: React.FC<PrintLabReportProps> = ({ order, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-navy-950/70 backdrop-blur-sm p-4 sm:p-8 flex items-center justify-center">
      <div className="relative w-full max-w-3xl bg-white text-slate-800 rounded-2xl shadow-2xl p-8 border border-slate-200">
        {/* Controls */}
        <div className="no-print flex items-center justify-between pb-6 mb-6 border-b border-slate-200">
          <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">
            Diagnostic Pathology Report
          </span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-vitanex-600 hover:bg-vitanex-700 text-white font-semibold text-xs shadow-sm"
            >
              <Printer className="w-4 h-4" />
              <span>Print Report</span>
            </button>
            <button onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Letterhead */}
        <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-teal-600 text-white flex items-center justify-center font-bold">
              <FlaskConical className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-slate-900">
                VitaNex Central Clinical Laboratories
              </h1>
              <p className="text-xs text-slate-500">CAP & CLIA Accredited Diagnostic Reference Laboratory</p>
              <p className="text-xs text-slate-500">Medical Center Building B, Level -1 • Lab Hotline: (800) 848-2639 Ext 202</p>
            </div>
          </div>
          <div className="text-right text-xs">
            <h2 className="text-xl font-black text-teal-600">LAB REPORT</h2>
            <p className="font-mono font-bold mt-1">{order.order_number}</p>
            <p className="text-slate-500">Date: {order.order_date?.split('T')[0]}</p>
          </div>
        </div>

        {/* Patient Details */}
        <div className="grid grid-cols-2 gap-4 my-6 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div>
            <p><span className="text-slate-500 font-semibold">Patient Name:</span> <span className="font-bold text-slate-900">{order.patient?.first_name} {order.patient?.last_name}</span></p>
            <p><span className="text-slate-500 font-semibold">Patient ID:</span> <span className="font-mono text-slate-800">{order.patient?.patient_id}</span></p>
            <p><span className="text-slate-500 font-semibold">Age / Gender:</span> {order.patient?.gender}</p>
          </div>
          <div className="text-right">
            <p><span className="text-slate-500 font-semibold">Ordering Physician:</span> <span className="font-semibold text-slate-900">{order.doctor?.full_name || 'Dr. Sarah Lin, MD'}</span></p>
            <p><span className="text-slate-500 font-semibold">Priority:</span> <span className="font-bold text-amber-600">{order.priority}</span></p>
            <p><span className="text-slate-500 font-semibold">Report Status:</span> <span className="font-bold text-emerald-600">{order.status}</span></p>
          </div>
        </div>

        {/* Results Table */}
        <table className="w-full text-left text-xs border-collapse my-6">
          <thead>
            <tr className="border-b-2 border-slate-300 bg-slate-100">
              <th className="py-2.5 px-3 font-bold text-slate-800">Test Parameter</th>
              <th className="py-2.5 px-3 font-bold text-slate-800">Observed Value</th>
              <th className="py-2.5 px-3 font-bold text-slate-800">Units</th>
              <th className="py-2.5 px-3 font-bold text-slate-800">Reference Range</th>
              <th className="py-2.5 px-3 font-bold text-slate-800 text-center">Flag</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {order.results?.map(res => (
              <tr key={res.id} className={res.is_abnormal ? 'bg-rose-50/60 font-semibold' : ''}>
                <td className="py-3 px-3 text-slate-900">{res.parameter_name}</td>
                <td className={`py-3 px-3 ${res.is_abnormal ? 'text-rose-600 font-bold' : 'text-slate-800'}`}>
                  {res.measured_value}
                </td>
                <td className="py-3 px-3 text-slate-500">{res.unit}</td>
                <td className="py-3 px-3 text-slate-600">{res.reference_range}</td>
                <td className="py-3 px-3 text-center">
                  {res.is_abnormal ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
                      <AlertTriangle className="w-3 h-3" /> {res.flag}
                    </span>
                  ) : (
                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                      NORMAL
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Signatures */}
        <div className="flex justify-between items-end pt-12 border-t border-slate-200 text-xs">
          <div>
            <p className="font-bold text-slate-700">Alex Mercer, MLS (ASCP)</p>
            <p className="text-slate-400 text-[10px]">Medical Laboratory Scientist / Performing Tech</p>
          </div>
          <div className="text-right">
            <p className="font-bold text-slate-700">Dr. Alex Mercer, PhD, DABCC</p>
            <p className="text-slate-400 text-[10px]">Laboratory Medical Director / Pathologist</p>
          </div>
        </div>
      </div>
    </div>
  );
};
