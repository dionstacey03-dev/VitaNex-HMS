const API_BASE = `${(import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')}/api/v1`;

function handleUnauthorized() {
  localStorage.removeItem('vitanex_token');
  window.dispatchEvent(new CustomEvent('vitanex:unauthorized'));
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('vitanex_token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401) handleUnauthorized();

  if (!response.ok) {
    let errorMessage = `Error ${response.status}: ${response.statusText}`;
    try {
      const errorJson = await response.json();
      errorMessage = errorJson.detail || errorMessage;
    } catch {
      // ignore
    }
    throw new Error(errorMessage);
  }

  // Check if response is empty or json
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return response.json();
  }
  return response.text() as unknown as T;
}

export const api = {
  // Compatibility helpers for pages that use an Axios-style API.
  // They still use the shared fetch client so auth/error handling stays consistent.
  get: async (endpoint: string, config: { params?: Record<string, string | number | boolean | undefined>; responseType?: string } = {}) => {
    const aliases: Record<string, string> = {
      '/staff': '/staff/all',
      '/reports/metrics': '/reports/analytics',
      '/settings/system/health': '/settings/system-status',
      '/opd/checkin': '/opd/check-in',
    };
    let path = aliases[endpoint] || endpoint;
    const params = new URLSearchParams();
    Object.entries(config.params || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') params.append(key, String(value));
    });
    if (params.size) path += `${path.includes('?') ? '&' : '?'}${params.toString()}`;
    if (config.responseType === 'blob') {
      const token = localStorage.getItem('vitanex_token');
      const response = await fetch(`${API_BASE}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (response.status === 401) handleUnauthorized();
      if (!response.ok) throw new Error(`Error ${response.status}: ${response.statusText}`);
      return { data: await response.blob() };
    }
    let data: any = await request<any>(path);
    const basePath = endpoint.split('?')[0];
    const rows = Array.isArray(data) ? data : null;
    if (rows && basePath === '/patients') {
      data = rows.map((item: any) => ({ ...item, full_name: item.full_name || `${item.first_name || ''} ${item.last_name || ''}`.trim() }));
    } else if (rows && basePath === '/departments') {
      data = rows.map((item: any) => ({ ...item, department_type: item.department_type || 'clinical', location: item.location || item.location_floor, head_doctor_name: item.head_doctor_name || item.head_of_dept }));
    } else if (rows && basePath === '/staff/doctors') {
      data = rows.map((item: any) => ({ ...item, full_name: item.user?.full_name || 'Doctor', email: item.user?.email || '', phone: item.user?.phone, department: item.department?.name || '', is_available: item.is_available_today, id: item.id, user_id: item.user_id }));
    } else if (rows && (basePath === '/staff' || basePath === '/staff/all')) {
      data = rows.map((item: any) => ({ ...item, full_name: item.user?.full_name || item.job_title, email: item.user?.email || '', phone: item.user?.phone, role: item.job_title, department: item.user?.department?.name || '', is_active: item.user?.is_active ?? item.status === 'Active' }));
    } else if (rows && basePath === '/inventory/items') {
      data = rows.map((item: any) => ({ ...item, quantity_in_stock: item.current_stock, minimum_stock_level: item.minimum_stock, unit_price: item.unit_cost, location: item.location_rack, supplier_name: item.supplier?.name, unit: item.unit_of_measure }));
    } else if (rows && basePath === '/inventory/equipment') {
      data = rows.map((item: any) => ({ ...item, department: item.department?.name || String(item.department_id ?? ''), status: item.status || item.condition || 'operational' }));
    } else if (rows && basePath === '/settings') {
      data = rows.map((item: any) => ({ ...item, key: item.setting_key, value: item.setting_value }));
    } else if (rows && basePath === '/audit-logs') {
      data = rows.map((item: any) => ({ ...item, user_name: item.user_email, timestamp: item.created_at, severity: /DELETE|FAIL|DENIED/i.test(item.action) ? 'warning' : 'info', resource_type: item.module, resource_id: item.record_id }));
    } else if (rows && basePath === '/emr') {
      data = rows.map((item: any) => ({ ...item, patient_name: item.patient?.first_name ? `${item.patient.first_name} ${item.patient.last_name}` : '', doctor_name: item.doctor?.full_name || '', assessment: item.diagnosis_description, plan: item.treatment_plan, subjective: item.symptoms, objective: item.clinical_notes, vital_signs: { bp: item.vital_bp, heart_rate: item.vital_hr, temperature: item.vital_temp, oxygen_saturation: item.vital_spo2, respiratory_rate: item.vital_respiratory, weight: item.vital_weight, height: item.vital_height } }));
    } else if (rows && basePath === '/radiology/requests') {
      data = rows.map((item: any) => ({ ...item, patient_name: item.patient ? `${item.patient.first_name} ${item.patient.last_name}` : '', study_type: item.test?.name || item.clinical_indication || 'Imaging study' }));
    }
    return { data };
  },
  post: async (endpoint: string, data?: any) => {
    const aliases: Record<string, string> = { '/opd/checkin': '/opd/check-in' };
    const path = aliases[endpoint] || endpoint;
    let payload = data ?? {};
    if (endpoint === '/emr') {
      const vitals = payload.vital_signs || {};
      payload = {
        patient_id: payload.patient_id,
        chief_complaint: payload.chief_complaint || payload.assessment || 'Clinical consultation',
        symptoms: payload.subjective || undefined,
        clinical_notes: payload.objective || undefined,
        diagnosis_description: payload.assessment || 'Assessment pending',
        treatment_plan: payload.plan || undefined,
        follow_up_date: payload.follow_up_date || undefined,
        vital_bp: vitals.bp_systolic && vitals.bp_diastolic ? `${vitals.bp_systolic}/${vitals.bp_diastolic}` : undefined,
        vital_hr: vitals.heart_rate,
        vital_temp: vitals.temperature,
        vital_spo2: vitals.oxygen_saturation,
        vital_respiratory: vitals.respiratory_rate,
        vital_weight: vitals.weight,
        vital_height: vitals.height,
      };
    }
    const result = await request<any>(path, { method: 'POST', body: JSON.stringify(payload) });
    return { data: result };
  },
  put: async (endpoint: string, data?: any) => {
    if (endpoint === '/settings/bulk') {
      const settings = Array.isArray(data?.settings) ? data.settings : [];
      const results = await Promise.all(settings.map((item: any) => request<any>(`/settings/${encodeURIComponent(item.key)}`, {
        method: 'PUT', body: JSON.stringify({ setting_value: String(item.value ?? '') }),
      })));
      return { data: results };
    }
    const opdStatus = endpoint.match(/^\/opd\/queue\/(\d+)\/status$/);
    if (opdStatus) {
      const result = await request<any>(`/opd/${opdStatus[1]}/status`, { method: 'PATCH', body: JSON.stringify(data ?? {}) });
      return { data: result };
    }
    const radReport = endpoint.match(/^\/radiology\/requests\/(\d+)\/report$/);
    if (radReport) {
      const result = await request<any>(`/radiology/requests/${radReport[1]}`, { method: 'PATCH', body: JSON.stringify(data ?? {}) });
      return { data: result };
    }
    const result = await request<any>(endpoint, { method: 'PUT', body: JSON.stringify(data ?? {}) });
    return { data: result };
  },
  // Auth
  login: (data: { username_or_email: string; password: string }) =>
    request<{ access_token: string; token_type: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getMe: () => request<any>('/auth/me'),
  switchRole: (target_role: string) =>
    request<{ access_token: string; token_type: string; user: any }>('/auth/switch-role', {
      method: 'POST',
      body: JSON.stringify({ target_role }),
    }),
  getRoles: () => request<any[]>('/auth/roles'),

  // Dashboard
  getDashboardStats: () => request<any>('/dashboard/stats'),

  // Patients
  getPatients: (params?: { search?: string; status?: string; gender?: string; skip?: number; limit?: number }) => {
    const q = new URLSearchParams();
    if (params?.search) q.append('search', params.search);
    if (params?.status) q.append('status', params.status);
    if (params?.gender) q.append('gender', params.gender);
    if (params?.skip !== undefined) q.append('skip', String(params.skip));
    if (params?.limit !== undefined) q.append('limit', String(params.limit));
    return request<any[]>(`/patients?${q.toString()}`);
  },
  createPatient: (data: any) =>
    request<any>('/patients', { method: 'POST', body: JSON.stringify(data) }),
  getPatient: (id: number) => request<any>(`/patients/${id}`),
  updatePatient: (id: number, data: any) =>
    request<any>(`/patients/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deletePatient: (id: number) => request<any>(`/patients/${id}`, { method: 'DELETE' }),
  getPatient360: (id: number) => request<any>(`/patients/${id}/360`),
  uploadPatientDocument: (id: number, data: any) =>
    request<any>(`/patients/${id}/documents`, { method: 'POST', body: JSON.stringify(data) }),

  // Appointments
  getAppointments: (params?: { start_date?: string; end_date?: string; doctor_id?: number; department_id?: number; patient_id?: number; status?: string }) => {
    const q = new URLSearchParams();
    if (params?.start_date) q.append('start_date', params.start_date);
    if (params?.end_date) q.append('end_date', params.end_date);
    if (params?.doctor_id) q.append('doctor_id', String(params.doctor_id));
    if (params?.department_id) q.append('department_id', String(params.department_id));
    if (params?.patient_id) q.append('patient_id', String(params.patient_id));
    if (params?.status) q.append('status', params.status);
    return request<any[]>(`/appointments?${q.toString()}`);
  },
  createAppointment: (data: any) =>
    request<any>('/appointments', { method: 'POST', body: JSON.stringify(data) }),
  getAppointment: (id: number) => request<any>(`/appointments/${id}`),
  updateAppointment: (id: number, data: any) =>
    request<any>(`/appointments/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  updateAppointmentStatus: (id: number, statusVal: string) =>
    request<any>(`/appointments/${id}/status?status_val=${encodeURIComponent(statusVal)}`, { method: 'PATCH' }),

  // Doctors & Staff
  getDoctors: (params?: { department_id?: number; available_only?: boolean }) => {
    const q = new URLSearchParams();
    if (params?.department_id) q.append('department_id', String(params.department_id));
    if (params?.available_only) q.append('available_only', 'true');
    return request<any[]>(`/staff/doctors?${q.toString()}`);
  },
  getDoctor: (id: number) => request<any>(`/staff/doctors/${id}`),
  updateDoctor: (id: number, data: any) =>
    request<any>(`/staff/doctors/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  getAllStaff: (params?: { shift?: string; status?: string }) => {
    const q = new URLSearchParams();
    if (params?.shift) q.append('shift', params.shift);
    if (params?.status) q.append('status', params.status);
    return request<any[]>(`/staff/all?${q.toString()}`);
  },
  updateStaff: (id: number, data: any) =>
    request<any>(`/staff/all/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // EMR
  getPatientEMR: (patientId: number) => request<any[]>(`/emr/patient/${patientId}`),
  createEMR: (data: any) => request<any>('/emr', { method: 'POST', body: JSON.stringify(data) }),
  getEMR: (id: number) => request<any>(`/emr/${id}`),

  // OPD
  getOPDQueue: (params?: { department_id?: number; status?: string }) => {
    const q = new URLSearchParams();
    if (params?.department_id) q.append('department_id', String(params.department_id));
    if (params?.status) q.append('status', params.status);
    return request<any[]>(`/opd/queue?${q.toString()}`);
  },
  opdCheckIn: (data: any) =>
    request<any>('/opd/check-in', { method: 'POST', body: JSON.stringify(data) }),
  updateOPDStatus: (id: number, data: any) =>
    request<any>(`/opd/${id}/status`, { method: 'PATCH', body: JSON.stringify(data) }),

  // Inpatient & Beds
  getWards: () => request<any[]>('/inpatient/wards'),
  getBeds: (params?: { ward_id?: number; status?: string }) => {
    const q = new URLSearchParams();
    if (params?.ward_id) q.append('ward_id', String(params.ward_id));
    if (params?.status) q.append('status', params.status);
    return request<any[]>(`/inpatient/beds?${q.toString()}`);
  },
  getAdmissions: (params?: { status?: string; patient_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.status) q.append('status', params.status);
    if (params?.patient_id) q.append('patient_id', String(params.patient_id));
    return request<any[]>(`/inpatient/admissions?${q.toString()}`);
  },
  admitPatient: (data: any) =>
    request<any>('/inpatient/admissions', { method: 'POST', body: JSON.stringify(data) }),
  dischargePatient: (id: number, summary?: string) =>
    request<any>(`/inpatient/admissions/${id}/discharge?discharge_summary=${encodeURIComponent(summary || 'Patient clinically stable and discharged.')}`, { method: 'POST' }),
  transferPatient: (id: number, new_ward_id: number, new_room_id: number, new_bed_id: number) =>
    request<any>(`/inpatient/admissions/${id}/transfer?new_ward_id=${new_ward_id}&new_room_id=${new_room_id}&new_bed_id=${new_bed_id}`, { method: 'POST' }),

  // Emergency
  getEmergencyCases: (params?: { status?: string; triage_level?: string }) => {
    const q = new URLSearchParams();
    if (params?.status) q.append('status', params.status);
    if (params?.triage_level) q.append('triage_level', params.triage_level);
    return request<any[]>(`/emergency?${q.toString()}`);
  },
  createEmergencyCase: (data: any) =>
    request<any>('/emergency', { method: 'POST', body: JSON.stringify(data) }),
  updateEmergencyStatus: (id: number, data: any) =>
    request<any>(`/emergency/${id}/status`, { method: 'PATCH', body: JSON.stringify(data) }),

  // Laboratory
  getLabCatalog: () => request<any[]>('/laboratory/catalog'),
  getLabOrders: (params?: { status?: string; priority?: string; patient_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.status) q.append('status', params.status);
    if (params?.priority) q.append('priority', params.priority);
    if (params?.patient_id) q.append('patient_id', String(params.patient_id));
    return request<any[]>(`/laboratory/orders?${q.toString()}`);
  },
  createLabOrder: (data: any) =>
    request<any>('/laboratory/orders', { method: 'POST', body: JSON.stringify(data) }),
  updateLabOrderStatus: (id: number, statusVal: string) =>
    request<any>(`/laboratory/orders/${id}/status?status_val=${encodeURIComponent(statusVal)}`, { method: 'PATCH' }),
  enterLabResults: (entries: any[]) =>
    request<any>('/laboratory/results/enter', { method: 'POST', body: JSON.stringify(entries) }),

  // Pharmacy
  getMedicines: (params?: { category?: string; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.category) q.append('category', params.category);
    if (params?.search) q.append('search', params.search);
    return request<any[]>(`/pharmacy/medicines?${q.toString()}`);
  },
  createMedicine: (data: any) =>
    request<any>('/pharmacy/medicines', { method: 'POST', body: JSON.stringify(data) }),
  addMedicineBatch: (data: any) =>
    request<any>('/pharmacy/batches', { method: 'POST', body: JSON.stringify(data) }),
  getPrescriptions: (params?: { patient_id?: number; status?: string }) => {
    const q = new URLSearchParams();
    if (params?.patient_id) q.append('patient_id', String(params.patient_id));
    if (params?.status) q.append('status', params.status);
    return request<any[]>(`/pharmacy/prescriptions?${q.toString()}`);
  },
  createPrescription: (data: any) =>
    request<any>('/pharmacy/prescriptions', { method: 'POST', body: JSON.stringify(data) }),
  dispenseMedicine: (data: any) =>
    request<any>('/pharmacy/dispense', { method: 'POST', body: JSON.stringify(data) }),
  getPharmacyAlerts: () => request<any>('/pharmacy/alerts'),

  // Billing
  getInvoices: (params?: { patient_id?: number; status?: string; skip?: number; limit?: number }) => {
    const q = new URLSearchParams();
    if (params?.patient_id) q.append('patient_id', String(params.patient_id));
    if (params?.status) q.append('status', params.status);
    if (params?.skip !== undefined) q.append('skip', String(params.skip));
    if (params?.limit !== undefined) q.append('limit', String(params.limit));
    return request<any[]>(`/billing/invoices?${q.toString()}`);
  },
  createInvoice: (data: any) =>
    request<any>('/billing/invoices', { method: 'POST', body: JSON.stringify(data) }),
  getInvoice: (id: number) => request<any>(`/billing/invoices/${id}`),
  recordPayment: (data: any) =>
    request<any>('/billing/payments', { method: 'POST', body: JSON.stringify(data) }),
  getReceipt: (paymentId: number) => request<any>(`/billing/receipt/${paymentId}`),

  // Radiology
  getRadiologyCatalog: () => request<any[]>('/radiology/catalog'),
  getRadiologyRequests: (params?: { status?: string; patient_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.status) q.append('status', params.status);
    if (params?.patient_id) q.append('patient_id', String(params.patient_id));
    return request<any[]>(`/radiology/requests?${q.toString()}`);
  },
  createRadiologyRequest: (data: any) =>
    request<any>('/radiology/requests', { method: 'POST', body: JSON.stringify(data) }),
  updateRadiologyRequest: (id: number, data: any) =>
    request<any>(`/radiology/requests/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),

  // Inventory
  getInventoryItems: (params?: { category?: string; low_stock_only?: boolean }) => {
    const q = new URLSearchParams();
    if (params?.category) q.append('category', params.category);
    if (params?.low_stock_only) q.append('low_stock_only', 'true');
    return request<any[]>(`/inventory/items?${q.toString()}`);
  },
  getSuppliers: () => request<any[]>('/inventory/suppliers'),
  getEquipment: (params?: { department_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.department_id) q.append('department_id', String(params.department_id));
    return request<any[]>(`/inventory/equipment?${q.toString()}`);
  },
  getPurchaseOrders: () => request<any[]>('/inventory/purchase-orders'),

  // Departments
  getDepartments: () => request<any[]>('/departments'),
  createDepartment: (data: any) =>
    request<any>('/departments', { method: 'POST', body: JSON.stringify(data) }),
  updateDepartment: (id: number, data: any) =>
    request<any>(`/departments/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Reports
  getAnalytics: () => request<any>('/reports/analytics'),
  getExportUrl: (reportType: string) => `${API_BASE}/reports/export/${reportType}`,

  // Notifications
  getNotifications: () => request<any[]>('/notifications'),
  getUnreadNotificationsCount: () => request<{ unread_count: number }>('/notifications/unread-count'),
  markNotificationRead: (id: number) =>
    request<any>(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () =>
    request<any>('/notifications/mark-all-read', { method: 'POST' }),

  // Settings & System
  getSettings: () => request<any[]>('/settings'),
  updateSetting: (key: string, setting_value: string) =>
    request<any>(`/settings/${key}`, { method: 'PUT', body: JSON.stringify({ setting_value }) }),
  getSystemStatus: () => request<any>('/settings/system-status'),

  // Audit Logs
  getAuditLogs: (params?: { module?: string; role?: string; action?: string; skip?: number; limit?: number }) => {
    const q = new URLSearchParams();
    if (params?.module) q.append('module', params.module);
    if (params?.role) q.append('role', params.role);
    if (params?.action) q.append('action', params.action);
    if (params?.skip !== undefined) q.append('skip', String(params.skip));
    if (params?.limit !== undefined) q.append('limit', String(params.limit));
    return request<any[]>(`/audit-logs?${q.toString()}`);
  },
};
