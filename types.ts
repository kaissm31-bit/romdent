export enum Role {
  ADMIN = 'admin',
  SECRETARY = 'secretary',
  DOCTOR = 'doctor',
}

export enum PaymentType {
  CASH = 'Cash',
  CREDIT_CARD = 'Credit Card',
  SPLIT = 'Split',
}

export enum ScanType {
  CT = 'C.T (סי.טי)',
  INDIVIDUAL_PERIAPICALS = 'Individual Periapicals (צילומים פריאפיקלים)',
  ORTHODONTICS = 'Orthodontics (אורתודונטיה)',
  PANORAMIC = 'Panoramic X-ray (צילום פנורמי דיגיטלי)',
  PERIAPICAL_SURVEY = "Periapical Survey (סטטוס פריאפיקלי)",
  BITE_WINGS_X2 = 'Bite wings X2 (צילום נשך)',
  BITE_WINGS_X4 = 'Bite wings X4 (צילום נשך)',
  STATUS_PARAL_TECH = 'Status Paral Tech (סטטוס מקביליות מיוחד)',
  TMJ = 'T.M.J (open-closed) (פרקי לסת)',
  CPL_PA = 'CPL P.A (צילום צפלומטרי)',
  CPL_LAT = 'CPL LAT (צילום צפלומטרי)',
}

export enum CTScanGoal {
    IMPLANT = 'Implant (השתלה)',
    BONE_MEASUREMENT = 'Bone Measurement (מדידות עצם)',
    IMPACTED_TOOTH = 'Impacted Tooth (שן כלואה)',
    MAXILARY_SINUS = 'Maxilary Sinus (סינוס מקסילרי )',
    VIEW_3D = '3D View (מבט)',
    WISDOM_TOOTH = 'Wisdom Tooth (שן בינה)',
    MARK_MAND_CANAL = 'Mark Mand Canal (סימון תעלה)',
}

export enum OrthodonticsOption {
  PANORAMIC = 'Panoramic X-ray (צילום פנורמי)',
  CEPHALOMETRIC_LAT = 'Cephalometric: LAT (צילום צפלומטרי LAT)',
  CEPHALOMETRIC_PA = 'Cephalometric: P.A (צילום צפלומטרי P.A)',
  OSM = 'O.S.M (מטבעי לימוד אבחנתיים)',
  ANALYSIS = 'Analysis & Tracing (שרטוט ואנליזה)',
  PHOTOS = 'Intra/Extra Oral Photos (תמונות פנים ושיניים)',
}


export enum OrderStatus {
  INCOMPLETE = 'Incomplete',
  PROCESSING = 'Processing',
  COMPLETED = 'Completed',
}

export enum OrderPriority {
  HIGH = 'High',
  MEDIUM = 'Medium',
  LOW = 'Low',
}

export interface User {
  userId: string;
  name: string;
  email: string;
  role: Role;
  doctorId?: string; // Associates user with a doctor profile if role is 'doctor'
  isActive: boolean;
}

export interface Doctor {
  doctorId: string;
  name:string;
  clinicName?: string;
  phone: string;
  email: string;
  clinicPhone?: string;
  secondaryEmail?: string;
  dob?: string;
  staffCount?: number;
}

export interface UploadedFile {
  fileId: string;
  fileName: string;
  fileUrl: string; // In a real app, this would be a URL to cloud storage.
  scanType: ScanType;
}

export interface Order {
  orderId: string;
  doctorId?: string; // Can be undefined if it's an external doctor
  externalDoctorName?: string; // Name of the doctor if not registered in the system
  patientName: string;
  patientId: string;
  dob: string;
  phone?: string;
  email?: string;
  scanType: ScanType[];
  status: OrderStatus;
  priority: OrderPriority;
  dateCreated: string;
  dateCompleted: string | null;
  notes?: string;
  uploadedFiles?: UploadedFile[];
  paymentType?: PaymentType;
  paidInCash?: number;
  paidByCredit?: number;
  appointmentDate?: string;
  ctDetails?: {
      goals: CTScanGoal[];
      sliceThickness?: string;
      selectedTeeth?: number[];
  };
  orthodonticsDetails?: {
      options: OrthodonticsOption[];
  };
  periapicalDetails?: {
      selectedTeeth: number[];
  };
}

export interface DoctorRewards {
  doctorId: string;
  totalPoints: number;
  statusLevel: 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
}

export type Page = 'dashboard' | 'new_order' | 'doctors' | 'analytics' | 'rewards' | 'settings' | 'order_details' | 'patient_history' | 'appointments';