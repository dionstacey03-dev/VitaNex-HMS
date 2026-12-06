import React, { useEffect, useState } from 'react';
import { formatLKR } from '../utils/localization';
import { 
  Pill, Plus, Search, Filter, AlertTriangle, ShieldCheck, 
  Calendar, CheckCircle2, PackageCheck, AlertCircle, ShoppingCart 
} from 'lucide-react';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';
import { api } from '../services/api';
import { MedicineCatalog, Prescription, PrescriptionItem } from '../types';

export const Pharmacy: React.FC = () => {
  const [medicines, setMedicines] = useState<MedicineCatalog[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [alerts, setAlerts] = useState<{ low_stock_items: any[]; expiring_batches: any[] }>({
    low_stock_items: [],
    expiring_batches: [],
  });

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'medicines' | 'prescriptions'>('medicines');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  // Modals
  const [isAddMedOpen, setIsAddMedOpen] = useState(false);
  const [isAddBatchOpen, setIsAddBatchOpen] = useState(false);
  const [dispenseItem, setDispenseItem] = useState<{ rx: Prescription; item: PrescriptionItem } | null>(null);

  // Forms
  const [newMedForm, setNewMedForm] = useState({
    medicine_code: '',
    name: '',
    generic_name: '',
    brand: 'Generic',
    category: 'Antibiotic',
    dosage_form: 'Tablet',
    strength: '500mg',
    unit_price: 15.0,
    reorder_level: 50,
    requires_prescription: true,
  });

  const [newBatchForm, setNewBatchForm] = useState({
    medicine_id: '',
    batch_number: '',
    expiry_date: '',
    quantity_in_stock: 100,
    unit_cost: 8.0,
    supplier_name: 'Medix Global Pharma',
  });

  const [dispenseData, setDispenseData] = useState({
    batch_id: '',
    quantity: 1,
  });

  const fetchPharmacyData = async () => {
    setLoading(true);
    try {
      const [medsData, rxData, alertsData] = await Promise.all([
        api.getMedicines({
          search: search || undefined,
          category: categoryFilter || undefined,
        }),
        api.getPrescriptions(),
        api.getPharmacyAlerts(),
      ]);
      setMedicines(medsData);
      setPrescriptions(rxData);
      setAlerts(alertsData);

      if (medsData.length > 0 && !newBatchForm.medicine_id) {
        setNewBatchForm(prev => ({ ...prev, medicine_id: String(medsData[0].id) }));
      }
    } catch (err) {
      console.error('Failed to load pharmacy data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPharmacyData();
  }, [search, categoryFilter]);

  const handleCreateMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createMedicine(newMedForm);
      setIsAddMedOpen(false);
      setNewMedForm({
        medicine_code: '',
        name: '',
        generic_name: '',
        brand: 'Generic',
        category: 'Antibiotic',
        dosage_form: 'Tablet',
        strength: '500mg',
        unit_price: 15.0,
        reorder_level: 50,
        requires_prescription: true,
      });
      fetchPharmacyData();
    } catch (err: any) {
      alert(`Error adding medication: ${err.message}`);
    }
  };

  const handleAddBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.addMedicineBatch({
        medicine_id: parseInt(newBatchForm.medicine_id, 10),
        batch_number: newBatchForm.batch_number,
        expiry_date: newBatchForm.expiry_date,
        quantity_in_stock: newBatchForm.quantity_in_stock,
        unit_cost: newBatchForm.unit_cost,
        supplier_name: newBatchForm.supplier_name,
      });
      setIsAddBatchOpen(false);
      fetchPharmacyData();
    } catch (err: any) {
      alert(`Error receiving batch shipment: ${err.message}`);
    }
  };

  const handleOpenDispense = (rx: Prescription, item: PrescriptionItem) => {
    setDispenseItem({ rx, item });
    const med = medicines.find(m => m.id === item.medicine_id);
    const validBatch = med?.batches?.find(b => !b.is_expired && b.quantity_in_stock > 0);
    setDispenseData({
      batch_id: validBatch ? String(validBatch.id) : '',
      quantity: item.quantity_prescribed - item.quantity_dispensed,
    });
  };

  const handleDispenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispenseItem || !dispenseData.batch_id) return;
    try {
      await api.dispenseMedicine({
        prescription_id: dispenseItem.rx.id,
        prescription_item_id: dispenseItem.item.id,
        batch_id: parseInt(dispenseData.batch_id, 10),
        quantity_to_dispense: dispenseData.quantity,
      });
      setDispenseItem(null);
      fetchPharmacyData();
    } catch (err: any) {
      alert(`Dispense Blocked: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy-800 dark:text-white tracking-tight">
            Pharmacy Formulary & Inventory Dispensing
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Batch tracking, real-time expiry & stock alerts, prescription fulfillment, and billing links
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsAddBatchOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-navy-750 dark:hover:bg-navy-700 text-slate-700 dark:text-slate-200 font-bold text-xs"
          >
            <PackageCheck className="w-4 h-4 text-slate-500" />
            <span>Receive Batch</span>
          </button>
          <button
            onClick={() => setIsAddMedOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-vitanex-600 hover:bg-vitanex-500 text-white font-bold text-xs shadow-md shadow-vitanex-600/20"
          >
            <Plus className="w-4 h-4" />
            <span>Add Formulary Item</span>
          </button>
        </div>
      </div>

      {/* Safety Alert Banners (Low Stock & Near Expiry) */}
      {(alerts.low_stock_items.length > 0 || alerts.expiring_batches.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Low stock alert */}
          {alerts.low_stock_items.length > 0 && (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200">
              <div className="flex items-center gap-2 font-bold mb-1">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                <span>Low Stock Threshold Warning ({alerts.low_stock_items.length} items)</span>
              </div>
              <div className="space-y-1 mt-2">
                {alerts.low_stock_items.map((item, i) => (
                  <div key={i} className="flex justify-between font-mono text-[11px]">
                    <span>{item.name} ({item.code})</span>
                    <span className="font-bold text-rose-600">Stock: {item.current_stock} (Reorder: {item.reorder_level})</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Near expiry alert */}
          {alerts.expiring_batches.length > 0 && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-900 dark:text-rose-200">
              <div className="flex items-center gap-2 font-bold mb-1">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>Batch Expiry Alert (&lt; 90 Days)</span>
              </div>
              <div className="space-y-1 mt-2">
                {alerts.expiring_batches.map((b, i) => (
                  <div key={i} className="flex justify-between font-mono text-[11px]">
                    <span>{b.medicine_name} (Batch: {b.batch_number})</span>
                    <span className="font-bold text-rose-600">Expires: {b.expiry_date} ({b.days_remaining}d left)</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* View Toggle */}
      <div className="flex items-center gap-3 bg-white dark:bg-navy-800 p-2 rounded-2xl border border-slate-200 dark:border-navy-700 shadow-card">
        <button
          onClick={() => setActiveTab('medicines')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'medicines' ? 'bg-vitanex-500 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Formulary Catalog & Batches ({medicines.length})
        </button>
        <button
          onClick={() => setActiveTab('prescriptions')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'prescriptions' ? 'bg-vitanex-500 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Prescription Dispensing Queue ({prescriptions.length})
        </button>
      </div>

      {/* Tab 1: Medicines Catalog */}
      {activeTab === 'medicines' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-navy-800 p-4 rounded-2xl border border-slate-200 dark:border-navy-700 shadow-card flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by drug name, code, brand, generic..."
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 text-slate-800 dark:text-slate-100 focus:outline-none"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 text-slate-700 dark:text-slate-200"
            >
              <option value="">All Pharmacological Classes</option>
              <option value="Antibiotic">Antibiotic</option>
              <option value="Analgesic">Analgesic / Anti-inflammatory</option>
              <option value="Antihypertensive">Antihypertensive</option>
              <option value="Antidiabetic">Antidiabetic</option>
              <option value="Respiratory">Respiratory</option>
              <option value="Gastrointestinal">Gastrointestinal</option>
            </select>
          </div>

          <div className="bg-white dark:bg-navy-800 rounded-3xl border border-slate-200 dark:border-navy-700 shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-750 text-slate-400 font-semibold uppercase text-[10px]">
                    <th className="py-3 px-4">Drug Code & Name</th>
                    <th className="py-3 px-4">Generic / Class</th>
                    <th className="py-3 px-4">Strength & Form</th>
                    <th className="py-3 px-4">Available Batches</th>
                    <th className="py-3 px-4">Total Stock</th>
                    <th className="py-3 px-4">Unit Price</th>
                    <th className="py-3 px-4 text-right">Formulary Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-navy-700">
                  {medicines.map(med => {
                    const totalUnits = med.batches?.reduce((acc, b) => acc + (b.is_expired ? 0 : b.quantity_in_stock), 0) || 0;
                    const isLow = totalUnits <= med.reorder_level;

                    return (
                      <tr key={med.id} className="hover:bg-slate-50/60 dark:hover:bg-navy-750">
                        <td className="py-3 px-4 font-bold text-navy-800 dark:text-white">
                          <span>{med.name}</span>
                          <span className="block text-[10px] text-slate-400 font-mono font-normal">
                            {med.medicine_code} • Brand: {med.brand}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                          <span className="font-medium text-slate-800 dark:text-slate-200">{med.generic_name}</span>
                          <span className="block text-[10px] text-slate-400">{med.category}</span>
                        </td>

                        <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                          <span>{med.dosage_form}</span>
                          <span className="block text-[11px] font-mono font-semibold text-vitanex-600">{med.strength}</span>
                        </td>

                        <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                          <div className="space-y-1">
                            {med.batches?.map(b => (
                              <div key={b.id} className="text-[10px] font-mono flex items-center gap-1.5">
                                <span className={b.is_expired ? 'text-rose-600 font-bold' : 'text-slate-500'}>
                                  {b.batch_number} (Exp: {b.expiry_date})
                                </span>
                                <span className="font-bold text-slate-800 dark:text-slate-200">
                                  [{b.quantity_in_stock} units]
                                </span>
                              </div>
                            ))}
                          </div>
                        </td>

                        <td className="py-3 px-4 font-bold">
                          <span className={isLow ? 'text-rose-600 font-black' : 'text-navy-800 dark:text-white'}>
                            {totalUnits} units
                          </span>
                          {isLow && (
                            <span className="block text-[9px] font-bold text-rose-500 uppercase">
                              Low Stock (Reorder: {med.reorder_level})
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4 font-mono font-bold text-navy-800 dark:text-white">
                          {formatLKR(med.unit_price)}
                        </td>

                        <td className="py-3 px-4 text-right">
                          <Badge variant={isLow ? 'danger' : 'success'} size="sm" dot>
                            {isLow ? 'Reorder Needed' : 'In Stock'}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Prescriptions & Dispensing */}
      {activeTab === 'prescriptions' && (
        <div className="space-y-4">
          {prescriptions.map(rx => (
            <div key={rx.id} className="p-5 rounded-3xl bg-white dark:bg-navy-800 border border-slate-200 dark:border-navy-700 shadow-card space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 dark:border-navy-700 gap-2">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-bold text-sm text-navy-800 dark:text-white">{rx.prescription_number}</span>
                    <Badge variant={rx.status === 'Fully_Dispensed' ? 'success' : 'amber'} size="sm">
                      {rx.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Patient: <strong>{rx.patient?.first_name} {rx.patient?.last_name}</strong> ({rx.patient?.patient_id}) • Prescribed by {rx.doctor?.full_name}
                  </p>
                </div>
                <span className="font-mono text-xs text-slate-400">Date: {rx.issue_date?.split('T')[0]}</span>
              </div>

              {/* Items List */}
              <div className="space-y-2">
                {rx.items?.map(it => {
                  const pendingQty = it.quantity_prescribed - it.quantity_dispensed;
                  return (
                    <div key={it.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-navy-850 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-navy-800 dark:text-white text-sm">{it.medicine?.name}</span>
                        <span className="text-slate-500 ml-2">({it.dosage} • {it.frequency} for {it.duration})</span>
                        <p className="text-[11px] text-slate-400 mt-0.5">Instructions: {it.instructions}</p>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right text-xs">
                          <span className="text-slate-500">Prescribed: <strong>{it.quantity_prescribed}</strong></span>
                          <span className="block text-[11px] text-emerald-600 font-semibold">Dispensed: {it.quantity_dispensed}</span>
                        </div>

                        {it.status !== 'Dispensed' ? (
                          <button
                            onClick={() => handleOpenDispense(rx, it)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-vitanex-600 hover:bg-vitanex-500 text-white font-bold text-xs shadow-sm"
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                            <span>Dispense</span>
                          </button>
                        ) : (
                          <Badge variant="success" size="sm">Fulfilled</Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Dispense Modal with Safety Batch Validation */}
      <Modal
        isOpen={!!dispenseItem}
        onClose={() => setDispenseItem(null)}
        title="Dispense Prescription Item"
        subtitle="Verifies batch expiry, deducts physical inventory, and links pharmacy invoice"
        maxWidth="md"
      >
        <form onSubmit={handleDispenseSubmit} className="space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-850">
            <p className="text-slate-500">Medication:</p>
            <p className="font-bold text-sm text-navy-800 dark:text-white mt-0.5">
              {dispenseItem?.item.medicine?.name}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Instructions: {dispenseItem?.item.instructions}
            </p>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Select Batch (Expiry & Stock Checked) *</label>
            <select
              required
              value={dispenseData.batch_id}
              onChange={e => setDispenseData({ ...dispenseData, batch_id: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 font-mono"
            >
              <option value="">Select available stock batch</option>
              {dispenseItem?.item.medicine?.batches?.map(b => (
                <option key={b.id} value={b.id} disabled={b.is_expired || b.quantity_in_stock === 0}>
                  {b.batch_number} - Exp: {b.expiry_date} - Available: {b.quantity_in_stock} {b.is_expired ? '(EXPIRED)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Quantity to Dispense *</label>
            <input
              type="number"
              required
              min={1}
              value={dispenseData.quantity}
              onChange={e => setDispenseData({ ...dispenseData, quantity: parseInt(e.target.value, 10) || 1 })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-navy-700">
            <button
              type="button"
              onClick={() => setDispenseItem(null)}
              className="px-4 py-2 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 font-bold text-white bg-vitanex-600 hover:bg-vitanex-500 rounded-xl shadow-md"
            >
              Confirm Dispensing
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Medication Modal */}
      <Modal
        isOpen={isAddMedOpen}
        onClose={() => setIsAddMedOpen(false)}
        title="Add Pharmaceutical to Formulary"
        subtitle="Register new drug molecule or branded medication"
        maxWidth="md"
      >
        <form onSubmit={handleCreateMedicine} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Drug Code *</label>
              <input
                type="text"
                required
                value={newMedForm.medicine_code}
                onChange={e => setNewMedForm({ ...newMedForm, medicine_code: e.target.value })}
                placeholder="e.g. CIPRO-500"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 font-mono"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Brand Name</label>
              <input
                type="text"
                value={newMedForm.brand}
                onChange={e => setNewMedForm({ ...newMedForm, brand: e.target.value })}
                placeholder="e.g. Cipro XR"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Commercial Name *</label>
            <input
              type="text"
              required
              value={newMedForm.name}
              onChange={e => setNewMedForm({ ...newMedForm, name: e.target.value })}
              placeholder="e.g. Ciprofloxacin 500mg Film-Coated Tablet"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Generic Chemical Name *</label>
            <input
              type="text"
              required
              value={newMedForm.generic_name}
              onChange={e => setNewMedForm({ ...newMedForm, generic_name: e.target.value })}
              placeholder="e.g. Ciprofloxacin Hydrochloride"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Form</label>
              <select
                value={newMedForm.dosage_form}
                onChange={e => setNewMedForm({ ...newMedForm, dosage_form: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              >
                <option value="Tablet">Tablet</option>
                <option value="Capsule">Capsule</option>
                <option value="Injection">Injection Vial</option>
                <option value="Syrup">Syrup</option>
                <option value="Inhaler">Inhaler</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Strength</label>
              <input
                type="text"
                value={newMedForm.strength}
                onChange={e => setNewMedForm({ ...newMedForm, strength: e.target.value })}
                placeholder="500mg"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Unit Price (LKR)</label>
              <input
                type="number"
                step="0.01"
                value={newMedForm.unit_price}
                onChange={e => setNewMedForm({ ...newMedForm, unit_price: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-navy-700">
            <button
              type="button"
              onClick={() => setIsAddMedOpen(false)}
              className="px-4 py-2 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 font-bold text-white bg-vitanex-600 hover:bg-vitanex-500 rounded-xl shadow-md"
            >
              Add to Formulary
            </button>
          </div>
        </form>
      </Modal>

      {/* Receive Batch Shipment Modal */}
      <Modal
        isOpen={isAddBatchOpen}
        onClose={() => setIsAddBatchOpen(false)}
        title="Receive Inventory Batch Shipment"
        subtitle="Log pharmaceutical batch number, quantity, and expiry date"
        maxWidth="md"
      >
        <form onSubmit={handleAddBatch} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Select Medicine *</label>
            <select
              required
              value={newBatchForm.medicine_id}
              onChange={e => setNewBatchForm({ ...newBatchForm, medicine_id: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
            >
              {medicines.map(m => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.strength}) - Code: {m.medicine_code}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Batch Number *</label>
              <input
                type="text"
                required
                value={newBatchForm.batch_number}
                onChange={e => setNewBatchForm({ ...newBatchForm, batch_number: e.target.value })}
                placeholder="e.g. BAT-2026-99A"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850 font-mono"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Expiry Date *</label>
              <input
                type="date"
                required
                value={newBatchForm.expiry_date}
                onChange={e => setNewBatchForm({ ...newBatchForm, expiry_date: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Quantity Received *</label>
              <input
                type="number"
                required
                min={1}
                value={newBatchForm.quantity_in_stock}
                onChange={e => setNewBatchForm({ ...newBatchForm, quantity_in_stock: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">Supplier / Vendor</label>
              <input
                type="text"
                value={newBatchForm.supplier_name}
                onChange={e => setNewBatchForm({ ...newBatchForm, supplier_name: e.target.value })}
                placeholder="e.g. Medix Global Pharma"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-850"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-navy-700">
            <button
              type="button"
              onClick={() => setIsAddBatchOpen(false)}
              className="px-4 py-2 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 font-bold text-white bg-vitanex-600 hover:bg-vitanex-500 rounded-xl shadow-md"
            >
              Record Shipment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
