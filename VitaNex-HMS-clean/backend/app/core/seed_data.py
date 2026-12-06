from datetime import datetime, date, timedelta, timezone
from sqlalchemy.orm import Session
from app.core.security import get_password_hash
from app.models.models import (
    Role, User, Department, DoctorProfile, StaffProfile, Patient, PatientDocument,
    Appointment, EMRRecord, OPDQueue, Ward, Room, Bed, Admission, EmergencyCase,
    LabTestCatalog, LabOrder, LabResult, MedicineCatalog, MedicineBatch, Prescription,
    PrescriptionItem, DispenseRecord, RadiologyCatalog, RadiologyRequest, Invoice,
    InvoiceItem, Payment, Supplier, InventoryItem, PurchaseOrder, PurchaseOrderItem,
    Equipment, Notification, AuditLog, HospitalSetting
)

def seed_database(db: Session):
    """Seed comprehensive, ultra-realistic hospital data across all modules."""
    
    # Check if already seeded
    if db.query(Role).count() > 0:
        print("Database already contains data. Skipping initial seeding.")
        return

    print("Beginning VitaNex HMS database seeding...")
    now = datetime.now(timezone.utc)
    today = date.today()
    default_pwd_hash = get_password_hash("vitanex123")

    # 1. Roles
    roles_data = [
        ("super_admin", "Super Administrator", "Full system configuration, security, and global oversight"),
        ("hospital_admin", "Hospital Administrator", "Operational hospital management, auditing, and analytics"),
        ("doctor", "Doctor / Physician", "Clinical consultations, appointments, diagnoses, and medical records"),
        ("nurse", "Registered Nurse", "Inpatient observations, vitals recording, and bedside monitoring"),
        ("receptionist", "Front Desk Receptionist", "Patient intake, queue tokens, and appointment bookings"),
        ("pharmacist", "Hospital Pharmacist", "Formulary management, batch inventory, and medication dispensing"),
        ("lab_technician", "Laboratory Technologist", "Diagnostic testing, specimen processing, and results verification"),
        ("radiology_technician", "Radiology Technologist", "Imaging studies, X-Ray/CT/MRI scanning, and reports"),
        ("accountant", "Hospital Accountant", "Patient invoicing, payment processing, and revenue reporting"),
    ]
    roles_map = {}
    for name, display, desc in roles_data:
        r = Role(name=name, display_name=display, description=desc, is_active=True)
        db.add(r)
        db.flush()
        roles_map[name] = r.id

    # 2. Departments
    depts_data = [
        ("Cardiology", "CARD", "Specialized cardiac care, catheterization, and heart disease management", "Dr. Sarah Lin, MD", "Ext 101", "3rd Floor, Wing A"),
        ("Neurology", "NEUR", "Comprehensive diagnosis and treatment of brain, spine, and nerve disorders", "Dr. James Wilson, MD", "Ext 102", "3rd Floor, Wing B"),
        ("Pediatrics", "PEDI", "Dedicated care for infants, children, and adolescents", "Dr. Emily Watson, MD", "Ext 103", "2nd Floor, Wing C"),
        ("Orthopedics", "ORTH", "Bone, joint, spine, and musculoskeletal trauma and reconstruction", "Dr. Robert Chen, MD", "Ext 104", "2nd Floor, Wing B"),
        ("General Surgery", "SURG", "Minimally invasive and emergency general surgical procedures", "Dr. Alyssa Torres, MD", "Ext 105", "4th Floor, OT Complex"),
        ("General Medicine", "GMED", "Primary adult healthcare, chronic disease, and internal medicine", "Dr. David Miller, MD", "Ext 106", "1st Floor, OPD Wing"),
        ("Dermatology", "DERM", "Skin, hair, and aesthetic dermatological treatments", "Dr. Fiona Gallagher, MD", "Ext 107", "1st Floor, Suite 108"),
        ("Emergency & Trauma", "EMER", "24/7 Level 1 Trauma Center and emergency resuscitation", "Dr. Samuel Vance, MD", "Ext 911", "Ground Floor, Red Bay"),
        ("Intensive Care (ICU)", "ICU", "Critical multi-organ life support and continuous monitoring", "Dr. Karen O'Connor, MD", "Ext 400", "4th Floor, ICU Wing"),
        ("Radiology & Imaging", "RADI", "Advanced diagnostic MRI, 128-slice CT, ultrasound, and digital X-Ray", "Dr. Kevin Hayes, MD", "Ext 201", "Basement 1, Diagnostic Center"),
        ("Pathology & Lab", "PATH", "Fully automated high-throughput biochemical and clinical pathology", "Dr. Alex Mercer, PhD", "Ext 202", "Basement 1, Lab Wing"),
        ("Pharmacy", "PHAR", "Central inpatient and outpatient medication dispensary and compounding", "Dr. Elena Rostova, PharmD", "Ext 301", "Ground Floor, Main Lobby"),
        ("Obstetrics & Gynecology", "OBGY", "Maternity suites, prenatal care, and women's health", "Dr. Miriam Al-Sabah, MD", "Ext 302", "3rd Floor, Maternity Wing"),
        ("Oncology", "ONCO", "Medical oncology, infusion chemotherapy, and cancer survivorship", "Dr. Brian Fletcher, MD", "Ext 501", "5th Floor, Cancer Center"),
    ]
    depts_map = {}
    for name, code, desc, head, phone, loc in depts_data:
        d = Department(name=name, code=code, description=desc, head_of_dept=head, phone=phone, location_floor=loc, is_active=True)
        db.add(d)
        db.flush()
        depts_map[code] = d.id

    # 3. Users (Doctors, Staff, Admins)
    users_data = [
        ("admin", "admin@vitanex-hms.health", "Marcus Vance", "super_admin", None, "+1 (800) 555-0101"),
        ("hospadmin", "victoria.sterling@vitanex-hms.health", "Victoria Sterling", "hospital_admin", None, "+1 (800) 555-0102"),
        ("dr.sarah", "sarah.lin@vitanex-hms.health", "Dr. Sarah Lin, MD", "doctor", "CARD", "+1 (800) 555-0111"),
        ("dr.james", "james.wilson@vitanex-hms.health", "Dr. James Wilson, MD", "doctor", "NEUR", "+1 (800) 555-0112"),
        ("dr.emily", "emily.watson@vitanex-hms.health", "Dr. Emily Watson, MD", "doctor", "PEDI", "+1 (800) 555-0113"),
        ("dr.robert", "robert.chen@vitanex-hms.health", "Dr. Robert Chen, MD", "doctor", "ORTH", "+1 (800) 555-0114"),
        ("dr.alyssa", "alyssa.torres@vitanex-hms.health", "Dr. Alyssa Torres, MD", "doctor", "SURG", "+1 (800) 555-0115"),
        ("nurse.clara", "clara.barton@vitanex-hms.health", "Clara Barton, RN", "nurse", "EMER", "+1 (800) 555-0121"),
        ("nurse.david", "david.kim@vitanex-hms.health", "David Kim, BSN", "nurse", "ICU", "+1 (800) 555-0122"),
        ("receptionist.maya", "maya.patel@vitanex-hms.health", "Maya Patel", "receptionist", "GMED", "+1 (800) 555-0131"),
        ("pharma.elena", "elena.rostova@vitanex-hms.health", "Elena Rostova, PharmD", "pharmacist", "PHAR", "+1 (800) 555-0141"),
        ("lab.alex", "alex.mercer@vitanex-hms.health", "Alex Mercer, MLS", "lab_technician", "PATH", "+1 (800) 555-0151"),
        ("rad.kevin", "kevin.hayes@vitanex-hms.health", "Kevin Hayes, RT", "radiology_technician", "RADI", "+1 (800) 555-0161"),
        ("acct.sophia", "sophia.martinez@vitanex-hms.health", "Sophia Martinez, CPA", "accountant", None, "+1 (800) 555-0171"),
    ]
    users_map = {}
    for username, email, full_name, role_name, dept_code, phone in users_data:
        u = User(
            username=username,
            email=email,
            full_name=full_name,
            hashed_password=default_pwd_hash,
            phone=phone,
            role_id=roles_map[role_name],
            department_id=depts_map.get(dept_code),
            is_active=True
        )
        db.add(u)
        db.flush()
        users_map[username] = u

    # 4. Doctor Profiles
    doctors_info = [
        ("dr.sarah", "CARD", "Interventional Cardiology", "MED-NY-849201", "MD, FACC (Harvard Medical)", 14, 150.0, "Consultation Room 301", "Mon, Tue, Wed, Thu, Fri", "08:00 AM - 04:00 PM"),
        ("dr.james", "NEUR", "Cerebrovascular & Stroke Neurology", "MED-NY-918234", "MD, FAAN (Johns Hopkins)", 16, 175.0, "Consultation Room 302", "Mon, Tue, Wed, Thu", "09:00 AM - 05:00 PM"),
        ("dr.emily", "PEDI", "General & Adolescent Pediatrics", "MED-NY-732910", "MD, FAAP (Stanford Medicine)", 10, 120.0, "Consultation Room 205", "Mon, Tue, Wed, Fri, Sat", "08:30 AM - 03:30 PM"),
        ("dr.robert", "ORTH", "Joint Replacement & Sports Arthroscopy", "MED-NY-612984", "MD, FAAOS (Mayo Clinic)", 12, 160.0, "Consultation Room 210", "Tue, Wed, Thu, Fri", "08:00 AM - 04:00 PM"),
        ("dr.alyssa", "SURG", "Minimally Invasive Laparoscopic Surgery", "MED-NY-529102", "MD, FACS (Columbia Univ)", 11, 180.0, "Surgical Suite 402", "Mon, Wed, Fri", "07:30 AM - 03:30 PM"),
    ]
    for u_name, dept_code, spec, lic, qual, exp, fee, room, days, timing in doctors_info:
        doc_user = users_map[u_name]
        d_prof = DoctorProfile(
            user_id=doc_user.id,
            department_id=depts_map[dept_code],
            specialization=spec,
            license_number=lic,
            qualification=qual,
            experience_years=exp,
            consultation_fee=fee,
            room_number=room,
            available_days=days,
            shift_timing=timing,
            is_available_today=True,
            bio=f"Distinguished physician with {exp} years of specialized clinical practice."
        )
        db.add(d_prof)

    # 5. Staff Profiles
    staff_info = [
        ("nurse.clara", "EMP-NRS-01", "Charge Nurse - Emergency Bay", "Morning", "Mon-Fri", "On-Duty", "BSN, RN, ACLS Certified"),
        ("nurse.david", "EMP-NRS-02", "Senior ICU Staff Nurse", "Night", "Tue-Sat", "On-Duty", "MSN, CCRN Certified"),
        ("receptionist.maya", "EMP-REC-01", "Front Desk Patient Concierge", "Morning", "Mon-Fri", "On-Duty", "Healthcare Administration BA"),
        ("pharma.elena", "EMP-PHR-01", "Chief Clinical Pharmacist", "Morning", "Mon-Fri", "On-Duty", "PharmD, BCPS"),
        ("lab.alex", "EMP-LAB-01", "Lead Medical Laboratory Scientist", "Morning", "Mon-Fri", "On-Duty", "MLS (ASCP)"),
        ("rad.kevin", "EMP-RAD-01", "Senior Radiologic Technologist", "Morning", "Mon-Fri", "On-Duty", "ARRT (R)(CT)(MR)"),
        ("acct.sophia", "EMP-ACC-01", "Hospital Financial Controller", "Morning", "Mon-Fri", "On-Duty", "CPA, Healthcare Finance"),
    ]
    for u_name, emp_id, title, shift, roster, status_str, qual in staff_info:
        s_user = users_map[u_name]
        s_prof = StaffProfile(
            user_id=s_user.id,
            employee_id=emp_id,
            job_title=title,
            shift=shift,
            duty_roster=roster,
            status=status_str,
            qualification=qual
        )
        db.add(s_prof)

    # 6. Wards, Rooms, Beds
    wards_config = [
        ("Intensive Care Unit (ICU)", "ICU", "ICU", "4th Floor", 4, 850.0, "Critical care equipped with mechanical ventilators and continuous hemodynamics"),
        ("General Ward A (Male)", "General", "GMED", "1st Floor", 6, 120.0, "Post-acute recovery general adult male medical ward"),
        ("General Ward B (Female)", "General", "GMED", "1st Floor", 6, 120.0, "Post-acute recovery general adult female medical ward"),
        ("Semi-Private Ward", "Semi-Private", "GMED", "2nd Floor", 4, 250.0, "Two-patient shared rooms with partition curtains and en-suite facilities"),
        ("Private Deluxe Suites", "Private", "SURG", "4th Floor", 4, 500.0, "Luxury single patient suites with dedicated nurse calling and guest lounge"),
        ("Pediatric Ward", "Pediatric", "PEDI", "2nd Floor", 4, 180.0, "Child-friendly monitored ward with parental recliner bedding"),
        ("Maternity Ward", "Maternity", "OBGY", "3rd Floor", 4, 280.0, "Birthing and postpartum recovery suites with neonatal bassinets"),
    ]
    all_beds = []
    for w_name, w_type, dept_code, floor, bed_count, rate, desc in wards_config:
        ward = Ward(
            name=w_name,
            ward_type=w_type,
            department_id=depts_map.get(dept_code),
            floor=floor,
            total_beds=bed_count,
            daily_rate=rate,
            description=desc,
            is_active=True
        )
        db.add(ward)
        db.flush()

        room_code = w_type[:3].upper() + "-10"
        room = Room(ward_id=ward.id, room_number=room_code, room_type=w_type, total_beds=bed_count, status="Active")
        db.add(room)
        db.flush()

        for b_idx in range(1, bed_count + 1):
            b_type = "ICU" if w_type == "ICU" else ("Electric" if w_type == "Private" else "Standard")
            bed = Bed(
                ward_id=ward.id,
                room_id=room.id,
                bed_number=f"B-{ward.id}{b_idx:02d}",
                bed_type=b_type,
                status="Available"
            )
            db.add(bed)
            db.flush()
            all_beds.append(bed)

    # 7. Patients (20 Realistic Multi-Department Clinical Patients)
    patient_records = [
        ("Johnathan", "Doe", "Male", date(1975, 4, 12), "O+", "Married", "+1 (555) 234-8901", "j.doe@example.com", "452 Maple Street, Medical District, NY", "Martha Doe", "+1 (555) 234-8902", "Spouse", "NAT-849201", "BlueCross BlueShield", "BCBS-994820", "Penicillin, Latex", "Hypertension, Hyperlipidemia", "Mild CAD diagnosed 2023, well-managed."),
        ("Eleanor", "Vance", "Female", date(1968, 9, 23), "A+", "Married", "+1 (555) 345-1209", "e.vance@example.com", "812 Willow Avenue, NY", "Thomas Vance", "+1 (555) 345-1210", "Spouse", "NAT-529103", "Aetna Health", "AET-332910", "Sulfa Drugs", "Type 2 Diabetes, Diabetic Retinopathy", "Insulin-dependent since 2018."),
        ("Michael", "Thorne", "Male", date(1959, 11, 4), "B-", "Widowed", "+1 (555) 456-7812", "m.thorne@example.com", "19 Elm Court, NY", "Sarah Thorne", "+1 (555) 456-7813", "Daughter", "NAT-710293", "Medicare Part B", "MED-881923", "None known", "Coronary Artery Disease, Stent Placement (2021)", "Post-PCI follow-up, reports occasional exertional dyspnea."),
        ("Sophia", "Al-Mansoor", "Female", date(1992, 2, 18), "O-", "Single", "+1 (555) 567-8923", "sophia.al@example.com", "104 Hudson Yards, Apt 14B, NY", "Farah Al-Mansoor", "+1 (555) 567-8924", "Mother", "NAT-992014", "Cigna Global", "CIG-771829", "Aspirin, NSAIDs", "Bronchial Asthma", "Exercise-induced bronchospasm treated with albuterol."),
        ("Liam", "O'Connor", "Male", date(2018, 6, 30), "A-", "Single", "+1 (555) 678-9034", "liam.parents@example.com", "73 Rosewood Lane, Queens, NY", "Patrick O'Connor", "+1 (555) 678-9035", "Father", "NAT-119283", "UnitedHealthcare", "UHC-449102", "None known", "Recurrent Tonsillitis", "Healthy developmental milestones, recent tonsil flare."),
        ("Grace", "Montgomery", "Female", date(1983, 8, 14), "AB+", "Married", "+1 (555) 789-0145", "g.montgomery@example.com", "308 Park Avenue, NY", "Richard Montgomery", "+1 (555) 789-0146", "Spouse", "NAT-663819", "Oxford Health", "OXF-558291", "Codeine", "Rheumatoid Arthritis, Raynaud's", "On biologic therapy, regular ESR/CRP monitoring."),
        ("Daniel", "Kim", "Male", date(1987, 12, 5), "B+", "Married", "+1 (555) 890-1256", "d.kim87@example.com", "219 Lexington Ave, NY", "Min-Ji Kim", "+1 (555) 890-1257", "Spouse", "NAT-338291", "Empire BlueCross", "EMP-119284", "None known", "L4-L5 Lumbar Disc Herniation", "S/P Physical therapy, acute sciatica pain."),
        ("Chloe", "Bennett", "Female", date(2001, 5, 20), "O+", "Single", "+1 (555) 901-2367", "c.bennett@example.com", "55 Greenwich Street, NY", "Laura Bennett", "+1 (555) 901-2368", "Mother", "NAT-882910", "Aetna Student Care", "AET-992014", "Peanuts, Shellfish", "Chronic Migraine with Aura", "Responsive to sumatriptan, occasional refractory episodes."),
        ("Marcus", "Brody", "Male", date(1964, 3, 15), "A+", "Married", "+1 (555) 012-3478", "m.brody@example.com", "670 Broadway, NY", "Cynthia Brody", "+1 (555) 012-3479", "Spouse", "NAT-447291", "Medicare Advantage", "MED-228190", "Iodine contrast dye", "Chronic Kidney Disease Stage 3b, Hypertension", "Baseline eGFR 38, avoid nephrotoxic agents."),
        ("Evelyn", "Zhang", "Female", date(1979, 7, 28), "AB-", "Married", "+1 (555) 123-4589", "e.zhang@example.com", "91 Fifth Avenue, NY", "Wei Zhang", "+1 (555) 123-4590", "Spouse", "NAT-551928", "UnitedHealthcare", "UHC-881920", "None known", "Hashimoto's Thyroiditis", "Maintained euthyroid on levothyroxine 88mcg."),
        ("Samuel", "Jackson", "Male", date(1995, 10, 11), "O+", "Single", "+1 (555) 234-5690", "sam.j@example.com", "14 Broome Street, NY", "Marcus Jackson", "+1 (555) 234-5691", "Brother", "NAT-994812", "MetroPlus Gold", "MET-339102", "None known", "Right Tibial Shaft Fracture (Acute)", "Skateboarding accident, post-reduction cast."),
        ("Hannah", "Schmidt", "Female", date(1990, 1, 17), "A-", "Married", "+1 (555) 345-6701", "hannah.s@example.com", "88 Central Park West, NY", "Oliver Schmidt", "+1 (555) 345-6702", "Spouse", "NAT-228194", "BlueCross BlueShield", "BCBS-661829", "Amoxicillin", "Primigravida (34 Weeks Gestation)", "Routine third trimester prenatal monitoring."),
        ("David", "Rossi", "Male", date(1972, 8, 9), "B+", "Divorced", "+1 (555) 456-7819", "d.rossi@example.com", "410 Columbus Ave, NY", "Marco Rossi", "+1 (555) 456-7820", "Son", "NAT-774910", "Oscar Health", "OSC-881920", "Ciprofloxacin", "Acute Appendicitis (Post-Laparoscopic)", "Day 2 post-op, recovering well in surgical ward."),
        ("Maya", "Lin", "Female", date(2003, 11, 29), "O+", "Single", "+1 (555) 567-8930", "m.lin03@example.com", "770 Washington Sq, NY", "Helen Lin", "+1 (555) 567-8931", "Mother", "NAT-339102", "NYU Student Plan", "STU-551928", "Dust Mites, Pollen", "Moderate Persistent Allergic Rhinitis", "On fluticasone nasal spray and cetirizine."),
        ("Arthur", "Pendelton", "Male", date(1952, 6, 22), "A+", "Widowed", "+1 (555) 678-9041", "arthur.pen@example.com", "12 Roosevelt Island, NY", "Charles Pendelton", "+1 (555) 678-9042", "Son", "NAT-118294", "Medicare Part A+B", "MED-551920", "None known", "Congestive Heart Failure (NYHA Class II)", "EF 35%, on sacubitril/valsartan and carvedilol."),
        ("Isabella", "Martinez", "Female", date(1997, 4, 3), "B-", "Single", "+1 (555) 789-0152", "bella.m@example.com", "230 E 34th St, NY", "Carlos Martinez", "+1 (555) 789-0153", "Father", "NAT-661928", "Cigna Select", "CIG-991823", "Erythromycin", "Community-Acquired Lobar Pneumonia", "Inpatient receiving IV ceftriaxone and azithromycin."),
        ("Lucas", "Wright", "Male", date(1989, 9, 14), "O+", "Married", "+1 (555) 890-1263", "lucas.w@example.com", "512 Chelsea Piers, NY", "Jessica Wright", "+1 (555) 890-1264", "Spouse", "NAT-881923", "UnitedHealthcare", "UHC-771829", "None known", "Anterior Cruciate Ligament (ACL) Tear", "Right knee sports injury, scheduled for reconstruction."),
        ("Olivia", "Taylor", "Female", date(1994, 12, 19), "AB+", "Single", "+1 (555) 901-2374", "olivia.t@example.com", "34 Tribeca St, NY", "Henry Taylor", "+1 (555) 901-2375", "Father", "NAT-449102", "Aetna PPO", "AET-118293", "None known", "Microcytic Iron-Deficiency Anemia", "Hemoglobin 9.2 g/dL, started on oral iron supplementation."),
        ("Ethan", "Walker", "Male", date(2005, 7, 8), "A+", "Single", "+1 (555) 012-3485", "ethan.w@example.com", "90 Battery Park City, NY", "Karen Walker", "+1 (555) 012-3486", "Mother", "NAT-229104", "Empire BCBS", "EMP-881920", "Topical Neomycin", "Moderate Atopic Dermatitis", "Eczematous patches on flexural surfaces."),
        ("Amelia", "Harris", "Female", date(1986, 2, 25), "O-", "Married", "+1 (555) 123-4596", "amelia.h@example.com", "620 Greenwich Ave, NY", "Benjamin Harris", "+1 (555) 123-4597", "Spouse", "NAT-771829", "Humana Choice", "HUM-448190", "None known", "Acute Viral Gastroenteritis", "Resolved dehydration, tolerating oral rehydration fluids."),
    ]
    patients_list = []
    for idx, (first, last, gender, dob, bg, ms, ph, em, addr, ec_name, ec_ph, ec_rel, nid, ins_prov, ins_pol, allergies, chronic, hist) in enumerate(patient_records, start=1):
        pat_id_str = f"VN-PAT-2026-{idx:04d}"
        status_str = "Inpatient" if idx in [1, 2, 13, 16] else "Active"
        p = Patient(
            patient_id=pat_id_str,
            first_name=first,
            last_name=last,
            gender=gender,
            date_of_birth=dob,
            blood_group=bg,
            marital_status=ms,
            phone=ph,
            email=em,
            address=addr,
            emergency_contact_name=ec_name,
            emergency_contact_phone=ec_ph,
            emergency_contact_relation=ec_rel,
            national_id=nid,
            insurance_provider=ins_prov,
            insurance_policy_no=ins_pol,
            allergies=allergies,
            chronic_conditions=chronic,
            medical_history_summary=hist,
            status=status_str
        )
        db.add(p)
        db.flush()
        patients_list.append(p)

    # 8. Inpatient Admissions for 4 patients to populate the Bed Matrix
    # Bed 0 (ICU), Bed 4 (General Male), Bed 10 (General Female), Bed 16 (Private)
    admitted_patients_data = [
        (patients_list[0], all_beds[0], users_map["dr.sarah"], "Acute Coronary Syndrome, NSTEMI", "Non-ST Elevation Myocardial Infarction", "Serious"),
        (patients_list[1], all_beds[4], users_map["dr.james"], "Diabetic Ketoacidosis, Hyperglycemic Crisis", "Type 2 DKA with electrolyte imbalance", "Stable"),
        (patients_list[12], all_beds[16], users_map["dr.alyssa"], "Complicated Acute Appendicitis", "Post-laparoscopic appendectomy recovery", "Stable"),
        (patients_list[15], all_beds[10], users_map["dr.sarah"], "Severe Community-Acquired Pneumonia", "Left lower lobe bacterial consolidation", "Stable"),
    ]
    for idx, (pat, bed, doc, reason, diag, cond) in enumerate(admitted_patients_data, start=1):
        adm = Admission(
            admission_number=f"VN-ADM-2026-{idx:04d}",
            patient_id=pat.id,
            doctor_id=doc.id,
            ward_id=bed.ward_id,
            room_id=bed.room_id,
            bed_id=bed.id,
            admission_date=now - timedelta(days=idx),
            admission_reason=reason,
            diagnosis=diag,
            condition_at_admission=cond,
            status="Admitted"
        )
        db.add(adm)
        db.flush()
        bed.status = "Occupied"
        bed.current_admission_id = adm.id

    # 9. Appointments (Today, Past, Upcoming)
    doc_keys = ["dr.sarah", "dr.james", "dr.emily", "dr.robert", "dr.alyssa"]
    times = ["09:00 AM", "09:30 AM", "10:15 AM", "11:00 AM", "11:45 AM", "02:00 PM", "02:30 PM", "03:15 PM"]
    apt_count = 1
    for day_offset in [-2, -1, 0, 1, 2]:
        apt_date = today + timedelta(days=day_offset)
        for i in range(4):
            pat = patients_list[(apt_count + i * 3) % len(patients_list)]
            doc_key = doc_keys[(i + day_offset) % len(doc_keys)]
            doc_user = users_map[doc_key]
            
            if day_offset < 0:
                apt_status = "Completed"
            elif day_offset == 0:
                apt_status = ["Waiting", "Confirmed", "In-Consultation", "Scheduled"][i % 4]
            else:
                apt_status = "Scheduled"
                
            apt = Appointment(
                appointment_number=f"VN-APT-2026-{apt_count:04d}",
                patient_id=pat.id,
                doctor_id=doc_user.id,
                department_id=doc_user.department_id,
                appointment_date=apt_date,
                appointment_time=times[(i * 2 + day_offset) % len(times)],
                appointment_type="Consultation" if i % 2 == 0 else "Follow-up",
                status=apt_status,
                symptoms="Follow-up consultation, medication titration and routine symptom check",
                consultation_notes="Patient assessed. Vitals stable. Continue prescribed regimen." if apt_status == "Completed" else None,
                fee=150.0 if doc_key == "dr.sarah" else 120.0
            )
            db.add(apt)
            apt_count += 1

    # 10. EMR Records (Rich clinical histories)
    emr_cases = [
        (patients_list[0], users_map["dr.sarah"], "Substernal chest tightness radiating to left shoulder on exertion", "138/88", 82, 98.4, 97, 18, 84.5, 178.0, 26.7, "I20.9", "Angina Pectoris, Unspecified", "EKG demonstrates subtle T-wave inversions in leads V4-V6. Cardiac enzymes ordered.", "Initiate Aspirin 81mg PO daily, Atorvastatin 40mg QHS, Metoprolol Tartrate 25mg BID. Schedule outpatient stress echocardiogram.", today + timedelta(days=14)),
        (patients_list[1], users_map["dr.james"], "Intermittent bilateral foot numbness, 'pins and needles' sensation worse at night", "126/80", 74, 98.6, 99, 16, 72.0, 165.0, 26.4, "E11.40", "Type 2 Diabetes with Diabetic Neuropathy", "Monofilament exam confirms decreased vibratory and pinprick sensation over bilateral halluces. HbA1c 8.4%.", "Optimize glycemic control. Prescribed Pregabalin 75mg QHS for neuropathic discomfort. Podiatry referral submitted.", today + timedelta(days=30)),
        (patients_list[3], users_map["dr.emily"], "Nocturnal dry cough and wheezing triggered by cold air exposure", "118/76", 78, 98.6, 98, 16, 58.0, 168.0, 20.5, "J45.40", "Moderate Persistent Asthma without Exacerbation", "Bilateral expiratory wheezes cleared with bronchodilator trial. Peak flow 380 L/min.", "Albuterol HFA 90mcg 2 puffs PRN bronchospasm. Fluticasone propionate 110mcg 1 puff BID daily. Asthma Action Plan provided.", today + timedelta(days=60)),
        (patients_list[6], users_map["dr.robert"], "Severe low back pain radiating down right posterior thigh to lateral calf", "130/84", 80, 98.8, 98, 16, 88.0, 182.0, 26.6, "M51.16", "Intervertebral Disc Disorder with Radiculopathy, Lumbar Region", "Positive Straight Leg Raise test right lower extremity at 45 degrees. Decreased right Achilles tendon reflex (1+).", "Oral methylprednisolone dose pack. Lumbar spine MRI scheduled. Avoid heavy lifting and begin core stabilization PT.", today + timedelta(days=14)),
    ]
    for pat, doc, cc, bp, hr, temp, spo2, rr, wt, ht, bmi, icd, diag_desc, notes, plan, fu_date in emr_cases:
        emr = EMRRecord(
            patient_id=pat.id,
            doctor_id=doc.id,
            visit_date=now - timedelta(days=2),
            chief_complaint=cc,
            symptoms="Detailed history taken. Clinical review completed.",
            vital_bp=bp,
            vital_hr=hr,
            vital_temp=temp,
            vital_spo2=spo2,
            vital_respiratory=rr,
            vital_weight=wt,
            vital_height=ht,
            vital_bmi=bmi,
            diagnosis_icd=icd,
            diagnosis_description=diag_desc,
            clinical_notes=notes,
            treatment_plan=plan,
            follow_up_date=fu_date
        )
        db.add(emr)

    # 11. OPD Queue Tokens for Today
    for idx, pat in enumerate(patients_list[3:8], start=1):
        opd = OPDQueue(
            token_number=f"OPD-GMED-{idx:02d}",
            patient_id=pat.id,
            department_id=depts_map["GMED"],
            doctor_id=users_map["dr.sarah"].id if idx % 2 == 0 else users_map["dr.james"].id,
            check_in_time=now - timedelta(minutes=idx * 20),
            status=["Waiting", "Called", "In-Consultation", "Waiting", "Completed"][idx - 1],
            priority="Urgent" if idx == 1 else "Normal",
            vitals_checked=idx > 1,
            estimated_wait_minutes=idx * 12
        )
        db.add(opd)

    # 12. Emergency Cases (Trauma / Acute Care)
    emergency_cases = [
        ("David Vance", 48, "Male", "Level 1 - Resuscitation", "Ambulance", "Severe blunt polytrauma following motor vehicle collision with hypotensive shock", "ER-Resus-01", "BP: 80/50, HR: 128, SpO2: 91%", "Triage", "Massive transfusion protocol initiated. Trauma surgery team at bedside."),
        ("Helena Rostova", 62, "Female", "Level 2 - Emergent", "Ambulance", "Acute crushing retrosternal chest pain with diaphoresis and ST elevations", "ER-Bay-02", "BP: 165/100, HR: 98, SpO2: 95%", "In-Bed", "Cath lab activated for emergent coronary angiography."),
        ("Brian Kowalski", 35, "Male", "Level 3 - Urgent", "Walk-in", "Right lower quadrant abdominal rebound tenderness with fever (102.1F)", "ER-Bay-03", "BP: 122/80, HR: 90, SpO2: 99%", "In-Treatment", "CT abdomen with IV contrast ordered. IV hydration started."),
        ("Grace Kelly", 24, "Female", "Level 4 - Less Urgent", "Walk-in", "Deep right forearm laceration from broken glass requiring layered suture repair", "ER-Suture-01", "BP: 118/72, HR: 76, SpO2: 100%", "In-Bed", "Neurovascular intact. Wound irrigation underway."),
        ("Todd Adams", 52, "Male", "Level 5 - Non-Urgent", "Walk-in", "Chronic shoulder strain flare-up, requests medication refill", "ER-FastTrack-01", "BP: 125/82, HR: 72, SpO2: 99%", "In-Bed", "Referred to outpatient sports medicine clinic."),
    ]
    for idx, (p_name, p_age, p_gender, triage, arr_mode, cc, bed_no, vitals, emg_status, notes) in enumerate(emergency_cases, start=1):
        emg = EmergencyCase(
            emergency_number=f"VN-EMG-2026-{idx:04d}",
            patient_name=p_name,
            patient_age=p_age,
            patient_gender=p_gender,
            triage_level=triage,
            arrival_mode=arr_mode,
            chief_complaint=cc,
            assigned_doctor_id=users_map["dr.sarah"].id if idx in [1, 2] else users_map["dr.alyssa"].id,
            assigned_nurse_id=users_map["nurse.clara"].id,
            bed_number=bed_no,
            vitals_summary=vitals,
            status=emg_status,
            notes=notes,
            arrival_time=now - timedelta(hours=idx)
        )
        db.add(emg)

    # 13. Laboratory Test Catalog & Active Lab Orders
    lab_tests_data = [
        ("CBC", "Complete Blood Count with Differential", "Hematology", 45.0, "WBC: 4.5-11.0, Hb: 12.0-17.5", "10^3/uL", 2, "Whole Blood EDTA"),
        ("LFT", "Comprehensive Liver Function Panel", "Biochemistry", 65.0, "ALT: 7-56, AST: 10-40, Bili: 0.1-1.2", "U/L", 4, "Serum Gold Top"),
        ("RFT", "Renal Function & Electrolytes (BMP)", "Biochemistry", 55.0, "Creatinine: 0.7-1.3, BUN: 7-20", "mg/dL", 3, "Serum Gold Top"),
        ("LIPID", "Fasting Lipid Profile", "Biochemistry", 60.0, "Total Chol < 200, LDL < 100, HDL > 50", "mg/dL", 4, "Serum Gold Top"),
        ("HBA1C", "Hemoglobin A1c Glycated Blood Test", "Biochemistry", 50.0, "Normal < 5.7%, Prediabetes 5.7-6.4%", "%", 2, "Whole Blood EDTA"),
        ("TROP-I", "High-Sensitivity Cardiac Troponin I", "Biochemistry", 95.0, "< 0.04 ng/mL", "ng/mL", 1, "Plasma Heparin Green Top"),
        ("THYROID", "Thyroid Stimulating Hormone (TSH)", "Endocrinology", 55.0, "0.45 - 4.50 uIU/mL", "uIU/mL", 4, "Serum Gold Top"),
        ("COVID-PCR", "SARS-CoV-2 RT-PCR Molecular Assay", "Microbiology", 75.0, "Negative / Not Detected", "Qualitative", 6, "Nasopharyngeal Swab"),
        ("URINE-AN", "Automated Urinalysis with Microscopy", "Pathology", 30.0, "Clear, Protein Neg, Glucose Neg", "Visual", 1, "Clean Catch Urine"),
    ]
    lab_tests_map = {}
    for code, name, cat, price, ref, units, tat, sample in lab_tests_data:
        t = LabTestCatalog(test_code=code, test_name=name, category=cat, price=price, normal_range=ref, units=units, turnaround_hours=tat, sample_type=sample, is_active=True)
        db.add(t)
        db.flush()
        lab_tests_map[code] = t

    # Lab Orders
    for idx, pat in enumerate(patients_list[:5], start=1):
        ord_num = f"VN-LAB-2026-{idx:04d}"
        lab_ord = LabOrder(
            order_number=ord_num,
            patient_id=pat.id,
            doctor_id=users_map["dr.sarah"].id,
            order_date=now - timedelta(days=idx),
            priority="Urgent" if idx == 1 else "Routine",
            status="Completed" if idx > 2 else "Processing",
            total_amount=165.0,
            notes="Routine diagnostic evaluation"
        )
        db.add(lab_ord)
        db.flush()

        test_codes_to_run = ["CBC", "RFT", "LIPID"] if idx % 2 == 0 else ["CBC", "HBA1C"]
        for code in test_codes_to_run:
            test_obj = lab_tests_map[code]
            is_abn = (idx == 2 and code == "HBA1C") or (idx == 1 and code == "CBC")
            res_val = "8.4" if (code == "HBA1C" and is_abn) else ("13.8" if code == "HBA1C" else ("WBC: 14.2 (High)" if is_abn else "Normal (WBC: 7.2, Hb: 14.1)"))
            res = LabResult(
                order_id=lab_ord.id,
                test_id=test_obj.id,
                patient_id=pat.id,
                parameter_name=test_obj.test_name,
                measured_value=res_val,
                unit=test_obj.units,
                reference_range=test_obj.normal_range,
                is_abnormal=is_abn,
                flag="High" if is_abn else "Normal",
                status="Completed" if idx > 2 else "Pending",
                sample_collected_at=now - timedelta(days=idx, hours=2),
                resulted_at=now - timedelta(days=idx) if idx > 2 else None,
                technician_id=users_map["lab.alex"].id if idx > 2 else None,
                remarks="Clinically correlate with medication regimen" if is_abn else "Unremarkable findings"
            )
            db.add(res)

    # 14. Pharmacy Formulary & Inventory Batches
    medicines_data = [
        ("AMOX-500", "Amoxicillin 500mg", "Amoxicillin", "Amoxil", "Antibiotic", "Capsule", "500mg", 18.50, 40),
        ("AZITH-250", "Azithromycin 250mg", "Azithromycin", "Zithromax", "Antibiotic", "Tablet", "250mg", 24.00, 30),
        ("ATORV-40", "Atorvastatin 40mg", "Atorvastatin Calcium", "Lipitor", "Antihypertensive", "Tablet", "40mg", 32.00, 50),
        ("METF-850", "Metformin 850mg", "Metformin HCl", "Glucophage", "Antidiabetic", "Tablet", "850mg", 14.00, 60),
        ("LISIN-20", "Lisinopril 20mg", "Lisinopril", "Zestril", "Antihypertensive", "Tablet", "20mg", 16.50, 45),
        ("AMLO-10", "Amlodipine 10mg", "Amlodipine Besylate", "Norvasc", "Antihypertensive", "Tablet", "10mg", 15.00, 50),
        ("PARA-650", "Paracetamol 650mg", "Acetaminophen", "Tylenol Extra Strength", "Analgesic", "Tablet", "650mg", 8.00, 100),
        ("IBUP-400", "Ibuprofen 400mg", "Ibuprofen", "Advil", "Analgesic", "Tablet", "400mg", 9.50, 80),
        ("OMEP-20", "Omeprazole 20mg DR", "Omeprazole", "Prilosec", "Gastrointestinal", "Capsule", "20mg", 22.00, 50),
        ("ALBUT-HFA", "Albuterol Inhaler 90mcg", "Albuterol Sulfate", "ProAir HFA", "Respiratory", "Inhaler", "90mcg/actuation", 45.00, 25),
        ("CEFTR-1G", "Ceftriaxone IV 1g Vial", "Ceftriaxone Sodium", "Rocephin", "Antibiotic", "Injection", "1g Powder for Solution", 38.00, 20),
        ("PANTO-40", "Pantoprazole IV 40mg", "Pantoprazole Sodium", "Protonix IV", "Gastrointestinal", "Injection", "40mg Vial", 28.00, 30),
        ("INS-GLAR", "Insulin Glargine 100 U/mL", "Insulin Glargine", "Lantus SoloStar", "Antidiabetic", "Injection", "3mL Pen", 78.00, 15),
    ]
    meds_list = []
    for code, name, gen, brand, cat, form, str_val, price, reorder in medicines_data:
        m = MedicineCatalog(
            medicine_code=code,
            name=name,
            generic_name=gen,
            brand=brand,
            category=cat,
            dosage_form=form,
            strength=str_val,
            unit_price=price,
            reorder_level=reorder,
            requires_prescription=True,
            is_active=True
        )
        db.add(m)
        db.flush()
        meds_list.append(m)

        # Healthy batch
        b1 = MedicineBatch(
            medicine_id=m.id,
            batch_number=f"BAT-2025-{m.id:02d}A",
            expiry_date=today + timedelta(days=360),
            quantity_in_stock=150,
            unit_cost=round(price * 0.55, 2),
            purchase_date=today - timedelta(days=30),
            supplier_name="Medix Global Pharma Corp",
            is_expired=False
        )
        db.add(b1)

        # Low stock / near expiry demo triggers for specific medicines
        if code == "INS-GLAR":
            # Low stock trigger
            b1.quantity_in_stock = 8  # Below reorder level of 15!
        elif code == "CEFTR-1G":
            # Near expiry trigger: expires in 45 days!
            b2 = MedicineBatch(
                medicine_id=m.id,
                batch_number=f"BAT-EXP-NEAR-{m.id}",
                expiry_date=today + timedelta(days=45),
                quantity_in_stock=24,
                unit_cost=round(price * 0.50, 2),
                supplier_name="Apex Healthcare Bio",
                is_expired=False
            )
            db.add(b2)

    # 15. Prescriptions & Dispense Records
    for idx, pat in enumerate(patients_list[:4], start=1):
        rx = Prescription(
            prescription_number=f"VN-RX-2026-{idx:04d}",
            patient_id=pat.id,
            doctor_id=users_map["dr.sarah"].id,
            issue_date=now - timedelta(days=idx),
            status="Fully_Dispensed" if idx == 1 else "Prescribed",
            notes="Take strictly with food. Complete the full course."
        )
        db.add(rx)
        db.flush()

        rx_item = PrescriptionItem(
            prescription_id=rx.id,
            medicine_id=meds_list[0].id,
            dosage="1 capsule",
            frequency="TDS (Every 8 hours)",
            duration="7 days",
            instructions="With full glass of water after food",
            quantity_prescribed=21,
            quantity_dispensed=21 if idx == 1 else 0,
            status="Dispensed" if idx == 1 else "Pending"
        )
        db.add(rx_item)
        db.flush()

        if idx == 1:
            disp = DispenseRecord(
                prescription_id=rx.id,
                prescription_item_id=rx_item.id,
                medicine_id=meds_list[0].id,
                batch_id=meds_list[0].batches[0].id,
                pharmacist_id=users_map["pharma.elena"].id,
                quantity_dispensed=21,
                unit_price=meds_list[0].unit_price,
                total_amount=round(meds_list[0].unit_price * 21, 2),
                dispensed_at=now - timedelta(days=1)
            )
            db.add(disp)

    # 16. Radiology Imaging Catalog & Requests
    rad_catalog_data = [
        ("RAD-XR-CHEST", "Digital Chest Radiograph (PA & Lateral)", "X-Ray", 95.0, "Thorax / Chest", "Remove metal jewelry and wear hospital gown", 2),
        ("RAD-CT-BRAIN", "Non-Contrast Brain & Head CT Scan", "CT Scan", 350.0, "Head / Cranium", "No special fasting required for non-contrast", 4),
        ("RAD-MRI-SPINE", "Lumbar Spine MRI with Contrast", "MRI", 650.0, "Spine / Lumbar", "NPO 4 hours prior; screen for pacemaker/ferrous implants", 6),
        ("RAD-USG-ABDOM", "Whole Abdomen & Pelvis Ultrasound", "Ultrasound", 180.0, "Abdomen", "Fasting 6 hours; full urinary bladder required", 3),
        ("RAD-ECHO-2D", "Transthoracic 2D Doppler Echocardiogram", "Echocardiogram", 240.0, "Heart", "Wear comfortable two-piece clothing", 3),
    ]
    rad_map = {}
    for code, name, mod, price, bp, prep, tat in rad_catalog_data:
        r = RadiologyCatalog(code=code, name=name, modality=mod, price=price, body_part=bp, preparation_instructions=prep, turnaround_hours=tat, is_active=True)
        db.add(r)
        db.flush()
        rad_map[code] = r

    for idx, pat in enumerate(patients_list[:3], start=1):
        rad_req = RadiologyRequest(
            request_number=f"VN-RAD-2026-{idx:04d}",
            patient_id=pat.id,
            doctor_id=users_map["dr.sarah"].id,
            test_id=rad_map["RAD-XR-CHEST"].id if idx == 1 else rad_map["RAD-CT-BRAIN"].id,
            request_date=now - timedelta(days=idx),
            scheduled_date=now - timedelta(days=idx, hours=-2),
            priority="Routine",
            clinical_indication="Persistent cough and exertional dyspnea" if idx == 1 else "Acute onset severe headache with visual aura",
            status="Completed" if idx == 1 else "Requested",
            radiologist_id=users_map["rad.kevin"].id if idx == 1 else None,
            findings="The cardiothoracic ratio is normal. Lung fields are clear of focal consolidation or pleural effusion. Osseous structures unremarkable." if idx == 1 else None,
            impression="No acute cardiopulmonary pathology identified." if idx == 1 else None,
            reported_at=now - timedelta(days=1) if idx == 1 else None
        )
        db.add(rad_req)

    # 17. Invoices & Payments (Comprehensive Billing)
    for idx, pat in enumerate(patients_list[:6], start=1):
        inv_total = 450.0 * idx
        paid = inv_total if idx in [1, 2] else (200.0 if idx == 3 else 0.0)
        bal = round(inv_total - paid, 2)
        inv_status = "Paid" if bal == 0.0 else ("Partially_Paid" if paid > 0 else "Issued")
        
        inv = Invoice(
            invoice_number=f"VN-INV-2026-{idx:04d}",
            patient_id=pat.id,
            subtotal=inv_total,
            discount_amount=0.0,
            discount_percent=0.0,
            tax_amount=round(inv_total * 0.05, 2),
            tax_percent=5.0,
            insurance_covered=100.0 if idx > 2 else 0.0,
            grand_total=inv_total,
            paid_amount=paid,
            balance_amount=bal,
            status=inv_status,
            issue_date=today - timedelta(days=idx * 2),
            due_date=today + timedelta(days=14),
            notes="Standard hospital outpatient/inpatient billing"
        )
        db.add(inv)
        db.flush()

        # Line items
        item1 = InvoiceItem(
            invoice_id=inv.id,
            item_type="Consultation",
            description="Specialist Physician Consultation",
            quantity=1,
            unit_price=150.0,
            total_price=150.0
        )
        item2 = InvoiceItem(
            invoice_id=inv.id,
            item_type="Lab_Test",
            description="Diagnostic Blood and Chemistry Panels",
            quantity=1,
            unit_price=inv_total - 150.0,
            total_price=inv_total - 150.0
        )
        db.add(item1)
        db.add(item2)

        if paid > 0:
            pay = Payment(
                payment_number=f"VN-PAY-2026-{idx:04d}",
                invoice_id=inv.id,
                patient_id=pat.id,
                amount_paid=paid,
                payment_method="Credit Card" if idx == 1 else "Insurance Claim",
                payment_date=now - timedelta(days=idx),
                transaction_reference=f"TXN-CHASE-{idx}89234",
                received_by=users_map["acct.sophia"].id,
                receipt_number=f"VN-RCP-2026-{idx:04d}",
                notes="Receipt verified and cleared."
            )
            db.add(pay)

    # 18. Suppliers, Medical Inventory, and Equipment
    sup1 = Supplier(
        name="Medix Global Pharmaceuticals",
        code="SUP-MEDIX",
        contact_person="Arthur Pendelton",
        phone="+1 (800) 441-2910",
        email="orders@medixglobal.com",
        address="100 Pharma Way, Industrial Park, NJ",
        payment_terms="Net 30",
        rating=4.9,
        is_active=True
    )
    sup2 = Supplier(
        name="Apex Surgical Instruments & Biologics",
        code="SUP-APEX",
        contact_person="Clara Oswald",
        phone="+1 (800) 552-8921",
        email="sales@apexsurgical.com",
        address="55 MedTech Blvd, Cambridge, MA",
        payment_terms="Net 45",
        rating=4.8,
        is_active=True
    )
    db.add(sup1)
    db.add(sup2)
    db.flush()

    inv_items = [
        ("INV-GLV-NIT", "Sterile Nitrile Examination Gloves (Box of 100)", "PPE", "Box", 450, 100, 150, 12.50, "Rack A-01", sup1.id),
        ("INV-MSK-N95", "Particulate N95 Respirator Masks (Box of 50)", "PPE", "Box", 280, 80, 120, 28.00, "Rack A-02", sup1.id),
        ("INV-SYR-10ML", "Single-Use 10mL Luer-Lock Syringes (Pack of 100)", "Consumables", "Pack", 320, 100, 150, 15.00, "Rack B-03", sup2.id),
        ("INV-IV-CAN20", "IV Cannula 20G with Injection Port (Box of 50)", "Consumables", "Box", 190, 60, 90, 22.00, "Rack B-04", sup2.id),
        ("INV-SUT-VIC40", "Vicryl 4-0 Absorbable Sutures with Needle", "Surgical Supplies", "Box", 85, 30, 50, 65.00, "Surgical Store Room", sup2.id),
        ("INV-DEF-PADS", "Automated Defibrillator Adult Electrode Pads", "Diagnostic Supplies", "Pack", 18, 10, 25, 45.00, "Emergency Crash Cart", sup2.id),
    ]
    for code, name, cat, uom, curr, min_stk, reorder, cost, rack, s_id in inv_items:
        i_item = InventoryItem(
            item_code=code,
            name=name,
            category=cat,
            unit_of_measure=uom,
            current_stock=curr,
            minimum_stock=min_stk,
            reorder_level=reorder,
            unit_cost=cost,
            location_rack=rack,
            supplier_id=s_id,
            is_active=True
        )
        db.add(i_item)

    equipment_data = [
        ("EQP-CARD-001", "Philips Epiq 7G Cardiac Ultrasound System", "Epiq 7G", "SN-PH-881920", depts_map["CARD"], today - timedelta(days=400), today + timedelta(days=330), today - timedelta(days=30), today + timedelta(days=60), "Operational", "Echo Lab 304"),
        ("EQP-RADI-001", "Siemens Magnetom Vida 3.0T MRI Scanner", "Magnetom Vida", "SN-SM-994821", depts_map["RADI"], today - timedelta(days=600), today + timedelta(days=480), today - timedelta(days=15), today + timedelta(days=75), "Operational", "MRI Suite B1"),
        ("EQP-ICU-001", "Hamilton-G5 High-End Mechanical Ventilator", "Hamilton-G5", "SN-HG-331902", depts_map["ICU"], today - timedelta(days=200), today + timedelta(days=530), today - timedelta(days=10), today + timedelta(days=80), "Operational", "ICU Room 401"),
        ("EQP-SURG-001", "Karl Storz 4K Laparoscopic Imaging Tower", "Image1 S 4K", "SN-KS-551928", depts_map["SURG"], today - timedelta(days=300), today + timedelta(days=430), today - timedelta(days=20), today + timedelta(days=70), "Operational", "OR Suite 3"),
    ]
    for tag, name, model, sn, d_id, p_date, w_exp, l_maint, n_maint, eq_status, loc in equipment_data:
        eq = Equipment(
            asset_tag=tag,
            name=name,
            model=model,
            serial_number=sn,
            department_id=d_id,
            purchase_date=p_date,
            warranty_expiry=w_exp,
            last_maintenance_date=l_maint,
            next_maintenance_date=n_maint,
            status=eq_status,
            location_room=loc
        )
        db.add(eq)

    # 19. Hospital Settings (Sri Lanka defaults)
    settings_data = [
        ("hospital_name", "VitaNex Demonstration Hospital", "Branding", "Demonstration hospital name"),
        ("hospital_address", "Sri Lanka", "Contact", "Enter the hospital street address, city, district and province"),
        ("hospital_phone", "+94", "Contact", "Enter the hospital phone number in Sri Lankan international format"),
        ("hospital_email", "support@vitanex-hms.demo", "Contact", "Demonstration contact email; replace with an owned hospital address"),
        ("hospital_website", "", "Contact", "Hospital website URL"),
        ("hospital_tagline", "Smarter Care. Connected Health.", "Branding", "Hospital tagline"),
        ("hospital_registration_number", "", "Governance", "Enter the verified registration number issued by the relevant Sri Lankan authority"),
        ("working_hours_start", "00:00", "Operations", "24-hour hospital operations start time"),
        ("working_hours_end", "23:59", "Operations", "24-hour hospital operations end time"),
        ("appointment_duration_minutes", "15", "Operations", "Default appointment slot duration in minutes"),
        ("max_appointments_per_doctor", "40", "Operations", "Configurable appointment capacity per doctor per day"),
        ("emergency_contact", "1990 (Suwa Seriya national ambulance service)", "Contact", "Sri Lanka national pre-hospital ambulance hotline; not the hospital switchboard"),
        ("bed_occupancy_alert_threshold", "85", "Operations", "Alert threshold percentage for bed occupancy"),
        ("country", "Sri Lanka", "Localization", "Hospital operating country"),
        ("currency", "LKR", "Localization", "ISO 4217 currency code"),
        ("currency_symbol", "Rs.", "Localization", "Sri Lankan Rupee display symbol"),
        ("timezone", "Asia/Colombo", "Localization", "Sri Lanka Standard Time timezone"),
        ("date_format", "DD/MM/YYYY", "Localization", "Sri Lankan date display format"),
        ("language", "en", "Localization", "Default UI language; Sinhala and Tamil translations are not yet available"),
        ("email_notifications_enabled", "false", "Notifications", "Email notifications disabled until a provider is configured"),
        ("sms_notifications_enabled", "false", "Notifications", "SMS notifications disabled until a Sri Lankan SMS provider is configured"),
        ("appointment_reminder_hours", "24", "Notifications", "Hours before an appointment to send a reminder"),
        ("low_stock_alert_threshold", "10", "Notifications", "Default low stock alert threshold"),
        ("near_expiry_alert_days", "30", "Notifications", "Days before expiry to trigger an alert"),
    ]
    for key, val, cat, desc in settings_data:
        h_set = HospitalSetting(setting_key=key, setting_value=val, category=cat, description=desc)
        db.add(h_set)

    # 20. In-App Notifications
    notifications_data = [
        (None, "Low Stock Alert: Insulin Glargine", "Inventory for Insulin Glargine has dropped to 8 units (Threshold: 15). Reorder required immediately.", "pharmacy", "warning"),
        (None, "Near Expiry Alert: Ceftriaxone IV 1g", "Batch BAT-EXP-NEAR-11 expires in 45 days. Prioritize dispensing.", "pharmacy", "warning"),
        (users_map["dr.sarah"].id, "STAT Lab Alert: Johnathan Doe (VN-PAT-2026-001)", "High-sensitivity Troponin result flagged critical: 0.12 ng/mL.", "lab", "critical"),
        (None, "Bed Matrix Alert: ICU Capacity at 75%", "Intensive Care Unit has only 1 available bed remaining. Prepare step-down transfers.", "emergency", "urgent"),
        (users_map["acct.sophia"].id, "Invoice Overdue: Michael Thorne", "Invoice VN-INV-2026-0003 ($1,350.00) has an outstanding balance of $1,150.00.", "billing", "info"),
    ]
    for u_id, title, msg, n_type, prio in notifications_data:
        notif = Notification(
            user_id=u_id,
            title=title,
            message=msg,
            notification_type=n_type,
            priority=prio,
            is_read=False,
            created_at=now - timedelta(minutes=15)
        )
        db.add(notif)

    # 21. Audit Logs
    audit_data = [
        ("admin@vitanex-hms.health", "super_admin", "INITIALIZE_SYSTEM", "System", "VN-HMS-001", "System initialized with production configuration and role matrix"),
        ("sarah.lin@vitanex-hms.health", "doctor", "CONSULTATION_NOTE", "EMR", "VN-PAT-2026-0001", "Filed clinical consultation notes and ordered stat troponin test"),
        ("elena.rostova@vitanex-hms.health", "pharmacist", "DISPENSE_MEDICINE", "Pharmacy", "VN-RX-2026-0001", "Dispensed 21 units of Amoxicillin 500mg from batch BAT-2025-01A"),
        ("sophia.martinez@vitanex-hms.health", "accountant", "RECEIVE_PAYMENT", "Billing", "VN-RCP-2026-0001", "Received $450.00 credit card settlement for invoice VN-INV-2026-0001"),
        ("clara.barton@vitanex-hms.health", "nurse", "TRIAGE_CHECKIN", "Emergency", "VN-EMG-2026-0001", "Admitted Level 1 trauma patient David Vance to Resuscitation Bay 1"),
    ]
    for email, role, act, mod, rec_id, det in audit_data:
        log = AuditLog(
            user_email=email,
            role=role,
            action=act,
            module=mod,
            record_id=rec_id,
            details=det,
            ip_address="127.0.0.1",
            created_at=now - timedelta(hours=2)
        )
        db.add(log)

    db.commit()
    print("VitaNex HMS database successfully seeded with realistic multi-department records!")
