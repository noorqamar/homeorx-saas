"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Plus,
  Trash2,
  Save,
  Search,
  User,
  Users,
  ArrowLeft,
  Sparkles,
  FileText,
  Clock,
  Printer,
  CheckCircle2,
  Calendar,
  AlertTriangle,
  ChevronDown,
  Languages,
  X,
  Stethoscope,
  Pill,
  Edit3,
  Check,
  ListPlus,
  Eye,
  BookOpen,
  GitCompare,
  TrendingUp,
  UserPlus,
  Phone,
  MapPin,
  Mail,
} from "lucide-react";
import {
  QuickPrescriberDrawer,
  type QuickPrescriberSelectionPayload,
} from "@/components/prescriptions/quick-prescriber-drawer";
import { QuickPrescriberSuggestionsDrawer } from "@/components/prescriptions/quick-prescriber-suggestions-drawer";
import { parseChiefComplaintLines } from "@/lib/complaint-search";
import { suggestQuickPrescriberForComplaints } from "@/app/actions/quick-prescriber";
import type { QuickPrescriberSuggestionsResult } from "@/lib/quick-prescriber-matching";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PrescriptionRenderer } from "@/components/prescription-templates/prescription-renderer";
import { A4PreviewStage } from "@/components/prescription-templates/a4-preview-stage";
import { PreviewLayoutSwitcher } from "@/components/prescription-templates/preview-layout-switcher";
import {
  normalizePrescriptionLayout,
  type PrescriptionLayoutId,
} from "@/components/prescription-templates/template-presets";
import {
  MAX_PREVIEW_ZOOM,
  MIN_PREVIEW_ZOOM,
  stepZoomScale,
} from "@/lib/a4-preview";
import {
  ClinicalInvestigationsSection,
  FactorSelectorCard,
  type SelectedFactorItem,
  type SelectedInvestigationItem,
} from "@/components/prescriptions/clinical-selection-sections";
import { ChiefComplaintSelector } from "@/components/prescriptions/chief-complaint-selector";
import { ClinicalSymptomSelector } from "@/components/prescriptions/clinical-symptom-selector";
import { ComparativeRemedyDrawer } from "@/components/prescriptions/comparative-remedy-drawer";
import {
  ClinicalCaseIntake,
  EMPTY_CLINICAL_INTAKE_STATE,
  type ClinicalIntakeDraftState,
} from "@/components/prescriptions/clinical-case-intake";
import type { StructuredCaseExtraction } from "@/lib/clinical-case-intake";
import type { ClinicalSymptomOption } from "@/lib/clinical-symptom-search";
import type { ClinicalLibraryOption } from "@/app/actions/clinical-libraries";
import type { ChiefComplaintOption } from "@/lib/complaint-search";
import { containsUrdu } from "@/lib/urdu-text";
import {
  createUniqueDraftId,
  listDoctorDraftSummaries,
  loadPrescriptionDraft,
  removePrescriptionDraft,
  savePrescriptionDraft,
  type DraftDoctorScope,
  type PrescriptionDraftSummary,
} from "@/lib/prescription-draft";
import {
  searchPatients,
  getPatientById,
  findDuplicatePatientByPhone,
  createInlinePatientForPrescription,
} from "@/app/actions/patients";
import { searchMedicines } from "@/app/actions/medicines";
import {
  filterMedicineCatalog,
  type MedicineCatalogItem,
} from "@/lib/medicine-search";
import {
  createPrescription,
  updatePrescription,
  duplicatePrescription,
} from "@/app/actions/prescriptions";

interface MedicineRow {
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

// Pre-defined Standard Urdu Homeopathic Advice with Emojis (Exact Single Line Format)
const QUICK_ADVICE_OPTIONS = [
  {
    id: "scents",
    label: "🌿 تیز خوشبو سے پرہیز",
    text: "🌿 تیز خوشبو سے پرہیز (الائچی، پودینہ، کچا پیاز، لہسن، کافی)",
  },
  {
    id: "bare_hands",
    label: "👅 گولیوں کو ننگے ہاتھ نہ لگائیں",
    text: "👅 گولیوں کو ننگے ہاتھ نہ لگائیں (ڈھکن کے ذریعے منہ میں ڈالیں)",
  },
  {
    id: "tongue",
    label: "🍬 زبان پر رکھ کے چوسیں",
    text: "🍬 زبان پر رکھ کے چوسیں (آہستہ آہستہ چوس کر کھائیں)",
  },
  {
    id: "sour",
    label: "🍋 کھٹی اشیاء سے پرہیز",
    text: "🍋 کھٹی اشیاء سے پرہیز (اچار، لیموں، املی، سرکہ)",
  },
  {
    id: "before_meals",
    label: "🍽️ کھانے سے قبل لیں",
    text: "🍽️ کھانے سے قبل لیں (کھانے سے 15 تا 30 منٹ پہلے)",
  },
  {
    id: "lukewarm_water",
    label: "💧 نیم گرم پانی میں لیں",
    text: "💧 نیم گرم پانی میں لیں (آدھا کپ نیم گرم پانی)",
  },
  {
    id: "cold_drinks",
    label: "❄️ ٹھنڈے پانی سے پرہیز",
    text: "❄️ ٹھنڈے پانی سے پرہیز (کولڈ ڈرنکس اور برف سے پرہیز)",
  },
  {
    id: "oily_spicy",
    label: "🌶️ تلی ہوئی چیزوں سے پرہیز",
    text: "🌶️ تلی ہوئی اور تیز مصالحے والی چیزوں سے پرہیز",
  },
  {
    id: "tea_coffee",
    label: "☕ چائے اور کافی سے وقفہ",
    text: "☕ چائے اور کافی سے 30 منٹ کا وقفہ",
  },
  {
    id: "water_intake",
    label: "🥤 وافر پانی پیئیں",
    text: "🥤 وافر مقدار میں صاف پانی پیئیں",
  },
  {
    id: "walk",
    label: "🏃 ہلکی چہل قدمی",
    text: "🏃 روزانہ 30 منٹ ہلکی چہل قدمی کریں",
  },
];

const DEFAULT_INITIAL_ADVICE = `🌿 تیز خوشبو سے پرہیز (الائچی، پودینہ، کچا پیاز، لہسن، کافی)
👅 گولیوں کو ننگے ہاتھ نہ لگائیں (ڈھکن کے ذریعے منہ میں ڈالیں)
🍬 زبان پر رکھ کے چوسیں (آہستہ آہستہ چوس کر کھائیں)`;

export function PrescriptionFormClient({
  preloadedOptions,
  initialRxNumber,
  initialData,
  isEditMode = false,
  clinicBranding,
  initialDraftId = null,
  doctorScope,
}: {
  preloadedOptions: {
    potencies: string[];
    forms: string[];
    doses: string[];
    frequencies: string[];
    instructions: string[];
    medicines?: MedicineCatalogItem[];
    aggravatingFactors?: ClinicalLibraryOption[];
    relievingFactors?: ClinicalLibraryOption[];
    investigations?: ClinicalLibraryOption[];
    chiefComplaints?: ChiefComplaintOption[];
    clinicalSymptoms?: ClinicalSymptomOption[];
  };
  initialRxNumber?: string;
  initialData?: any;
  isEditMode?: boolean;
  clinicBranding?: any;
  initialDraftId?: string | null;
  doctorScope?: DraftDoctorScope;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedPatientId = searchParams.get("patientId");
  const duplicateFromId = searchParams.get("duplicateFrom");
  const urlDraftId = searchParams.get("draftId") ?? initialDraftId;
  const resolvedScope: DraftDoctorScope = doctorScope ?? {
    tenantId: clinicBranding?.clinicId || "default-tenant",
    doctorId: clinicBranding?.doctorId || "default-doctor",
  };

  // Suggestion list & active autocomplete wrapper refs
  const suggestionsListRef = useRef<HTMLDivElement>(null);
  const activeAutocompleteRef = useRef<HTMLDivElement>(null);
  const medicineSearchSeqRef = useRef(0);
  const medicineInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Defaults
  const defaultFrequency =
    preloadedOptions.frequencies[0] || "Three times daily (TDS) • دن میں 3 بار (صبح، دوپہر، شام)";
  const defaultDose = preloadedOptions.doses[0] || "4 pills • 4 گولیاں";
  const defaultForm = preloadedOptions.forms[0] || "Globules / میٹھی گولیاں (ڈسکس)";
  const defaultInstruction =
    preloadedOptions.instructions[1] || "Dissolve slowly on tongue • دوائی زبان پر رکھ کر چوسیں (ہاتھ مت لگائیں)";

  // Selected Patient State
  const [selectedPatient, setSelectedPatient] = useState<any>(
    initialData?.patient || null
  );
  const [patientSearchTerm, setPatientSearchTerm] = useState("");
  const [patientSuggestions, setPatientSuggestions] = useState<any[]>([]);
  const [isSearchingPatient, setIsSearchingPatient] = useState(false);

  // Inline New Patient Registration Modal State
  const [showNewPatientModal, setShowNewPatientModal] = useState(false);
  const [newPatientName, setNewPatientName] = useState("");
  const [newPatientPhone, setNewPatientPhone] = useState("");
  const [newPatientAge, setNewPatientAge] = useState("");
  const [newPatientGender, setNewPatientGender] = useState<"Male" | "Female">("Male");
  const [newPatientAddress, setNewPatientAddress] = useState("");
  const [newPatientEmail, setNewPatientEmail] = useState("");
  const [isSavingNewPatient, setIsSavingNewPatient] = useState(false);
  const [newPatientError, setNewPatientError] = useState<string | null>(null);
  const [duplicatePatientMatch, setDuplicatePatientMatch] = useState<any | null>(null);

  // Form Fields
  const [prescriptionDate, setPrescriptionDate] = useState(
    initialData?.prescriptionDate
      ? new Date(initialData.prescriptionDate).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0]
  );
  const [chiefComplaint, setChiefComplaint] = useState(
    initialData?.chiefComplaint || ""
  );
  const [clinicalNotes, setClinicalNotes] = useState(
    initialData?.clinicalNotes || ""
  );
  const [generalInstructions, setGeneralInstructions] = useState(
    initialData?.generalInstructions || DEFAULT_INITIAL_ADVICE
  );
  const [followUpDays, setFollowUpDays] = useState<number | "">(
    initialData?.followUpDays ?? 14
  );

  // Clinical Factors & Investigations (empty by default unless editing/duplicating)
  const [selectedAggravating, setSelectedAggravating] = useState<SelectedFactorItem[]>(
    initialData?.aggravatingFactors?.map((f: any) => ({
      factorId: f.factorId ?? null,
      name: f.name,
      category: f.category ?? null,
      isCustom: Boolean(f.isCustom),
    })) || []
  );
  const [selectedRelieving, setSelectedRelieving] = useState<SelectedFactorItem[]>(
    initialData?.relievingFactors?.map((f: any) => ({
      factorId: f.factorId ?? null,
      name: f.name,
      category: f.category ?? null,
      isCustom: Boolean(f.isCustom),
    })) || []
  );
  const [selectedInvestigations, setSelectedInvestigations] = useState<SelectedInvestigationItem[]>(
    initialData?.investigations?.map((inv: any) => ({
      investigationId: inv.investigationId ?? null,
      name: inv.name,
      category: inv.category ?? null,
      notes: inv.notes ?? "",
      isCustom: Boolean(inv.isCustom),
    })) || []
  );

  // Initialize medicine rows
  const [medicines, setMedicines] = useState<MedicineRow[]>(
    initialData?.items && initialData.items.length > 0
      ? initialData.items.map((it: any, i: number) => ({
          id: `edit-row-${i}`,
          medicineName: it.medicineName,
          medicineId: it.medicineId,
          potency: it.potency || "30C",
          form: it.form || defaultForm,
          dose: it.dose || defaultDose,
          frequency: it.frequency || defaultFrequency,
          duration: it.duration || "7 days",
          instructions: it.instructions || defaultInstruction,
        }))
      : [
          {
            id: "row-1",
            medicineName: "",
            potency: "30C",
            form: defaultForm,
            dose: defaultDose,
            frequency: defaultFrequency,
            duration: "7 days",
            instructions: defaultInstruction,
          },
        ]
  );

  // Autocomplete Suggestions State
  const [activeRowIndex, setActiveRowIndex] = useState<number | null>(null);
  const [medicineSuggestions, setMedicineSuggestions] = useState<any[]>([]);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  // Submission & Success state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitAction, setSubmitAction] = useState<"save" | "print" | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [savedDefaultLayout, setSavedDefaultLayout] = useState<PrescriptionLayoutId>(() =>
    normalizePrescriptionLayout(clinicBranding?.templatePreset)
  );
  const [selectedLayout, setSelectedLayout] = useState<PrescriptionLayoutId>(() =>
    initialData?.layoutId
      ? normalizePrescriptionLayout(initialData.layoutId)
      : normalizePrescriptionLayout(clinicBranding?.templatePreset)
  );
  const [showQuickPrescriber, setShowQuickPrescriber] = useState(false);
  const [showComparativeAnalysis, setShowComparativeAnalysis] = useState(false);
  const [clinicalIntake, setClinicalIntake] = useState<ClinicalIntakeDraftState>(
    EMPTY_CLINICAL_INTAKE_STATE
  );
  const [selectedClinicalSymptoms, setSelectedClinicalSymptoms] = useState<
    ClinicalSymptomOption[]
  >([]);
  const [showComplaintSuggestions, setShowComplaintSuggestions] = useState(false);
  const [complaintSuggestions, setComplaintSuggestions] =
    useState<QuickPrescriberSuggestionsResult | null>(null);
  const [isLoadingComplaintSuggestions, setIsLoadingComplaintSuggestions] = useState(false);
  const [complaintSuggestionsError, setComplaintSuggestionsError] = useState<string | null>(null);
  const complaintSuggestSeqRef = useRef(0);
  const [previewZoomMode, setPreviewZoomMode] = useState<"fit-width" | "manual">("fit-width");
  const [previewManualScale, setPreviewManualScale] = useState<number>(1);
  const [previewResolvedScale, setPreviewResolvedScale] = useState<number>(1);
  const [previewZoomPercent, setPreviewZoomPercent] = useState<number>(100);
  const [error, setError] = useState<string | null>(null);
  const [savedPrescription, setSavedPrescription] = useState<any>(null);

