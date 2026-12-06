import React, { useEffect, useState } from 'react';
import { 
  Receipt, Plus, Search, Filter, Printer, DollarSign, 
  CreditCard, CheckCircle2, AlertCircle, FilePlus2, Trash2 
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';
import { PrintInvoice } from '../components/PrintInvoice';
import { api } from '../services/api';
import { Invoice, Patient, Payment } from '../types';
import { formatLKR, formatSriLankaDate } from '../utils/localization';

export const Billing: React.FC = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('');
  const [searchParams] = useSearchParams();

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedInvoiceForPayment, setSelectedInvoiceForPayment] = useState<Invoice | null>(null);
  const [selectedInvoiceForPrint, setSelectedInvoiceForPrint] = useState<Invoice | null>(null);

  // New Invoice Form
  const [invoiceForm, setInvoiceForm] = useState({
    patient_id: '',
    discount_percent: 0,
    tax_percent: 5,
    insurance_covered: 0,
    notes: 'Outpatient / Inpatient medical billing invoice',
    items: [
      { item_type: 'Consultation', description: 'General Specialist Consultation', quantity: 1, unit_price: 150.0 },
    ],
  });

  // Payment Form
  const [paymentForm, setPaymentForm] = useState({
    amount_paid: 0,
    payment_method: 'Cash',
    transaction_reference: '',
    notes: '',
  });

  const fetchBillingData = async () => {
    setLoading(true);
    try {
      const [invData, patsData] = await Promise.all([
        api.getInvoices({ status: statusFilter || undefined }),
        api.getPatients({ limit: 50 }),
      ]);
      setInvoices(invData);
      setPatients(patsData);

      if (patsData.length > 0 && !invoiceForm.patient_id) {
        setInvoiceForm(prev => ({ ...prev, patient_id: String(patsData[0].id) }));
      }
    } catch (err) {
      console.error('Failed to load billing invoices:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBillingData();
  }, [statusFilter]);

  useEffect(() => {
    if (searchParams.get('new') === 'true') {
      setIsCreateModalOpen(true);
    }
  }, [searchParams]);

  const handleAddItem = () => {
    setInvoiceForm(prev => ({
      ...prev,
      items: [
        ...prev.items,
        { item_type: 'Service', description: 'Hospital Clinical Service', quantity: 1, unit_price: 50.0 },
      ],
    }));
  };

  const handleRemoveItem = (index: number) => {
    setInvoiceForm(prev => ({
      ...prev,
      items: prev.items.filter((_, idx) => idx !== index),
    }));
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    setInvoiceForm(prev => {
      const updated = [...prev.items];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, items: updated };
    });
  };

  // Calculations
  const subtotal = invoiceForm.items.reduce((acc, it) => acc + (it.quantity * it.unit_price), 0);
  const discountAmt = (subtotal * invoiceForm.discount_percent) / 100;
  const taxable = Math.max(0, subtotal - discountAmt);
  const taxAmt = (taxable * invoiceForm.tax_percent) / 100;
  const grandTotal = Math.max(0, taxable + taxAmt - invoiceForm.insurance_covered);

  const handleCreateInvoiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceForm.patient_id || invoiceForm.items.length === 0) return;
    try {
      await api.createInvoice({
        patient_id: parseInt(invoiceForm.patient_id, 10),
        discount_percent: invoiceForm.discount_percent,
        tax_percent: invoiceForm.tax_percent,
        insurance_covered: invoiceForm.insurance_covered,
        notes: invoiceForm.notes,
        items: invoiceForm.items,
      });
      setIsCreateModalOpen(false);
      fetchBillingData();
    } catch (err: any) {
      alert(`Error creating invoice: ${err.message}`);
    }
  };

  const openPaymentModal = (inv: Invoice) => {
    setSelectedInvoiceForPayment(inv);
    setPaymentForm({
      amount_paid: inv.balance_amount,
      payment_method: 'Cash',
      transaction_reference: `TXN-${Math.floor(100000 + Math.random() * 900000)}`,
      notes: 'Hospital counter settlement',
    });
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoiceForPayment) return;
    try {
      await api.recordPayment({
        invoice_id: selectedInvoiceForPayment.id,
        amount_paid: paymentForm.amount_paid,
        payment_method: paymentForm.payment_method,
        transaction_reference: paymentForm.transaction_reference,
        notes: paymentForm.notes,
      });
      setSelectedInvoiceForPayment(null);
      fetchBillingData();
    } catch (err: any) {
      alert(`Payment error: ${err.message}`);
    }
  };

  const totalOutstanding = invoices.reduce((acc, inv) => acc + inv.balance_amount, 0);
  const totalCollected = invoices.reduce((acc, inv) => acc + inv.paid_amount, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy-800 dark:text-white tracking-tight">
            Billing, Invoicing & Patient Payments
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Automated itemization, insurance deductions, financial receipts, and revenue reconciliation
          </p>
        </div>

        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-vitanex-600 hover:bg-vitanex-500 text-white font-bold text-xs shadow-md shadow-vitanex-600/20 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Generate New Invoice</span>
        </button>
      </div>

      {/* Financial Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-navy-800 border border-slate-200 dark:border-navy-700">
          <p className="text-xs text-slate-400 uppercase font-bold">Total Invoices Issued</p>
          <p className="text-2xl font-black text-navy-800 dark:text-white mt-1">{invoices.length}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Across clinical encounters</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-navy-800 border border-emerald-200 dark:border-emerald-800 bg-emerald-50/20 dark:bg-emerald-950/20">
          <p className="text-xs text-emerald-600 dark:text-emerald-400 uppercase font-bold">Collected Revenue</p>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{formatLKR(totalCollected)}</p>
          <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">Cleared into hospital accounts</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-navy-800 border border-amber-200 dark:border-amber-800 bg-amber-50/20 dark:bg-amber-950/20">
          <p className="text-xs text-amber-600 dark:text-amber-400 uppercase font-bold">Outstanding Receivables</p>
          <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">{formatLKR(totalOutstanding)}</p>
          <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-0.5">Pending patient & insurance payment</p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white dark:bg-navy-800 p-4 rounded-2xl border border-slate-200 dark:border-navy-700 shadow-card flex items-center justify-between">
        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 text-slate-700 dark:text-slate-200 font-semibold"
          >
            <option value="">All Invoice Statuses</option>
            <option value="Paid">Paid in Full</option>
            <option value="Partially_Paid">Partially Paid</option>
            <option value="Issued">Issued (Awaiting Payment)</option>
            <option value="Overdue">Overdue</option>
          </select>
        </div>

        <span className="text-xs text-slate-400">
          Showing <strong className="text-navy-800 dark:text-white">{invoices.length}</strong> patient accounts
        </span>
      </div>

      {/* Invoices Table */}
      <div className="bg-white dark:bg-navy-800 rounded-3xl border border-slate-200 dark:border-navy-700 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-750 text-slate-400 font-semibold uppercase text-[10px]">
                <th className="py-3 px-4">Invoice No</th>
                <th className="py-3 px-4">Patient</th>
                <th className="py-3 px-4">Issue & Due Date</th>
                <th className="py-3 px-4">Grand Total</th>
                <th className="py-3 px-4">Paid</th>
                <th className="py-3 px-4">Balance Due</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-navy-700">
              {invoices.map(inv => (
                <tr key={inv.id} className="hover:bg-slate-50/60 dark:hover:bg-navy-750">
                  <td className="py-3 px-4 font-mono font-bold text-navy-800 dark:text-white">
                    {inv.invoice_number}
                  </td>

                  <td className="py-3 px-4 font-bold text-navy-800 dark:text-white">
                    {inv.patient?.first_name} {inv.patient?.last_name}
                    <span className="block text-[10px] text-slate-400 font-mono font-normal">
                      {inv.patient?.patient_id}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                    <span>Issued: {formatSriLankaDate(inv.issue_date)}</span>
                    <span className="block text-[10px] text-slate-400">Due: {formatSriLankaDate(inv.due_date)}</span>
                  </td>

                  <td className="py-3 px-4 font-bold text-navy-800 dark:text-white">
                    {formatLKR(inv.grand_total)}
                  </td>

                  <td className="py-3 px-4 text-emerald-600 dark:text-emerald-400 font-semibold">
                    {formatLKR(inv.paid_amount)}
                  </td>

                  <td className="py-3 px-4 font-bold">
                    <span className={inv.balance_amount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400'}>
                      {formatLKR(inv.balance_amount)}
                    </span>
                  </td>

                  <td className="py-3 px-4">
                    <Badge
                      variant={
                        inv.status === 'Paid' ? 'success' :
                        inv.status === 'Partially_Paid' ? 'purple' :
                        inv.status === 'Overdue' ? 'danger' : 'amber'
                      }
                      size="sm"
                      dot
                    >
                      {inv.status.replace('_', ' ')}
                    </Badge>
                  </td>

                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {inv.balance_amount > 0 && (
                        <button
                          onClick={() => openPaymentModal(inv)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] shadow-sm"
                        >
                          Collect Payment
                        </button>
                      )}
                      <button
                        onClick={() => setSelectedInvoiceForPrint(inv)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-vitanex-600 hover:bg-slate-100 transition-colors"
                        title="Print Official Invoice"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Generate Invoice Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Generate Hospital Patient Invoice"
        subtitle="Itemize consultations, diagnostic assays, bed accommodation, and pharmaceutical charges"
        maxWidth="xl"
      >
        <form onSubmit={handleCreateInvoiceSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Select Patient *</label>
            <select
              required
              value={invoiceForm.patient_id}
              onChange={e => setInvoiceForm({ ...invoiceForm, patient_id: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 font-bold"
            >
              {patients.map(p => (
                <option key={p.id} value={p.id}>
                  {p.first_name} {p.last_name} ({p.patient_id}) - {p.insurance_provider || 'Self-Pay'}
                </option>
              ))}
            </select>
          </div>

          {/* Line Items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-bold text-slate-700 dark:text-slate-200">
                Itemized Hospital Charges ({invoiceForm.items.length})
              </label>
              <button
                type="button"
                onClick={handleAddItem}
                className="text-[11px] font-bold text-vitanex-600 dark:text-vitanex-400 hover:underline"
              >
                + Add Item
              </button>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto">
              {invoiceForm.items.map((item, idx) => (
                <div key={idx} className="p-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 flex items-center gap-2">
                  <select
                    value={item.item_type}
                    onChange={e => handleItemChange(idx, 'item_type', e.target.value)}
                    className="w-28 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 text-[11px]"
                  >
                    <option value="Consultation">Consultation</option>
                    <option value="Bed_Charges">Bed Stay</option>
                    <option value="Lab_Test">Lab Test</option>
                    <option value="Radiology">Radiology</option>
                    <option value="Pharmacy">Pharmacy</option>
                    <option value="Procedure">Procedure</option>
                  </select>

                  <input
                    type="text"
                    required
                    value={item.description}
                    onChange={e => handleItemChange(idx, 'description', e.target.value)}
                    placeholder="Charge description"
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800"
                  />

                  <input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={e => handleItemChange(idx, 'quantity', parseInt(e.target.value, 10) || 1)}
                    className="w-14 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-center"
                  />

                  <input
                    type="number"
                    step="0.01"
                    value={item.unit_price}
                    onChange={e => handleItemChange(idx, 'unit_price', parseFloat(e.target.value) || 0)}
                    className="w-20 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-right font-mono"
                  />

                  {invoiceForm.items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      className="p-1 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Tax, Discounts & Insurance Deductions */}
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Discount (%)</label>
              <input
                type="number"
                value={invoiceForm.discount_percent}
                onChange={e => setInvoiceForm({ ...invoiceForm, discount_percent: parseFloat(e.target.value) || 0 })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Tax (%)</label>
              <input
                type="number"
                value={invoiceForm.tax_percent}
                onChange={e => setInvoiceForm({ ...invoiceForm, tax_percent: parseFloat(e.target.value) || 0 })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Insurance Covered (LKR)</label>
              <input
                type="number"
                value={invoiceForm.insurance_covered}
                onChange={e => setInvoiceForm({ ...invoiceForm, insurance_covered: parseFloat(e.target.value) || 0 })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              />
            </div>
          </div>

          {/* Totals Summary */}
          <div className="p-3 rounded-xl bg-slate-100 dark:bg-navy-750 space-y-1 font-mono text-xs">
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Subtotal:</span>
              <span>{formatLKR(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Tax ({invoiceForm.tax_percent}%):</span>
              <span>{formatLKR(taxAmt)}</span>
            </div>
            <div className="flex justify-between font-bold text-sm text-navy-800 dark:text-white border-t border-slate-200 dark:border-navy-700 pt-1">
              <span>Grand Total Payable:</span>
              <span className="text-vitanex-600 dark:text-vitanex-400">{formatLKR(grandTotal)}</span>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-navy-700">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(false)}
              className="px-4 py-2 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 font-bold text-white bg-vitanex-600 hover:bg-vitanex-500 rounded-xl shadow-md"
            >
              Issue Invoice
            </button>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        isOpen={!!selectedInvoiceForPayment}
        onClose={() => setSelectedInvoiceForPayment(null)}
        title={`Process Payment: ${selectedInvoiceForPayment?.invoice_number}`}
        subtitle={`Patient: ${selectedInvoiceForPayment?.patient?.first_name} ${selectedInvoiceForPayment?.patient?.last_name}`}
        maxWidth="md"
      >
        <form onSubmit={handlePaymentSubmit} className="space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-850 flex justify-between items-center">
            <div>
              <p className="text-slate-500">Invoice Balance Due:</p>
              <p className="text-lg font-black text-rose-600 mt-0.5">
                {formatLKR(selectedInvoiceForPayment?.balance_amount)}
              </p>
            </div>
            <span className="font-mono text-xs text-slate-400">Total: {formatLKR(selectedInvoiceForPayment?.grand_total)}</span>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Amount to Pay (LKR) *</label>
            <input
              type="number"
              step="0.01"
              required
              max={selectedInvoiceForPayment?.balance_amount}
              value={paymentForm.amount_paid}
              onChange={e => setPaymentForm({ ...paymentForm, amount_paid: parseFloat(e.target.value) || 0 })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 font-mono font-bold text-sm text-navy-800 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Payment Method</label>
              <select
                value={paymentForm.payment_method}
                onChange={e => setPaymentForm({ ...paymentForm, payment_method: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800"
              >
                <option value="Cash">Cash (Counter)</option>
                <option value="Card">Card Payment</option>
                <option value="Cash">Cash (Counter)</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Insurance Claim">Insurance Claim</option>
                <option value="Cheque">Cheque</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Transaction Ref / Cheque No</label>
              <input
                type="text"
                value={paymentForm.transaction_reference}
                onChange={e => setPaymentForm({ ...paymentForm, transaction_reference: e.target.value })}
                placeholder="TXN-XXXXXX"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-navy-700">
            <button
              type="button"
              onClick={() => setSelectedInvoiceForPayment(null)}
              className="px-4 py-2 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-md"
            >
              Record Payment
            </button>
          </div>
        </form>
      </Modal>

      {/* Print View */}
      {selectedInvoiceForPrint && (
        <PrintInvoice
          invoice={selectedInvoiceForPrint}
          onClose={() => setSelectedInvoiceForPrint(null)}
        />
      )}
    </div>
  );
};
