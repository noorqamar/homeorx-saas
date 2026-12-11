"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  FileText,
  GitCompare,
  Loader2,
  Mic,
  MicOff,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Square,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type {
  ExtractedClinicalItem,
  IntakeCategoryKey,
  StructuredCaseExtraction,
} from "@/lib/clinical-case-intake";
import {
  runBrowserImageOcr,
  runBrowserScannedPdfOcr,
} from "@/lib/clinical-pdf-ocr";
import {
  classifyMicrophoneError,
  getSpeechRecognitionConstructor,
  queryMicrophonePermission,
  verifyAndReleaseMicrophone,
  type ClassifiedMicError,
} from "@/lib/microphone-permission";

export type VoiceLanguageOption =
  | "ur-PK"
  | "en-PK"
  | "en-US"
  | "pa-Guru-IN"
  | "hi-IN"
  | "auto";

export function resolveRecognitionLocale(lang: VoiceLanguageOption): string {
  return lang === "auto" ? "ur-PK" : lang;
}

function resolveOcrLangMode(lang: VoiceLanguageOption): "en-US" | "ur-PK" | "en-PK" {
  if (lang === "ur-PK" || lang === "auto") return "ur-PK";
  if (lang === "en-PK") return "en-PK";
  return "en-US";
}

function shouldUseRtlUrduDisplay(text: string, speechLang?: VoiceLanguageOption): boolean {
  return /[\u0600-\u06FF]/.test(text) || speechLang === "ur-PK" || speechLang === "auto";
}

export interface UploadedIntakeDocument {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  status: "PROCESSING" | "OCR_PROCESSING" | "EXTRACTED" | "OCR_REQUIRED" | "FAILED";
  extractedText: string;
  warnings: string[];
  errorMessage?: string;
}

export interface ClinicalIntakeDraftState {
  rawVoiceTranscript?: string;
  voiceTranscript: string;
  manualNotes: string;
  documents: UploadedIntakeDocument[];
  extraction: StructuredCaseExtraction | null;
  speechLang: VoiceLanguageOption;
  detectedVoiceLanguage?: string | null;
  recognitionProvider?: string | null;
  recognitionStatus?: "IDLE" | "LISTENING" | "PAUSED" | "COMPLETED" | "ERROR" | "UNSUPPORTED";
}

export const EMPTY_CLINICAL_INTAKE_STATE: ClinicalIntakeDraftState = {
  rawVoiceTranscript: "",
  voiceTranscript: "",
  manualNotes: "",
  documents: [],
  extraction: null,
  speechLang: "ur-PK",
  detectedVoiceLanguage: null,
  recognitionProvider: null,
  recognitionStatus: "IDLE",
};

const CATEGORY_META: Array<{
  key: IntakeCategoryKey;
  title: string;
  badgeClass: string;
  description: string;
}> = [
  {
    key: "chiefComplaints",
    title: "Chief Complaints",
    badgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
    description: "Matched against the bilingual Chief Complaints Master Library",
  },
  {
    key: "clinicalSymptoms",
    title: "Clinical Symptoms",
    badgeClass: "bg-blue-100 text-blue-800 border-blue-200",
    description: "Location, sensation, intensity, timing, and symptom details",
  },
  {
    key: "aggravatingFactors",
    title: "Aggravating Factors (Worse From)",
    badgeClass: "bg-rose-100 text-rose-800 border-rose-200",
    description: "Modalities that worsen symptoms",
  },
  {
    key: "relievingFactors",
    title: "Relieving Factors (Better From)",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    description: "Modalities that improve symptoms",
  },
  {
    key: "concomitantSymptoms",
    title: "Concomitant Symptoms",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
    description: "Simultaneous symptoms accompanying main complaints",
  },
  {
    key: "mentalEmotionalSymptoms",
    title: "Mental & Emotional Symptoms",
    badgeClass: "bg-purple-100 text-purple-800 border-purple-200",
    description: "Explicitly documented mental or emotional states",
  },
  {
    key: "generalSymptoms",
    title: "General Symptoms",
    badgeClass: "bg-teal-100 text-teal-800 border-teal-200",
    description: "Thermal preferences, thirst, appetite, sleep, perspiration, energy",
  },
  {
    key: "medicalHistory",
    title: "Medical History & Clinical Context",
    badgeClass: "bg-slate-200 text-slate-800 border-slate-300",
    description: "Past illnesses, current medicines, allergies, labs & investigations (historical)",
  },
];

interface ClinicalCaseIntakeProps {
  patientId?: string | null;
  value: ClinicalIntakeDraftState;
  onChange: (next: ClinicalIntakeDraftState) => void;
  onApplyToAssessment: (
    extraction: StructuredCaseExtraction,
    openCompareAfter: boolean
  ) => void;
}

