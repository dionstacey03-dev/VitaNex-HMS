from datetime import datetime, date, timezone
from sqlalchemy import (
    Column, Integer, String, Float, Boolean, DateTime, Date, 
    ForeignKey, Text, Numeric, Enum as SQLEnum
)
from sqlalchemy.orm import relationship
from app.core.database import Base

def utcnow():
    return datetime.now(timezone.utc)

# ----------------- Role & User Management -----------------
class Role(Base):
    __tablename__ = "roles"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), unique=True, index=True, nullable=False) # super_admin, hospital_admin, doctor, nurse, receptionist, pharmacist, lab_technician, radiology_technician, accountant
    display_name = Column(String(100), nullable=False)
    description = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True)

    users = relationship("User", back_populates="role")

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(100), nullable=False)
    phone = Column(String(30), nullable=True)
    role_id = Column(Integer, ForeignKey("roles.id"), nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=True)
    avatar_url = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    role = relationship("Role", back_populates="users")
    department = relationship("Department", foreign_keys=[department_id])
    doctor_profile = relationship("DoctorProfile", back_populates="user", uselist=False)
    staff_profile = relationship("StaffProfile", back_populates="user", uselist=False)

# ----------------- Hospital Departments & Facilities -----------------
class Department(Base):
    __tablename__ = "departments"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    code = Column(String(20), unique=True, nullable=False)
    description = Column(Text, nullable=True)
    head_of_dept = Column(String(100), nullable=True)
    phone = Column(String(30), nullable=True)
    location_floor = Column(String(50), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utcnow)

    doctors = relationship("DoctorProfile", back_populates="department")
    wards = relationship("Ward", back_populates="department")

# ----------------- Doctor & Staff Profiles -----------------
class DoctorProfile(Base):
    __tablename__ = "doctor_profiles"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=False)
    specialization = Column(String(100), nullable=False)
    license_number = Column(String(50), unique=True, nullable=False)
    qualification = Column(String(100), nullable=False)
    experience_years = Column(Integer, default=5)
    consultation_fee = Column(Float, default=100.0)
    room_number = Column(String(30), default="Room 101")
    available_days = Column(String(100), default="Mon, Tue, Wed, Thu, Fri")
    shift_timing = Column(String(50), default="08:00 AM - 04:00 PM")
    is_available_today = Column(Boolean, default=True)
    bio = Column(Text, nullable=True)

    user = relationship("User", back_populates="doctor_profile")
    department = relationship("Department", back_populates="doctors")

class StaffProfile(Base):
    __tablename__ = "staff_profiles"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    employee_id = Column(String(30), unique=True, nullable=False)
    job_title = Column(String(100), nullable=False)
    shift = Column(String(30), default="Morning")  # Morning, Evening, Night, On-Call
    duty_roster = Column(String(100), default="Mon-Fri")
    status = Column(String(30), default="On-Duty") # Active, On-Duty, Off-Duty, On-Leave
    qualification = Column(String(100), nullable=True)

    user = relationship("User", back_populates="staff_profile")

# ----------------- Patient Management -----------------
class Patient(Base):
    __tablename__ = "patients"
    
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(String(30), unique=True, index=True, nullable=False) # e.g., VN-PAT-2026-001
    first_name = Column(String(50), nullable=False)
    last_name = Column(String(50), nullable=False)
    gender = Column(String(20), nullable=False) # Male, Female, Other
    date_of_birth = Column(Date, nullable=False)
    blood_group = Column(String(10), nullable=True) # A+, A-, B+, B-, O+, O-, AB+, AB-
    marital_status = Column(String(20), default="Single")
    phone = Column(String(30), nullable=False, index=True)
    email = Column(String(100), nullable=True)
    address = Column(String(255), nullable=True)
    emergency_contact_name = Column(String(100), nullable=True)
    emergency_contact_phone = Column(String(30), nullable=True)
    emergency_contact_relation = Column(String(50), nullable=True)
    national_id = Column(String(50), nullable=True)
    insurance_provider = Column(String(100), nullable=True)
    insurance_policy_no = Column(String(100), nullable=True)
    allergies = Column(Text, nullable=True) # e.g. "Penicillin, Latex, Peanuts"
    chronic_conditions = Column(Text, nullable=True) # e.g. "Hypertension, Type 2 Diabetes"
    medical_history_summary = Column(Text, nullable=True)
    status = Column(String(30), default="Active") # Active, Inpatient, Discharged
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    appointments = relationship("Appointment", back_populates="patient")
    emr_records = relationship("EMRRecord", back_populates="patient")
    admissions = relationship("Admission", back_populates="patient")
    invoices = relationship("Invoice", back_populates="patient")
    lab_orders = relationship("LabOrder", back_populates="patient")
    prescriptions = relationship("Prescription", back_populates="patient")
    documents = relationship("PatientDocument", back_populates="patient")

