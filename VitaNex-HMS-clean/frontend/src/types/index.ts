export interface Role {
  id: number;
  name: string;
  display_name: string;
  description?: string;
  is_active: boolean;
}

export interface Department {
  id: number;
  name: string;
  code: string;
  description?: string;
  head_of_dept?: string;
  phone?: string;
  location_floor?: string;
  is_active: boolean;
}

export interface User {
  id: number;
  username: string;
  email: string;
  full_name: string;
  phone?: string;
  role_id: number;
  department_id?: number;
  avatar_url?: string;
  is_active: boolean;
  role?: Role;
  department?: Department;
  created_at?: string;
}

export interface DoctorProfile {
  id: number;
  user_id: number;
  department_id: number;
  specialization: string;
  license_number: string;
  qualification: string;
  experience_years: number;
  consultation_fee: number;
  room_number: string;
  available_days: string;
  shift_timing: string;
  is_available_today: boolean;
  bio?: string;
  user?: User;
  department?: Department;
}

export interface StaffProfile {
  id: number;
  user_id: number;
  employee_id: string;
  job_title: string;
  shift: string;
  duty_roster: string;
  status: string;
  qualification?: string;
  user?: User;
}

export interface PatientDocument {
  id: number;
  patient_id: number;
  file_name: string;
  file_type: string;
  file_size: string;
  document_category: string;
  description?: string;
  upload_date?: string;
}

