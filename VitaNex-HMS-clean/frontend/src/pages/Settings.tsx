import React, { useState, useEffect } from 'react';
import { Settings2, Building2, Clock, Globe, Save, Shield, Database, Bell, CheckCircle, AlertCircle } from 'lucide-react';
import { api } from '../services/api';

interface HospitalSetting {
  setting_key: string;
  setting_value: string;
  description?: string;
}

const settingGroups = [
  {
    id: 'hospital',
    label: 'Hospital Profile',
    icon: Building2,
    keys: ['hospital_name', 'hospital_address', 'hospital_phone', 'hospital_email', 'hospital_website', 'hospital_tagline', 'hospital_registration_number'],
  },
  {
    id: 'operations',
    label: 'Operational Settings',
    icon: Clock,
    keys: ['working_hours_start', 'working_hours_end', 'appointment_duration_minutes', 'max_appointments_per_doctor', 'emergency_contact', 'bed_occupancy_alert_threshold'],
  },
  {
    id: 'localization',
    label: 'Localization',
    icon: Globe,
    keys: ['country', 'currency', 'currency_symbol', 'timezone', 'date_format', 'language'],
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: Bell,
    keys: ['email_notifications_enabled', 'sms_notifications_enabled', 'appointment_reminder_hours', 'low_stock_alert_threshold', 'near_expiry_alert_days'],
  },
];

const settingDescriptions: Record<string, string> = {
  hospital_name: 'Full legal name of the hospital',
  hospital_address: 'Full postal address',
  hospital_phone: 'Main contact telephone number',
  hospital_email: 'Main contact email address',
  hospital_website: 'Hospital website URL',
  hospital_tagline: 'Hospital motto or tagline',
  hospital_registration_number: 'Official health authority registration number',
  working_hours_start: 'Opening time (HH:MM format)',
  working_hours_end: 'Closing time (HH:MM format)',
  appointment_duration_minutes: 'Default consultation slot duration in minutes',
  max_appointments_per_doctor: 'Maximum appointments per doctor per day',
  emergency_contact: 'Sri Lanka national ambulance hotline reference or your hospital emergency contact',
  bed_occupancy_alert_threshold: 'Alert when occupancy exceeds this percentage',
  country: 'Country where the hospital operates (e.g., Sri Lanka)',
  currency: 'ISO 4217 currency code (LKR for Sri Lanka)',
  currency_symbol: 'Currency display label (Rs. or LKR for Sri Lanka)',
  timezone: 'IANA timezone identifier (Asia/Colombo for Sri Lanka)',
  date_format: 'Date display format (DD/MM/YYYY for Sri Lanka)',
  language: 'System display language code (en, si, or ta)',
  email_notifications_enabled: 'Enable email notification sending (true/false)',
  sms_notifications_enabled: 'Enable SMS notification sending (true/false)',
  appointment_reminder_hours: 'Hours before appointment to send reminder',
  low_stock_alert_threshold: 'Minimum stock level to trigger alert',
  near_expiry_alert_days: 'Days before expiry to trigger alert',
};