class PatientDocument(Base):
    __tablename__ = "patient_documents"
    
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    file_name = Column(String(255), nullable=False)
    file_type = Column(String(50), default="PDF")
    file_size = Column(String(30), default="1.2 MB")
    document_category = Column(String(50), default="Clinical Report")
    description = Column(String(255), nullable=True)
    upload_date = Column(DateTime, default=utcnow)

    patient = relationship("Patient", back_populates="documents")

# ----------------- Appointments -----------------
class Appointment(Base):
    __tablename__ = "appointments"
    
    id = Column(Integer, primary_key=True, index=True)
    appointment_number = Column(String(30), unique=True, index=True, nullable=False)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=False)
    appointment_date = Column(Date, nullable=False, index=True)
    appointment_time = Column(String(20), nullable=False) # e.g. "09:30 AM"
    appointment_type = Column(String(30), default="Consultation") # Consultation, Follow-up, Routine, Emergency
    status = Column(String(30), default="Scheduled") # Scheduled, Confirmed, Waiting, In-Consultation, Completed, Cancelled
    symptoms = Column(Text, nullable=True)
    consultation_notes = Column(Text, nullable=True)
    fee = Column(Float, default=100.0)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    patient = relationship("Patient", back_populates="appointments")
    doctor = relationship("User", foreign_keys=[doctor_id])
    department = relationship("Department")

# ----------------- Electronic Medical Records (EMR) -----------------
class EMRRecord(Base):
    __tablename__ = "emr_records"
    
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    appointment_id = Column(Integer, ForeignKey("appointments.id"), nullable=True)
    visit_date = Column(DateTime, default=utcnow)
    chief_complaint = Column(String(255), nullable=False)
    symptoms = Column(Text, nullable=True)
    vital_bp = Column(String(20), default="120/80")
    vital_hr = Column(Integer, default=72)
    vital_temp = Column(Float, default=98.6)
    vital_spo2 = Column(Integer, default=98)
    vital_respiratory = Column(Integer, default=16)
    vital_weight = Column(Float, default=70.0)
    vital_height = Column(Float, default=175.0)
    vital_bmi = Column(Float, default=22.8)
    diagnosis_icd = Column(String(50), default="Z00.00")
    diagnosis_description = Column(String(255), nullable=False)
    clinical_notes = Column(Text, nullable=True)
    treatment_plan = Column(Text, nullable=True)
    follow_up_date = Column(Date, nullable=True)
    created_at = Column(DateTime, default=utcnow)

    patient = relationship("Patient", back_populates="emr_records")
    doctor = relationship("User", foreign_keys=[doctor_id])

# ----------------- OPD Queue -----------------
class OPDQueue(Base):
    __tablename__ = "opd_queues"
    
    id = Column(Integer, primary_key=True, index=True)
    token_number = Column(String(30), nullable=False) # e.g. "OPD-CAR-01"
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    check_in_time = Column(DateTime, default=utcnow)
    status = Column(String(30), default="Waiting") # Waiting, Called, In-Consultation, Completed, Cancelled
    priority = Column(String(30), default="Normal") # Normal, Senior Citizen, Urgent
    vitals_checked = Column(Boolean, default=False)
    estimated_wait_minutes = Column(Integer, default=15)

    patient = relationship("Patient")
    department = relationship("Department")
    doctor = relationship("User", foreign_keys=[doctor_id])