  // Doctor- & Draft-ID-Isolated Persistence across Page Refresh
  const [activeDraftId, setActiveDraftId] = useState<string | null>(
    isEditMode ? null : urlDraftId || null
  );
  const [previousDrafts, setPreviousDrafts] = useState<PrescriptionDraftSummary[]>([]);
  const [dismissedDraftBanner, setDismissedDraftBanner] = useState(false);
  const [isDraftHydrated, setIsDraftHydrated] = useState(false);
  const editDraftStorageKey =
    isEditMode && initialData?.id
      ? `homeorx_rx_draft_edit_v2:${resolvedScope.tenantId}:${resolvedScope.doctorId}:${initialData.id}`
      : null;

  const createBlankMedicineRow = (): MedicineRow => ({
    id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    medicineName: "",
    potency: "30C",
    form: defaultForm,
    dose: defaultDose,
    frequency: defaultFrequency,
    duration: "7 days",
    instructions: defaultInstruction,
  });

  const buildDraftUrl = (draftId: string, extraPatientId?: string | null, extraDuplicateId?: string | null) => {
    const params = new URLSearchParams();
    params.set("draftId", draftId);
    if (extraPatientId) params.set("patientId", extraPatientId);
    if (extraDuplicateId) params.set("duplicateFrom", extraDuplicateId);
    return `/prescriptions/new?${params.toString()}`;
  };

  const resetToCleanDraftState = (keepPreselectedPatient = false) => {
    if (!keepPreselectedPatient) {
      setSelectedPatient(null);
    }
    setPatientSearchTerm("");
    setPatientSuggestions([]);
    setPrescriptionDate(new Date().toISOString().split("T")[0]);
    setChiefComplaint("");
    setClinicalNotes("");
    setGeneralInstructions(DEFAULT_INITIAL_ADVICE);
    setFollowUpDays(14);
    setSelectedAggravating([]);
    setSelectedRelieving([]);
    setSelectedInvestigations([]);
    setSelectedClinicalSymptoms([]);
    setMedicines([createBlankMedicineRow()]);
    setComplaintSuggestions(null);
    setComplaintSuggestionsError(null);
    setShowQuickPrescriber(false);
    setShowComparativeAnalysis(false);
    setClinicalIntake(EMPTY_CLINICAL_INTAKE_STATE);
    setShowComplaintSuggestions(false);
    setShowPreviewModal(false);
    setError(null);
    setSavedPrescription(null);
    setSelectedLayout(savedDefaultLayout);
  };

  const applyDraftSnapshot = (draft: NonNullable<ReturnType<typeof loadPrescriptionDraft>>) => {
    if (
      draft.selectedPatient &&
      (!preselectedPatientId || preselectedPatientId === draft.selectedPatient.id)
    ) {
      setSelectedPatient(draft.selectedPatient);
    }
    if (typeof draft.prescriptionDate === "string") {
      setPrescriptionDate(draft.prescriptionDate);
    }
    if (typeof draft.chiefComplaint === "string") {
      setChiefComplaint(draft.chiefComplaint);
    }
    if (typeof draft.clinicalNotes === "string") {
      setClinicalNotes(draft.clinicalNotes);
    }
    if (typeof draft.generalInstructions === "string") {
      setGeneralInstructions(draft.generalInstructions);
    }
    if (draft.followUpDays === "" || typeof draft.followUpDays === "number") {
      setFollowUpDays(draft.followUpDays);
    }
    if (Array.isArray(draft.selectedAggravating)) {
      setSelectedAggravating(draft.selectedAggravating);
    }
    if (Array.isArray(draft.selectedRelieving)) {
      setSelectedRelieving(draft.selectedRelieving);
    }
    if (Array.isArray(draft.selectedInvestigations)) {
      setSelectedInvestigations(draft.selectedInvestigations);
    }
    if (Array.isArray(draft.medicines) && draft.medicines.length > 0) {
      setMedicines(draft.medicines);
    }
    if (Array.isArray(draft.selectedClinicalSymptoms)) {
      setSelectedClinicalSymptoms(draft.selectedClinicalSymptoms);
    }
    if (draft.selectedLayout) {
      setSelectedLayout(normalizePrescriptionLayout(draft.selectedLayout));
    }
    if (typeof draft.showQuickPrescriber === "boolean") {
      setShowQuickPrescriber(draft.showQuickPrescriber);
    }
    if (typeof draft.showComparativeAnalysis === "boolean") {
      setShowComparativeAnalysis(draft.showComparativeAnalysis);
    }
    if (draft.clinicalIntake) {
      setClinicalIntake({
        ...EMPTY_CLINICAL_INTAKE_STATE,
        ...draft.clinicalIntake,
      });
    }
  };

  useEffect(() => {
    setIsDraftHydrated(false);

    if (isEditMode && editDraftStorageKey) {
      try {
        const raw = localStorage.getItem(editDraftStorageKey);
        if (raw) {
          const draft = JSON.parse(raw);
          const isFresh =
            typeof draft?.savedAt === "number" &&
            Date.now() - draft.savedAt < 24 * 60 * 60 * 1000;
          if (isFresh) {
            applyDraftSnapshot(draft);
          } else {
            localStorage.removeItem(editDraftStorageKey);
          }
        }
      } catch {
        // ignore storage errors
      } finally {
        setIsDraftHydrated(true);
      }
      return;
    }

    if (duplicateFromId) {
      const targetId = urlDraftId || createUniqueDraftId();
      setActiveDraftId(targetId);
      if (!urlDraftId && typeof window !== "undefined") {
        window.history.replaceState(
          null,
          "",
          buildDraftUrl(targetId, preselectedPatientId, duplicateFromId)
        );
      }
      setIsDraftHydrated(true);
      return;
    }

    if (urlDraftId) {
      // Refresh or return to an existing in-progress draft: restore ONLY this draft
      const existing = loadPrescriptionDraft(resolvedScope, urlDraftId);
      if (existing) {
        applyDraftSnapshot(existing);
      }
      setActiveDraftId(urlDraftId);
      setPreviousDrafts(listDoctorDraftSummaries(resolvedScope, urlDraftId));
      setIsDraftHydrated(true);
      return;
    }

    // Explicit New Prescription action (no draftId in URL):
    // Always start completely blank with a brand-new draftId while preserving previous drafts
    const freshDraftId = createUniqueDraftId();
    resetToCleanDraftState(Boolean(preselectedPatientId));
    setActiveDraftId(freshDraftId);
    setDismissedDraftBanner(false);
    setPreviousDrafts(listDoctorDraftSummaries(resolvedScope, freshDraftId));
    if (typeof window !== "undefined") {
      window.history.replaceState(
        null,
        "",
        buildDraftUrl(freshDraftId, preselectedPatientId)
      );
    }
    setIsDraftHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditMode, editDraftStorageKey, urlDraftId, duplicateFromId]);

  useEffect(() => {
    if (!isDraftHydrated || savedPrescription) return;

    if (isEditMode && editDraftStorageKey) {
      try {
        localStorage.setItem(
          editDraftStorageKey,
          JSON.stringify({
            savedAt: Date.now(),
            selectedPatient,
            prescriptionDate,
            chiefComplaint,
            clinicalNotes,
            generalInstructions,
            followUpDays,
            selectedAggravating,
            selectedRelieving,
            selectedInvestigations,
            medicines,
            selectedClinicalSymptoms,
            selectedLayout,
            showQuickPrescriber,
            showComparativeAnalysis,
            clinicalIntake,
          })
        );
      } catch {
        // ignore storage quota errors
      }
      return;
    }

    if (!activeDraftId) return;
    savePrescriptionDraft(resolvedScope, {
      draftId: activeDraftId,
      tenantId: resolvedScope.tenantId,
      doctorId: resolvedScope.doctorId,
      savedAt: Date.now(),
      selectedPatient,
      prescriptionDate,
      chiefComplaint,
      clinicalNotes,
      generalInstructions,
      followUpDays,
      selectedAggravating,
      selectedRelieving,
      selectedInvestigations,
      medicines,
      selectedClinicalSymptoms,
      selectedLayout,
      showQuickPrescriber,
      showComparativeAnalysis,
      clinicalIntake,
    });
  }, [
    isDraftHydrated,
    isEditMode,
    editDraftStorageKey,
    activeDraftId,
    resolvedScope.tenantId,
    resolvedScope.doctorId,
    savedPrescription,
    selectedPatient,
    prescriptionDate,
    chiefComplaint,
    clinicalNotes,
    generalInstructions,
    followUpDays,
    selectedAggravating,
    selectedRelieving,
    selectedInvestigations,
    medicines,
    selectedClinicalSymptoms,
    selectedLayout,
    showQuickPrescriber,
    showComparativeAnalysis,
    clinicalIntake,
  ]);

