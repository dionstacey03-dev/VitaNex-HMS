from datetime import datetime, date
from typing import List, Optional, Any, Dict
from pydantic import BaseModel, ConfigDict

# ----------------- Auth & User Schemas -----------------
class Token(BaseModel):
    access_token: str
    token_type: str
    user: "UserOut"

class TokenPayload(BaseModel):
    sub: Optional[str] = None
    role: Optional[str] = None
    exp: Optional[int] = None

class LoginRequest(BaseModel):
    username_or_email: str
    password: str

class SwitchRoleRequest(BaseModel):
    target_role: str # super_admin, hospital_admin, doctor, nurse, receptionist, pharmacist, lab_technician, radiology_technician, accountant

class RoleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    display_name: str
    description: Optional[str] = None
    is_active: bool

class UserBase(BaseModel):
    username: str
    email: str
    full_name: str
    phone: Optional[str] = None
    role_id: int
    department_id: Optional[int] = None
    avatar_url: Optional[str] = None
    is_active: bool = True

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    department_id: Optional[int] = None
    avatar_url: Optional[str] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None

class DepartmentSimple(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    code: str

class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    username: str
    email: str
    full_name: str
    phone: Optional[str] = None
    role_id: int
    department_id: Optional[int] = None
    avatar_url: Optional[str] = None
    is_active: bool
    role: Optional[RoleOut] = None
    department: Optional[DepartmentSimple] = None
    created_at: Optional[datetime] = None

# ----------------- Department Schemas -----------------
class DepartmentCreate(BaseModel):
    name: str
    code: str
    description: Optional[str] = None
    head_of_dept: Optional[str] = None
    phone: Optional[str] = None
    location_floor: Optional[str] = None
    is_active: bool = True

class DepartmentUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    head_of_dept: Optional[str] = None
    phone: Optional[str] = None
    location_floor: Optional[str] = None
    is_active: Optional[bool] = None

class DepartmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    code: str
    description: Optional[str] = None
    head_of_dept: Optional[str] = None
    phone: Optional[str] = None
    location_floor: Optional[str] = None
    is_active: bool
    created_at: Optional[datetime] = None

# ----------------- Doctor & Staff Schemas -----------------
class DoctorProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: int
    department_id: int
    specialization: str
    license_number: str
    qualification: str
    experience_years: int
    consultation_fee: float
    room_number: str
    available_days: str
    shift_timing: str
    is_available_today: bool
    bio: Optional[str] = None
    user: Optional[UserOut] = None
    department: Optional[DepartmentOut] = None

class DoctorProfileUpdate(BaseModel):
    specialization: Optional[str] = None
    qualification: Optional[str] = None
    consultation_fee: Optional[float] = None
    room_number: Optional[str] = None
    available_days: Optional[str] = None
    shift_timing: Optional[str] = None
    is_available_today: Optional[bool] = None
    bio: Optional[str] = None

class StaffProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: int
    employee_id: str
    job_title: str
    shift: str
    duty_roster: str
    status: str
    qualification: Optional[str] = None
    user: Optional[UserOut] = None

class StaffProfileUpdate(BaseModel):
    job_title: Optional[str] = None
    shift: Optional[str] = None
    duty_roster: Optional[str] = None
    status: Optional[str] = None

# ----------------- Patient Schemas -----------------
class PatientBase(BaseModel):
    first_name: str
    last_name: str
    gender: str
    date_of_birth: date
    blood_group: Optional[str] = None
    marital_status: Optional[str] = "Single"
    phone: str
    email: Optional[str] = None
    address: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    emergency_contact_relation: Optional[str] = None
    national_id: Optional[str] = None
    insurance_provider: Optional[str] = None
    insurance_policy_no: Optional[str] = None
    allergies: Optional[str] = None
    chronic_conditions: Optional[str] = None
    medical_history_summary: Optional[str] = None
    status: Optional[str] = "Active"

class PatientCreate(PatientBase):
    pass

class PatientUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    gender: Optional[str] = None
    date_of_birth: Optional[date] = None
    blood_group: Optional[str] = None
    marital_status: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    emergency_contact_relation: Optional[str] = None
    national_id: Optional[str] = None
    insurance_provider: Optional[str] = None
    insurance_policy_no: Optional[str] = None
    allergies: Optional[str] = None
    chronic_conditions: Optional[str] = None
    medical_history_summary: Optional[str] = None
    status: Optional[str] = None

class PatientOut(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    patient_id: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

class PatientDocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    patient_id: int
    file_name: str
    file_type: str
    file_size: str
    document_category: str
    description: Optional[str] = None
    upload_date: Optional[datetime] = None

class PatientDocumentCreate(BaseModel):
    patient_id: int
    file_name: str
    file_type: str = "PDF"
    file_size: str = "1.5 MB"
    document_category: str = "Clinical Report"
    description: Optional[str] = None

# ----------------- Appointment Schemas -----------------
class AppointmentCreate(BaseModel):
    patient_id: int
    doctor_id: int
    department_id: int
    appointment_date: date
    appointment_time: str
    appointment_type: str = "Consultation"
    symptoms: Optional[str] = None
    fee: Optional[float] = 100.0

class AppointmentUpdate(BaseModel):
    appointment_date: Optional[date] = None
    appointment_time: Optional[str] = None
    appointment_type: Optional[str] = None
    status: Optional[str] = None
    symptoms: Optional[str] = None
    consultation_notes: Optional[str] = None
    fee: Optional[float] = None

class AppointmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    appointment_number: str
    patient_id: int
    doctor_id: int
    department_id: int
    appointment_date: date
    appointment_time: str
    appointment_type: str
    status: str
    symptoms: Optional[str] = None
    consultation_notes: Optional[str] = None
    fee: float
    created_at: Optional[datetime] = None
    patient: Optional[PatientOut] = None
    doctor: Optional[UserOut] = None
    department: Optional[DepartmentOut] = None

# ----------------- EMR Schemas -----------------
class EMRCreate(BaseModel):
    patient_id: int
    doctor_id: Optional[int] = None
    appointment_id: Optional[int] = None
    chief_complaint: str = "Clinical consultation"
    symptoms: Optional[str] = None
    vital_bp: Optional[str] = "120/80"
    vital_hr: Optional[int] = 72
    vital_temp: Optional[float] = 98.6
    vital_spo2: Optional[int] = 98
    vital_respiratory: Optional[int] = 16
    vital_weight: Optional[float] = 70.0
    vital_height: Optional[float] = 175.0
    vital_bmi: Optional[float] = 22.8
    diagnosis_icd: Optional[str] = "Z00.00"
    diagnosis_description: str = "Assessment pending"
    clinical_notes: Optional[str] = None
    treatment_plan: Optional[str] = None
    follow_up_date: Optional[date] = None

class EMROut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    patient_id: int
    doctor_id: int
    appointment_id: Optional[int] = None
    visit_date: Optional[datetime] = None
    chief_complaint: str
    symptoms: Optional[str] = None
    vital_bp: Optional[str] = None
    vital_hr: Optional[int] = None
    vital_temp: Optional[float] = None
    vital_spo2: Optional[int] = None
    vital_respiratory: Optional[int] = None
    vital_weight: Optional[float] = None
    vital_height: Optional[float] = None
    vital_bmi: Optional[float] = None
    diagnosis_icd: Optional[str] = None
    diagnosis_description: str
    clinical_notes: Optional[str] = None
    treatment_plan: Optional[str] = None
    follow_up_date: Optional[date] = None
    created_at: Optional[datetime] = None
    doctor: Optional[UserOut] = None

# ----------------- OPD Queue Schemas -----------------
class OPDQueueCreate(BaseModel):
    patient_id: int
    department_id: int
    doctor_id: Optional[int] = None
    priority: str = "Normal"

class OPDQueueUpdate(BaseModel):
    status: Optional[str] = None # Waiting, Called, In-Consultation, Completed, Cancelled
    doctor_id: Optional[int] = None
    vitals_checked: Optional[bool] = None

class OPDQueueOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    token_number: str
    patient_id: int
    department_id: int
    doctor_id: Optional[int] = None
    check_in_time: datetime
    status: str
    priority: str
    vitals_checked: bool
    estimated_wait_minutes: int
    patient: Optional[PatientOut] = None
    department: Optional[DepartmentOut] = None
    doctor: Optional[UserOut] = None

# ----------------- Inpatient & Beds Schemas -----------------
class WardOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    ward_type: str
    department_id: Optional[int] = None
    floor: str
    total_beds: int
    daily_rate: float
    description: Optional[str] = None
    is_active: bool

class BedOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    ward_id: int
    room_id: int
    bed_number: str
    bed_type: str
    status: str
    current_admission_id: Optional[int] = None

class RoomOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    ward_id: int
    room_number: str
    room_type: str
    total_beds: int
    status: str
    beds: List[BedOut] = []

class AdmissionCreate(BaseModel):
    patient_id: int
    doctor_id: int
    ward_id: int
    room_id: int
    bed_id: int
    admission_reason: str
    diagnosis: str
    condition_at_admission: str = "Stable"

class AdmissionUpdate(BaseModel):
    status: Optional[str] = None # Admitted, Transferred, Discharged
    discharge_summary: Optional[str] = None
    condition_at_admission: Optional[str] = None

class AdmissionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    admission_number: str
    patient_id: int
    doctor_id: int
    ward_id: int
    room_id: int
    bed_id: int
    admission_date: datetime
    discharge_date: Optional[datetime] = None
    admission_reason: str
    diagnosis: str
    condition_at_admission: str
    status: str
    discharge_summary: Optional[str] = None
    created_at: Optional[datetime] = None
    patient: Optional[PatientOut] = None
    doctor: Optional[UserOut] = None
    ward: Optional[WardOut] = None
    bed: Optional[BedOut] = None

# ----------------- Emergency Schemas -----------------
class EmergencyCreate(BaseModel):
    patient_id: Optional[int] = None
    patient_name: str
    patient_age: Optional[int] = None
    patient_gender: str = "Unknown"
    triage_level: str # Level 1 - Resuscitation, Level 2 - Emergent, Level 3 - Urgent, Level 4 - Less Urgent, Level 5 - Non-Urgent
    arrival_mode: str = "Ambulance"
    chief_complaint: str
    assigned_doctor_id: Optional[int] = None
    assigned_nurse_id: Optional[int] = None
    bed_number: Optional[str] = "ER-Bay-01"
    vitals_summary: Optional[str] = "BP: 125/80, HR: 82, SpO2: 97%"
    notes: Optional[str] = None

class EmergencyUpdate(BaseModel):
    triage_level: Optional[str] = None
    status: Optional[str] = None # Triage, In-Bed, In-Treatment, Stabilized, Admitted_to_ICU, Discharged, Deceased
    assigned_doctor_id: Optional[int] = None
    assigned_nurse_id: Optional[int] = None
    bed_number: Optional[str] = None
    vitals_summary: Optional[str] = None
    notes: Optional[str] = None

class EmergencyOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    emergency_number: str
    patient_id: Optional[int] = None
    patient_name: str
    patient_age: Optional[int] = None
    patient_gender: str
    triage_level: str
    arrival_mode: str
    chief_complaint: str
    assigned_doctor_id: Optional[int] = None
    assigned_nurse_id: Optional[int] = None
    bed_number: str
    vitals_summary: str
    status: str
    arrival_time: datetime
    discharge_time: Optional[datetime] = None
    notes: Optional[str] = None
    patient: Optional[PatientOut] = None
    doctor: Optional[UserOut] = None
    nurse: Optional[UserOut] = None

# ----------------- Laboratory Schemas -----------------
class LabTestCatalogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    test_code: str
    test_name: str
    category: str
    price: float
    normal_range: str
    units: str
    turnaround_hours: int
    sample_type: str
    description: Optional[str] = None
    is_active: bool

class LabResultOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    order_id: int
    test_id: int
    patient_id: int
    parameter_name: str
    measured_value: str
    unit: str
    reference_range: str
    is_abnormal: bool
    flag: str
    sample_collected_at: Optional[datetime] = None
    resulted_at: Optional[datetime] = None
    technician_id: Optional[int] = None
    status: str
    remarks: Optional[str] = None
    test: Optional[LabTestCatalogOut] = None

class LabResultEntry(BaseModel):
    result_id: int
    measured_value: str
    is_abnormal: bool
    flag: str = "Normal" # Normal, Low, High, Critical
    remarks: Optional[str] = None

class LabOrderCreate(BaseModel):
    patient_id: int
    doctor_id: int
    priority: str = "Routine"
    test_ids: List[int]
    notes: Optional[str] = None

class LabOrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    order_number: str
    patient_id: int
    doctor_id: int
    order_date: datetime
    priority: str
    status: str
    total_amount: float
    notes: Optional[str] = None
    created_at: Optional[datetime] = None
    patient: Optional[PatientOut] = None
    doctor: Optional[UserOut] = None
    results: List[LabResultOut] = []

# ----------------- Pharmacy Schemas -----------------
class MedicineBatchOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    medicine_id: int
    batch_number: str
    expiry_date: date
    quantity_in_stock: int
    unit_cost: float
    supplier_name: str
    is_expired: bool

class MedicineCatalogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    medicine_code: str
    name: str
    generic_name: str
    brand: str
    category: str
    dosage_form: str
    strength: str
    unit_price: float
    reorder_level: int
    requires_prescription: bool
    description: Optional[str] = None
    is_active: bool
    batches: List[MedicineBatchOut] = []

class MedicineCatalogCreate(BaseModel):
    medicine_code: str
    name: str
    generic_name: str
    brand: str = "Generic"
    category: str = "Antibiotic"
    dosage_form: str = "Tablet"
    strength: str = "500mg"
    unit_price: float = 15.0
    reorder_level: int = 50
    requires_prescription: bool = True
    description: Optional[str] = None

class MedicineBatchCreate(BaseModel):
    medicine_id: int
    batch_number: str
    expiry_date: date
    quantity_in_stock: int = 100
    unit_cost: float = 8.0
    supplier_name: str = "Medix Global Pharma"

class PrescriptionItemCreate(BaseModel):
    medicine_id: int
    dosage: str = "1 tablet"
    frequency: str = "TDS"
    duration: str = "5 days"
    instructions: str = "After meals"
    quantity_prescribed: int = 15

class PrescriptionItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    prescription_id: int
    medicine_id: int
    dosage: str
    frequency: str
    duration: str
    instructions: str
    quantity_prescribed: int
    quantity_dispensed: int
    status: str
    medicine: Optional[MedicineCatalogOut] = None

class PrescriptionCreate(BaseModel):
    patient_id: int
    doctor_id: int
    emr_id: Optional[int] = None
    notes: Optional[str] = None
    items: List[PrescriptionItemCreate]

class PrescriptionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    prescription_number: str
    patient_id: int
    doctor_id: int
    emr_id: Optional[int] = None
    issue_date: datetime
    status: str
    notes: Optional[str] = None
    patient: Optional[PatientOut] = None
    doctor: Optional[UserOut] = None
    items: List[PrescriptionItemOut] = []

class DispenseRequest(BaseModel):
    prescription_id: int
    prescription_item_id: int
    batch_id: int
    quantity_to_dispense: int

# ----------------- Radiology Schemas -----------------
class RadiologyCatalogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    code: str
    name: str
    modality: str
    price: float
    body_part: str
    preparation_instructions: str
    turnaround_hours: int
    is_active: bool

class RadiologyRequestCreate(BaseModel):
    patient_id: int
    doctor_id: int
    test_id: int
    priority: str = "Routine"
    clinical_indication: str

class RadiologyRequestUpdate(BaseModel):
    status: Optional[str] = None
    radiologist_id: Optional[int] = None
    findings: Optional[str] = None
    impression: Optional[str] = None
    image_url_mock: Optional[str] = None

class RadiologyRequestOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    request_number: str
    patient_id: int
    doctor_id: int
    test_id: int
    request_date: datetime
    scheduled_date: Optional[datetime] = None
    priority: str
    clinical_indication: str
    status: str
    radiologist_id: Optional[int] = None
    findings: Optional[str] = None
    impression: Optional[str] = None
    image_url_mock: Optional[str] = None
    reported_at: Optional[datetime] = None
    patient: Optional[PatientOut] = None
    doctor: Optional[UserOut] = None
    test: Optional[RadiologyCatalogOut] = None
    radiologist: Optional[UserOut] = None

# ----------------- Billing & Payment Schemas -----------------
class InvoiceItemCreate(BaseModel):
    item_type: str = "Service"
    description: str
    quantity: int = 1
    unit_price: float
    reference_id: Optional[str] = None

class InvoiceItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    invoice_id: int
    item_type: str
    description: str
    quantity: int
    unit_price: float
    total_price: float
    reference_id: Optional[str] = None

class InvoiceCreate(BaseModel):
    patient_id: int
    admission_id: Optional[int] = None
    discount_percent: float = 0.0
    tax_percent: float = 5.0
    insurance_covered: float = 0.0
    due_date: Optional[date] = None
    notes: Optional[str] = None
    items: List[InvoiceItemCreate]

class PaymentCreate(BaseModel):
    invoice_id: int
    amount_paid: float
    payment_method: str = "Credit Card"
    transaction_reference: Optional[str] = None
    notes: Optional[str] = None

class PaymentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    payment_number: str
    invoice_id: int
    patient_id: int
    amount_paid: float
    payment_method: str
    payment_date: datetime
    transaction_reference: Optional[str] = None
    receipt_number: str
    notes: Optional[str] = None

class InvoiceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    invoice_number: str
    patient_id: int
    admission_id: Optional[int] = None
    subtotal: float
    discount_amount: float
    discount_percent: float
    tax_amount: float
    tax_percent: float
    insurance_covered: float
    grand_total: float
    paid_amount: float
    balance_amount: float
    status: str
    issue_date: date
    due_date: date
    notes: Optional[str] = None
    created_at: Optional[datetime] = None
    patient: Optional[PatientOut] = None
    items: List[InvoiceItemOut] = []
    payments: List[PaymentOut] = []

# ----------------- Inventory & Procurement Schemas -----------------
class SupplierOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    code: str
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    payment_terms: str
    rating: float
    is_active: bool

class InventoryItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    item_code: str
    name: str
    category: str
    unit_of_measure: str
    current_stock: int
    minimum_stock: int
    reorder_level: int
    unit_cost: float
    location_rack: str
    supplier_id: Optional[int] = None
    is_active: bool
    supplier: Optional[SupplierOut] = None

class EquipmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    asset_tag: str
    name: str
    model: Optional[str] = None
    serial_number: Optional[str] = None
    department_id: int
    purchase_date: Optional[date] = None
    warranty_expiry: Optional[date] = None
    last_maintenance_date: Optional[date] = None
    next_maintenance_date: Optional[date] = None
    status: str
    location_room: str
    department: Optional[DepartmentOut] = None

class PurchaseOrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    po_number: str
    supplier_id: int
    order_date: date
    expected_delivery_date: Optional[date] = None
    status: str
    total_amount: float
    notes: Optional[str] = None
    supplier: Optional[SupplierOut] = None

# ----------------- Notifications, Audit, Settings Schemas -----------------
class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: Optional[int] = None
    title: str
    message: str
    notification_type: str
    priority: str
    is_read: bool
    link_url: Optional[str] = None
    created_at: datetime

class AuditLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: Optional[int] = None
    user_email: str
    role: str
    action: str
    module: str
    record_id: Optional[str] = None
    details: Optional[str] = None
    ip_address: str
    created_at: datetime

class HospitalSettingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    setting_key: str
    setting_value: str
    category: str
    description: Optional[str] = None
    updated_at: Optional[datetime] = None

class HospitalSettingUpdate(BaseModel):
    setting_value: str

# ----------------- Dashboard & Stats Schemas -----------------
class DashboardStatsOut(BaseModel):
    total_patients: int
    active_inpatient_admissions: int
    today_appointments: int
    available_beds: int
    occupied_beds: int
    doctors_on_duty: int
    total_staff: int
    emergency_cases_count: int
    pending_lab_tests: int
    pharmacy_low_stock_count: int
    pharmacy_near_expiry_count: int
    today_revenue: float
    total_revenue_month: float
    total_outstanding: float
    
    # Detailed trend arrays
    admission_trend: List[Dict[str, Any]]
    revenue_trend: List[Dict[str, Any]]
    bed_occupancy_by_ward: List[Dict[str, Any]]
    department_performance: List[Dict[str, Any]]
    appointment_status_stats: Dict[str, int]
    recent_activities: List[Dict[str, Any]]
    upcoming_appointments: List[AppointmentOut]
    urgent_emergency_cases: List[EmergencyOut]