# ----------------- Inpatient & Bed Management (IPD) -----------------
class Ward(Base):
    __tablename__ = "wards"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    ward_type = Column(String(50), default="General") # General, Semi-Private, Private, ICU, Pediatric, Maternity
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=True)
    floor = Column(String(30), default="1st Floor")
    total_beds = Column(Integer, default=10)
    daily_rate = Column(Float, default=150.0)
    description = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True)

    department = relationship("Department", back_populates="wards")
    rooms = relationship("Room", back_populates="ward")
    beds = relationship("Bed", back_populates="ward")

class Room(Base):
    __tablename__ = "rooms"
    
    id = Column(Integer, primary_key=True, index=True)
    ward_id = Column(Integer, ForeignKey("wards.id"), nullable=False)
    room_number = Column(String(30), nullable=False)
    room_type = Column(String(50), default="Standard")
    total_beds = Column(Integer, default=2)
    status = Column(String(30), default="Active")

    ward = relationship("Ward", back_populates="rooms")
    beds = relationship("Bed", back_populates="room")

class Bed(Base):
    __tablename__ = "beds"
    
    id = Column(Integer, primary_key=True, index=True)
    ward_id = Column(Integer, ForeignKey("wards.id"), nullable=False)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=False)
    bed_number = Column(String(30), nullable=False) # e.g. "B-101-A"
    bed_type = Column(String(30), default="Standard") # Standard, Electric, ICU, Ventilator
    status = Column(String(30), default="Available") # Available, Occupied, Reserved, Maintenance
    current_admission_id = Column(Integer, nullable=True)

    ward = relationship("Ward", back_populates="beds")
    room = relationship("Room", back_populates="beds")

class Admission(Base):
    __tablename__ = "admissions"
    
    id = Column(Integer, primary_key=True, index=True)
    admission_number = Column(String(30), unique=True, index=True, nullable=False)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    ward_id = Column(Integer, ForeignKey("wards.id"), nullable=False)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=False)
    bed_id = Column(Integer, ForeignKey("beds.id"), nullable=False)
    admission_date = Column(DateTime, default=utcnow)
    discharge_date = Column(DateTime, nullable=True)
    admission_reason = Column(String(255), nullable=False)
    diagnosis = Column(String(255), nullable=False)
    condition_at_admission = Column(String(30), default="Stable") # Stable, Serious, Critical
    status = Column(String(30), default="Admitted") # Admitted, Transferred, Discharged
    discharge_summary = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    patient = relationship("Patient", back_populates="admissions")
    doctor = relationship("User", foreign_keys=[doctor_id])
    ward = relationship("Ward")
    room = relationship("Room")
    bed = relationship("Bed")

# ----------------- Emergency Department -----------------
class EmergencyCase(Base):
    __tablename__ = "emergency_cases"
    
    id = Column(Integer, primary_key=True, index=True)
    emergency_number = Column(String(30), unique=True, index=True, nullable=False)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=True)
    patient_name = Column(String(100), nullable=False)
    patient_age = Column(Integer, nullable=True)
    patient_gender = Column(String(20), default="Unknown")
    triage_level = Column(String(50), nullable=False) # Level 1 - Resuscitation, Level 2 - Emergent, Level 3 - Urgent, Level 4 - Less Urgent, Level 5 - Non-Urgent
    arrival_mode = Column(String(50), default="Ambulance") # Ambulance, Walk-in, Police, Referral
    chief_complaint = Column(String(255), nullable=False)
    assigned_doctor_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    assigned_nurse_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    bed_number = Column(String(30), default="ER-Bay-01")
    vitals_summary = Column(String(255), default="BP: 130/85, HR: 88, SpO2: 96%")
    status = Column(String(50), default="In-Bed") # Triage, In-Bed, In-Treatment, Stabilized, Admitted_to_ICU, Discharged, Deceased
    arrival_time = Column(DateTime, default=utcnow)
    discharge_time = Column(DateTime, nullable=True)
    notes = Column(Text, nullable=True)

    patient = relationship("Patient")
    doctor = relationship("User", foreign_keys=[assigned_doctor_id])
    nurse = relationship("User", foreign_keys=[assigned_nurse_id])