  const handleApplyClinicalIntake = (
    extraction: StructuredCaseExtraction,
    openCompareAfter: boolean
  ) => {
    const { categories } = extraction;
    const isPositiveApproved = (item: { approved?: boolean; polarity?: string; status?: string }) =>
      item.approved !== false &&
      item.status !== "REJECTED" &&
      item.polarity !== "ABSENT" &&
      item.polarity !== "DENIED";

    const approvedChiefComplaints = categories.chiefComplaints.filter(isPositiveApproved);
    const approvedClinicalSymptoms = categories.clinicalSymptoms.filter(isPositiveApproved);
    const approvedConcomitants = categories.concomitantSymptoms.filter(isPositiveApproved);
    const approvedMentalEmotional = categories.mentalEmotionalSymptoms.filter(isPositiveApproved);
    const approvedGeneral = categories.generalSymptoms.filter(isPositiveApproved);
    const approvedAggravating = categories.aggravatingFactors.filter(isPositiveApproved);
    const approvedRelieving = categories.relievingFactors.filter(isPositiveApproved);

    // 1. Chief Complaints
    if (approvedChiefComplaints.length > 0) {
      const existingList = chiefComplaint
        .split(/[\n,;]+/)
        .map((s: string) => s.trim())
        .filter(Boolean);
      const seen = new Set(existingList.map((s: string) => s.toLowerCase()));
      let changed = false;
      for (const cc of approvedChiefComplaints) {
        const val = (cc.matchedName || cc.normalizedText || cc.text).trim();
        if (val && !seen.has(val.toLowerCase())) {
          seen.add(val.toLowerCase());
          existingList.push(val);
          changed = true;
        }
      }
      if (changed) {
        setChiefComplaint(existingList.join(", "));
      }
    }

    // 2. Clinical Symptoms + Concomitants + Mental/Emotional + Generals
    const symptomSources = [
      ...approvedClinicalSymptoms.map((s) => ({ item: s, cat: "Symptom" })),
      ...approvedConcomitants.map((s) => ({ item: s, cat: "Concomitant" })),
      ...approvedMentalEmotional.map((s) => ({ item: s, cat: "Mental & Emotional" })),
      ...approvedGeneral.map((s) => ({ item: s, cat: "General" })),
    ];
    if (symptomSources.length > 0) {
      const librarySymptoms = preloadedOptions.clinicalSymptoms || [];
      setSelectedClinicalSymptoms((prev) => {
        const next = [...prev];
        const existingNames = new Set(
          next.map((s) => s.englishName.trim().toLowerCase())
        );
        const existingIds = new Set(next.map((s) => s.id));
        for (const { item, cat } of symptomSources) {
          const matched = item.matchedId
            ? librarySymptoms.find((lib) => lib.id === item.matchedId)
            : undefined;
          const eng = (
            matched?.englishName ||
            item.matchedName ||
            item.normalizedText ||
            item.text
          ).trim();
          const candidateId = matched?.id || item.id;
          if (
            !eng ||
            existingNames.has(eng.toLowerCase()) ||
            existingIds.has(candidateId)
          ) {
            continue;
          }
          existingNames.add(eng.toLowerCase());
          existingIds.add(candidateId);
          if (matched) {
            next.push(matched);
          } else {
            next.push({
              id: item.id,
              englishName: eng,
              urduName: item.urduText || "",
              category: cat,
              normalizedSearchTerms: eng.toLowerCase(),
            });
          }
        }
        return next;
      });
    }

    // 3. Aggravating Factors
    if (approvedAggravating.length > 0) {
      const aggLib = preloadedOptions.aggravatingFactors || [];
      setSelectedAggravating((prev) => {
        const next = [...prev];
        const existing = new Set(next.map((f) => f.name.trim().toLowerCase()));
        for (const f of approvedAggravating) {
          const libMatch = f.matchedId
            ? aggLib.find((a) => a.id === f.matchedId)
            : undefined;
          const factorName = (
            libMatch?.name ||
            f.matchedName ||
            f.normalizedText ||
            f.text
          ).trim();
          if (!factorName || existing.has(factorName.toLowerCase())) continue;
          existing.add(factorName.toLowerCase());
          next.push({
            factorId: libMatch?.id || null,
            name: factorName,
            category: libMatch?.category || "Modalities",
            isCustom: !libMatch,
          });
        }
        return next;
      });
    }

    // 4. Relieving Factors
    if (approvedRelieving.length > 0) {
      const relLib = preloadedOptions.relievingFactors || [];
      setSelectedRelieving((prev) => {
        const next = [...prev];
        const existing = new Set(next.map((f) => f.name.trim().toLowerCase()));
        for (const f of approvedRelieving) {
          const libMatch = f.matchedId
            ? relLib.find((r) => r.id === f.matchedId)
            : undefined;
          const factorName = (
            libMatch?.name ||
            f.matchedName ||
            f.normalizedText ||
            f.text
          ).trim();
          if (!factorName || existing.has(factorName.toLowerCase())) continue;
          existing.add(factorName.toLowerCase());
          next.push({
            factorId: libMatch?.id || null,
            name: factorName,
            category: libMatch?.category || "Modalities",
            isCustom: !libMatch,
          });
        }
        return next;
      });
    }

    // 5. Medical History & Denied/Absent Clinical Context (never added as positive symptoms)
    const contextNotes: string[] = [];
    const approvedHistory = categories.medicalHistory.filter(
      (h) => h.approved !== false
    );
    if (approvedHistory.length > 0) {
      const historyBlock = approvedHistory
        .map((h) => `[${h.historicalTag || "History"}] ${h.normalizedText || h.text}`)
        .join(" | ");
      if (historyBlock) contextNotes.push(historyBlock);
    }

    const deniedOrAbsentItems = Object.values(categories)
      .flat()
      .filter((item) => item.polarity === "ABSENT" || item.polarity === "DENIED");
    if (deniedOrAbsentItems.length > 0) {
      const deniedBlock = deniedOrAbsentItems
        .map((item) => `[Denied/Absent] ${item.normalizedText || item.text}`)
        .join(" | ");
      if (deniedBlock) contextNotes.push(deniedBlock);
    }

    if (contextNotes.length > 0) {
      setClinicalNotes((prev: string) => {
        let next = prev.trim();
        for (const block of contextNotes) {
          if (!next.includes(block)) {
            next = next ? `${next}\n${block}` : block;
          }
        }
        return next;
      });
    }

    if (openCompareAfter) {
      setShowComparativeAnalysis(true);
    }
  };