export interface Patient {
  id: number;
  patient_id: string;
  first_name: string;
  last_name: string;
  gender: string;
  date_of_birth: string;
  blood_group?: string;
  marital_status?: string;
  phone: string;
  email?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relation?: string;
  national_id?: string;
  insurance_provider?: string;
  insurance_policy_no?: string;
  allergies?: string;
  chronic_conditions?: string;
  medical_history_summary?: string;
  status?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Appointment {
  id: number;
  appointment_number: string;
  patient_id: number;
  doctor_id: number;
  department_id: number;
  appointment_date: string;
  appointment_time: string;
  appointment_type: string;
  status: string;
  symptoms?: string;
  consultation_notes?: string;
  fee: number;
  created_at?: string;
  patient?: Patient;
  doctor?: User;
  department?: Department;
}

export interface EMRRecord {
  id: number;
  patient_id: number;
  doctor_id: number;
  appointment_id?: number;
  visit_date?: string;
  chief_complaint: string;
  symptoms?: string;
  vital_bp?: string;
  vital_hr?: number;
  vital_temp?: number;
  vital_spo2?: number;
  vital_respiratory?: number;
  vital_weight?: number;
  vital_height?: number;
  vital_bmi?: number;
  diagnosis_icd?: string;
  diagnosis_description: string;
  clinical_notes?: string;
  treatment_plan?: string;
  follow_up_date?: string;
  created_at?: string;
  doctor?: User;
}

export interface OPDQueueItem {
  id: number;
  token_number: string;
  patient_id: number;
  department_id: number;
  doctor_id?: number;
  check_in_time: string;
  status: string;
  priority: string;
  vitals_checked: boolean;
  estimated_wait_minutes: number;
  patient?: Patient;
  department?: Department;
  doctor?: User;
}

export interface Ward {
  id: number;
  name: string;
  ward_type: string;
  department_id?: number;
  floor: string;
  total_beds: number;
  daily_rate: number;
  description?: string;
  is_active: boolean;
}

export interface Bed {
  id: number;
  ward_id: number;
  room_id: number;
  bed_number: string;
  bed_type: string;
  status: string; // Available, Occupied, Reserved, Maintenance
  current_admission_id?: number;
}

export interface Admission {
  id: number;
  admission_number: string;
  patient_id: number;
  doctor_id: number;
  ward_id: number;
  room_id: number;
  bed_id: number;
  admission_date: string;
  discharge_date?: string;
  admission_reason: string;
  diagnosis: string;
  condition_at_admission: string;
  status: string; // Admitted, Transferred, Discharged
  discharge_summary?: string;
  patient?: Patient;
  doctor?: User;
  ward?: Ward;
  bed?: Bed;
}

export interface EmergencyCase {
  id: number;
  emergency_number: string;
  patient_id?: number;
  patient_name: string;
  patient_age?: number;
  patient_gender: string;
  triage_level: string; // Level 1 - Resuscitation, Level 2 - Emergent, Level 3 - Urgent, Level 4 - Less Urgent, Level 5 - Non-Urgent
  arrival_mode: string;
  chief_complaint: string;
  assigned_doctor_id?: number;
  assigned_nurse_id?: number;
  bed_number: string;
  vitals_summary: string;
  status: string;
  arrival_time: string;
  discharge_time?: string;
  notes?: string;
  patient?: Patient;
  doctor?: User;
  nurse?: User;
}

export interface LabTestCatalog {
  id: number;
  test_code: string;
  test_name: string;
  category: string;
  price: number;
  normal_range: string;
  units: string;
  turnaround_hours: number;
  sample_type: string;
  description?: string;
  is_active: boolean;
}

export interface LabResult {
  id: number;
  order_id: number;
  test_id: number;
  patient_id: number;
  parameter_name: string;
  measured_value: string;
  unit: string;
  reference_range: string;
  is_abnormal: boolean;
  flag: string;
  sample_collected_at?: string;
  resulted_at?: string;
  status: string;
  remarks?: string;
  test?: LabTestCatalog;
}

export interface LabOrder {
  id: number;
  order_number: string;
  patient_id: number;
  doctor_id: number;
  order_date: string;
  priority: string;
  status: string;
  total_amount: number;
  notes?: string;
  patient?: Patient;
  doctor?: User;
  results: LabResult[];
}

export interface MedicineBatch {
  id: number;
  medicine_id: number;
  batch_number: string;
  expiry_date: string;
  quantity_in_stock: number;
  unit_cost: number;
  supplier_name: string;
  is_expired: boolean;
}

export interface MedicineCatalog {
  id: number;
  medicine_code: string;
  name: string;
  generic_name: string;
  brand: string;
  category: string;
  dosage_form: string;
  strength: string;
  unit_price: number;
  reorder_level: number;
  requires_prescription: boolean;
  description?: string;
  is_active: boolean;
  batches: MedicineBatch[];
}

export interface PrescriptionItem {
  id: number;
  prescription_id: number;
  medicine_id: number;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
  quantity_prescribed: number;
  quantity_dispensed: number;
  status: string;
  medicine?: MedicineCatalog;
}

export interface Prescription {
  id: number;
  prescription_number: string;
  patient_id: number;
  doctor_id: number;
  emr_id?: number;
  issue_date: string;
  status: string;
  notes?: string;
  patient?: Patient;
  doctor?: User;
  items: PrescriptionItem[];
}

export interface RadiologyCatalog {
  id: number;
  code: string;
  name: string;
  modality: string;
  price: number;
  body_part: string;
  preparation_instructions: string;
  turnaround_hours: number;
  is_active: boolean;
}

export interface RadiologyRequest {
  id: number;
  request_number: string;
  patient_id: number;
  doctor_id: number;
  test_id: number;
  request_date: string;
  scheduled_date?: string;
  priority: string;
  clinical_indication: string;
  status: string;
  radiologist_id?: number;
  findings?: string;
  impression?: string;
  image_url_mock?: string;
  reported_at?: string;
  patient?: Patient;
  doctor?: User;
  test?: RadiologyCatalog;
  radiologist?: User;
}

export interface InvoiceItem {
  id: number;
  invoice_id: number;
  item_type: string;
  description: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  reference_id?: string;
}

export interface Payment {
  id: number;
  payment_number: string;
  invoice_id: number;
  patient_id: number;
  amount_paid: number;
  payment_method: string;
  payment_date: string;
  transaction_reference?: string;
  receipt_number: string;
  notes?: string;
}

export interface Invoice {
  id: number;
  invoice_number: string;
  patient_id: number;
  admission_id?: number;
  subtotal: number;
  discount_amount: number;
  discount_percent: number;
  tax_amount: number;
  tax_percent: number;
  insurance_covered: number;
  grand_total: number;
  paid_amount: number;
  balance_amount: number;
  status: string;
  issue_date: string;
  due_date: string;
  notes?: string;
  created_at?: string;
  patient?: Patient;
  items: InvoiceItem[];
  payments: Payment[];
}

export interface Supplier {
  id: number;
  name: string;
  code: string;
  contact_person?: string;
  phone?: string;
  email?: string;
  address?: string;
  payment_terms: string;
  rating: number;
  is_active: boolean;
}

export interface InventoryItem {
  id: number;
  item_code: string;
  name: string;
  category: string;
  unit_of_measure: string;
  current_stock: number;
  minimum_stock: number;
  reorder_level: number;
  unit_cost: number;
  location_rack: string;
  supplier_id?: number;
  is_active: boolean;
  supplier?: Supplier;
}

export interface Equipment {
  id: number;
  asset_tag: string;
  name: string;
  model?: string;
  serial_number?: string;
  department_id: number;
  purchase_date?: string;
  warranty_expiry?: string;
  last_maintenance_date?: string;
  next_maintenance_date?: string;
  status: string;
  location_room: string;
  department?: Department;
}

export interface Notification {
  id: number;
  user_id?: number;
  title: string;
  message: string;
  notification_type: string;
  priority: string;
  is_read: boolean;
  link_url?: string;
  created_at: string;
}

export interface AuditLog {
  id: number;
  user_id?: number;
  user_email: string;
  role: string;
  action: string;
  module: string;
  record_id?: string;
  details?: string;
  ip_address: string;
  created_at: string;
}

export interface HospitalSetting {
  id: number;
  setting_key: string;
  setting_value: string;
  category: string;
  description?: string;
  updated_at?: string;
}

export interface DashboardStats {
  total_patients: number;
  active_inpatient_admissions: number;
  today_appointments: number;
  available_beds: number;
  occupied_beds: number;
  doctors_on_duty: number;
  total_staff: number;
  emergency_cases_count: number;
  pending_lab_tests: number;
  pharmacy_low_stock_count: number;
  pharmacy_near_expiry_count: number;
  today_revenue: number;
  total_revenue_month: number;
  total_outstanding: number;
  admission_trend: { date: string; admissions: number; discharges: number }[];
  revenue_trend: { month: string; revenue: number; expenses: number; net: number }[];
  bed_occupancy_by_ward: {
    ward_name: string;
    ward_type: string;
    total_beds: number;
    occupied_beds: number;
    available_beds: number;
    occupancy_rate: number;
  }[];
  department_performance: { department: string; code: string; patients: number; satisfaction: number }[];
  appointment_status_stats: Record<string, number>;
  recent_activities: { id: number; action: string; module: string; details: string; user: string; role: string; time: string }[];
  upcoming_appointments: Appointment[];
  urgent_emergency_cases: EmergencyCase[];
}