# ----------------- Laboratory Management -----------------
class LabTestCatalog(Base):
    __tablename__ = "lab_test_catalogs"
    
    id = Column(Integer, primary_key=True, index=True)
    test_code = Column(String(30), unique=True, nullable=False)
    test_name = Column(String(100), nullable=False)
    category = Column(String(50), default="Biochemistry") # Hematology, Biochemistry, Microbiology, Serology, Pathology
    price = Column(Float, default=45.0)
    normal_range = Column(String(100), default="Normal")
    units = Column(String(30), default="mg/dL")
    turnaround_hours = Column(Integer, default=4)
    sample_type = Column(String(50), default="Blood")
    description = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True)

class LabOrder(Base):
    __tablename__ = "lab_orders"
    
    id = Column(Integer, primary_key=True, index=True)
    order_number = Column(String(30), unique=True, index=True, nullable=False)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    order_date = Column(DateTime, default=utcnow)
    priority = Column(String(30), default="Routine") # Routine, Urgent, STAT
    status = Column(String(30), default="Ordered") # Ordered, Sample_Collected, Processing, Completed, Cancelled
    total_amount = Column(Float, default=0.0)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow)

    patient = relationship("Patient", back_populates="lab_orders")
    doctor = relationship("User", foreign_keys=[doctor_id])
    results = relationship("LabResult", back_populates="order")

class LabResult(Base):
    __tablename__ = "lab_results"
    
    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("lab_orders.id"), nullable=False)
    test_id = Column(Integer, ForeignKey("lab_test_catalogs.id"), nullable=False)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    parameter_name = Column(String(100), nullable=False)
    measured_value = Column(String(50), nullable=False)
    unit = Column(String(30), default="mg/dL")
    reference_range = Column(String(100), default="70-99")
    is_abnormal = Column(Boolean, default=False)
    flag = Column(String(20), default="Normal") # Normal, Low, High, Critical
    sample_collected_at = Column(DateTime, default=utcnow)
    resulted_at = Column(DateTime, nullable=True)
    technician_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    status = Column(String(30), default="Pending") # Pending, Processing, Completed, Verified
    remarks = Column(Text, nullable=True)

    order = relationship("LabOrder", back_populates="results")
    test = relationship("LabTestCatalog")
    patient = relationship("Patient")
    technician = relationship("User", foreign_keys=[technician_id])

# ----------------- Pharmacy Management -----------------
class MedicineCatalog(Base):
    __tablename__ = "medicine_catalogs"
    
    id = Column(Integer, primary_key=True, index=True)
    medicine_code = Column(String(30), unique=True, nullable=False)
    name = Column(String(100), nullable=False)
    generic_name = Column(String(100), nullable=False)
    brand = Column(String(100), default="Generic")
    category = Column(String(50), default="Antibiotic") # Antibiotic, Analgesic, Antihypertensive, Antidiabetic, Antiviral, Respiratory, Cardiac
    dosage_form = Column(String(50), default="Tablet") # Tablet, Capsule, Syrup, Injection, Ointment, IV Infusion
    strength = Column(String(50), default="500mg")
    unit_price = Column(Float, default=15.0)
    reorder_level = Column(Integer, default=50)
    requires_prescription = Column(Boolean, default=True)
    description = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True)

    batches = relationship("MedicineBatch", back_populates="medicine")