  // Auto-scroll dropdown suggestion into view
  useEffect(() => {
    if (activeRowIndex !== null && suggestionsListRef.current) {
      const activeEl = suggestionsListRef.current.children[
        highlightedIndex + 1
      ] as HTMLElement;
      if (activeEl) {
        activeEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    }
  }, [highlightedIndex, activeRowIndex]);

  const closeMedicineDropdown = () => {
    medicineSearchSeqRef.current += 1;
    setActiveRowIndex(null);
    setMedicineSuggestions([]);
    setHighlightedIndex(0);
  };

  // Close medicine autocomplete dropdown on outside click (cleaned up on unmount)
  useEffect(() => {
    if (activeRowIndex === null) return;

    const handleOutsidePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (
        activeAutocompleteRef.current &&
        target &&
        !activeAutocompleteRef.current.contains(target)
      ) {
        closeMedicineDropdown();
      }
    };

    document.addEventListener("pointerdown", handleOutsidePointerDown);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointerDown);
    };
  }, [activeRowIndex]);

  const parsedComplaints = parseChiefComplaintLines(chiefComplaint);
  const effectiveSuggestionQueries =
    parsedComplaints.length > 0
      ? parsedComplaints
      : selectedClinicalSymptoms.map((s) => s.englishName).filter(Boolean);

  // Live debounced synchronization of Chief Complaints (or selected Clinical Symptoms) with Quick Prescriber suggestions
  useEffect(() => {
    const seq = ++complaintSuggestSeqRef.current;
    const activeComplaints = parseChiefComplaintLines(chiefComplaint);
    const queries =
      activeComplaints.length > 0
        ? activeComplaints
        : selectedClinicalSymptoms.map((s) => s.englishName).filter(Boolean);

    setComplaintSuggestionsError(null);
    if (queries.length > 0) {
      setIsLoadingComplaintSuggestions(true);
    }

    const timer = setTimeout(async () => {
      try {
        const res = await suggestQuickPrescriberForComplaints(queries);
        if (complaintSuggestSeqRef.current === seq) {
          setComplaintSuggestions(res);
          setIsLoadingComplaintSuggestions(false);
        }
      } catch (err: any) {
        if (complaintSuggestSeqRef.current === seq) {
          setComplaintSuggestionsError(
            err?.message || "Unable to load Quick Prescriber suggestions."
          );
          setIsLoadingComplaintSuggestions(false);
        }
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [chiefComplaint, selectedClinicalSymptoms]);

  // Handle URL params for new prescriptions
  useEffect(() => {
    async function init() {
      if (isEditMode) return;

      if (preselectedPatientId && !selectedPatient) {
        try {
          const pat = await getPatientById(preselectedPatientId);
          if (pat) {
            setSelectedPatient(pat);
            if (pat.chiefComplaint && !chiefComplaint) {
              setChiefComplaint(pat.chiefComplaint);
            }
          }
        } catch (e) {
          console.error(e);
        }
      }

      if (duplicateFromId) {
        try {
          const dup = await duplicatePrescription(duplicateFromId);
          if (dup) {
            if (dup.patientId) {
              const pat = await getPatientById(dup.patientId);
              if (pat) setSelectedPatient(pat);
            }
            if (dup.chiefComplaint) setChiefComplaint(dup.chiefComplaint);
            if (dup.clinicalNotes) setClinicalNotes(dup.clinicalNotes);
            if (dup.generalInstructions) setGeneralInstructions(dup.generalInstructions);
            if (dup.followUpDays) setFollowUpDays(dup.followUpDays);
            if (dup.items && dup.items.length > 0) {
              setMedicines(
                dup.items.map((it: any, i: number) => ({
                  id: `dup-row-${i}`,
                  medicineName: it.medicineName,
                  medicineId: it.medicineId,
                  potency: it.potency || "30C",
                  form: it.form || defaultForm,
                  dose: it.dose || defaultDose,
                  frequency: it.frequency || defaultFrequency,
                  duration: it.duration || "7 days",
                  instructions: it.instructions || defaultInstruction,
                }))
              );
            }
          }
        } catch (e) {
          console.error("Duplicate load error:", e);
        }
      }
    }
    init();
  }, [preselectedPatientId, duplicateFromId, isEditMode]);

  // Patient search handler
  const handlePatientSearch = async (term: string) => {
    setPatientSearchTerm(term);
    if (!term || term.trim().length < 1) {
      setPatientSuggestions([]);
      return;
    }
    setIsSearchingPatient(true);
    try {
      const results = await searchPatients(term);
      setPatientSuggestions(results);
    } finally {
      setIsSearchingPatient(false);
    }
  };

  useEffect(() => {
    if (!showNewPatientModal) return;
    const digits = newPatientPhone.replace(/\D/g, "");
    if (digits.length < 7) {
      setDuplicatePatientMatch(null);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const match = await findDuplicatePatientByPhone(newPatientPhone);
        if (!cancelled) {
          setDuplicatePatientMatch(match);
        }
      } catch {
        // Ignore transient lookup failures while typing
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [showNewPatientModal, newPatientPhone]);

  const openNewPatientForm = () => {
    const trimmed = patientSearchTerm.trim();
    const digits = trimmed.replace(/\D/g, "");
    setNewPatientError(null);
    setDuplicatePatientMatch(null);
    if (digits.length >= 5 && digits.length >= trimmed.length * 0.5) {
      setNewPatientPhone(trimmed);
      setNewPatientName("");
    } else {
      setNewPatientName(trimmed);
      setNewPatientPhone("");
    }
    setNewPatientAge("");
    setNewPatientGender("Male");
    setNewPatientAddress("");
    setNewPatientEmail("");
    setShowNewPatientModal(true);
  };

  const closeNewPatientForm = () => {
    setShowNewPatientModal(false);
    setNewPatientError(null);
    setDuplicatePatientMatch(null);
  };

  const handleSelectExistingDuplicate = (existingPatient: any) => {
    setSelectedPatient(existingPatient);
    setPatientSuggestions([]);
    setPatientSearchTerm("");
    setShowNewPatientModal(false);
    setNewPatientError(null);
    setDuplicatePatientMatch(null);
    if (existingPatient.chiefComplaint && !chiefComplaint) {
      setChiefComplaint(existingPatient.chiefComplaint);
    }
  };

  const handleCreateInlinePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingNewPatient) return;
    setNewPatientError(null);

    if (!newPatientName.trim() || newPatientName.trim().length < 2) {
      setNewPatientError("Full Name is required (at least 2 characters).");
      return;
    }
    if (newPatientPhone.replace(/\D/g, "").length < 7) {
      setNewPatientError("Please enter a valid Mobile Number (at least 7 digits).");
      return;
    }
    const parsedAge = Number(newPatientAge);
    if (newPatientAge === "" || Number.isNaN(parsedAge) || parsedAge < 0 || parsedAge > 130) {
      setNewPatientError("Please enter a valid Age (0–130).");
      return;
    }

    setIsSavingNewPatient(true);
    try {
      const result = await createInlinePatientForPrescription({
        name: newPatientName.trim(),
        phone: newPatientPhone.trim(),
        age: parsedAge,
        gender: newPatientGender,
        address: newPatientAddress.trim() || null,
        email: newPatientEmail.trim() || null,
      });

      if (!result.success) {
        if (result.code === "DUPLICATE_FOUND" && result.existingPatient) {
          setDuplicatePatientMatch(result.existingPatient);
        }
        setNewPatientError(result.error || "Failed to register patient.");
        return;
      }

      setSelectedPatient(result.patient);
      setPatientSuggestions([]);
      setPatientSearchTerm("");
      setShowNewPatientModal(false);
      setNewPatientName("");
      setNewPatientPhone("");
      setNewPatientAge("");
      setNewPatientGender("Male");
      setNewPatientAddress("");
      setNewPatientEmail("");
      setDuplicatePatientMatch(null);
      setNewPatientError(null);
    } catch (err: any) {
      setNewPatientError(err?.message || "Failed to save patient.");
    } finally {
      setIsSavingNewPatient(false);
    }
  };

  // Instant 1-character Remedy Autocomplete handler (0ms local catalog filter + stale-safe fallback)
  const runMedicineFilter = async (term: string, rowIndex: number) => {
    const clean = term.trim();
    const seq = ++medicineSearchSeqRef.current;

    if (!clean) {
      setActiveRowIndex(null);
      setMedicineSuggestions([]);
      setHighlightedIndex(0);
      return;
    }

    setActiveRowIndex(rowIndex);
    setHighlightedIndex(0);

    const catalog = preloadedOptions.medicines;
    if (catalog && catalog.length > 0) {
      const results = filterMedicineCatalog(catalog, clean, 30);
      if (seq === medicineSearchSeqRef.current) {
        setMedicineSuggestions(results);
      }
      return;
    }

    const results = await searchMedicines(clean);
    if (seq === medicineSearchSeqRef.current) {
      setMedicineSuggestions(results);
    }
  };

  const handleMedicineSearch = (term: string, rowIndex: number) => {
    updateMedicineRow(rowIndex, "medicineName", term);
    updateMedicineRow(rowIndex, "medicineId", "");
    void runMedicineFilter(term, rowIndex);
  };

  // Keyboard navigation inside remedy input (WITH LIVE INPUT PREVIEW)
  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIndex: number
  ) => {
    if (e.key === "Escape") {
      if (activeRowIndex === rowIndex) {
        e.preventDefault();
        closeMedicineDropdown();
      }
      return;
    }

    if (e.key === "Tab") {
      if (activeRowIndex === rowIndex) {
        closeMedicineDropdown();
      }
      return;
    }

    if (activeRowIndex !== rowIndex || medicineSuggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      const nextIdx =
        highlightedIndex < medicineSuggestions.length - 1
          ? highlightedIndex + 1
          : 0;
      setHighlightedIndex(nextIdx);

      // LIVE PREVIEW IN INPUT
      if (medicineSuggestions[nextIdx]) {
        updateMedicineRow(
          rowIndex,
          "medicineName",
          medicineSuggestions[nextIdx].name
        );
        updateMedicineRow(
          rowIndex,
          "medicineId",
          medicineSuggestions[nextIdx].id
        );
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prevIdx =
        highlightedIndex > 0
          ? highlightedIndex - 1
          : medicineSuggestions.length - 1;
      setHighlightedIndex(prevIdx);

      // LIVE PREVIEW IN INPUT
      if (medicineSuggestions[prevIdx]) {
        updateMedicineRow(
          rowIndex,
          "medicineName",
          medicineSuggestions[prevIdx].name
        );
        updateMedicineRow(
          rowIndex,
          "medicineId",
          medicineSuggestions[prevIdx].id
        );
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (medicineSuggestions[highlightedIndex]) {
        selectMedicineSuggestion(medicineSuggestions[highlightedIndex], rowIndex);
      }
    }
  };

  const selectMedicineSuggestion = (suggestion: any, rowIndex: number) => {
    updateMedicineRow(rowIndex, "medicineName", suggestion.name);
    updateMedicineRow(rowIndex, "medicineId", suggestion.id);
    closeMedicineDropdown();
  };

  const updateMedicineRow = (
    index: number,
    field: keyof MedicineRow,
    value: string
  ) => {
    setMedicines((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const addMedicineRow = () => {
    setMedicines((prev) => [
      ...prev,
      {
        id: `row-${Date.now()}`,
        medicineName: "",
        potency: "30C",
        form: defaultForm,
        dose: defaultDose,
        frequency: defaultFrequency,
        duration: "7 days",
        instructions: defaultInstruction,
      },
    ]);
  };

  const removeMedicineRow = (index: number) => {
    if (medicines.length === 1) {
      updateMedicineRow(0, "medicineName", "");
      return;
    }
    setMedicines((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddFromQuickPrescriber = (payload: QuickPrescriberSelectionPayload) => {
    const cleanName = payload.medicineName.trim().toLowerCase();
    const matchedCatalog = (preloadedOptions.medicines || []).find(
      (m: any) => String(m.name || "").trim().toLowerCase() === cleanName
    );
    const newRow: MedicineRow = {
      id: `qp-row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      medicineName: payload.medicineName,
      medicineId: matchedCatalog?.id || null,
      potency: payload.potency || "30C",
      form: defaultForm,
      dose: payload.dose || defaultDose,
      frequency: payload.frequency || defaultFrequency,
      duration: payload.duration || "3 days",
      instructions: payload.instructions || defaultInstruction,
    };

    setMedicines((prev) => {
      if (prev.length === 1 && !prev[0].medicineName.trim()) {
        return [newRow];
      }
      return [...prev, newRow];
    });
  };

  // Toggle quick predefined dietary advice in Section 3
  const toggleQuickAdvice = (adviceText: string) => {
    setGeneralInstructions((prev: string) => {
      const lines = (prev || "")
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l.length > 0);

      const exists = lines.some(
        (l) => l === adviceText || l === `• ${adviceText}` || adviceText.includes(l)
      );

      if (exists) {
        // Remove line
        return lines
          .filter(
            (l) => l !== adviceText && l !== `• ${adviceText}` && !adviceText.includes(l)
          )
          .join("\n");
      } else {
        // Add line
        return [...lines, adviceText].join("\n");
      }
    });
  };

  const handleActionSubmit = async (
    e: React.FormEvent,
    action: "save" | "print" = "save"
  ) => {
    e.preventDefault();
    setError(null);

    if (!selectedPatient) {
      setError("Please search and select a patient for this prescription. (براہ کرم پہلے مریض کا انتخاب کریں)");
      return;
    }

    const validItems = medicines.filter(
      (m) => m.medicineName && m.medicineName.trim().length > 0
    );

    if (validItems.length === 0) {
      setError("Please add at least one medicine with a remedy name. (کم از کم ایک دوائی شامل کریں)");
      return;
    }

    setIsSubmitting(true);
    setSubmitAction(action);
    try {
      const payload = {
        patientId: selectedPatient.id,
        prescriptionDate: prescriptionDate,
        chiefComplaint: chiefComplaint || null,
        symptoms:
          selectedClinicalSymptoms.length > 0
            ? selectedClinicalSymptoms.map((s) => s.englishName).join("\n")
            : null,
        clinicalNotes: clinicalNotes || null,
        generalInstructions: generalInstructions || null,
        followUpDays: followUpDays ? Number(followUpDays) : null,
        items: validItems.map((item, idx) => ({
          medicineName: item.medicineName.trim(),
          medicineId: item.medicineId || null,
          potency: item.potency.trim(),
          form: item.form || null,
          dose: item.dose || null,
          frequency: item.frequency || null,
          duration: item.duration || null,
          instructions: item.instructions || null,
          sortOrder: idx + 1,
        })),
        aggravatingFactors: selectedAggravating.map((f) => ({
          factorId: f.factorId ?? null,
          name: f.name,
          category: f.category ?? null,
          isCustom: Boolean(f.isCustom),
        })),
        relievingFactors: selectedRelieving.map((f) => ({
          factorId: f.factorId ?? null,
          name: f.name,
          category: f.category ?? null,
          isCustom: Boolean(f.isCustom),
        })),
        investigations: selectedInvestigations.map((inv) => ({
          investigationId: inv.investigationId ?? null,
          name: inv.name,
          category: inv.category ?? null,
          notes: inv.notes ?? null,
          isCustom: Boolean(inv.isCustom),
        })),
        layoutId: selectedLayout,
      };

      if (isEditMode && initialData?.id) {
        await updatePrescription(initialData.id, payload);
        if (editDraftStorageKey) {
          try {
            localStorage.removeItem(editDraftStorageKey);
          } catch {}
        }
        if (action === "print") {
          setShowPreviewModal(true);
          requestAnimationFrame(() => {
            setTimeout(() => {
              document.title = `${selectedPatient?.name || "Prescription"}_${initialData.prescriptionNumber || initialRxNumber}`;
              window.print();
            }, 180);
          });
        } else {
          router.push(`/prescriptions/${initialData.id}`);
          router.refresh();
        }
      } else {
        const result = await createPrescription(payload);
        if (activeDraftId) {
          removePrescriptionDraft(resolvedScope, activeDraftId);
        }
        if (action === "print") {
          setShowPreviewModal(true);
          requestAnimationFrame(() => {
            setTimeout(() => {
              document.title = `${selectedPatient?.name || "Prescription"}_${result.prescriptionNumber || initialRxNumber}`;
              window.print();
            }, 180);
          });
        } else {
          setSavedPrescription(result);
        }
      }
    } catch (err: any) {
      console.error("Prescription save error:", err);
      const msg = err?.message || "";
      if (
        msg.includes("Server Components render") ||
        msg.includes("digest") ||
        msg.includes("Failed to fetch")
      ) {
        setError(
          "A server sync refresh occurred. Please click Save again to finalize."
        );
      } else {
        setError(msg || "An error occurred while saving prescription.");
      }
    } finally {
      setIsSubmitting(false);
      setSubmitAction(null);
    }
  };

  // Live preview data representation for A4 Prescription template
  const previewRx = {
    id: initialData?.id || "preview-temp",
    prescriptionNumber:
      initialData?.prescriptionNumber || initialRxNumber || "RX-2026-000001",
    prescriptionDate: prescriptionDate,
    createdAt: prescriptionDate,
    chiefComplaint: chiefComplaint || null,
    symptoms:
      selectedClinicalSymptoms.length > 0
        ? selectedClinicalSymptoms.map((s) => s.englishName).join("\n")
        : null,
    clinicalNotes: clinicalNotes || null,
    generalInstructions: generalInstructions || null,
    followUpDays: followUpDays ? Number(followUpDays) : null,
    patient: selectedPatient || {
      name: "Patient Name (مریض کا نام)",
      patientNumber: "PAT-PREVIEW",
      age: 32,
      gender: "MALE",
      phone: "0300-1234567",
      city: "Lahore",
    },
    doctor: initialData?.doctor || {
      name: clinicBranding?.doctorName || "Homeopathic Doctor",
      qualification: clinicBranding?.qualification || "",
      registrationNumber: clinicBranding?.registrationNumber || "",
      phone: clinicBranding?.phone || "",
      prescriptionColor: clinicBranding?.accentColor || "#FFFFFF",
      role: "DOCTOR",
    },
    tenant: initialData?.tenant || {
      clinicName: clinicBranding?.clinicName || "Homeopathy Clinic",
      tagline: clinicBranding?.tagline || "Gentle. Natural. Effective.",
      phone: clinicBranding?.phone || "",
      email: clinicBranding?.email || "",
      address: clinicBranding?.address || "",
      timings: clinicBranding?.timings || "",
      logo: clinicBranding?.logo || "",
      digitalSignature: clinicBranding?.digitalSignature || "",
      accentColor: clinicBranding?.accentColor || "#FFFFFF",
      templatePreset: clinicBranding?.templatePreset || "sage",
      showQrCode: clinicBranding?.showQrCode ?? true,
      prescriptionHeader: clinicBranding?.prescriptionHeader || "",
      prescriptionFooter: clinicBranding?.prescriptionFooter || "",
      clinicNameFontSize: clinicBranding?.clinicNameFontSize || 19,
      clinicNameFontStyle: clinicBranding?.clinicNameFontStyle || "serif",
      doctorNameFontSize: clinicBranding?.doctorNameFontSize || 26,
      doctorNameFontStyle: clinicBranding?.doctorNameFontStyle || "serif",
      accountStatus: "active",
    },
    items: medicines
      .filter((m) => m.medicineName && m.medicineName.trim().length > 0)
      .map((item, idx) => {
        const matchedMed = preloadedOptions.medicines?.find(
          (m) =>
            (item.medicineId && m.id === item.medicineId) ||
            m.name.toLowerCase() === item.medicineName.trim().toLowerCase()
        );
        return {
          id: item.id,
          medicineName: item.medicineName.trim(),
          abbreviation: matchedMed?.abbreviation ?? null,
          potency: item.potency || "30C",
          form: item.form,
          dose: item.dose,
          frequency: item.frequency,
          duration: item.duration,
          instructions: item.instructions,
          sortOrder: idx + 1,
        };
      }),
    aggravatingFactors: selectedAggravating,
    relievingFactors: selectedRelieving,
    investigations: selectedInvestigations,
  };

  // Saved Success Screen
  if (savedPrescription) {
    return (
      <div className="max-w-2xl mx-auto py-12 text-center space-y-6">
        <div className="h-16 w-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center ring-8 ring-emerald-50 shadow-sm">
          <CheckCircle2 className="h-10 w-10" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-slate-900">
            Prescription Saved Successfully!
          </h1>
          <p className="text-sm text-slate-600 font-mono font-bold">
            Prescription #{savedPrescription.prescriptionNumber}
          </p>
          <p className="text-xs text-slate-500">
            Issued to <strong className="text-slate-800">{selectedPatient?.name}</strong> on {prescriptionDate}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
          <Link href={`/prescriptions/${savedPrescription.id}/print`}>
            <Button variant="primary" size="lg" className="font-bold shadow-md">
              <Printer className="h-4 w-4 mr-2" />
              Print Bilingual Letterhead (A4)
            </Button>
          </Link>

          <Link href={`/prescriptions/${savedPrescription.id}`}>
            <Button variant="outline" size="lg">
              <FileText className="h-4 w-4 mr-2" />
              View Full Prescription
            </Button>
          </Link>

          <Link href={`/prescriptions/${savedPrescription.id}/edit`}>
            <Button variant="secondary" size="lg">
              <Edit3 className="h-4 w-4 mr-2" />
              Edit Prescription (ترمیم کریں)
            </Button>
          </Link>

          <Button
            variant="ghost"
            size="lg"
            onClick={() => {
              const freshId = createUniqueDraftId();
              resetToCleanDraftState(false);
              setActiveDraftId(freshId);
              setDismissedDraftBanner(false);
              setPreviousDrafts(listDoctorDraftSummaries(resolvedScope, freshId));
              if (typeof window !== "undefined") {
                window.history.replaceState(null, "", buildDraftUrl(freshId));
              }
            }}
          >
            + Create Another Prescription
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-12 print:max-w-none print:m-0 print:p-0 print:space-y-0">
      {/* Top Action & Command Header */}
      <div className="no-print bg-white/95 backdrop-blur-md sticky top-0 z-40 -mx-2 sm:-mx-4 px-3 sm:px-5 py-3 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center justify-between sm:justify-start gap-3">
          <Link
            href={isEditMode ? `/prescriptions/${initialData?.id}` : "/prescriptions"}
            className="inline-flex items-center text-xs font-bold text-slate-600 hover:text-slate-950 transition-colors bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg shrink-0"
          >
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            {isEditMode ? "Back" : "Prescriptions"}
          </Link>

          <div className="flex items-center gap-1.5 bg-slate-900 text-emerald-400 px-3 py-1.5 rounded-lg shadow-xs">
            <span className="text-[11px] text-slate-400 font-medium">RX #:</span>
            <span className="font-mono font-bold text-xs tracking-wider">
              {initialData?.prescriptionNumber || initialRxNumber}
            </span>
          </div>
        </div>

        {/* TOP ACTION BUTTONS: Preview, Save, Print */}
        <div className="flex flex-wrap items-center gap-2 justify-end">
          {/* 1. Preview Prescription */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowPreviewModal(true)}
            className="border-indigo-300 bg-indigo-50/50 hover:bg-indigo-100/70 text-indigo-700 font-bold shadow-xs text-xs h-9 px-3.5 flex items-center gap-1.5"
          >
            <Eye className="h-4 w-4 text-indigo-600" />
            <span>Preview</span>
          </Button>

          {/* 2. Save Prescription (Save Only) */}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isSubmitting}
            onClick={(e) => handleActionSubmit(e, "save")}
            className="border-slate-300 bg-slate-800 hover:bg-slate-900 text-white font-bold shadow-xs text-xs h-9 px-4 flex items-center gap-1.5"
          >
            <Save className="h-4 w-4 text-emerald-400" />
            <span>{isSubmitting && submitAction === "save" ? "Saving..." : "Save"}</span>
          </Button>

          {/* 3. Print Prescription (Save & Print) */}
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={isSubmitting}
            onClick={(e) => handleActionSubmit(e, "print")}
            className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black shadow-md text-xs h-9 px-4 flex items-center gap-1.5 ring-2 ring-emerald-500/20"
          >
            <Printer className="h-4 w-4 text-white" />
            <span>{isSubmitting && submitAction === "print" ? "Processing..." : "Print"}</span>
          </Button>
        </div>
      </div>

      <form onSubmit={(e) => handleActionSubmit(e, "save")} className="space-y-5 no-print">
        {!isEditMode && !dismissedDraftBanner && previousDrafts.length > 0 && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Clock className="h-4 w-4 text-amber-700 shrink-0" />
              <span className="truncate">
                Previous unsaved draft preserved:{" "}
                <strong>{previousDrafts[0].patientName}</strong>
                {previousDrafts[0].chiefComplaintPreview
                  ? ` — ${previousDrafts[0].chiefComplaintPreview}`
                  : ""}
                {previousDrafts[0].medicineCount > 0
                  ? ` (${previousDrafts[0].medicineCount} ${
                      previousDrafts[0].medicineCount === 1 ? "remedy" : "remedies"
                    })`
                  : ""}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  const targetDraftId = previousDrafts[0].draftId;
                  router.push(`/prescriptions/new?draftId=${encodeURIComponent(targetDraftId)}`);
                }}
                className="h-7 px-2.5 text-[11px] font-bold border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
              >
                Continue Previous Draft
              </Button>
              <button
                type="button"
                onClick={() => setDismissedDraftBanner(true)}
                className="text-amber-700 hover:text-amber-950 p-1"
                aria-label="Dismiss previous draft notice"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. COMPACT PATIENT & CONSULTATION BAR */}
        {/* 1. PATIENT INFORMATION & SELECTION */}
        <Card className="border-indigo-200 shadow-md overflow-visible relative z-30">
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-3.5 text-white flex flex-wrap items-center justify-between gap-2 border-b border-indigo-500/20 rounded-t-xl">
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-7 w-7 rounded-lg bg-indigo-500/20 text-indigo-300 flex items-center justify-center font-bold text-xs shrink-0">
                1
              </div>
              <h2 className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                <Users className="h-4 w-4 text-indigo-400 shrink-0" />
                <span>Patient Information &amp; Selection</span>
              </h2>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!isEditMode && (
                <Button
                  type="button"
                  size="sm"
                  onClick={openNewPatientForm}
                  className="bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-xs h-8 px-3 shadow-sm"
                >
                  <UserPlus className="h-3.5 w-3.5 mr-1.5 shrink-0" />
                  Add New Patient
                </Button>
              )}
              <span className="text-[10px] bg-indigo-500/20 text-indigo-200 px-2.5 py-0.5 rounded-full border border-indigo-400/30 whitespace-nowrap">
                Required Step
              </span>
            </div>
          </div>

          <CardContent className="p-4 sm:p-5 space-y-3">
            {selectedPatient ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-3.5 py-3 rounded-xl bg-emerald-50/90 border border-emerald-200 text-xs">
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                    {selectedPatient.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">
                        {selectedPatient.name}
                      </span>
                      <Badge variant="default" className="text-[10px] bg-emerald-100 text-emerald-800 border-emerald-200">
                        {selectedPatient.patientNumber}
                      </Badge>
                      <span className="text-slate-600 font-medium">
                        {selectedPatient.gender} • {selectedPatient.age ?? "—"} yrs
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3 w-3 text-emerald-700" />
                        {selectedPatient.phone || selectedPatient.whatsapp || "No phone"}
                      </span>
                      {selectedPatient.address && (
                        <span className="inline-flex items-center gap-1 truncate max-w-xs">
                          <MapPin className="h-3 w-3 text-slate-500 shrink-0" />
                          {selectedPatient.address}
                        </span>
                      )}
                      {selectedPatient.email && (
                        <span className="inline-flex items-center gap-1 truncate max-w-xs">
                          <Mail className="h-3 w-3 text-slate-500 shrink-0" />
                          {selectedPatient.email}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <Link
                    href={`/patients/${selectedPatient.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900 px-2.5 py-1 rounded-lg border border-indigo-200 bg-white hover:bg-indigo-50 transition-colors"
                  >
                    <Edit3 className="h-3 w-3" />
                    Edit Patient Details
                  </Link>
                  {!isEditMode && (
                    <button
                      type="button"
                      onClick={() => setSelectedPatient(null)}
                      className="text-xs font-bold text-rose-600 hover:text-rose-800 px-2.5 py-1 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 transition-colors"
                    >
                      Change
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="relative">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Search Existing Patient or Register New <span className="text-rose-500">*</span>
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={patientSearchTerm}
                      onChange={(e) => handlePatientSearch(e.target.value)}
                      placeholder="Search by patient name, mobile number, or PAT number..."
                      className="w-full pl-9 pr-4 py-2.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-none shadow-2xs"
                    />
                  </div>
                  {!isEditMode && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={openNewPatientForm}
                      className="h-9 sm:h-auto px-3.5 text-xs font-bold border-emerald-300 text-emerald-700 hover:bg-emerald-50 shrink-0"
                    >
                      <UserPlus className="h-3.5 w-3.5 mr-1.5" />
                      + Add New Patient
                    </Button>
                  )}
                </div>

                {/* Suggestions Dropdown */}
                {patientSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white rounded-xl border border-slate-200 shadow-2xl z-50 max-h-56 overflow-y-auto divide-y divide-slate-100">
                    {patientSuggestions.map((pat) => (
                      <div
                        key={pat.id}
                        onClick={() => {
                          setSelectedPatient(pat);
                          setPatientSuggestions([]);
                          setPatientSearchTerm("");
                          if (pat.chiefComplaint && !chiefComplaint) {
                            setChiefComplaint(pat.chiefComplaint);
                          }
                        }}
                        className="p-2.5 hover:bg-emerald-50/90 cursor-pointer flex items-center justify-between transition-colors text-xs"
                      >
                        <div>
                          <p className="font-bold text-slate-900">
                            {pat.name}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {pat.patientNumber} • {pat.gender}, {pat.age ?? "—"} yrs • {pat.phone || "No phone"}
                          </p>
                        </div>
                        <Badge variant="default" className="text-[10px]">Select</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 2. COMPLETE CLINICAL ASSESSMENT (DATE, COMPLAINTS, DIAGNOSIS, SYMPTOMS, AGGRAVATING & RELIEVING FACTORS, COMPARE REMEDIES) */}
        <Card className="border-indigo-200 shadow-md overflow-visible relative z-25">
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-3.5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-indigo-500/20 rounded-t-xl">
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-7 w-7 rounded-lg bg-indigo-500/20 text-indigo-300 flex items-center justify-center font-bold text-xs shrink-0">
                2
              </div>
              <div className="min-w-0">
                <h2 className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                  <Stethoscope className="h-4 w-4 text-indigo-300 shrink-0" />
                  <span>Complete Clinical Assessment</span>
                </h2>
                <span className="text-[10px] text-indigo-200/80 block sm:inline">
                  {selectedClinicalSymptoms.length} Symptoms • {selectedAggravating.length} Aggravating • {selectedRelieving.length} Relieving
                </span>
              </div>
            </div>

            <Button
              type="button"
              size="sm"
              onClick={() => setShowComparativeAnalysis(true)}
              disabled={
                selectedClinicalSymptoms.length === 0 &&
                selectedAggravating.length === 0 &&
                selectedRelieving.length === 0
              }
              className="bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-xs shadow-md h-9 px-3.5 whitespace-nowrap disabled:opacity-40"
            >
              <GitCompare className="h-3.5 w-3.5 mr-1.5 shrink-0" />
              Compare Remedies
            </Button>
          </div>

          <CardContent className="p-4 space-y-4">
            <ClinicalCaseIntake
              patientId={selectedPatient?.id || null}
              value={clinicalIntake}
              onChange={setClinicalIntake}
              onApplyToAssessment={handleApplyClinicalIntake}
            />

            {/* A. Prescription Date, Chief Complaints, Clinical Diagnosis & Quick Prescriber */}
            <div className="space-y-3 pb-3 border-b border-slate-100">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
                <div className="md:col-span-4">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Prescription Date
                  </label>
                  <input
                    type="date"
                    value={prescriptionDate}
                    onChange={(e) => setPrescriptionDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-medium"
                    required
                  />
                </div>
                <div className="md:col-span-8">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Clinical Diagnosis / Notes
                  </label>
                  <input
                    type="text"
                    value={clinicalNotes}
                    onChange={(e) => setClinicalNotes(e.target.value)}
                    placeholder="Clinical Diagnosis / Notes..."
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <ChiefComplaintSelector
                  library={preloadedOptions.chiefComplaints || []}
                  value={chiefComplaint}
                  onChange={setChiefComplaint}
                />
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowComplaintSuggestions(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 transition-colors"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Quick Prescriber Suggestions</span>
                    {isLoadingComplaintSuggestions ? (
                      <span className="ml-1 text-[10px] font-semibold text-emerald-700">
                        (Searching...)
                      </span>
                    ) : complaintSuggestions && complaintSuggestions.totalMatches > 0 ? (
                      <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-600 text-white">
                        {complaintSuggestions.totalMatches}
                      </span>
                    ) : null}
                  </button>
                </div>
              </div>
            </div>

            {/* Subsection 1: Clinical Symptoms & Modalities */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-800">
                  1. Clinical Symptoms &amp; Modalities
                </span>
                <span className="text-[10px] text-slate-500">
                  {selectedClinicalSymptoms.length} selected
                </span>
              </div>
              <ClinicalSymptomSelector
                library={preloadedOptions.clinicalSymptoms || []}
                chiefComplaintText={chiefComplaint}
                selectedSymptoms={selectedClinicalSymptoms}
                aggravatingCount={selectedAggravating.length}
                relievingCount={selectedRelieving.length}
                hideCompareButton
                onChangeSymptoms={setSelectedClinicalSymptoms}
                onOpenCompareRemedies={() => setShowComparativeAnalysis(true)}
              />
            </div>

            {/* Subsection 2: Aggravating Factors */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-rose-800">
                  2. Aggravating Factors
                </span>
                <span className="text-[10px] text-slate-500">
                  {selectedAggravating.length} selected
                </span>
              </div>
              <FactorSelectorCard
                title="Aggravating Factors (شدت بڑھانے والے عوامل)"
                subtitle="Conditions that worsen the patient's symptoms"
                accent="rose"
                icon={<TrendingUp className="h-4 w-4" />}
                library={preloadedOptions.aggravatingFactors || []}
                selected={selectedAggravating}
                onChange={setSelectedAggravating}
              />
            </div>

            {/* Subsection 3: Relieving Factors */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                  3. Relieving Factors
                </span>
                <span className="text-[10px] text-slate-500">
                  {selectedRelieving.length} selected
                </span>
              </div>
              <FactorSelectorCard
                title="Relieving Factors (آرام دینے والے عوامل)"
                subtitle="Conditions that relieve or improve the patient's symptoms"
                accent="emerald"
                icon={<CheckCircle2 className="h-4 w-4" />}
                library={preloadedOptions.relievingFactors || []}
                selected={selectedRelieving}
                onChange={setSelectedRelieving}
              />
            </div>

            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-slate-500">
                Compare documented remedies across published books using your selected symptoms and modalities.
              </p>
              <Button
                type="button"
                size="sm"
                onClick={() => setShowComparativeAnalysis(true)}
                disabled={
                  selectedClinicalSymptoms.length === 0 &&
                  selectedAggravating.length === 0 &&
                  selectedRelieving.length === 0
                }
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs disabled:opacity-40"
              >
                <GitCompare className="h-3.5 w-3.5 mr-1.5" />
                Compare Remedies
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 3. HIGH-PRODUCTIVITY PRESCRIBED MEDICINES SECTION */}
        <Card className="border-emerald-200 shadow-md overflow-visible relative z-20">
          <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 p-3.5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 border-b border-emerald-500/20 rounded-t-xl">
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-7 w-7 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center font-bold text-xs shrink-0">
                3
              </div>
              <div className="min-w-0">
                <h2 className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Prescribed Homeopathic Medicines</span>
                </h2>
                <span className="text-[10px] text-emerald-200/70 hidden sm:inline">
                  {medicines.length} {medicines.length === 1 ? "Remedy" : "Remedies"} selected • Use ↑↓ Arrow keys to preview
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowQuickPrescriber(true)}
                className="bg-white/10 hover:bg-white/20 text-emerald-200 border-emerald-400/40 font-bold text-xs shadow-sm h-9 px-3 whitespace-nowrap justify-center"
              >
                <BookOpen className="h-3.5 w-3.5 mr-1.5 text-emerald-300 shrink-0" />
                <span>Quick Prescriber</span>
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={addMedicineRow}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-md h-9 px-3 whitespace-nowrap justify-center"
              >
                <Plus className="h-3.5 w-3.5 mr-1 shrink-0" />
                <span>Add Medicine</span>
              </Button>
            </div>
          </div>

          <CardContent className="p-4 space-y-3 overflow-visible">
            {medicines.map((row, idx) => {
              const isActive = activeRowIndex === idx;

              return (
                <div
                  key={row.id}
                  className={`p-3.5 rounded-xl border transition-all ${
                    isActive
                      ? "border-emerald-400 bg-emerald-50/20 shadow-sm relative z-30"
                      : "border-slate-200 bg-white hover:border-slate-300 relative z-10"
                  }`}
                  style={{ zIndex: isActive ? 40 : medicines.length - idx }}
                >
                  {/* Row Top: Medicine Name (Live Arrow Preview Autocomplete) + Potency + Form + Dose + Delete */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                    {/* Index & Medicine Search */}
                    <div
                      ref={isActive ? activeAutocompleteRef : undefined}
                      className="sm:col-span-5 relative"
                    >
                      <div className="flex items-center gap-2">
                        <span className="h-6 w-6 rounded-md bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0 border border-slate-200">
                          #{idx + 1}
                        </span>

                        <div className="relative flex-1">
                          <input
                            ref={(el) => {
                              medicineInputRefs.current[row.id] = el;
                            }}
                            type="text"
                            value={row.medicineName}
                            onChange={(e) => handleMedicineSearch(e.target.value, idx)}
                            onKeyDown={(e) => handleKeyDown(e, idx)}
                            onFocus={() => {
                              if (row.medicineName.trim().length > 0) {
                                void runMedicineFilter(row.medicineName, idx);
                              } else {
                                closeMedicineDropdown();
                              }
                            }}
                            placeholder="Type 1 letter e.g. S, N, A, Puls, Nux..."
                            className="w-full px-3 py-2 text-xs font-bold text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 placeholder:font-normal focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 shadow-2xs"
                            required
                          />

                          {row.medicineName && (
                            <button
                              type="button"
                              aria-label="Clear medicine"
                              onClick={() => {
                                updateMedicineRow(idx, "medicineName", "");
                                updateMedicineRow(idx, "medicineId", "");
                                closeMedicineDropdown();
                                medicineInputRefs.current[row.id]?.focus();
                              }}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Floating Instant Autocomplete Dropdown */}
                      {isActive && medicineSuggestions.length > 0 && (
                        <div
                          ref={suggestionsListRef}
                          role="listbox"
                          className="absolute left-8 right-0 top-full mt-1.5 bg-white rounded-xl border border-slate-200 shadow-2xl z-50 max-h-72 overflow-y-auto divide-y divide-slate-100 ring-1 ring-slate-900/10"
                        >
                          <div className="px-3 py-1.5 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between sticky top-0 border-b border-slate-100 z-10">
                            <span>Matches ({medicineSuggestions.length})</span>
                            <span className="text-emerald-700 font-normal">Use ↑↓ keys to preview & Enter</span>
                          </div>

                          {medicineSuggestions.map((sug, sIdx) => {
                            const isHighlighted = sIdx === highlightedIndex;
                            return (
                              <div
                                key={sug.id}
                                role="option"
                                aria-selected={isHighlighted}
                                onClick={() => selectMedicineSuggestion(sug, idx)}
                                onMouseEnter={() => setHighlightedIndex(sIdx)}
                                className={`p-2.5 cursor-pointer flex items-center justify-between text-xs transition-colors ${
                                  isHighlighted
                                    ? "bg-emerald-600 text-white font-medium"
                                    : "hover:bg-slate-50 text-slate-800"
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className={`font-bold ${isHighlighted ? "text-white" : "text-slate-900"}`}>
                                      {sug.name}
                                    </span>
                                    {sug.abbreviation && (
                                      <span
                                        className={`font-mono text-[11px] font-semibold px-1.5 py-0.2 rounded ${
                                          isHighlighted
                                            ? "bg-emerald-700 text-emerald-100"
                                            : "bg-indigo-50 text-indigo-700 border border-indigo-100"
                                        }`}
                                      >
                                        [{sug.abbreviation}]
                                      </span>
                                    )}
                                  </div>

                                  {(sug.commonName || sug.latinName) && (
                                    <p
                                      className={`text-[10px] truncate mt-0.5 ${
                                        isHighlighted ? "text-emerald-100" : "text-slate-500"
                                      }`}
                                    >
                                      {sug.commonName || sug.latinName}
                                    </p>
                                  )}
                                </div>

                                <Badge
                                  variant={
                                    isHighlighted
                                      ? "default"
                                      : sug.category === "Plant"
                                      ? "success"
                                      : sug.category === "Mineral"
                                      ? "secondary"
                                      : "default"
                                  }
                                  className={`text-[10px] shrink-0 ml-2 ${
                                    isHighlighted ? "bg-white/20 text-white border-transparent" : ""
                                  }`}
                                >
                                  {sug.category || "Homeopathic"}
                                </Badge>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Potency */}
                    <div className="sm:col-span-2">
                      <select
                        value={row.potency}
                        onChange={(e) => updateMedicineRow(idx, "potency", e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-indigo-900 focus:border-emerald-500 focus:outline-none"
                      >
                        {preloadedOptions.potencies.map((pot) => (
                          <option key={pot} value={pot}>
                            {pot}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Form */}
                    <div className="sm:col-span-2">
                      <select
                        value={row.form}
                        onChange={(e) => updateMedicineRow(idx, "form", e.target.value)}
                        className="w-full px-2 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                      >
                        {preloadedOptions.forms.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Dose */}
                    <div className="sm:col-span-2">
                      <select
                        value={row.dose}
                        onChange={(e) => updateMedicineRow(idx, "dose", e.target.value)}
                        className="w-full px-2 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                      >
                        {preloadedOptions.doses.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Delete Row Button */}
                    <div className="sm:col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() => removeMedicineRow(idx)}
                        disabled={medicines.length === 1 && !row.medicineName}
                        title="Remove Remedy"
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-20 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Row Bottom: Frequency (Urdu + Eng) + Duration + Instructions (Urdu + Eng) */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2 border-t border-slate-100 mt-2 text-xs">
                    {/* Frequency */}
                    <div className="sm:col-span-5 flex items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase text-slate-600 shrink-0 w-16">
                        Frequency:
                      </span>
                      <select
                        value={row.frequency}
                        onChange={(e) => updateMedicineRow(idx, "frequency", e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none urdu-font"
                      >
                        {preloadedOptions.frequencies.map((freq) => (
                          <option key={freq} value={freq}>
                            {freq}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Duration */}
                    <div className="sm:col-span-3 flex items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase text-slate-600 shrink-0 w-14">
                        Duration:
                      </span>
                      <input
                        type="text"
                        value={row.duration}
                        onChange={(e) => updateMedicineRow(idx, "duration", e.target.value)}
                        placeholder="e.g. 7 days"
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-slate-50/80 text-xs text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>

                    {/* Instructions */}
                    <div className="sm:col-span-4 flex items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase text-slate-600 shrink-0 w-14">
                        Advice:
                      </span>
                      <select
                        value={row.instructions}
                        onChange={(e) => updateMedicineRow(idx, "instructions", e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-slate-50/80 text-xs text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none truncate urdu-font"
                      >
                        {preloadedOptions.instructions.map((inst) => (
                          <option key={inst} value={inst}>
                            {inst}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Quick Add Button Bar */}
            <div className="pt-2 flex items-center justify-between">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addMedicineRow}
                className="text-emerald-700 border-emerald-300 hover:bg-emerald-50 font-bold text-xs"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                + Add Another Medicine
              </Button>

              <span className="text-[11px] text-slate-400 font-medium">
                Total Remedies: <strong>{medicines.filter((m) => m.medicineName.trim().length > 0).length}</strong>
              </span>
            </div>
          </CardContent>
        </Card>

        {/* 3.5 SUGGESTED INVESTIGATIONS */}
        <ClinicalInvestigationsSection
          investigationLibrary={preloadedOptions.investigations || []}
          selectedInvestigations={selectedInvestigations}
          onInvestigationsChange={setSelectedInvestigations}
        />

        {/* 3. MULTIPLE GENERAL INSTRUCTIONS & DIETARY ADVICE */}
        <Card className="border-amber-200 shadow-md overflow-hidden">
          <div className="bg-gradient-to-r from-slate-900 via-amber-950 to-slate-900 p-3.5 text-white flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/20">
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-7 w-7 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center font-bold text-xs shrink-0">
                3
              </div>
              <div className="min-w-0">
                <h2 className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                  <ListPlus className="h-4 w-4 text-amber-400 shrink-0" />
                  <span>General Patient Advice & Dietary Precautions</span>
                </h2>
                <span className="text-[10px] text-amber-200/70 hidden sm:inline">
                  Click any tag below to toggle advice with emojis
                </span>
              </div>
            </div>
            <span className="text-[10px] bg-amber-500/20 text-amber-200 px-2.5 py-0.5 rounded-full border border-amber-400/30 shrink-0 whitespace-nowrap">
              Clinical Advice
            </span>
          </div>

          <CardContent className="p-4 sm:p-5 space-y-4">
            {/* Quick-Select Advice Chips (Clickable Badges with Emojis) */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700">
                Quick Select Advice Tags:
              </label>
              <div className="flex flex-wrap gap-2">
                {QUICK_ADVICE_OPTIONS.map((opt) => {
                  const isSelected = generalInstructions.includes(opt.text);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      dir="rtl"
                      onClick={() => toggleQuickAdvice(opt.text)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all urdu-inline text-right ${
                        isSelected
                          ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm ring-2 ring-emerald-500/30 scale-[1.02]"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900 border border-slate-200/80"
                      }`}
                    >
                      {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-white" />}
                      <span style={{ unicodeBidi: "plaintext" }}>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start">
              {/* Editable Multi-line Text Area for Instructions (Nastaliq Typography) */}
              <div className="md:col-span-9 space-y-1">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700">
                  Detailed Advice & Precautions:
                </label>
                <textarea
                  value={generalInstructions}
                  onChange={(e) => setGeneralInstructions(e.target.value)}
                  rows={5}
                  dir="auto"
                  style={{ unicodeBidi: "plaintext" }}
                  placeholder="🌿 تیز خوشبو سے پرہیز..."
                  className={`w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none leading-loose shadow-2xs ${
                    containsUrdu(generalInstructions) ? "urdu-font" : ""
                  }`}
                />
              </div>

              {/* Follow-up Days */}
              <div className="md:col-span-3 space-y-1.5 bg-gradient-to-b from-teal-50/60 to-emerald-50/40 p-4 rounded-xl border border-teal-200/80">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700">
                  Follow-up In (Days)
                </label>
                <input
                  type="number"
                  min={0}
                  max={365}
                  value={followUpDays}
                  onChange={(e) =>
                    setFollowUpDays(e.target.value === "" ? "" : Number(e.target.value))
                  }
                  placeholder="e.g. 14"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-emerald-500 focus:outline-none font-bold"
                />
                <span className="text-xs text-emerald-900 font-bold block pt-1">
                  Next Consultation: {followUpDays ? `${followUpDays} days later` : "As needed"}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Floating Gradient Bottom Action Bar */}
        <div className="flex flex-row items-center justify-between gap-1.5 sm:gap-3 p-2.5 sm:p-4 rounded-2xl bg-slate-900 text-white shadow-xl border border-slate-800 overflow-x-auto">
          <Link href={isEditMode ? `/prescriptions/${initialData?.id}` : "/prescriptions"} className="shrink-0">
            <Button
              type="button"
              variant="outline"
              size="md"
              className="border-slate-700 text-slate-300 hover:bg-slate-800 h-9 sm:h-10 px-2.5 sm:px-4 text-[11px] sm:text-xs whitespace-nowrap"
            >
              Cancel
            </Button>
          </Link>

          <div className="flex flex-nowrap items-center gap-1.5 sm:gap-2.5 shrink-0 justify-end">
            {/* Preview Button */}
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setShowPreviewModal(true)}
              className="border-indigo-400/50 bg-indigo-950/60 text-indigo-200 hover:bg-indigo-900 font-bold text-[11px] sm:text-xs h-9 sm:h-10 px-2.5 sm:px-4 flex items-center gap-1 sm:gap-1.5 whitespace-nowrap"
            >
              <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-indigo-400 shrink-0" />
              <span>Preview</span>
            </Button>

            {/* Save Only Button */}
            <Button
              type="button"
              variant="secondary"
              size="md"
              disabled={isSubmitting}
              onClick={(e) => handleActionSubmit(e, "save")}
              className="border border-slate-700 bg-slate-800 hover:bg-slate-700 text-white font-bold text-[11px] sm:text-xs h-9 sm:h-10 px-2.5 sm:px-5 flex items-center gap-1 sm:gap-1.5 whitespace-nowrap"
            >
              <Save className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-400 shrink-0" />
              <span>{isSubmitting && submitAction === "save" ? "Saving..." : "Save"}</span>
            </Button>

            {/* Save & Print Button */}
            <Button
              type="button"
              variant="primary"
              size="md"
              disabled={isSubmitting}
              onClick={(e) => handleActionSubmit(e, "print")}
              className="bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black shadow-lg text-[11px] sm:text-xs h-9 sm:h-10 px-3 sm:px-6 flex items-center gap-1 sm:gap-1.5 ring-2 ring-emerald-400/30 whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-950 shrink-0" />
              <span>{isSubmitting && submitAction === "print" ? "Processing..." : "Save & Print"}</span>
            </Button>
          </div>
        </div>
      </form>

      {/* Inline New Patient Registration Modal (outside prescription <form> to avoid nested forms) */}
      {showNewPatientModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 no-print">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 px-5 py-3.5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-emerald-400" />
                <h3 className="text-sm font-bold">Add New Patient</h3>
              </div>
              <button
                type="button"
                onClick={closeNewPatientForm}
                className="text-slate-300 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
                aria-label="Close new patient form"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateInlinePatient} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={newPatientName}
                    onChange={(e) => setNewPatientName(e.target.value)}
                    placeholder="e.g. Muhammad Ali"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                    required
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Mobile Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    value={newPatientPhone}
                    onChange={(e) => {
                      setNewPatientPhone(e.target.value);
                      setNewPatientError(null);
                    }}
                    placeholder="e.g. 0300-1234567"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Age (Years) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={130}
                    value={newPatientAge}
                    onChange={(e) => setNewPatientAge(e.target.value)}
                    placeholder="e.g. 34"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Gender <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(["Male", "Female"] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setNewPatientGender(g)}
                        className={`py-2 px-3 rounded-lg text-xs font-bold border transition-colors ${
                          newPatientGender === g
                            ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                            : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Address <span className="font-normal text-slate-400">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={newPatientAddress}
                    onChange={(e) => setNewPatientAddress(e.target.value)}
                    placeholder="Street, sector, or city..."
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Email <span className="font-normal text-slate-400">(Optional)</span>
                  </label>
                  <input
                    type="email"
                    value={newPatientEmail}
                    onChange={(e) => setNewPatientEmail(e.target.value)}
                    placeholder="patient@example.com"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {duplicatePatientMatch && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 space-y-2 text-xs">
                  <div className="flex items-start gap-2 text-amber-900">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Existing Patient Found with This Mobile Number</p>
                      <p className="text-[11px] text-amber-800 mt-0.5">
                        <strong>{duplicatePatientMatch.name}</strong> ({duplicatePatientMatch.patientNumber}) •{" "}
                        {duplicatePatientMatch.gender}, {duplicatePatientMatch.age ?? "—"} yrs •{" "}
                        {duplicatePatientMatch.phone || duplicatePatientMatch.whatsapp}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleSelectExistingDuplicate(duplicatePatientMatch)}
                    className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs h-8"
                  >
                    <Check className="h-3.5 w-3.5 mr-1.5" />
                    Select Existing Patient
                  </Button>
                </div>
              )}

              {newPatientError && !duplicatePatientMatch && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{newPatientError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={closeNewPatientForm}
                  disabled={isSavingNewPatient}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSavingNewPatient}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4"
                >
                  {isSavingNewPatient ? "Saving..." : "Save & Select Patient"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Live Prescription Preview Modal */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-2 sm:p-4 animate-in fade-in duration-200 a4-preview-modal print:static print:block print:bg-white print:p-0 print:backdrop-blur-none">
          <div className="bg-slate-100 rounded-2xl shadow-2xl border border-slate-300 w-full max-w-6xl h-[94vh] flex flex-col overflow-hidden a4-preview-dialog print:block print:h-auto print:max-w-none print:rounded-none print:border-0 print:shadow-none print:bg-white print:overflow-visible">
            {/* Modal Header */}
            <div className="no-print bg-slate-900 text-white px-2.5 sm:px-5 py-2 sm:py-2.5 flex items-center justify-between gap-1.5 sm:gap-2 shrink-0 border-b border-slate-800">
              <div className="hidden md:flex items-center gap-2.5 min-w-0">
                <div className="h-8 w-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold shrink-0">
                  <Eye className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    Prescription Live Preview
                  </h3>
                  <p className="text-[11px] text-slate-400 truncate">
                    {selectedPatient ? selectedPatient.name : "Not selected yet"} • {prescriptionDate}
                  </p>
                </div>
              </div>

              {/* Compact Zoom Controls */}
              <div
                className="flex items-center gap-0.5 sm:gap-1 bg-slate-800/90 border border-slate-700 rounded-lg px-1 sm:px-1.5 py-0.5 sm:py-1 shrink-0"
                aria-label="Preview zoom controls"
              >
                <button
                  type="button"
                  title="Zoom Out"
                  aria-label="Zoom Out"
                  disabled={previewResolvedScale <= 0.36}
                  onClick={() => {
                    const next = stepZoomScale(previewResolvedScale, "out", 0.35);
                    setPreviewZoomMode("manual");
                    setPreviewManualScale(next);
                  }}
                  className="h-6 w-5 sm:w-6 rounded text-slate-200 hover:bg-slate-700 disabled:opacity-35 font-bold text-xs flex items-center justify-center transition-colors"
                >
                  −
                </button>
                <span
                  data-testid="preview-zoom-percent"
                  className="text-[10px] sm:text-[11px] font-mono font-bold text-emerald-300 px-1 min-w-[34px] sm:min-w-[42px] text-center"
                >
                  {previewZoomPercent}%
                </span>
                <button
                  type="button"
                  title="Zoom In"
                  aria-label="Zoom In"
                  disabled={previewResolvedScale >= MAX_PREVIEW_ZOOM - 0.01}
                  onClick={() => {
                    const next = stepZoomScale(previewResolvedScale, "in", 0.35);
                    setPreviewZoomMode("manual");
                    setPreviewManualScale(next);
                  }}
                  className="h-6 w-5 sm:w-6 rounded text-slate-200 hover:bg-slate-700 disabled:opacity-35 font-bold text-xs flex items-center justify-center transition-colors"
                >
                  +
                </button>
                <div className="hidden sm:block h-4 w-px bg-slate-700 mx-0.5" />
                <button
                  type="button"
                  onClick={() => setPreviewZoomMode("fit-width")}
                  className={`hidden sm:inline-flex px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${
                    previewZoomMode === "fit-width"
                      ? "bg-emerald-600 text-white"
                      : "text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  Fit Width
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewZoomMode("manual");
                    setPreviewManualScale(1);
                  }}
                  className={`hidden sm:inline-flex px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${
                    previewZoomMode === "manual" && Math.abs(previewManualScale - 1) < 0.01
                      ? "bg-emerald-600 text-white"
                      : "text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  100%
                </button>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    document.title = `${selectedPatient?.name || "Prescription"}_${initialData?.prescriptionNumber || initialRxNumber}`;
                    window.print();
                  }}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs h-7 sm:h-8 px-2.5 sm:px-3"
                >
                  <Printer className="h-3.5 w-3.5 mr-1" />
                  <span className="sm:hidden">Print</span>
                  <span className="hidden sm:inline">Print Now</span>
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={isSubmitting}
                  onClick={(e) => {
                    setShowPreviewModal(false);
                    handleActionSubmit(e, "save");
                  }}
                  className="bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs h-7 sm:h-8 px-2.5 sm:px-3"
                >
                  <Save className="h-3.5 w-3.5 mr-1 text-emerald-400" />
                  Save
                </Button>
                <button
                  type="button"
                  aria-label="Close preview"
                  onClick={() => setShowPreviewModal(false)}
                  className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Layout Switcher Bar (Hidden on Print) */}
            <div className="px-3 py-2 bg-slate-100 border-b border-slate-200 no-print">
              <PreviewLayoutSwitcher
                activeLayout={selectedLayout}
                onChangeLayout={setSelectedLayout}
                savedDefaultLayout={savedDefaultLayout}
                onSavedAsDefault={setSavedDefaultLayout}
                compact={true}
              />
            </div>

            {/* True A4 Zoomed Preview Stage with Vertical Scrolling */}
            <A4PreviewStage
              zoomMode={previewZoomMode}
              manualScale={previewManualScale}
              fitMobileViewport={true}
              onScaleChange={(scale, pct) => {
                setPreviewResolvedScale(scale);
                setPreviewZoomPercent(pct);
              }}
            >
              <PrescriptionRenderer
                rx={previewRx}
                preset={selectedLayout}
                showVerification={true}
                fixedA4={true}
              />
            </A4PreviewStage>
          </div>
        </div>
      )}
      {/* Quick Prescriber Clinical Reference Drawer */}
      <QuickPrescriberDrawer
        isOpen={showQuickPrescriber}
        onClose={() => setShowQuickPrescriber(false)}
        onConfirmAddRemedy={handleAddFromQuickPrescriber}
        defaultDose={defaultDose}
        defaultFrequency={defaultFrequency}
        defaultInstruction={defaultInstruction}
      />

      {/* Smart Chief Complaint Suggestions Drawer */}
      <QuickPrescriberSuggestionsDrawer
        isOpen={showComplaintSuggestions}
        onClose={() => setShowComplaintSuggestions(false)}
        complaints={effectiveSuggestionQueries}
        suggestions={complaintSuggestions}
        isLoading={isLoadingComplaintSuggestions}
        error={complaintSuggestionsError}
        onConfirmAddRemedy={handleAddFromQuickPrescriber}
        defaultDose={defaultDose}
        defaultFrequency={defaultFrequency}
        defaultInstruction={defaultInstruction}
      />

      {/* Phase 2: Multi-Book Comparative Remedy Analysis Drawer */}
      <ComparativeRemedyDrawer
        isOpen={showComparativeAnalysis}
        onClose={() => setShowComparativeAnalysis(false)}
        patientId={selectedPatient?.id || null}
        chiefComplaints={parsedComplaints}
        selectedSymptoms={selectedClinicalSymptoms}
        aggravatingFactors={selectedAggravating.map((f) => ({
          id: f.factorId,
          name: f.name,
          category: f.category,
          isCustom: f.isCustom,
        }))}
        relievingFactors={selectedRelieving.map((f) => ({
          id: f.factorId,
          name: f.name,
          category: f.category,
          isCustom: f.isCustom,
        }))}
        onConfirmAddRemedy={({ medicineName, potency }) =>
          handleAddFromQuickPrescriber({
            medicineName,
            potency: potency || "30C",
            dose: defaultDose,
            frequency: defaultFrequency,
            duration: "3 days",
            instructions: defaultInstruction,
          })
        }
      />
    </div>
  );
}
