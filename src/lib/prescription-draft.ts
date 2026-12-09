import type { PrescriptionLayoutId } from "@/components/prescription-templates/template-presets";
import type {
  SelectedFactorItem,
  SelectedInvestigationItem,
} from "@/components/prescriptions/clinical-selection-sections";
import type { ClinicalSymptomOption } from "@/lib/clinical-symptom-search";

export interface DraftDoctorScope {
  tenantId: string;
  doctorId: string;
}

export interface DraftMedicineItem {
  id: string;
  medicineName: string;
  medicineId?: string | null;
  potency: string;
  form: string;
  dose: string;
  frequency: string;
  duration: string;
  instructions: string;
}

export interface PrescriptionDraftPayload {
  draftId: string;
  tenantId: string;
  doctorId: string;
  savedAt: number;
  selectedPatient: any | null;
  prescriptionDate: string;
  chiefComplaint: string;
  clinicalNotes: string;
  generalInstructions: string;
  followUpDays: number | "";
  selectedAggravating: SelectedFactorItem[];
  selectedRelieving: SelectedFactorItem[];
  selectedInvestigations: SelectedInvestigationItem[];
  selectedClinicalSymptoms: ClinicalSymptomOption[];
  medicines: DraftMedicineItem[];
  selectedLayout?: PrescriptionLayoutId;
  showQuickPrescriber?: boolean;
  showComparativeAnalysis?: boolean;
  clinicalIntake?: any;
}

export interface PrescriptionDraftSummary {
  draftId: string;
  savedAt: number;
  patientName: string;
  chiefComplaintPreview: string;
  medicineCount: number;
}

const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_RECENT_DRAFTS = 10;

export function createUniqueDraftId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `draft-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function buildDraftStorageKey(scope: DraftDoctorScope, draftId: string): string {
  return `homeorx_rx_draft_v2:${scope.tenantId}:${scope.doctorId}:${draftId}`;
}

export function buildDraftIndexKey(scope: DraftDoctorScope): string {
  return `homeorx_rx_draft_index_v2:${scope.tenantId}:${scope.doctorId}`;
}

export function hasMeaningfulDraftContent(
  draft: Pick<
    PrescriptionDraftPayload,
    | "selectedPatient"
    | "chiefComplaint"
    | "clinicalNotes"
    | "selectedClinicalSymptoms"
    | "selectedAggravating"
    | "selectedRelieving"
    | "selectedInvestigations"
    | "medicines"
  >
): boolean {
  if (draft.selectedPatient) return true;
  if (draft.chiefComplaint && draft.chiefComplaint.trim().length > 0) return true;
  if (draft.clinicalNotes && draft.clinicalNotes.trim().length > 0) return true;
  if (draft.selectedClinicalSymptoms && draft.selectedClinicalSymptoms.length > 0) return true;
  if (draft.selectedAggravating && draft.selectedAggravating.length > 0) return true;
  if (draft.selectedRelieving && draft.selectedRelieving.length > 0) return true;
  if (draft.selectedInvestigations && draft.selectedInvestigations.length > 0) return true;
  if (
    draft.medicines &&
    draft.medicines.some((m) => m.medicineName && m.medicineName.trim().length > 0)
  ) {
    return true;
  }
  return false;
}

function getStorage(storage?: Storage): Storage | null {
  if (storage) return storage;
  if (typeof window !== "undefined") {
    try {
      return window.localStorage;
    } catch {
      return null;
    }
  }
  return null;
}

export function savePrescriptionDraft(
  scope: DraftDoctorScope,
  payload: PrescriptionDraftPayload,
  storage?: Storage
): boolean {
  const store = getStorage(storage);
  if (!store || !payload.draftId) return false;
  if (!hasMeaningfulDraftContent(payload)) return false;

  try {
    const record: PrescriptionDraftPayload = {
      ...payload,
      tenantId: scope.tenantId,
      doctorId: scope.doctorId,
      savedAt: payload.savedAt || Date.now(),
    };
    store.setItem(buildDraftStorageKey(scope, payload.draftId), JSON.stringify(record));

    const indexKey = buildDraftIndexKey(scope);
    const existingRaw = store.getItem(indexKey);
    const existing: PrescriptionDraftSummary[] = existingRaw ? JSON.parse(existingRaw) : [];
    const now = Date.now();

    const summary: PrescriptionDraftSummary = {
      draftId: payload.draftId,
      savedAt: record.savedAt,
      patientName: payload.selectedPatient?.name || "Unassigned Patient",
      chiefComplaintPreview: (payload.chiefComplaint || "").split("\n")[0]?.trim() || "",
      medicineCount: payload.medicines.filter((m) => m.medicineName?.trim()).length,
    };

    const nextIndex = [
      summary,
      ...existing.filter(
        (d) => d.draftId !== payload.draftId && now - d.savedAt < DRAFT_TTL_MS
      ),
    ].slice(0, MAX_RECENT_DRAFTS);

    store.setItem(indexKey, JSON.stringify(nextIndex));
    return true;
  } catch {
    return false;
  }
}

export function loadPrescriptionDraft(
  scope: DraftDoctorScope,
  draftId: string,
  storage?: Storage
): PrescriptionDraftPayload | null {
  const store = getStorage(storage);
  if (!store || !draftId) return null;

  try {
    const raw = store.getItem(buildDraftStorageKey(scope, draftId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PrescriptionDraftPayload;

    // Enforce strict doctor & tenant ownership
    if (
      parsed.tenantId !== scope.tenantId ||
      parsed.doctorId !== scope.doctorId ||
      parsed.draftId !== draftId
    ) {
      return null;
    }

    const isFresh =
      typeof parsed.savedAt === "number" && Date.now() - parsed.savedAt < DRAFT_TTL_MS;
    if (!isFresh) {
      removePrescriptionDraft(scope, draftId, store);
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function removePrescriptionDraft(
  scope: DraftDoctorScope,
  draftId: string,
  storage?: Storage
): void {
  const store = getStorage(storage);
  if (!store || !draftId) return;

  try {
    store.removeItem(buildDraftStorageKey(scope, draftId));
    const indexKey = buildDraftIndexKey(scope);
    const raw = store.getItem(indexKey);
    if (raw) {
      const existing: PrescriptionDraftSummary[] = JSON.parse(raw);
      const next = existing.filter((d) => d.draftId !== draftId);
      store.setItem(indexKey, JSON.stringify(next));
    }
  } catch {
    // ignore storage errors
  }
}

export function listDoctorDraftSummaries(
  scope: DraftDoctorScope,
  excludeDraftId?: string | null,
  storage?: Storage
): PrescriptionDraftSummary[] {
  const store = getStorage(storage);
  if (!store) return [];

  try {
    const raw = store.getItem(buildDraftIndexKey(scope));
    if (!raw) return [];
    const parsed: PrescriptionDraftSummary[] = JSON.parse(raw);
    const now = Date.now();
    return parsed.filter(
      (d) =>
        d.draftId !== excludeDraftId &&
        now - d.savedAt < DRAFT_TTL_MS &&
        Boolean(store.getItem(buildDraftStorageKey(scope, d.draftId)))
    );
  } catch {
    return [];
  }
}