class MedicineBatch(Base):
    __tablename__ = "medicine_batches"
    
    id = Column(Integer, primary_key=True, index=True)
    medicine_id = Column(Integer, ForeignKey("medicine_catalogs.id"), nullable=False)
    batch_number = Column(String(50), nullable=False)
    expiry_date = Column(Date, nullable=False)
    quantity_in_stock = Column(Integer, default=100)
    unit_cost = Column(Float, default=8.0)
    purchase_date = Column(Date, default=date.today)
    supplier_name = Column(String(100), default="Medix Global Pharma")
    is_expired = Column(Boolean, default=False)

    medicine = relationship("MedicineCatalog", back_populates="batches")

class Prescription(Base):
    __tablename__ = "prescriptions"
    
    id = Column(Integer, primary_key=True, index=True)
    prescription_number = Column(String(30), unique=True, index=True, nullable=False)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    emr_id = Column(Integer, ForeignKey("emr_records.id"), nullable=True)
    issue_date = Column(DateTime, default=utcnow)
    status = Column(String(30), default="Prescribed") # Prescribed, Partially_Dispensed, Fully_Dispensed, Cancelled
    notes = Column(Text, nullable=True)

    patient = relationship("Patient", back_populates="prescriptions")
    doctor = relationship("User", foreign_keys=[doctor_id])
    items = relationship("PrescriptionItem", back_populates="prescription")

class PrescriptionItem(Base):
    __tablename__ = "prescription_items"
    
    id = Column(Integer, primary_key=True, index=True)
    prescription_id = Column(Integer, ForeignKey("prescriptions.id"), nullable=False)
    medicine_id = Column(Integer, ForeignKey("medicine_catalogs.id"), nullable=False)
    dosage = Column(String(50), default="1 tablet")
    frequency = Column(String(50), default="TDS (3x daily)")
    duration = Column(String(50), default="5 days")
    instructions = Column(String(100), default="After meals")
    quantity_prescribed = Column(Integer, default=15)
    quantity_dispensed = Column(Integer, default=0)
    status = Column(String(30), default="Pending") # Pending, Dispensed

    prescription = relationship("Prescription", back_populates="items")
    medicine = relationship("MedicineCatalog")

class DispenseRecord(Base):
    __tablename__ = "dispense_records"
    
    id = Column(Integer, primary_key=True, index=True)
    prescription_id = Column(Integer, ForeignKey("prescriptions.id"), nullable=False)
    prescription_item_id = Column(Integer, ForeignKey("prescription_items.id"), nullable=False)
    medicine_id = Column(Integer, ForeignKey("medicine_catalogs.id"), nullable=False)
    batch_id = Column(Integer, ForeignKey("medicine_batches.id"), nullable=False)
    pharmacist_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    quantity_dispensed = Column(Integer, nullable=False)
    unit_price = Column(Float, nullable=False)
    total_amount = Column(Float, nullable=False)
    dispensed_at = Column(DateTime, default=utcnow)

    medicine = relationship("MedicineCatalog")
    pharmacist = relationship("User", foreign_keys=[pharmacist_id])

# ----------------- Radiology & Imaging -----------------
class RadiologyCatalog(Base):
    __tablename__ = "radiology_catalogs"
    
    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(30), unique=True, nullable=False)
    name = Column(String(100), nullable=False)
    modality = Column(String(50), default="X-Ray") # X-Ray, CT Scan, MRI, Ultrasound, Mammography
    price = Column(Float, default=120.0)
    body_part = Column(String(50), default="Chest")
    preparation_instructions = Column(String(255), default="No special preparation required")
    turnaround_hours = Column(Integer, default=6)
    is_active = Column(Boolean, default=True)

class RadiologyRequest(Base):
    __tablename__ = "radiology_requests"
    
    id = Column(Integer, primary_key=True, index=True)
    request_number = Column(String(30), unique=True, index=True, nullable=False)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    test_id = Column(Integer, ForeignKey("radiology_catalogs.id"), nullable=False)
    request_date = Column(DateTime, default=utcnow)
    scheduled_date = Column(DateTime, nullable=True)
    priority = Column(String(30), default="Routine") # Routine, Urgent, STAT
    clinical_indication = Column(String(255), nullable=False)
    status = Column(String(30), default="Requested") # Requested, Scheduled, In-Progress, Completed, Cancelled
    radiologist_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    findings = Column(Text, nullable=True)
    impression = Column(Text, nullable=True)
    image_url_mock = Column(String(255), nullable=True)
    reported_at = Column(DateTime, nullable=True)

    patient = relationship("Patient")
    doctor = relationship("User", foreign_keys=[doctor_id])
    test = relationship("RadiologyCatalog")
    radiologist = relationship("User", foreign_keys=[radiologist_id])

