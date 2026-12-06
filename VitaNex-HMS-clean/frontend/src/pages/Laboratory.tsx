import React, { useEffect, useState } from 'react';
import { formatLKR } from '../utils/localization';
import { 
  FlaskConical, Plus, Search, Filter, Printer, CheckCircle2, 
  AlertTriangle, Clock, FileText, ChevronRight, Check
} from 'lucide-react';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';
import { PrintLabReport } from '../components/PrintLabReport';
import { api } from '../services/api';
import { LabOrder, LabTestCatalog, Patient, DoctorProfile } from '../types';

export const Laboratory: React.FC = () => {
  const [orders, setOrders] = useState<LabOrder[]>([]);
  const [catalog, setCatalog] = useState<LabTestCatalog[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [viewTab, setViewTab] = useState<'orders' | 'catalog'>('orders');

  // Modals
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [selectedOrderForResults, setSelectedOrderForResults] = useState<LabOrder | null>(null);
  const [selectedOrderForPrint, setSelectedOrderForPrint] = useState<LabOrder | null>(null);

  // New Order Form
  const [orderForm, setOrderForm] = useState({
    patient_id: '',
    doctor_id: '',
    priority: 'Routine',
    selected_tests: [] as number[],
    notes: '',
  });

  // Results Entry Form
  const [resultValues, setResultValues] = useState<Record<number, { measured_value: string; is_abnormal: boolean; flag: string; remarks: string }>>({});

  const fetchLabData = async () => {
    setLoading(true);
    try {
      const [ordData, catData, patsData, docsData] = await Promise.all([
        api.getLabOrders({
          status: statusFilter || undefined,
          priority: priorityFilter || undefined,
        }),
        api.getLabCatalog(),
        api.getPatients({ limit: 50 }),
        api.getDoctors(),
      ]);
      setOrders(ordData);
      setCatalog(catData);
      setPatients(patsData);
      setDoctors(docsData);

      if (patsData.length > 0 && !orderForm.patient_id) {
        setOrderForm(prev => ({ ...prev, patient_id: String(patsData[0].id) }));
      }
      if (docsData.length > 0 && !orderForm.doctor_id) {
        setOrderForm(prev => ({ ...prev, doctor_id: String(docsData[0].user_id) }));
      }
    } catch (err) {
      console.error('Failed to load lab data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLabData();
  }, [statusFilter, priorityFilter]);

  const handleTestSelectionToggle = (testId: number) => {
    setOrderForm(prev => ({
      ...prev,
      selected_tests: prev.selected_tests.includes(testId)
        ? prev.selected_tests.filter(id => id !== testId)
        : [...prev.selected_tests, testId],
    }));
  };

  const handleCreateOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (orderForm.selected_tests.length === 0) {
      alert('Please select at least one laboratory test.');
      return;
    }
    try {
      await api.createLabOrder({
        patient_id: parseInt(orderForm.patient_id, 10),
        doctor_id: parseInt(orderForm.doctor_id, 10),
        priority: orderForm.priority,
        test_ids: orderForm.selected_tests,
        notes: orderForm.notes,
      });
      setIsOrderModalOpen(false);
      setOrderForm(prev => ({ ...prev, selected_tests: [], notes: '' }));
      fetchLabData();
    } catch (err: any) {
      alert(`Error creating order: ${err.message}`);
    }
  };

  const openResultEntry = (order: LabOrder) => {
    setSelectedOrderForResults(order);
    const initialVals: Record<number, any> = {};
    order.results?.forEach(r => {
      initialVals[r.id] = {
        measured_value: r.measured_value === 'Pending' ? '' : r.measured_value,
        is_abnormal: r.is_abnormal,
        flag: r.flag || 'Normal',
        remarks: r.remarks || '',
      };
    });
    setResultValues(initialVals);
  };

  const handleSaveResultsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderForResults) return;
    try {
      const payload = Object.entries(resultValues).map(([resId, val]) => ({
        result_id: parseInt(resId, 10),
        measured_value: val.measured_value || 'Normal',
        is_abnormal: val.is_abnormal,
        flag: val.flag,
        remarks: val.remarks,
      }));
      await api.enterLabResults(payload);
      setSelectedOrderForResults(null);
      fetchLabData();
    } catch (err: any) {
      alert(`Error saving results: ${err.message}`);
    }
  };

  const handleStatusQuickChange = async (orderId: number, statusVal: string) => {
    try {
      await api.updateLabOrderStatus(orderId, statusVal);
      fetchLabData();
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
            Diagnostic Laboratory Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Clinical pathology orders, specimen tracking, result entry, and diagnostic reports
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex bg-slate-100 dark:bg-navy-800 p-1 rounded-xl border border-slate-200 dark:border-navy-700">
            <button
              onClick={() => setViewTab('orders')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewTab === 'orders' ? 'bg-white dark:bg-navy-700 text-teal-600 dark:text-white shadow-sm' : 'text-slate-500'
              }`}
            >
              Diagnostic Orders
            </button>
            <button
              onClick={() => setViewTab('catalog')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewTab === 'catalog' ? 'bg-white dark:bg-navy-700 text-teal-600 dark:text-white shadow-sm' : 'text-slate-500'
              }`}
            >
              Test Catalog
            </button>
          </div>

          <button
            onClick={() => setIsOrderModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs shadow-md shadow-teal-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Order Lab Test</span>
          </button>
        </div>
      </div>

      {/* Mode 1: Orders List */}
      {viewTab === 'orders' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="bg-white dark:bg-navy-800 p-4 rounded-2xl border border-slate-200 dark:border-navy-700 shadow-card flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 text-slate-700 dark:text-slate-200 font-semibold"
              >
                <option value="">All Processing States</option>
                <option value="Ordered">Ordered (Awaiting Collection)</option>
                <option value="Sample_Collected">Sample Collected</option>
                <option value="Processing">Processing Assay</option>
                <option value="Completed">Completed & Verified</option>
              </select>

              <select
                value={priorityFilter}
                onChange={e => setPriorityFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 text-slate-700 dark:text-slate-200"
              >
                <option value="">All Priorities</option>
                <option value="STAT">STAT (Immediate Emergency)</option>
                <option value="Urgent">Urgent</option>
                <option value="Routine">Routine</option>
              </select>
            </div>

            <span className="text-xs text-slate-400">
              Found <strong className="text-navy-800 dark:text-white">{orders.length}</strong> lab requisitions
            </span>
          </div>

          {/* Orders Table */}
          <div className="bg-white dark:bg-navy-800 rounded-3xl border border-slate-200 dark:border-navy-700 shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-750 text-slate-400 font-semibold uppercase text-[10px]">
                    <th className="py-3 px-4">Order No</th>
                    <th className="py-3 px-4">Patient</th>
                    <th className="py-3 px-4">Ordering Physician</th>
                    <th className="py-3 px-4">Tests Included</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-navy-700">
                  {orders.map(ord => (
                    <tr key={ord.id} className="hover:bg-slate-50/60 dark:hover:bg-navy-750">
                      <td className="py-3 px-4 font-mono font-bold text-navy-800 dark:text-white">
                        {ord.order_number}
                      </td>

                      <td className="py-3 px-4 font-bold text-navy-800 dark:text-white">
                        {ord.patient?.first_name} {ord.patient?.last_name}
                        <span className="block text-[10px] text-slate-400 font-mono font-normal">
                          {ord.patient?.patient_id}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-slate-700 dark:text-slate-200 font-medium">
                        {ord.doctor?.full_name}
                      </td>

                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        <div className="flex flex-wrap gap-1">
                          {ord.results?.map(r => (
                            <span
                              key={r.id}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                                r.is_abnormal
                                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                                  : 'bg-slate-100 text-slate-700 dark:bg-navy-700 dark:text-slate-300'
                              }`}
                            >
                              {r.parameter_name} {r.is_abnormal && '(!)'}
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <Badge
                          variant={
                            ord.priority === 'STAT' ? 'danger' :
                            ord.priority === 'Urgent' ? 'amber' : 'neutral'
                          }
                          size="sm"
                        >
                          {ord.priority}
                        </Badge>
                      </td>

                      <td className="py-3 px-4">
                        <Badge
                          variant={
                            ord.status === 'Completed' ? 'success' :
                            ord.status === 'Processing' ? 'purple' : 'info'
                          }
                          size="sm"
                          dot
                        >
                          {ord.status.replace('_', ' ')}
                        </Badge>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {ord.status === 'Ordered' && (
                            <button
                              onClick={() => handleStatusQuickChange(ord.id, 'Sample_Collected')}
                              className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300 font-semibold text-[10px]"
                            >
                              Collect Sample
                            </button>
                          )}
                          {ord.status === 'Sample_Collected' && (
                            <button
                              onClick={() => handleStatusQuickChange(ord.id, 'Processing')}
                              className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 font-semibold text-[10px]"
                            >
                              Process Assay
                            </button>
                          )}
                          <button
                            onClick={() => openResultEntry(ord)}
                            className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 dark:bg-teal-950/40 dark:text-teal-300 font-bold text-[10px]"
                          >
                            Enter Results
                          </button>
                          {ord.status === 'Completed' && (
                            <button
                              onClick={() => setSelectedOrderForPrint(ord)}
                              className="p-1 text-slate-400 hover:text-vitanex-600"
                              title="Print Report"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Mode 2: Test Catalog */}
      {viewTab === 'catalog' && (
        <div className="bg-white dark:bg-navy-800 rounded-3xl border border-slate-200 dark:border-navy-700 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-750 text-slate-400 font-semibold uppercase text-[10px]">
                  <th className="py-3 px-4">Test Code</th>
                  <th className="py-3 px-4">Test Description</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Sample Specimen</th>
                  <th className="py-3 px-4">Normal Reference Range</th>
                  <th className="py-3 px-4">Turnaround</th>
                  <th className="py-3 px-4 text-right">Tariff (LKR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-navy-700">
                {catalog.map(t => (
                  <tr key={t.id} className="hover:bg-slate-50/60 dark:hover:bg-navy-750">
                    <td className="py-3 px-4 font-mono font-bold text-teal-600 dark:text-teal-400">
                      {t.test_code}
                    </td>
                    <td className="py-3 px-4 font-bold text-navy-800 dark:text-white">
                      {t.test_name}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      {t.category}
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {t.sample_type}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700 dark:text-slate-300">
                      {t.normal_range} ({t.units})
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {t.turnaround_hours} hours
                    </td>
                    <td className="py-3 px-4 text-right font-black text-navy-800 dark:text-white">
                      {formatLKR(t.price)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* New Lab Order Modal */}
      <Modal
        isOpen={isOrderModalOpen}
        onClose={() => setIsOrderModalOpen(false)}
        title="Requisition Diagnostic Laboratory Tests"
        subtitle="Order blood, chemistry, pathology, or molecular tests for a patient"
        maxWidth="lg"
      >
        <form onSubmit={handleCreateOrderSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Select Patient *</label>
            <select
              required
              value={orderForm.patient_id}
              onChange={e => setOrderForm({ ...orderForm, patient_id: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
            >
              {patients.map(p => (
                <option key={p.id} value={p.id}>
                  {p.first_name} {p.last_name} ({p.patient_id})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Ordering Physician *</label>
              <select
                required
                value={orderForm.doctor_id}
                onChange={e => setOrderForm({ ...orderForm, doctor_id: e.target.value })}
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
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Clinical Priority</label>
              <select
                value={orderForm.priority}
                onChange={e => setOrderForm({ ...orderForm, priority: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              >
                <option value="Routine">Routine</option>
                <option value="Urgent">Urgent</option>
                <option value="STAT">STAT (Immediate Emergency)</option>
              </select>
            </div>
          </div>

          {/* Test Catalog Checkbox Grid */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-2">
              Select Tests from Catalog ({orderForm.selected_tests.length} selected)
            </label>
            <div className="max-h-56 overflow-y-auto space-y-1.5 p-3 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850">
              {catalog.map(t => {
                const isSelected = orderForm.selected_tests.includes(t.id);
                return (
                  <div
                    key={t.id}
                    onClick={() => handleTestSelectionToggle(t.id)}
                    className={`flex items-center justify-between p-2.5 rounded-lg border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40 text-teal-900 dark:text-teal-200'
                        : 'border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800'
                    }`}
                  >
                    <div>
                      <span className="font-bold">{t.test_name}</span>
                      <span className="text-[10px] text-slate-400 block">{t.category} • Specimen: {t.sample_type}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold">{formatLKR(t.price)}</span>
                      {isSelected ? <Check className="w-4 h-4 text-teal-600" /> : <div className="w-4 h-4 rounded border border-slate-300" />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Clinical Indication / Notes</label>
            <textarea
              rows={2}
              value={orderForm.notes}
              onChange={e => setOrderForm({ ...orderForm, notes: e.target.value })}
              placeholder="e.g. Rule out myocardial ischemia, evaluate renal clearance"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-navy-700">
            <button
              type="button"
              onClick={() => setIsOrderModalOpen(false)}
              className="px-4 py-2 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 font-bold text-white bg-teal-600 hover:bg-teal-500 rounded-xl shadow-md"
            >
              Requisition Tests
            </button>
          </div>
        </form>
      </Modal>

      {/* Result Entry & Verification Modal */}
      <Modal
        isOpen={!!selectedOrderForResults}
        onClose={() => setSelectedOrderForResults(null)}
        title={`Enter Diagnostic Findings: Order ${selectedOrderForResults?.order_number}`}
        subtitle={`Patient: ${selectedOrderForResults?.patient?.first_name} ${selectedOrderForResults?.patient?.last_name}`}
        maxWidth="xl"
      >
        <form onSubmit={handleSaveResultsSubmit} className="space-y-4 text-xs">
          <div className="space-y-3">
            {selectedOrderForResults?.results?.map(r => (
              <div key={r.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-navy-800 dark:text-white text-xs">{r.parameter_name}</span>
                  <span className="text-[11px] font-mono text-slate-400">Ref: {r.reference_range} ({r.unit})</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">Observed Value *</label>
                    <input
                      type="text"
                      required
                      value={resultValues[r.id]?.measured_value || ''}
                      onChange={e => setResultValues({
                        ...resultValues,
                        [r.id]: { ...resultValues[r.id], measured_value: e.target.value }
                      })}
                      placeholder="e.g. 14.2 / Normal"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">Clinical Flag</label>
                    <select
                      value={resultValues[r.id]?.flag || 'Normal'}
                      onChange={e => {
                        const isAbn = e.target.value !== 'Normal';
                        setResultValues({
                          ...resultValues,
                          [r.id]: { ...resultValues[r.id], flag: e.target.value, is_abnormal: isAbn }
                        });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 font-semibold"
                    >
                      <option value="Normal">Normal</option>
                      <option value="High">High (Above Range)</option>
                      <option value="Low">Low (Below Range)</option>
                      <option value="Critical">Critical (STAT Alert)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">Technician Remarks</label>
                    <input
                      type="text"
                      value={resultValues[r.id]?.remarks || ''}
                      onChange={e => setResultValues({
                        ...resultValues,
                        [r.id]: { ...resultValues[r.id], remarks: e.target.value }
                      })}
                      placeholder="e.g. Repeat assay verified"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-navy-700">
            <button
              type="button"
              onClick={() => setSelectedOrderForResults(null)}
              className="px-4 py-2 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 font-bold text-white bg-teal-600 hover:bg-teal-500 rounded-xl shadow-md"
            >
              Sign-Off & Complete Order
            </button>
          </div>
        </form>
      </Modal>

      {/* Printable Report View */}
      {selectedOrderForPrint && (
        <PrintLabReport
          order={selectedOrderForPrint}
          onClose={() => setSelectedOrderForPrint(null)}
        />
      )}
    </div>
  );
};