export default function Settings() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [activeGroup, setActiveGroup] = useState('hospital');
  const [systemHealth, setSystemHealth] = useState<any>(null);
  const [editValues, setEditValues] = useState<Record<string, string>>({});

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [settRes, healthRes] = await Promise.all([
          api.get('/settings'),
          api.get('/settings/system-status'),
        ]);
        const settData: Record<string, string> = {};
        const rawData = Array.isArray(settRes.data) ? settRes.data : (settRes.data.settings || []);
        rawData.forEach((s: HospitalSetting) => { settData[s.setting_key] = s.setting_value; });
        setSettings(settData);
        setEditValues({ ...settData });
        setSystemHealth(healthRes.data);
      } catch { }
      setLoading(false);
    };
    load();
  }, []);

  const handleSave = async (groupKeys: string[]) => {
    setSaving(activeGroup);
    try {
      await Promise.all(groupKeys.map(key => api.put(`/settings/${key}`, { setting_value: editValues[key] || '' })));
      setSettings(prev => {
        const next = { ...prev };
        groupKeys.forEach(k => { next[k] = editValues[k] || ''; });
        return next;
      });
      setSaved(activeGroup);
      setTimeout(() => setSaved(null), 2000);
    } catch { }
    setSaving(null);
  };

  const currentGroup = settingGroups.find(g => g.id === activeGroup);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Administration & Settings</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Configure hospital profile, operations, and system preferences</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar Nav */}
        <div className="lg:w-56 flex-shrink-0">
          <nav className="space-y-1">
            {settingGroups.map(group => {
              const Icon = group.icon;
              return (
                <button key={group.id} onClick={() => setActiveGroup(group.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all text-left ${activeGroup === group.id ? 'bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'}`}>
                  <Icon className={`w-4 h-4 ${activeGroup === group.id ? 'text-teal-600' : 'text-gray-400'}`} />
                  {group.label}
                </button>
              );
            })}
            <button onClick={() => setActiveGroup('system')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all text-left ${activeGroup === 'system' ? 'bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'}`}>
              <Database className={`w-4 h-4 ${activeGroup === 'system' ? 'text-teal-600' : 'text-gray-400'}`} />
              System Health
            </button>
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1">
          {loading ? (
            <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" /></div>
          ) : activeGroup === 'system' ? (
            <div className="space-y-5">
              <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                  <Database className="w-5 h-5 text-teal-600" /> System Health
                </h2>
                {systemHealth ? (
                  <div className="space-y-3">
                    {Object.entries(systemHealth).map(([key, value]: [string, any]) => (
                      <div key={key} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                        <span className="text-sm text-gray-600 dark:text-gray-300 capitalize">{key.replace(/_/g, ' ')}</span>
                        <span className={`flex items-center gap-1.5 text-sm font-medium ${String(value) === 'healthy' || value === true || value === 'ok' ? 'text-green-600' : 'text-gray-700 dark:text-gray-300'}`}>
                          {(String(value) === 'healthy' || value === true || value === 'ok') && <CheckCircle className="w-4 h-4" />}
                          {String(value)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-400 text-sm">System health data unavailable</p>
                )}
              </div>

              <div className="bg-amber-50 dark:bg-amber-900/20 rounded-2xl border border-amber-200 dark:border-amber-800 p-6">
                <h3 className="font-semibold text-amber-800 dark:text-amber-300 mb-3 flex items-center gap-2">
                  <Shield className="w-5 h-5" /> Database Backup Guidance
                </h3>
                <div className="text-sm text-amber-700 dark:text-amber-400 space-y-2">
                  <p>To back up the SQLite database, copy <code className="bg-amber-100 dark:bg-amber-900/40 px-1 py-0.5 rounded text-xs font-mono">backend/vitanex_hms.db</code> to a secure location.</p>
                  <p>For PostgreSQL, use: <code className="bg-amber-100 dark:bg-amber-900/40 px-1 py-0.5 rounded text-xs font-mono">pg_dump -U postgres vitanex_hms &gt; backup.sql</code></p>
                  <p>Schedule automated backups using cron or your cloud provider's backup service. Retain at least 30 days of backups.</p>
                </div>
              </div>
            </div>
          ) : currentGroup ? (
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <currentGroup.icon className="w-5 h-5 text-teal-600" />
                  {currentGroup.label}
                </h2>
                <button
                  onClick={() => handleSave(currentGroup.keys)}
                  disabled={saving === activeGroup}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-white text-sm font-medium disabled:opacity-60 transition-all"
                  style={{ background: saved === activeGroup ? '#10b981' : 'linear-gradient(135deg, #0EA5E9, #14B8A6)' }}
                >
                  {saved === activeGroup ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                  {saving === activeGroup ? 'Saving...' : saved === activeGroup ? 'Saved!' : 'Save Changes'}
                </button>
              </div>

              <div className="space-y-5">
                {currentGroup.keys.map(key => (
                  <div key={key}>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 capitalize">
                      {key.replace(/_/g, ' ')}
                    </label>
                    {settingDescriptions[key] && (
                      <p className="text-xs text-gray-400 mb-1.5">{settingDescriptions[key]}</p>
                    )}
                    <input
                      type="text"
                      value={editValues[key] || ''}
                      onChange={e => setEditValues(prev => ({ ...prev, [key]: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white dark:focus:bg-gray-900 transition-all text-sm"
                      placeholder={`Enter ${key.replace(/_/g, ' ').toLowerCase()}...`}
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