# ----------------- Billing & Payments -----------------
class Invoice(Base):
    __tablename__ = "invoices"
    
    id = Column(Integer, primary_key=True, index=True)
    invoice_number = Column(String(30), unique=True, index=True, nullable=False)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    admission_id = Column(Integer, ForeignKey("admissions.id"), nullable=True)
    subtotal = Column(Float, default=0.0)
    discount_amount = Column(Float, default=0.0)
    discount_percent = Column(Float, default=0.0)
    tax_amount = Column(Float, default=0.0)
    tax_percent = Column(Float, default=5.0)
    insurance_covered = Column(Float, default=0.0)
    grand_total = Column(Float, default=0.0)
    paid_amount = Column(Float, default=0.0)
    balance_amount = Column(Float, default=0.0)
    status = Column(String(30), default="Issued") # Draft, Issued, Partially_Paid, Paid, Overdue, Cancelled
    issue_date = Column(Date, default=date.today)
    due_date = Column(Date, default=date.today)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow)

    patient = relationship("Patient", back_populates="invoices")
    admission = relationship("Admission")
    items = relationship("InvoiceItem", back_populates="invoice")
    payments = relationship("Payment", back_populates="invoice")

class InvoiceItem(Base):
    __tablename__ = "invoice_items"
    
    id = Column(Integer, primary_key=True, index=True)
    invoice_id = Column(Integer, ForeignKey("invoices.id"), nullable=False)
    item_type = Column(String(50), default="Service") # Consultation, Bed_Charges, Lab_Test, Radiology, Pharmacy, Nursing, Procedure
    description = Column(String(255), nullable=False)
    quantity = Column(Integer, default=1)
    unit_price = Column(Float, default=0.0)
    total_price = Column(Float, default=0.0)
    reference_id = Column(String(50), nullable=True)

    invoice = relationship("Invoice", back_populates="items")

class Payment(Base):
    __tablename__ = "payments"
    
    id = Column(Integer, primary_key=True, index=True)
    payment_number = Column(String(30), unique=True, index=True, nullable=False)
    invoice_id = Column(Integer, ForeignKey("invoices.id"), nullable=False)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    amount_paid = Column(Float, nullable=False)
    payment_method = Column(String(50), default="Credit Card") # Cash, Credit Card, Debit Card, UPI/Online, Insurance Claim, Bank Transfer
    payment_date = Column(DateTime, default=utcnow)
    transaction_reference = Column(String(100), nullable=True)
    received_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    receipt_number = Column(String(50), unique=True, nullable=False)
    notes = Column(String(255), nullable=True)

    invoice = relationship("Invoice", back_populates="payments")
    patient = relationship("Patient")
    cashier = relationship("User", foreign_keys=[received_by])

# ----------------- Inventory & Procurement -----------------
class Supplier(Base):
    __tablename__ = "suppliers"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    code = Column(String(30), unique=True, nullable=False)
    contact_person = Column(String(100), nullable=True)
    phone = Column(String(30), nullable=True)
    email = Column(String(100), nullable=True)
    address = Column(String(255), nullable=True)
    tax_id = Column(String(50), nullable=True)
    payment_terms = Column(String(50), default="Net 30")
    rating = Column(Float, default=4.8)
    is_active = Column(Boolean, default=True)

