export type Relation = "MOTHER" | "FATHER" | "GUARDIAN";
export type Gender = "MALE" | "FEMALE" | "OTHER";
export type BirthCondition = "NORMAL" | "PRETERM" | "LOW_WEIGHT" | "NICU";
export type MotherStatus = "PREGNANT" | "POSTPARTUM" | "NA";
export type DeliveryType = "NORMAL" | "CSECTION";
export type FeedingType = "BREASTFEED" | "FORMULA" | "EXPRESSED";
export type ChecklistCategory = "FEEDING" | "SLEEP" | "HEALTH" | "OTHER";
export type VaccinationStatus = "PENDING" | "COMPLETED" | "MISSED";
export type BabyStatus = "GOOD" | "OBSERVE" | "DANGER";

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface Parent {
  id: string;
  name: string;
  surname?: string;
  email: string;
  phone?: string;
  relation: Relation;
}

export interface Baby {
  id: string;
  parentId: string;
  motherHealthId?: string | null;
  name: string;
  gender: Gender;
  dateOfBirth: string;
  timeOfBirth?: string | null;
  birthWeight?: number | null;
  birthLength?: number | null;
  headCircumference?: number | null;
  gestationalAge?: number | null;
  birthCondition: BirthCondition;
  hospital?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MotherHealth {
  id: string;
  parentId: string;
  status: MotherStatus;
  expectedDueDate?: string | null;
  currentWeek?: number | null;
  complications?: string | null;
  deliveryDate?: string | null;
  deliveryType?: DeliveryType | null;
  isBreastfeeding?: boolean | null;
  lastCheckupDate?: string | null;
}

export interface FeedingLog {
  id: string;
  babyId: string;
  loggedAt: string;
  type: FeedingType;
  durationMinutes?: number | null;
  amountMl?: number | null;
  notes?: string | null;
}

export interface VitalLog {
  id: string;
  babyId: string;
  loggedAt: string;
  temperature?: number | null;
  wetDiapers?: number | null;
  sleepHours?: number | null;
  kmcMinutes?: number | null;
}

export interface GrowthRecord {
  id: string;
  babyId: string;
  recordedAt: string;
  weight: number;
  length?: number | null;
  headCircumference?: number | null;
}

export interface Vaccination {
  id: string;
  babyId: string;
  name: string;
  scheduledDate: string;
  completedDate?: string | null;
  status: VaccinationStatus;
}

export interface ChecklistItemWithStatus {
  id: string;
  label: string;
  category: ChecklistCategory;
  completed: boolean;
}

export interface ChecklistResponse {
  total: number;
  completed: number;
  items: ChecklistItemWithStatus[];
}

export interface DashboardData {
  babyStatus: BabyStatus;
  feeding: {
    count: number;
    lastFeedTime: string | null;
    logs: FeedingLog[];
  };
  vitals: VitalLog | null;
  growth: {
    latest: GrowthRecord | null;
    previous: GrowthRecord | null;
  };
  nextVaccination: Vaccination | null;
  checklist: ChecklistResponse;
}
