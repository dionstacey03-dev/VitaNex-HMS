import React from 'react';
import { Invoice } from '../types';
import { Printer, Activity, X } from 'lucide-react';
import { formatLKR, formatSriLankaDate } from '../utils/localization';

interface PrintInvoiceProps {
  invoice: Invoice;
  onClose: () => void;
}

export const PrintInvoice: React.FC<PrintInvoiceProps> = ({ invoice, onClose }) => {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-navy-950/70 backdrop-blur-sm p-4 sm:p-8 flex items-center justify-center">
      <div className="relative w-full max-w-3xl bg-white text-slate-800 rounded-2xl shadow-2xl p-8 border border-slate-200">
        {/* Controls */}
        <div className="no-print flex items-center justify-between pb-6 mb-6 border-b border-slate-200">
          <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">
            Official Invoice Document
          </span>
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-vitanex-600 hover:bg-vitanex-700 text-white font-semibold text-xs transition-colors shadow-sm"
            >
              <Printer className="w-4 h-4" />
              <span>Print Invoice</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Letterhead */}
        <div className="flex items-start justify-between border-b-2 border-slate-900 pb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-vitanex-600 text-white flex items-center justify-center font-bold">
              <Activity className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                VitaNex Demonstration Hospital
              </h1>
              <p className="text-xs text-slate-500">
                Sri Lanka • Contact details configured by hospital administrator
              </p>
              <p className="text-xs text-slate-500">Demonstration invoice • Not a tax invoice</p>
            </div>
          </div>
          <div className="text-right">
            <h2 className="text-2xl font-black text-vitanex-600 tracking-tight">INVOICE</h2>
            <p className="text-xs font-mono font-bold text-slate-700 mt-1">{invoice.invoice_number}</p>
            <span className={`inline-block mt-2 px-2.5 py-0.5 rounded-full text-xs font-bold ${
              invoice.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
            }`}>
              {invoice.status.replace('_', ' ')}
            </span>
          </div>
        </div>

        {/* Patient & Billing Info Grid */}
        <div className="grid grid-cols-2 gap-8 my-6 text-xs">
          <div>
            <h3 className="font-bold text-slate-400 uppercase tracking-wider mb-2">Billed To (Patient)</h3>
            <p className="text-base font-bold text-slate-900">
              {invoice.patient?.first_name} {invoice.patient?.last_name}
            </p>
            <p className="text-slate-600 font-mono">Patient ID: {invoice.patient?.patient_id}</p>
            <p className="text-slate-600">Phone: {invoice.patient?.phone}</p>
            <p className="text-slate-600">{invoice.patient?.address}</p>
            {invoice.patient?.insurance_provider && (
              <p className="text-slate-500 mt-1">
                Insurance: {invoice.patient.insurance_provider} ({invoice.patient.insurance_policy_no})
              </p>
            )}
          </div>
          <div className="text-right">
            <h3 className="font-bold text-slate-400 uppercase tracking-wider mb-2">Invoice Details</h3>
            <p className="text-slate-600">Issue Date: <span className="font-semibold text-slate-800">{formatSriLankaDate(invoice.issue_date)}</span></p>
            <p className="text-slate-600">Due Date: <span className="font-semibold text-slate-800">{formatSriLankaDate(invoice.due_date)}</span></p>
            <p className="text-slate-600">Currency: <span className="font-semibold text-slate-800">Sri Lankan Rupee (LKR)</span></p>
          </div>
        </div>

        {/* Itemized Table */}
        <table className="w-full text-left text-xs border-collapse my-6">
          <thead>
            <tr className="border-b-2 border-slate-300 bg-slate-50">
              <th className="py-2.5 px-3 font-bold text-slate-700">Description</th>
              <th className="py-2.5 px-3 font-bold text-slate-700">Category</th>
              <th className="py-2.5 px-3 font-bold text-slate-700 text-center">Qty</th>
              <th className="py-2.5 px-3 font-bold text-slate-700 text-right">Unit Price</th>
              <th className="py-2.5 px-3 font-bold text-slate-700 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {invoice.items?.map((item, idx) => (
              <tr key={idx} className="hover:bg-slate-50/50">
                <td className="py-3 px-3 font-medium text-slate-900">{item.description}</td>
                <td className="py-3 px-3 text-slate-500">{item.item_type.replace('_', ' ')}</td>
                <td className="py-3 px-3 text-center text-slate-700">{item.quantity}</td>
                <td className="py-3 px-3 text-right text-slate-700">{formatLKR(item.unit_price)}</td>
                <td className="py-3 px-3 text-right font-semibold text-slate-900">{formatLKR(item.total_price)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Calculation Totals */}
        <div className="flex justify-end my-6">
          <div className="w-64 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal:</span>
              <span className="font-medium">{formatLKR(invoice.subtotal)}</span>
            </div>
            {invoice.discount_amount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Discount ({invoice.discount_percent}%):</span>
                <span>-{formatLKR(invoice.discount_amount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Tax ({invoice.tax_percent}%):</span>
              <span className="font-medium">{formatLKR(invoice.tax_amount)}</span>
            </div>
            {invoice.insurance_covered > 0 && (
              <div className="flex justify-between text-sky-600">
                <span>Insurance Covered:</span>
                <span>-{formatLKR(invoice.insurance_covered)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-extrabold text-slate-900 border-t-2 border-slate-900 pt-2">
              <span>Grand Total:</span>
              <span className="text-vitanex-600">{formatLKR(invoice.grand_total)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Amount Paid:</span>
              <span className="font-medium text-emerald-600">{formatLKR(invoice.paid_amount)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-slate-900 border-t border-slate-200 pt-1">
              <span>Balance Due:</span>
              <span className={invoice.balance_amount > 0 ? 'text-rose-600' : 'text-emerald-600'}>
                {formatLKR(invoice.balance_amount)}
              </span>
            </div>
          </div>
        </div>

        {/* Signatures & Hospital Stamp */}
        <div className="grid grid-cols-2 gap-8 pt-10 border-t border-slate-200 text-xs">
          <div>
            <p className="font-bold text-slate-700">Terms & Instructions</p>
            <p className="text-slate-500 mt-1 leading-relaxed">
              Payments due within 15 days of issue date. Accepted: All major credit cards, bank wire, insurance claims, and hospital counter cash.
            </p>
          </div>
          <div className="text-right flex flex-col items-end">
            <div className="w-48 border-b border-slate-400 pb-1 mb-1" />
            <p className="font-bold text-slate-800">Authorized Financial Signatory</p>
            <p className="text-slate-400 text-[10px]">VitaNex Revenue Administration</p>
          </div>
        </div>
      </div>
    </div>
  );
};