export function ClinicalCaseIntake({
  patientId,
  value,
  onChange,
  onApplyToAssessment,
}: ClinicalCaseIntakeProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const manualNotesRef = useRef<HTMLTextAreaElement | null>(null);
  const recognitionRef = useRef<any>(null);
  const isPausedRef = useRef(false);
  const isCancelledRef = useRef(false);
  const isStartingMicRef = useRef(false);

  const [recordingState, setRecordingState] = useState<"IDLE" | "RECORDING" | "PAUSED">("IDLE");
  const [isCheckingMic, setIsCheckingMic] = useState(false);
  const [interimSpeech, setInterimSpeech] = useState("");
  const [micError, setMicError] = useState<string | null>(null);
  const [micNetworkBlocked, setMicNetworkBlocked] = useState(false);
  const [micPermissionModal, setMicPermissionModal] = useState<ClassifiedMicError | null>(null);
  const speechRetryCountRef = useRef(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isReextracting, setIsReextracting] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [showConsolidated, setShowConsolidated] = useState(false);
  const [showOriginalNarration, setShowOriginalNarration] = useState(false);
  const [showRawVoiceTranscript, setShowRawVoiceTranscript] = useState(false);
  const [editingItem, setEditingItem] = useState<{
    cat: IntakeCategoryKey;
    targetCat: IntakeCategoryKey;
    id: string;
    text: string;
  } | null>(null);
  const [manualAddCategory, setManualAddCategory] = useState<IntakeCategoryKey | null>(null);
  const [manualAddText, setManualAddText] = useState("");
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);

  const valueRef = useRef(value);
  valueRef.current = value;

  function cleanupRecognition(mode: "stop" | "abort" = "abort") {
    const existing = recognitionRef.current;
    if (!existing) return;
    recognitionRef.current = null;
    try {
      existing.onresult = null;
      existing.onerror = null;
      existing.onend = null;
      if (mode === "stop") {
        existing.stop();
      } else {
        existing.abort();
      }
    } catch {
      // ignore cleanup errors
    }
  }

  useEffect(() => {
    return () => {
      cleanupRecognition("abort");
    };
  }, []);

  function updateState(patch: Partial<ClinicalIntakeDraftState>) {
    onChange({ ...valueRef.current, ...patch });
  }

  function startSpeechRecognition(isRetry = false) {
    if (isStartingMicRef.current) return;
    setMicError(null);
    if (!isRetry) {
      speechRetryCountRef.current = 0;
      setMicNetworkBlocked(false);
    }

    const SpeechRec = getSpeechRecognitionConstructor();
    if (!SpeechRec) {
      const classified = classifyMicrophoneError({
        name: "NotSupportedError",
        message: "SpeechRecognition API is not supported in this browser.",
      });
      setMicError(classified.message);
      updateState({ recognitionStatus: "UNSUPPORTED" });
      return;
    }

    isPausedRef.current = false;
    isCancelledRef.current = false;
    isStartingMicRef.current = true;
    setIsCheckingMic(true);

    const createAndStart = async () => {
      try {
        cleanupRecognition("abort");

        const permState = await queryMicrophonePermission();
        if (permState === "denied") {
          const blocked = classifyMicrophoneError({ name: "NotAllowedError" });
          setMicPermissionModal(blocked);
          setMicError(blocked.message);
          setRecordingState("IDLE");
          return;
        }

        if (permState !== "granted") {
          const micCheck = await verifyAndReleaseMicrophone();
          if (!micCheck.ok) {
            if (micCheck.error.isPermissionBlocked) {
              setMicPermissionModal(micCheck.error);
            }
            setMicError(micCheck.error.message);
            setRecordingState("IDLE");
            return;
          }
          // Brief pause so OS audio handle is cleanly released before SpeechRecognition opens it
          await new Promise((r) => setTimeout(r, 120));
        }

        setMicPermissionModal(null);

        const locale = resolveRecognitionLocale(valueRef.current.speechLang || "ur-PK");
        const rec = new SpeechRec();
        rec.continuous = !isRetry;
        rec.interimResults = true;
        rec.lang = locale;

        rec.onresult = (event: any) => {
          if (isPausedRef.current || isCancelledRef.current) return;
          speechRetryCountRef.current = 0;
          setMicNetworkBlocked(false);
          let finalChunk = "";
          let interimChunk = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            const text = res[0]?.transcript || "";
            if (res.isFinal) {
              finalChunk += (finalChunk ? " " : "") + text.trim();
            } else {
              interimChunk += (interimChunk ? " " : "") + text.trim();
            }
          }
          setInterimSpeech(interimChunk);
          if (finalChunk) {
            const existingVoice = valueRef.current.voiceTranscript.trim();
            const combinedVoice = existingVoice ? `${existingVoice} ${finalChunk}` : finalChunk;
            const existingRaw = (valueRef.current.rawVoiceTranscript || "").trim();
            const combinedRaw = existingRaw ? `${existingRaw} ${finalChunk}` : finalChunk;
            updateState({
              rawVoiceTranscript: combinedRaw,
              voiceTranscript: combinedVoice,
              recognitionProvider: `Web Speech API (${locale})`,
              detectedVoiceLanguage: locale,
              recognitionStatus: "LISTENING",
            });
          }
        };

        rec.onerror = (event: any) => {
          if (isCancelledRef.current) return;
          const code = event?.error || "speech_error";
          if (code === "not-allowed" || code === "service-not-allowed") {
            const blocked = classifyMicrophoneError({ name: "NotAllowedError" });
            setMicPermissionModal(blocked);
            setMicError(blocked.message);
          } else if (code === "network") {
            if (speechRetryCountRef.current < 1) {
              speechRetryCountRef.current += 1;
              setRecordingState("IDLE");
              setInterimSpeech("");
              setTimeout(() => {
                if (!isCancelledRef.current) {
                  startSpeechRecognition(true);
                }
              }, 300);
              return;
            }
            setMicNetworkBlocked(true);
            setMicError(
              "Live cloud speech recognition is blocked in this browser (common in embedded browsers or restricted networks). Press Win + H inside the clinical box for Windows Voice Typing, type notes manually, or use Google Chrome / Microsoft Edge."
            );
          } else if (code !== "aborted") {
            setMicError(
              `Speech recognition error (${code}). You can retry or edit the transcript manually.`
            );
          }
          setRecordingState("IDLE");
          setInterimSpeech("");
          updateState({ recognitionStatus: "ERROR" });
        };

        rec.onend = () => {
          setInterimSpeech("");
          if (!isPausedRef.current && !isCancelledRef.current) {
            setRecordingState("IDLE");
            const hasTranscript = Boolean(
              valueRef.current.voiceTranscript.trim() ||
                (valueRef.current.rawVoiceTranscript || "").trim()
            );
            updateState({
              recognitionStatus: hasTranscript ? "COMPLETED" : "IDLE",
            });
          }
        };

        recognitionRef.current = rec;
        try {
          rec.start();
          setRecordingState("RECORDING");
          updateState({ recognitionStatus: "LISTENING" });
        } catch (startErr) {
          const classified = classifyMicrophoneError(startErr);
          if (classified.isPermissionBlocked) {
            setMicPermissionModal(classified);
          }
          setMicError(classified.message);
          setRecordingState("IDLE");
          updateState({ recognitionStatus: "ERROR" });
        }
      } finally {
        isStartingMicRef.current = false;
        setIsCheckingMic(false);
      }
    };

    void createAndStart();
  }

  function handlePauseMic() {
    isPausedRef.current = true;
    setRecordingState("PAUSED");
    setInterimSpeech("");
    cleanupRecognition("stop");
    updateState({ recognitionStatus: "PAUSED" });
  }

  function handleResumeMic() {
    startSpeechRecognition();
  }

  function handleStopMic() {
    isPausedRef.current = false;
    isCancelledRef.current = false;
    setRecordingState("IDLE");
    setInterimSpeech("");
    cleanupRecognition("stop");
    const hasTranscript = Boolean(
      valueRef.current.voiceTranscript.trim() ||
        (valueRef.current.rawVoiceTranscript || "").trim()
    );
    updateState({ recognitionStatus: hasTranscript ? "COMPLETED" : "IDLE" });
  }

  function handleCancelMic() {
    isPausedRef.current = false;
    isCancelledRef.current = true;
    setRecordingState("IDLE");
    setInterimSpeech("");
    cleanupRecognition("abort");
    const hasTranscript = Boolean(
      valueRef.current.voiceTranscript.trim() ||
        (valueRef.current.rawVoiceTranscript || "").trim()
    );
    updateState({ recognitionStatus: hasTranscript ? "COMPLETED" : "IDLE" });
  }

  async function runBrowserOcr(file: File, docId: string) {
    try {
      updateDoc(docId, { status: "OCR_PROCESSING", warnings: ["Running OCR on image..."] });
      const { text, warnings } = await runBrowserImageOcr(
        file,
        resolveOcrLangMode(valueRef.current.speechLang)
      );
      if (!text) {
        updateDoc(docId, {
          status: "FAILED",
          errorMessage: "OCR completed but no readable text was detected in this image.",
        });
      } else {
        updateDoc(docId, {
          status: "EXTRACTED",
          extractedText: text,
          warnings: [
            ...warnings,
            "Extracted via client-side OCR; please review before clinical analysis.",
          ],
        });
      }
    } catch {
      updateDoc(docId, {
        status: "FAILED",
        errorMessage: "Image OCR failed. You can retry or enter key findings manually.",
      });
    }
  }

  async function runBrowserPdfOcr(
    file: File,
    docId: string,
    selectableText: string,
    initialWarnings: string[]
  ) {
    try {
      updateDoc(docId, {
        status: "OCR_PROCESSING",
        warnings: ["Running OCR on scanned PDF..."],
      });
      const { text: ocrText, warnings: ocrWarnings } = await runBrowserScannedPdfOcr(
        file,
        resolveOcrLangMode(valueRef.current.speechLang),
        8,
        (page, total) => {
          updateDoc(docId, {
            status: "OCR_PROCESSING",
            warnings: [`Running scanned PDF OCR (page ${page}/${total})...`],
          });
        }
      );

      const trimmedSelectable = selectableText.trim();
      const trimmedOcr = ocrText.trim();
      const combinedText = [
        trimmedSelectable ? `[Selectable PDF Text]\n${trimmedSelectable}` : "",
        trimmedOcr ? `[Scanned PDF OCR]\n${trimmedOcr}` : "",
      ]
        .filter(Boolean)
        .join("\n\n");

      if (!combinedText) {
        updateDoc(docId, {
          status: "FAILED",
          errorMessage:
            "Scanned PDF OCR completed but no readable text was detected. You can retry or enter key findings manually.",
        });
      } else {
        const mergedWarnings = Array.from(
          new Set([
            ...initialWarnings,
            ...ocrWarnings,
            "Extracted via client-side scanned PDF OCR; please review before clinical analysis.",
          ])
        );
        updateDoc(docId, {
          status: "EXTRACTED",
          extractedText: combinedText,
          warnings: mergedWarnings,
        });
      }
    } catch {
      updateDoc(docId, {
        status: "FAILED",
        errorMessage:
          "Scanned PDF OCR failed. You can retry or enter key findings manually.",
      });
    }
  }

  function updateDoc(docId: string, patch: Partial<UploadedIntakeDocument>) {
    const nextDocs = valueRef.current.documents.map((d) =>
      d.id === docId ? { ...d, ...patch } : d
    );
    updateState({ documents: nextDocs });
  }

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;

    for (const file of files) {
      const docId = `doc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const initialDoc: UploadedIntakeDocument = {
        id: docId,
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        sizeBytes: file.size,
        status: "PROCESSING",
        extractedText: "",
        warnings: [],
      };
      updateState({ documents: [...valueRef.current.documents, initialDoc] });

      try {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/clinical-intake/extract-document", {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok) {
          updateDoc(docId, {
            status: "FAILED",
            errorMessage: data?.error || "Unable to extract document.",
          });
          continue;
        }
        const extracted = data.result;
        const isImageFile =
          file.type === "image/jpeg" ||
          file.type === "image/png" ||
          /\.(jpe?g|png)$/i.test(file.name);
        const isPdfFile =
          file.type === "application/pdf" || /\.pdf$/i.test(file.name);

        if (extracted?.ocrRequired && isImageFile) {
          await runBrowserOcr(file, docId);
        } else if (extracted?.ocrRequired && isPdfFile) {
          await runBrowserPdfOcr(
            file,
            docId,
            extracted.extractedText || "",
            Array.isArray(extracted.warnings) ? extracted.warnings : []
          );
        } else {
          updateDoc(docId, {
            status: extracted.status,
            extractedText: extracted.extractedText || "",
            warnings: extracted.warnings || [],
            errorMessage: extracted.errorMessage,
          });
        }
      } catch {
        updateDoc(docId, {
          status: "FAILED",
          errorMessage: "Network error while uploading/extracting document.",
        });
      }
    }
  }

  function removeDocument(docId: string) {
    updateState({
      documents: valueRef.current.documents.filter((d) => d.id !== docId),
    });
  }

  async function handleProcessCase() {
    if (isAnalyzing) return;
    setAnalyzeError(null);
    setAppliedBanner(null);

    const hasInput =
      Boolean(value.voiceTranscript.trim()) ||
      Boolean(value.manualNotes.trim()) ||
      value.documents.some((d) => d.extractedText.trim().length > 0);

    if (!hasInput) {
      setAnalyzeError(
        "Enter clinical notes, record voice narration, or upload a readable document first."
      );
      return;
    }

    setIsAnalyzing(true);
    try {
      const res = await fetch("/api/clinical-intake/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: patientId || null,
          voiceTranscript: value.voiceTranscript,
          manualNotes: value.manualNotes,
          documents: value.documents.map((d) => ({
            fileName: d.fileName,
            extractedText: d.extractedText,
            ocrRequired: d.status === "OCR_REQUIRED",
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.extraction) {
        setAnalyzeError(data?.error || "Clinical case extraction failed. Please retry.");
        return;
      }
      updateState({ extraction: data.extraction });
    } catch {
      setAnalyzeError("Network timeout while analyzing clinical case. Please retry.");
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function handleReextractFromEditedEnglish() {
    if (isReextracting || isAnalyzing || !value.extraction) return;
    setAnalyzeError(null);
    setAppliedBanner(null);

    const editedEnglish = value.extraction.normalizedEnglish.trim();
    if (!editedEnglish) {
      setAnalyzeError(
        "Enter or edit the Translated Clinical Case (English) narrative before re-extracting."
      );
      return;
    }

    const preservedOriginalText = value.extraction.originalText;
    setIsReextracting(true);
    try {
      const res = await fetch("/api/clinical-intake/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: patientId || null,
          manualNotes: editedEnglish,
          voiceTranscript: "",
          documents: [],
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.extraction) {
        setAnalyzeError(
          data?.error || "Re-extraction from edited English failed. Please retry."
        );
        return;
      }
      updateState({
        extraction: {
          ...data.extraction,
          originalText: preservedOriginalText || data.extraction.originalText,
        },
      });
      setAppliedBanner(
        "Re-extracted structured clinical items from edited English narrative."
      );
    } catch {
      setAnalyzeError(
        "Network timeout while re-extracting from edited English. Please retry."
      );
    } finally {
      setIsReextracting(false);
    }
  }

  function removeExtractedItem(cat: IntakeCategoryKey, id: string) {
    if (!value.extraction) return;
    const next: StructuredCaseExtraction = {
      ...value.extraction,
      categories: {
        ...value.extraction.categories,
        [cat]: value.extraction.categories[cat].filter((i) => i.id !== id),
      },
    };
    updateState({ extraction: next });
  }

  function toggleItemApproval(cat: IntakeCategoryKey, id: string) {
    if (!value.extraction) return;
    const next: StructuredCaseExtraction = {
      ...value.extraction,
      categories: {
        ...value.extraction.categories,
        [cat]: value.extraction.categories[cat].map((item) => {
          if (item.id !== id) return item;
          const nextApproved = !item.approved;
          return {
            ...item,
            approved: nextApproved,
            status: nextApproved ? "APPROVED" : "REJECTED",
          };
        }),
      },
    };
    updateState({ extraction: next });
  }

  function approveAllProposed() {
    if (!value.extraction) return;
    const updatedCategories = { ...value.extraction.categories };
    for (const key of Object.keys(updatedCategories) as IntakeCategoryKey[]) {
      updatedCategories[key] = updatedCategories[key].map((item) => {
        if (item.polarity === "ABSENT" || item.polarity === "DENIED") {
          return { ...item, approved: false, status: "REJECTED" };
        }
        if (
          item.polarity === "UNCERTAIN" ||
          item.confidence === "LOW" ||
          item.status === "UNCERTAIN"
        ) {
          return item;
        }
        return { ...item, approved: true, status: "APPROVED" };
      });
    }
    updateState({
      extraction: {
        ...value.extraction,
        categories: updatedCategories,
      },
    });
  }

  function selectItemRubric(cat: IntakeCategoryKey, id: string, rubricId: string | null) {
    if (!value.extraction) return;
    const next: StructuredCaseExtraction = {
      ...value.extraction,
      categories: {
        ...value.extraction.categories,
        [cat]: value.extraction.categories[cat].map((item) =>
          item.id === id ? { ...item, acceptedRubricId: rubricId } : item
        ),
      },
    };
    updateState({ extraction: next });
  }

  function saveEditedItem() {
    if (!value.extraction || !editingItem) return;
    const trimmed = editingItem.text.trim();
    if (!trimmed) return;

    const sourceList = value.extraction.categories[editingItem.cat] || [];
    const targetItem = sourceList.find((item) => item.id === editingItem.id);
    if (!targetItem) {
      setEditingItem(null);
      return;
    }

    const updatedItem: ExtractedClinicalItem = {
      ...targetItem,
      text: trimmed,
      normalizedText: trimmed,
    };

    const nextCategories = { ...value.extraction.categories };
    if (editingItem.targetCat === editingItem.cat) {
      nextCategories[editingItem.cat] = sourceList.map((item) =>
        item.id === editingItem.id ? updatedItem : item
      );
    } else {
      nextCategories[editingItem.cat] = sourceList.filter(
        (item) => item.id !== editingItem.id
      );
      nextCategories[editingItem.targetCat] = [
        ...(nextCategories[editingItem.targetCat] || []),
        updatedItem,
      ];
    }

    updateState({
      extraction: {
        ...value.extraction,
        categories: nextCategories,
      },
    });
    setEditingItem(null);
  }

  function addManualExtractedItem(cat: IntakeCategoryKey) {
    if (!value.extraction) return;
    const trimmed = manualAddText.trim();
    if (!trimmed) return;
    const newItem: ExtractedClinicalItem = {
      id: `manual_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      text: trimmed,
      sourceType: "MANUAL",
      sourceLabel: "Doctor Manual Entry",
      confidence: "HIGH",
      approved: true,
      aiClassified: false,
    };
    const next: StructuredCaseExtraction = {
      ...value.extraction,
      categories: {
        ...value.extraction.categories,
        [cat]: [...value.extraction.categories[cat], newItem],
      },
    };
    updateState({ extraction: next });
    setManualAddCategory(null);
    setManualAddText("");
  }

  const totalExtractedCount = value.extraction
    ? Object.values(value.extraction.categories).reduce((acc, arr) => acc + arr.length, 0)
    : 0;

  return (
    <div className="rounded-xl border border-indigo-200/90 bg-gradient-to-br from-slate-50 via-white to-indigo-50/40 p-3.5 space-y-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-900">
              Doctor-Assisted Clinical Case Intake &amp; AI Symptom Extraction
            </h3>
            <p className="text-[11px] text-slate-500">
              Narrate case (English / Urdu), upload medical reports, or type notes for structured review
            </p>
          </div>
        </div>

        {/* Speech Language Selector */}
        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Voice:
            </span>
            <select
              value={value.speechLang}
              onChange={(e) =>
                updateState({ speechLang: e.target.value as VoiceLanguageOption })
              }
              disabled={recordingState !== "IDLE"}
              className="text-[11px] font-semibold bg-white border border-slate-200 rounded-md px-2 py-1 text-slate-700 focus:outline-none focus:border-indigo-500"
              aria-label="Voice narration language"
            >
              <option value="ur-PK">Urdu (Pakistan) — اردو</option>
              <option value="en-PK">English (Pakistan)</option>
              <option value="en-US">English (US)</option>
              <option value="pa-Guru-IN">Punjabi (Gurmukhi only)</option>
              <option value="hi-IN">Hindi — हिन्दी</option>
              <option value="auto">Auto / Urdu-first</option>
            </select>
          </div>
          {value.speechLang === "auto" && (
            <p className="text-[10px] text-indigo-700 bg-indigo-50 border border-indigo-200 rounded px-2 py-0.5 max-w-md text-right">
              Auto / Urdu-first uses Urdu (ur-PK) recognition; select English or Punjabi explicitly when speaking those languages.
            </p>
          )}
          {value.speechLang === "pa-Guru-IN" && (
            <p className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-0.5 max-w-md text-right">
              Browser recognition for Punjabi uses Gurmukhi script; Pakistani Punjabi (Shahmukhi) is not natively supported by Web Speech API — please use manual Shahmukhi entry or Urdu (ur-PK).
            </p>
          )}
        </div>
      </div>

      {/* ChatGPT-style Unified Composer */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm p-2.5 space-y-2 focus-within:border-indigo-400 focus-within:ring-1 focus-within:ring-indigo-400">
        {/* Uploaded Documents Chips */}
        {value.documents.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pb-1 border-b border-slate-100">
            {value.documents.map((doc) => (
              <div
                key={doc.id}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] ${
                  doc.status === "FAILED"
                    ? "bg-rose-50 border-rose-200 text-rose-800"
                    : doc.status === "OCR_REQUIRED"
                      ? "bg-amber-50 border-amber-200 text-amber-800"
                      : doc.status === "EXTRACTED"
                        ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                        : "bg-slate-50 border-slate-200 text-slate-700"
                }`}
              >
                <FileText className="h-3 w-3 shrink-0" />
                <span className="font-semibold max-w-[160px] truncate" title={doc.fileName}>
                  {doc.fileName}
                </span>
                {(doc.status === "PROCESSING" || doc.status === "OCR_PROCESSING") && (
                  <Loader2 className="h-3 w-3 animate-spin" />
                )}
                {doc.status === "EXTRACTED" && <CheckCircle2 className="h-3 w-3" />}
                {doc.status === "FAILED" && (
                  <span className="text-[10px] underline" title={doc.errorMessage}>
                    Failed
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => removeDocument(doc.id)}
                  className="hover:opacity-70 ml-0.5"
                  aria-label={`Remove ${doc.fileName}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Voice Recording Controls Banner */}
        {recordingState !== "IDLE" && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-rose-50 border border-rose-200 px-3 py-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-rose-800">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-600 animate-pulse" />
              <span>
                {recordingState === "RECORDING"
                  ? "Recording clinical narration..."
                  : "Recording paused"}
              </span>
              {interimSpeech && (
                <span className="font-normal text-rose-700 italic truncate max-w-[260px]">
                  “{interimSpeech}”
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {recordingState === "RECORDING" ? (
                <Button type="button" size="sm" variant="outline" onClick={handlePauseMic} className="h-7 text-[11px] px-2">
                  <Pause className="h-3 w-3 mr-1" /> Pause
                </Button>
              ) : (
                <Button type="button" size="sm" variant="outline" onClick={handleResumeMic} className="h-7 text-[11px] px-2">
                  <Play className="h-3 w-3 mr-1" /> Resume
                </Button>
              )}
              <Button type="button" size="sm" variant="primary" onClick={handleStopMic} className="h-7 text-[11px] px-2 bg-emerald-600 hover:bg-emerald-700">
                <Square className="h-3 w-3 mr-1" /> Stop
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={handleCancelMic} className="h-7 text-[11px] px-2 text-rose-700">
                Cancel
              </Button>
            </div>
          </div>
        )}

        {/* Editable Voice Transcript Review */}
        {value.voiceTranscript.trim().length > 0 && (
          <div className="rounded-lg bg-indigo-50/60 border border-indigo-200 p-2 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-800">
                  Voice Narration Transcript (Review &amp; Edit Before Processing)
                </span>
                {value.recognitionProvider && (
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-white border border-indigo-200 text-indigo-800">
                    {value.recognitionProvider}
                  </span>
                )}
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                  {value.speechLang}
                </span>
                {value.recognitionStatus && (
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-indigo-100 border border-indigo-200 text-indigo-900">
                    {value.recognitionStatus}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  updateState({
                    voiceTranscript: "",
                    rawVoiceTranscript: "",
                    recognitionStatus: "IDLE",
                    detectedVoiceLanguage: null,
                    recognitionProvider: null,
                  })
                }
                className="text-[10px] text-slate-500 hover:text-rose-600"
              >
                Clear Transcript
              </button>
            </div>
            <textarea
              rows={2}
              value={value.voiceTranscript}
              dir={shouldUseRtlUrduDisplay(value.voiceTranscript, value.speechLang) ? "rtl" : "ltr"}
              onChange={(e) => updateState({ voiceTranscript: e.target.value })}
              className={`w-full text-xs bg-white border border-indigo-200 rounded-md p-2 text-slate-900 focus:outline-none focus:border-indigo-500 ${
                shouldUseRtlUrduDisplay(value.voiceTranscript, value.speechLang)
                  ? "font-nastaliq"
                  : ""
              }`}
              placeholder="Review and edit voice narration transcript..."
            />
            {value.rawVoiceTranscript &&
              value.rawVoiceTranscript.trim() !== value.voiceTranscript.trim() && (
                <div className="rounded border border-slate-200 bg-white/80 px-2 py-1 space-y-1">
                  <button
                    type="button"
                    onClick={() => setShowRawVoiceTranscript((v) => !v)}
                    className="w-full flex items-center justify-between text-[10px] font-semibold text-slate-600 hover:text-slate-900"
                  >
                    <span>Raw Recognized Transcript (Immutable)</span>
                    <span>{showRawVoiceTranscript ? "Hide" : "Show"}</span>
                  </button>
                  {showRawVoiceTranscript && (
                    <p
                      dir={
                        shouldUseRtlUrduDisplay(value.rawVoiceTranscript, value.speechLang)
                          ? "rtl"
                          : "ltr"
                      }
                      className={`text-[11px] text-slate-700 whitespace-pre-wrap break-words pt-1 border-t border-slate-100 ${
                        shouldUseRtlUrduDisplay(value.rawVoiceTranscript, value.speechLang)
                          ? "font-nastaliq"
                          : ""
                      }`}
                    >
                      {value.rawVoiceTranscript}
                    </p>
                  )}
                </div>
              )}
          </div>
        )}

        {/* Manual Case Textarea + Action Row */}
        <textarea
          ref={manualNotesRef}
          rows={2}
          value={value.manualNotes}
          onChange={(e) => updateState({ manualNotes: e.target.value })}
          placeholder="Enter clinical case details, complaints, modalities (worse/better), generals, or paste observations..."
          className="w-full text-xs text-slate-900 placeholder:text-slate-400 resize-y focus:outline-none px-1 py-1"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
          <div className="flex items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.docx,.txt,.jpg,.jpeg,.png"
              onChange={handleFileSelect}
              className="hidden"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              className="h-8 px-2.5 text-xs font-semibold border-slate-300 text-slate-700 hover:bg-slate-100"
              title="Upload patient documents (PDF, DOCX, TXT, JPG, PNG)"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              <Upload className="h-3 w-3 mr-1 text-slate-500" />
              Upload Docs
            </Button>

            {recordingState === "IDLE" ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isCheckingMic}
                onClick={() => startSpeechRecognition(false)}
                className="h-8 px-2.5 text-xs font-semibold border-slate-300 text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300"
                title="Start doctor voice narration"
              >
                {isCheckingMic ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin text-rose-600" />
                    Checking Mic...
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5 mr-1 text-rose-600" />
                    Narrate Case
                  </>
                )}
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleStopMic}
                className="h-8 px-2.5 text-xs font-semibold border-rose-300 bg-rose-50 text-rose-700"
              >
                <MicOff className="h-3.5 w-3.5 mr-1" />
                Stop Mic
              </Button>
            )}
          </div>

          <Button
            type="button"
            size="sm"
            variant="primary"
            disabled={isAnalyzing}
            onClick={handleProcessCase}
            className="h-8 px-3.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                Organizing Case...
              </>
            ) : (
              <>
                {value.extraction ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                    Re-run Extraction
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                    Extract &amp; Organize Case
                  </>
                )}
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Microphone Access Required Guidance Modal */}
      {micPermissionModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mic-permission-modal-title"
        >
          <div className="w-full max-w-md rounded-xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                  <MicOff className="h-4 w-4" />
                </div>
                <div>
                  <h4
                    id="mic-permission-modal-title"
                    className="text-sm font-bold text-slate-900"
                  >
                    {micPermissionModal.title}
                  </h4>
                  <p className="text-xs text-slate-500">
                    HomeoRX needs microphone access to convert your spoken clinical observations into editable text.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMicPermissionModal(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
                aria-label="Close microphone guidance dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-2 text-xs text-slate-700">
              <p className="font-semibold text-slate-900">How to enable microphone access:</p>
              <ul className="space-y-1.5 list-disc pl-4">
                <li>
                  <strong>Chrome / Edge:</strong> Click the site settings icon beside the address bar → <strong>Site settings</strong> → <strong>Microphone</strong> → <strong>Allow</strong>.
                </li>
                <li>
                  <strong>Windows Privacy:</strong> Open <strong>Windows Privacy &amp; Security → Microphone</strong> and ensure microphone access for apps/browsers is enabled.
                </li>
                <li>
                  After changing browser permissions, you may need to reload this page before retrying.
                </li>
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setMicPermissionModal(null)}
                className="text-xs"
              >
                Close
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setMicPermissionModal(null);
                  setTimeout(() => manualNotesRef.current?.focus(), 0);
                }}
                className="text-xs"
              >
                Continue with Manual Notes
              </Button>
              <Button
                type="button"
                size="sm"
                variant="primary"
                onClick={() => {
                  setMicPermissionModal(null);
                  startSpeechRecognition();
                }}
                className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                Try Again
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Errors / Document Warnings */}
      {micError && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs text-amber-950 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{micError}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setMicError(null);
                setMicNetworkBlocked(false);
              }}
              className="text-amber-600 hover:text-amber-800 p-0.5"
              aria-label="Dismiss microphone notice"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {micNetworkBlocked && (
            <div className="flex flex-wrap items-center gap-2 pl-6">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setMicError(null);
                  setMicNetworkBlocked(false);
                  manualNotesRef.current?.focus();
                }}
                className="h-7 text-[11px] bg-white border-amber-300 text-amber-900 hover:bg-amber-100"
              >
                Focus Box for Win + H Dictation / Typing
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => startSpeechRecognition(false)}
                className="h-7 text-[11px] bg-white border-amber-300 text-amber-900 hover:bg-amber-100"
              >
                <RefreshCw className="h-3 w-3 mr-1" /> Retry Mic
              </Button>
            </div>
          )}
        </div>
      )}
      {analyzeError && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            <span>{analyzeError}</span>
          </div>
          <Button type="button" size="sm" variant="ghost" onClick={handleProcessCase} className="h-6 text-[11px]">
            <RefreshCw className="h-3 w-3 mr-1" /> Retry
          </Button>
        </div>
      )}
      {value.documents
        .filter((d) => d.status === "FAILED" || d.status === "OCR_REQUIRED")
        .map((d) => (
          <div
            key={`warn_${d.id}`}
            className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900 flex items-center gap-2"
          >
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
            <span>
              <strong>{d.fileName}:</strong> {d.errorMessage || d.warnings.join(" ")}
            </span>
          </div>
        ))}

      {/* Structured 8-Category Review */}
      {value.extraction && (
        <div className="rounded-xl border border-indigo-200 bg-white p-3.5 space-y-3">
          {/* 1. Original Narration (Collapsible / Compact) */}
          {(() => {
            const originalDisplayText =
              value.extraction.originalText ||
              [value.voiceTranscript, value.manualNotes].filter(Boolean).join("\n\n") ||
              "No raw narration recorded.";
            const isRtlOriginal = shouldUseRtlUrduDisplay(originalDisplayText, value.speechLang);
            const hasDistinctRawVoice = Boolean(
              value.rawVoiceTranscript &&
                value.rawVoiceTranscript.trim() !== value.voiceTranscript.trim()
            );
            return (
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 space-y-1.5">
                <button
                  type="button"
                  onClick={() => setShowOriginalNarration((v) => !v)}
                  className="w-full flex items-center justify-between gap-2 text-left"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-slate-800">
                      1. Original Narration
                    </span>
                    {value.recognitionProvider && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                        {value.recognitionProvider}
                      </span>
                    )}
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                      {value.speechLang}
                    </span>
                    {value.recognitionStatus && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800">
                        {value.recognitionStatus}
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 shrink-0">
                    {showOriginalNarration ? (
                      <>
                        Hide <ChevronUp className="h-3.5 w-3.5" />
                      </>
                    ) : (
                      <>
                        Expand <ChevronDown className="h-3.5 w-3.5" />
                      </>
                    )}
                  </span>
                </button>
                {showOriginalNarration ? (
                  <div className="space-y-1.5 pt-1 border-t border-slate-200/80">
                    <p
                      dir={isRtlOriginal ? "rtl" : "ltr"}
                      className={`text-xs text-slate-700 whitespace-pre-wrap break-words ${
                        isRtlOriginal ? "font-nastaliq" : ""
                      }`}
                    >
                      {originalDisplayText}
                    </p>
                    {hasDistinctRawVoice && value.rawVoiceTranscript && (
                      <div className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-600 space-y-0.5">
                        <div className="text-[10px] font-semibold text-slate-500">
                          Raw Recognized Transcript (Immutable)
                        </div>
                        <p
                          dir={
                            shouldUseRtlUrduDisplay(value.rawVoiceTranscript, value.speechLang)
                              ? "rtl"
                              : "ltr"
                          }
                          className={`whitespace-pre-wrap break-words ${
                            shouldUseRtlUrduDisplay(value.rawVoiceTranscript, value.speechLang)
                              ? "font-nastaliq"
                              : ""
                          }`}
                        >
                          {value.rawVoiceTranscript}
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <p
                    dir={isRtlOriginal ? "rtl" : "ltr"}
                    className={`text-[11px] text-slate-500 truncate ${
                      isRtlOriginal ? "font-nastaliq" : ""
                    }`}
                  >
                    {value.extraction.originalText ||
                      [value.voiceTranscript, value.manualNotes].filter(Boolean).join(" ") ||
                      "No raw narration recorded."}
                  </p>
                )}
              </div>
            );
          })()}

          {/* 2. Clinical Case Summary (Editable English Bullets) */}
          <div className="rounded-lg border border-indigo-200/80 bg-indigo-50/40 px-3 py-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="translated-clinical-case-english"
                className="text-[11px] font-bold text-indigo-950"
              >
                2. Clinical Case Summary (Editable English Bullets)
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-indigo-200 text-indigo-800">
                  Language:{" "}
                  {value.extraction.languageDetected === "english"
                    ? "English"
                    : value.extraction.languageDetected === "urdu"
                      ? "Urdu"
                      : value.extraction.languageDetected === "roman-urdu"
                        ? "Roman Urdu"
                        : "Mixed"}
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-100 border border-indigo-200 text-indigo-900">
                  {value.extraction.extractionProvider === "GEMINI_LLM"
                    ? "Gemini LLM"
                    : value.extraction.extractionProvider === "OPENAI_LLM"
                      ? "OpenAI LLM"
                      : "HomeoRX Multilingual NLP"}
                </span>
              </div>
            </div>
            <textarea
              id="translated-clinical-case-english"
              aria-label="Clinical Case Summary (Editable English Bullets)"
              dir="ltr"
              rows={5}
              value={value.extraction.normalizedEnglish}
              onChange={(e) => {
                if (!value.extraction) return;
                onChange({
                  ...value,
                  extraction: {
                    ...value.extraction,
                    normalizedEnglish: e.target.value,
                  },
                });
              }}
              placeholder="Review or edit the Clinical English bullet points, then click Re-extract from Edited English to update structured findings."
              className="w-full rounded-md border border-indigo-200 bg-white px-2.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 resize-y"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-indigo-900/70">
                Review or edit the Clinical English bullet points, then click Re-extract from Edited English to update structured findings.
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isReextracting || isAnalyzing}
                onClick={handleReextractFromEditedEnglish}
                aria-label="Re-extract from Edited English"
                className="h-7 border-indigo-200 bg-white text-xs font-semibold text-indigo-900 hover:bg-indigo-50"
              >
                {isReextracting ? (
                  <>
                    <Loader2 className="h-3 w-3 mr-1.5 animate-spin" />
                    Re-extracting...
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-3 w-3 mr-1.5" />
                    Re-extract from Edited English
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Guided Workflow Progress */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-700">
            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">1. Original Case</span>
            <span>→</span>
            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">2. Clinical English</span>
            <span>→</span>
            <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">3. Findings &amp; Repertory</span>
            <span>→</span>
            <span className={`px-2 py-0.5 rounded ${appliedBanner ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`}>
              4. Apply Approved
            </span>
            <span>→</span>
            <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-600">5. Compare Remedies</span>
          </div>

          {/* 3. Structured Clinical Review (8 Categories) */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5 pt-1">
            <div>
              <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                3. Structured Clinical Review (8 Categories · {totalExtractedCount} items)
              </h4>
              <p className="text-[11px] text-slate-500">
                Review, approve/reject, edit, match repertory rubrics, and apply approved findings
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={approveAllProposed}
                className="h-7 text-[11px]"
              >
                <Check className="h-3 w-3 mr-1" /> Approve All Proposed
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setShowConsolidated((v) => !v)}
                className="h-7 text-[11px]"
              >
                {showConsolidated ? "Hide Sources" : "View Consolidated Sources"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => {
                  onApplyToAssessment(value.extraction!, false);
                  setAppliedBanner("Approved items applied to Complete Clinical Assessment.");
                }}
                className="h-7 text-[11px] font-bold"
              >
                <Check className="h-3 w-3 mr-1" /> Apply Approved Findings to Clinical Assessment
              </Button>
              <Button
                type="button"
                size="sm"
                variant="primary"
                onClick={() => {
                  onApplyToAssessment(value.extraction!, true);
                  setAppliedBanner("Applied to assessment and launched Comparative Remedy Analysis.");
                }}
                className="h-7 text-[11px] font-bold bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                <GitCompare className="h-3 w-3 mr-1" /> Analyze Clinical Case &amp; Compare Remedies
              </Button>
            </div>
          </div>

          {appliedBanner && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-[11px] font-semibold text-emerald-800">
              {appliedBanner}
            </div>
          )}

          {showConsolidated && value.extraction.consolidatedSummary && (
            <pre className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-[11px] text-slate-700 whitespace-pre-wrap max-h-44 overflow-y-auto font-sans">
              {value.extraction.consolidatedSummary}
            </pre>
          )}

          {value.extraction.conflicts.length > 0 && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 space-y-1">
              <div className="text-[11px] font-bold text-rose-800 flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5" />
                Conflicting Information Detected
              </div>
              {value.extraction.conflicts.map((c) => (
                <p key={c.id} className="text-[11px] text-rose-700">
                  • {c.description} ({c.sources.join(", ")})
                </p>
              ))}
            </div>
          )}

          {value.extraction.missingOrUnclear.length > 0 && (
            <div
              role="alert"
              className="rounded-lg bg-amber-50/90 border border-amber-300 p-2.5 space-y-1"
            >
              <div className="text-[11px] font-bold text-amber-900 flex items-center gap-1.5">
                <AlertCircle className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                Missing / Unclassified Clinical Findings — Doctor Review Needed
              </div>
              {value.extraction.missingOrUnclear.map((msg, idx) => (
                <p key={idx} className="text-[11px] text-amber-800">
                  • {msg}
                </p>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {CATEGORY_META.map((cat) => {
              const items = value.extraction!.categories[cat.key] || [];
              return (
                <div
                  key={cat.key}
                  className="rounded-lg border border-slate-200 bg-slate-50/60 p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${cat.badgeClass}`}
                      >
                        {cat.title} ({items.length})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setManualAddCategory(cat.key);
                        setManualAddText("");
                      }}
                      className="text-[11px] font-semibold text-indigo-700 hover:underline inline-flex items-center gap-0.5"
                    >
                      <Plus className="h-3 w-3" /> Add
                    </button>
                  </div>

                  {manualAddCategory === cat.key && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={manualAddText}
                        onChange={(e) => setManualAddText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addManualExtractedItem(cat.key);
                          }
                        }}
                        placeholder={`Add to ${cat.title}...`}
                        className="flex-1 text-xs bg-white border border-slate-300 rounded px-2 py-1 focus:outline-none focus:border-indigo-500"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        onClick={() => addManualExtractedItem(cat.key)}
                        className="h-7 px-2 text-[11px]"
                      >
                        Add
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setManualAddCategory(null)}
                        className="h-7 px-1.5 text-[11px]"
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  )}

                  {items.length === 0 ? (
                    <p className="text-[11px] text-slate-400 italic">{cat.description}</p>
                  ) : (
                    <div className="space-y-1.5">
                      {items.map((item) => {
                        const isEditing =
                          editingItem?.cat === cat.key && editingItem?.id === item.id;
                        return (
                          <div
                            key={item.id}
                            className="rounded-md bg-white border border-slate-200 px-2.5 py-1.5 text-xs space-y-1"
                          >
                            {isEditing ? (
                              <div className="space-y-1.5">
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    value={editingItem.text}
                                    onChange={(e) =>
                                      setEditingItem({ ...editingItem, text: e.target.value })
                                    }
                                    className="flex-1 text-xs border border-indigo-300 rounded px-2 py-0.5 focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={saveEditedItem}
                                    className="text-emerald-700 font-bold text-[11px]"
                                  >
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingItem(null)}
                                    className="text-slate-400 text-[11px]"
                                  >
                                    Cancel
                                  </button>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <label className="text-[10px] font-semibold text-slate-500">
                                    Category:
                                  </label>
                                  <select
                                    value={editingItem.targetCat}
                                    onChange={(e) =>
                                      setEditingItem({
                                        ...editingItem,
                                        targetCat: e.target.value as IntakeCategoryKey,
                                      })
                                    }
                                    className="flex-1 text-[11px] bg-white border border-slate-300 rounded px-1.5 py-0.5 text-slate-700 focus:outline-none focus:border-indigo-500"
                                    aria-label="Item category"
                                  >
                                    {CATEGORY_META.map((opt) => (
                                      <option key={opt.key} value={opt.key}>
                                        {opt.title}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-start justify-between gap-2">
                                <div className="space-y-0.5 min-w-0">
                                  <p className="font-medium text-slate-900 break-words">
                                    {item.text}
                                  </p>
                                  {item.urduText && (
                                    <p className="urdu-inline text-xs text-slate-600" dir="rtl">
                                      {item.urduText}
                                    </p>
                                  )}
                                  <div className="flex flex-wrap items-center gap-1 pt-0.5">
                                    <Badge variant="default" className="text-[9px] px-1.5 py-0">
                                      {item.sourceLabel}
                                    </Badge>
                                    <span className="text-[9px] font-semibold px-1.5 py-0 rounded bg-slate-100 text-slate-600">
                                      {item.confidence}
                                    </span>
                                    <span className="text-[9px] font-semibold px-1.5 py-0 rounded bg-indigo-50 text-indigo-700">
                                      {item.aiClassified ? "AI Extracted" : "Doctor Entered"}
                                    </span>
                                    {(item.polarity === "ABSENT" ||
                                      item.polarity === "DENIED" ||
                                      item.polarity === "UNCERTAIN") && (
                                      <span
                                        className={`text-[9px] font-bold px-1.5 py-0 rounded ${
                                          item.polarity === "UNCERTAIN"
                                            ? "bg-amber-100 text-amber-800"
                                            : "bg-rose-100 text-rose-800"
                                        }`}
                                      >
                                        {item.polarity}
                                      </span>
                                    )}
                                    {(item.polarity === "ABSENT" || item.polarity === "DENIED") &&
                                      !item.approved && (
                                        <span className="text-[9px] font-semibold px-1.5 py-0 rounded bg-rose-50 text-rose-700 border border-rose-200">
                                          Excluded from positive symptoms
                                        </span>
                                      )}
                                    {item.isNewCandidate && (
                                      <span className="text-[9px] font-bold px-1.5 py-0 rounded bg-amber-100 text-amber-800">
                                        New Candidate
                                      </span>
                                    )}
                                    {item.historicalTag && (
                                      <span className="text-[9px] font-semibold px-1.5 py-0 rounded bg-slate-200 text-slate-700">
                                        {item.historicalTag}
                                      </span>
                                    )}
                                    {item.linkedToSymptom ? (
                                      <span className="text-[9px] font-semibold px-1.5 py-0 rounded bg-sky-50 text-sky-800 border border-sky-200">
                                        Linked: {item.linkedToSymptom}
                                      </span>
                                    ) : (
                                      (cat.key === "aggravatingFactors" ||
                                        cat.key === "relievingFactors") && (
                                        <span className="text-[9px] font-medium px-1.5 py-0 rounded bg-slate-100 text-slate-600 border border-slate-200">
                                          Unlinked (Review)
                                        </span>
                                      )
                                    )}
                                    {item.matchedName ? (
                                      <span className="text-[9px] font-semibold px-1.5 py-0 rounded bg-teal-50 text-teal-800 border border-teal-200">
                                        Library: {item.matchedName}
                                        {item.libraryCategory ? ` (${item.libraryCategory})` : ""}
                                      </span>
                                    ) : (
                                      (cat.key === "chiefComplaints" ||
                                        cat.key === "clinicalSymptoms" ||
                                        cat.key === "aggravatingFactors" ||
                                        cat.key === "relievingFactors") && (
                                        <span className="text-[9px] font-semibold px-1.5 py-0 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                          Unmatched Candidate
                                        </span>
                                      )
                                    )}
                                    {item.timeModality && (
                                      <span className="text-[9px] font-semibold px-1.5 py-0 rounded bg-purple-50 text-purple-800 border border-purple-200">
                                        Time: {item.timeModality.period} (
                                        {item.timeModality.direction === "AGGRAVATION" ? "Worse" : "Better"})
                                      </span>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => toggleItemApproval(cat.key, item.id)}
                                      className={`text-[9px] font-bold px-1.5 py-0 rounded border ${
                                        item.approved
                                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                          : "bg-slate-100 text-slate-600 border-slate-300"
                                      }`}
                                      aria-label={`${item.approved ? "Reject" : "Approve"} ${item.text}`}
                                    >
                                      {item.approved ? "Approved" : "Rejected / Unapproved"}
                                    </button>
                                  </div>
                                  {cat.key !== "medicalHistory" && (
                                    <div className="mt-1.5 rounded bg-slate-50 border border-slate-200/80 px-2 py-1 text-[10px] space-y-1">
                                      {item.repertoryMatches && item.repertoryMatches.length > 0 ? (
                                        (() => {
                                          const activeRubric =
                                            item.repertoryMatches!.find(
                                              (m) => m.rubricId === item.acceptedRubricId
                                            ) || item.repertoryMatches![0];
                                          const isAccepted = Boolean(item.acceptedRubricId);
                                          return (
                                            <>
                                              <div className="flex flex-wrap items-center justify-between gap-1">
                                                <span className="font-semibold text-slate-800">
                                                  Repertory: {activeRubric.chapter} → {activeRubric.rubricTitle}
                                                </span>
                                                <span
                                                  className={`px-1.5 py-0 rounded text-[9px] font-bold ${
                                                    activeRubric.classification === "EXACT"
                                                      ? "bg-emerald-100 text-emerald-800"
                                                      : activeRubric.classification === "STRONG_SEMANTIC"
                                                        ? "bg-indigo-100 text-indigo-800"
                                                        : "bg-amber-100 text-amber-800"
                                                  }`}
                                                >
                                                  {activeRubric.classification === "EXACT"
                                                    ? "Exact Match"
                                                    : activeRubric.classification === "STRONG_SEMANTIC"
                                                      ? "Strong Semantic Match"
                                                      : "Possible Match"}
                                                </span>
                                              </div>
                                              <div className="text-slate-500 flex flex-wrap items-center gap-2">
                                                <span>
                                                  Source: {activeRubric.sourceBook}
                                                  {activeRubric.pageNumber ? ` p.${activeRubric.pageNumber}` : ""}
                                                </span>
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    selectItemRubric(
                                                      cat.key,
                                                      item.id,
                                                      isAccepted ? null : activeRubric.rubricId
                                                    )
                                                  }
                                                  className={`px-1.5 py-0 rounded border font-semibold ${
                                                    isAccepted
                                                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                                      : "bg-white text-slate-600 border-slate-300"
                                                  }`}
                                                >
                                                  {isAccepted ? "Rubric Accepted" : "Accept Rubric"}
                                                </button>
                                              </div>
                                              {item.repertoryMatches!.length > 1 && (
                                                <select
                                                  value={item.acceptedRubricId || ""}
                                                  onChange={(e) =>
                                                    selectItemRubric(
                                                      cat.key,
                                                      item.id,
                                                      e.target.value || null
                                                    )
                                                  }
                                                  aria-label={`Select repertory rubric for ${item.text}`}
                                                  className="w-full text-[10px] bg-white border border-slate-200 rounded px-1.5 py-0.5 text-slate-700"
                                                >
                                                  <option value="">-- No rubric selected --</option>
                                                  {item.repertoryMatches!.map((m) => (
                                                    <option key={m.rubricId} value={m.rubricId}>
                                                      {m.chapter} → {m.rubricTitle} ({m.sourceBook}
                                                      {m.pageNumber ? ` p.${m.pageNumber}` : ""})
                                                    </option>
                                                  ))}
                                                </select>
                                              )}
                                            </>
                                          );
                                        })()
                                      ) : (
                                        <span className="text-slate-500">
                                          No reliable repertory match found.
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditingItem({
                                        cat: cat.key,
                                        targetCat: cat.key,
                                        id: item.id,
                                        text: item.text,
                                      })
                                    }
                                    className="text-slate-400 hover:text-indigo-600 p-0.5"
                                    aria-label={`Edit ${item.text}`}
                                  >
                                    <Edit3 className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removeExtractedItem(cat.key, item.id)}
                                    className="text-slate-400 hover:text-rose-600 p-0.5"
                                    aria-label={`Remove ${item.text}`}
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
