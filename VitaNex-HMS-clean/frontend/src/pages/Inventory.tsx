import React, { useState, useEffect } from 'react';
import { Package, AlertTriangle, Plus, Search, Truck, Wrench, TrendingDown, Archive } from 'lucide-react';
import { api } from '../services/api';
import { formatLKR } from '../utils/localization';

interface InventoryItem {
  id: number;
  name: string;
  category: string;
  unit: string;
  quantity_in_stock: number;
  minimum_stock_level: number;
  unit_price?: number;
  supplier_name?: string;
  last_ordered_date?: string;
  location?: string;
}

interface Supplier {
  id: number;
  name: string;
  contact_person?: string;
  phone?: string;
  email?: string;
  address?: string;
  items_supplied?: number;
}

interface Equipment {
  id: number;
  name: string;
  model?: string;
  serial_number?: string;
  department?: string;
  status: string;
  last_maintenance_date?: string;
  next_maintenance_date?: string;
  purchase_date?: string;
}

export default function Inventory() {
  const [activeTab, setActiveTab] = useState<'items' | 'suppliers' | 'equipment'>('items');
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showNewItem, setShowNewItem] = useState(false);
  const [form, setForm] = useState({ name: '', category: 'consumable', unit: 'units', quantity_in_stock: '', minimum_stock_level: '', unit_price: '', location: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [itemRes, supRes, eqRes] = await Promise.all([
          api.get('/inventory/items'),
          api.get('/inventory/suppliers'),
          api.get('/inventory/equipment'),
        ]);
        setItems(Array.isArray(itemRes.data) ? itemRes.data : itemRes.data.items || []);
        setSuppliers(Array.isArray(supRes.data) ? supRes.data : supRes.data.items || []);
        setEquipment(Array.isArray(eqRes.data) ? eqRes.data : eqRes.data.items || []);
      } catch { }
      setLoading(false);
    };
    load();
  }, []);

  const lowStock = items.filter(i => i.quantity_in_stock <= i.minimum_stock_level);

  const categories = [...new Set(items.map(i => i.category))].filter(Boolean);

  const filteredItems = items.filter(i => {
    const q = search.toLowerCase();
    const matchSearch = !q || i.name.toLowerCase().includes(q) || i.category.toLowerCase().includes(q);
    const matchCat = !categoryFilter || i.category === categoryFilter;
    return matchSearch && matchCat;
  });

  const filteredSuppliers = suppliers.filter(s => {
    const q = search.toLowerCase();
    return !q || s.name.toLowerCase().includes(q) || (s.contact_person || '').toLowerCase().includes(q);
  });

  const filteredEquipment = equipment.filter(eq => {
    const q = search.toLowerCase();
    return !q || eq.name.toLowerCase().includes(q) || (eq.department || '').toLowerCase().includes(q);
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/inventory/items', {
        name: form.name,
        category: form.category,
        unit: form.unit,
        quantity_in_stock: parseInt(form.quantity_in_stock) || 0,
        minimum_stock_level: parseInt(form.minimum_stock_level) || 10,
        unit_price: form.unit_price ? parseFloat(form.unit_price) : undefined,
        location: form.location || undefined,
      });
      setShowNewItem(false);
      setForm({ name: '', category: 'consumable', unit: 'units', quantity_in_stock: '', minimum_stock_level: '', unit_price: '', location: '' });
      const res = await api.get('/inventory/items');
      setItems(Array.isArray(res.data) ? res.data : res.data.items || []);
    } catch { }
    setSubmitting(false);
  };

  const categoryColors: Record<string, string> = {
    consumable: 'bg-blue-100 text-blue-700',
    medication: 'bg-green-100 text-green-700',
    ppe: 'bg-yellow-100 text-yellow-700',
    surgical: 'bg-red-100 text-red-700',
    diagnostic: 'bg-purple-100 text-purple-700',
    equipment: 'bg-orange-100 text-orange-700',
    linen: 'bg-pink-100 text-pink-700',
  };

  const equipmentStatusColors: Record<string, string> = {
    operational: 'bg-green-100 text-green-700',
    maintenance: 'bg-yellow-100 text-yellow-700',
    repair: 'bg-orange-100 text-orange-700',
    decommissioned: 'bg-red-100 text-red-700',
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Inventory & Procurement</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Medical supplies, equipment, and supplier management</p>
        </div>
        {activeTab === 'items' && (
          <button onClick={() => setShowNewItem(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-white text-sm font-medium"
            style={{ background: 'linear-gradient(135deg, #0EA5E9, #14B8A6)' }}>
            <Plus className="w-4 h-4" /> Add Item
          </button>
        )}
      </div>

      {/* Low Stock Alerts */}
      {lowStock.length > 0 && (
        <div className="flex items-start gap-3 p-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-2xl">
          <AlertTriangle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-orange-800 dark:text-orange-300 text-sm">{lowStock.length} item{lowStock.length > 1 ? 's' : ''} below minimum stock level</p>
            <p className="text-orange-700 dark:text-orange-400 text-xs mt-0.5">{lowStock.map(i => i.name).slice(0, 5).join(', ')}{lowStock.length > 5 ? ` +${lowStock.length - 5} more` : ''}</p>
          </div>
        </div>
      )}

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Items', value: items.length, icon: Package, color: 'text-blue-600' },
          { label: 'Low Stock', value: lowStock.length, icon: TrendingDown, color: 'text-orange-600' },
          { label: 'Suppliers', value: suppliers.length, icon: Truck, color: 'text-teal-600' },
          { label: 'Equipment', value: equipment.length, icon: Wrench, color: 'text-purple-600' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
            <div className="flex items-center gap-2 mb-2">
              <Icon className={`w-5 h-5 ${color}`} />
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{label}</span>
            </div>
            <div className={`text-3xl font-bold ${color}`}>{value}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl w-fit">
        {(['items', 'suppliers', 'equipment'] as const).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-all capitalize ${activeTab === tab ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'}`}>
            {tab}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder={`Search ${activeTab}...`} value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-500" />
        </div>
        {activeTab === 'items' && (
          <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-teal-500">
            <option value="">All Categories</option>
            {categories.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
          </select>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <>
          {activeTab === 'items' && (
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-100 dark:border-gray-800">
                      {['Item', 'Category', 'In Stock', 'Min Level', 'Unit Price', 'Location', 'Status'].map(h => (
                        <th key={h} className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-4">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                    {filteredItems.map(item => {
                      const isLow = item.quantity_in_stock <= item.minimum_stock_level;
                      return (
                        <tr key={item.id} className={`hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors ${isLow ? 'bg-orange-50/30 dark:bg-orange-900/10' : ''}`}>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2">
                              {isLow && <AlertTriangle className="w-3.5 h-3.5 text-orange-500 flex-shrink-0" />}
                              <div className="font-medium text-gray-900 dark:text-white text-sm">{item.name}</div>
                            </div>
                            <div className="text-xs text-gray-400 mt-0.5">{item.unit}</div>
                          </td>
                          <td className="px-5 py-4">
                            <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${categoryColors[item.category] || 'bg-gray-100 text-gray-700'}`}>
                              {item.category}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <span className={`text-sm font-semibold ${isLow ? 'text-orange-600' : 'text-gray-900 dark:text-white'}`}>
                              {item.quantity_in_stock}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{item.minimum_stock_level}</td>
                          <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">{item.unit_price ? formatLKR(item.unit_price) : '—'}</td>
                          <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">{item.location || '—'}</td>
                          <td className="px-5 py-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${isLow ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700'}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${isLow ? 'bg-orange-500' : 'bg-green-500'}`} />
                              {isLow ? 'Low Stock' : 'In Stock'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredItems.length === 0 && (
                      <tr><td colSpan={7} className="px-5 py-12 text-center text-gray-500 dark:text-gray-400">No inventory items found</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'suppliers' && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredSuppliers.map(supplier => (
                <div key={supplier.id} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-5">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-900/30 flex items-center justify-center flex-shrink-0">
                      <Truck className="w-5 h-5 text-teal-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white text-sm">{supplier.name}</h3>
                      {supplier.contact_person && <p className="text-xs text-gray-400">{supplier.contact_person}</p>}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    {supplier.phone && <div className="text-xs text-gray-500 dark:text-gray-400">📞 {supplier.phone}</div>}
                    {supplier.email && <div className="text-xs text-gray-500 dark:text-gray-400">✉️ {supplier.email}</div>}
                    {supplier.address && <div className="text-xs text-gray-500 dark:text-gray-400">📍 {supplier.address}</div>}
                  </div>
                </div>
              ))}
              {filteredSuppliers.length === 0 && (
                <div className="col-span-3 text-center py-16 text-gray-500">No suppliers found</div>
              )}
            </div>
          )}

          {activeTab === 'equipment' && (
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-100 dark:border-gray-800">
                      {['Equipment', 'Model / Serial', 'Department', 'Status', 'Last Maintenance', 'Next Due'].map(h => (
                        <th key={h} className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-4">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                    {filteredEquipment.map(eq => (
                      <tr key={eq.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                        <td className="px-5 py-4">
                          <div className="font-medium text-gray-900 dark:text-white text-sm">{eq.name}</div>
                        </td>
                        <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">
                          {eq.model && <div>{eq.model}</div>}
                          {eq.serial_number && <div className="text-xs text-gray-400 font-mono">{eq.serial_number}</div>}
                        </td>
                        <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">{eq.department || '—'}</td>
                        <td className="px-5 py-4">
                          <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${equipmentStatusColors[eq.status] || 'bg-gray-100 text-gray-700'}`}>
                            {eq.status.charAt(0).toUpperCase() + eq.status.slice(1)}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">
                          {eq.last_maintenance_date ? new Date(eq.last_maintenance_date).toLocaleDateString() : '—'}
                        </td>
                        <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">
                          {eq.next_maintenance_date ? (
                            <span className={new Date(eq.next_maintenance_date) < new Date() ? 'text-red-600 font-medium' : ''}>
                              {new Date(eq.next_maintenance_date).toLocaleDateString()}
                            </span>
                          ) : '—'}
                        </td>
                      </tr>
                    ))}
                    {filteredEquipment.length === 0 && (
                      <tr><td colSpan={6} className="px-5 py-12 text-center text-gray-500 dark:text-gray-400">No equipment found</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Add Item Modal */}
      {showNewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md">
            <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Add Inventory Item</h2>
              <button onClick={() => setShowNewItem(false)} className="text-gray-400 hover:text-gray-600 text-xl">×</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Item Name *</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Item name" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
                  <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500">
                    {['consumable', 'medication', 'ppe', 'surgical', 'diagnostic', 'equipment', 'linen'].map(c => (
                      <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Unit</label>
                  <select value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500">
                    {['units', 'boxes', 'kg', 'liters', 'packs', 'pairs', 'rolls', 'pieces'].map(u => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Quantity in Stock</label>
                  <input type="number" value={form.quantity_in_stock} onChange={e => setForm(f => ({ ...f, quantity_in_stock: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="0" min="0" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Minimum Level</label>
                  <input type="number" value={form.minimum_stock_level} onChange={e => setForm(f => ({ ...f, minimum_stock_level: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="10" min="0" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Unit Price (LKR)</label>
                  <input type="number" step="0.01" value={form.unit_price} onChange={e => setForm(f => ({ ...f, unit_price: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="0.00" min="0" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Storage Location</label>
                  <input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="e.g. Ward A, Shelf 3" />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowNewItem(false)} className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
                <button type="submit" disabled={submitting} className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-60" style={{ background: 'linear-gradient(135deg, #0EA5E9, #14B8A6)' }}>
                  {submitting ? 'Adding...' : 'Add Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