class InventoryItem(Base):
    __tablename__ = "inventory_items"
    
    id = Column(Integer, primary_key=True, index=True)
    item_code = Column(String(30), unique=True, nullable=False)
    name = Column(String(100), nullable=False)
    category = Column(String(50), default="Consumables") # PPE, Surgical Supplies, Consumables, Diagnostic Supplies, Linen, Sanitization
    unit_of_measure = Column(String(30), default="Box")
    current_stock = Column(Integer, default=150)
    minimum_stock = Column(Integer, default=50)
    reorder_level = Column(Integer, default=80)
    unit_cost = Column(Float, default=25.0)
    location_rack = Column(String(50), default="Rack A-04")
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=True)
    is_active = Column(Boolean, default=True)

    supplier = relationship("Supplier")

class PurchaseOrder(Base):
    __tablename__ = "purchase_orders"
    
    id = Column(Integer, primary_key=True, index=True)
    po_number = Column(String(30), unique=True, index=True, nullable=False)
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=False)
    order_date = Column(Date, default=date.today)
    expected_delivery_date = Column(Date, nullable=True)
    status = Column(String(30), default="Submitted") # Draft, Submitted, Approved, Shipped, Received, Cancelled
    total_amount = Column(Float, default=0.0)
    notes = Column(Text, nullable=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)

    supplier = relationship("Supplier")
    creator = relationship("User", foreign_keys=[created_by])
    items = relationship("PurchaseOrderItem", back_populates="purchase_order")

class PurchaseOrderItem(Base):
    __tablename__ = "purchase_order_items"
    
    id = Column(Integer, primary_key=True, index=True)
    po_id = Column(Integer, ForeignKey("purchase_orders.id"), nullable=False)
    item_id = Column(Integer, ForeignKey("inventory_items.id"), nullable=False)
    quantity_ordered = Column(Integer, nullable=False)
    quantity_received = Column(Integer, default=0)
    unit_price = Column(Float, nullable=False)
    total_price = Column(Float, nullable=False)

    purchase_order = relationship("PurchaseOrder", back_populates="items")
    item = relationship("InventoryItem")

class Equipment(Base):
    __tablename__ = "equipment"
    
    id = Column(Integer, primary_key=True, index=True)
    asset_tag = Column(String(30), unique=True, nullable=False)
    name = Column(String(100), nullable=False)
    model = Column(String(100), nullable=True)
    serial_number = Column(String(100), nullable=True)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=False)
    purchase_date = Column(Date, default=date.today)
    warranty_expiry = Column(Date, nullable=True)
    last_maintenance_date = Column(Date, nullable=True)
    next_maintenance_date = Column(Date, nullable=True)
    status = Column(String(30), default="Operational") # Operational, In-Use, Under-Maintenance, Decommissioned
    location_room = Column(String(50), default="Room 204")

    department = relationship("Department")

# ----------------- Notifications, Audit Logs, Settings -----------------
class Notification(Base):
    __tablename__ = "notifications"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True) # None = Broadcast
    title = Column(String(100), nullable=False)
    message = Column(String(255), nullable=False)
    notification_type = Column(String(50), default="system") # appointment, lab, pharmacy, emergency, billing, system
    priority = Column(String(20), default="info") # info, warning, urgent, critical
    is_read = Column(Boolean, default=False)
    link_url = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=utcnow)

class AuditLog(Base):
    __tablename__ = "audit_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    user_email = Column(String(100), nullable=False)
    role = Column(String(50), nullable=False)
    action = Column(String(100), nullable=False) # e.g. "CREATE_PATIENT", "DISPENSE_MEDICINE"
    module = Column(String(50), nullable=False) # Patients, Pharmacy, Billing, EMR, etc.
    record_id = Column(String(50), nullable=True)
    details = Column(Text, nullable=True)
    ip_address = Column(String(50), default="127.0.0.1")
    created_at = Column(DateTime, default=utcnow)

class HospitalSetting(Base):
    __tablename__ = "hospital_settings"
    
    id = Column(Integer, primary_key=True, index=True)
    setting_key = Column(String(50), unique=True, index=True, nullable=False)
    setting_value = Column(Text, nullable=False)
    category = Column(String(50), default="General")
    description = Column(String(255), nullable=True)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)
