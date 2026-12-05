export interface PrescriptionFilenameInput {
  prescriptionDate?: Date | string | null;
  patient?: {
    name?: string | null;
    gender?: string | null;
    age?: number | string | null;
    dateOfBirth?: Date | string | null;
  } | null;
}

const MONTH_ABBR = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/**
 * Replaces OS-invalid filename characters while preserving readable patient names.
 */
export function sanitizeFilenameSegment(
  value: string | null | undefined,
  fallback: string
): string {
  if (!value) return fallback;
  const cleaned = value
    .replace(/[\\/:*?"<>|\x00-\x1F]+/g, " ")
    .replace(/_+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[.\s]+|[.\s]+$/g, "")
    .trim();
  return cleaned || fallback;
}

export function formatPrescriptionFilenameDate(
  date: Date | string | null | undefined
): string {
  const parsed = date ? new Date(date) : null;
  if (!parsed || Number.isNaN(parsed.getTime())) {
    return "Date N-A";
  }
  const day = String(parsed.getDate()).padStart(2, "0");
  const month = MONTH_ABBR[parsed.getMonth()];
  const year = parsed.getFullYear();
  return `${day}-${month}-${year}`;
}

export function formatPatientAgeSegment(
  patient: PrescriptionFilenameInput["patient"],
  prescriptionDate?: Date | string | null
): string {
  const rawAge = patient?.age;
  if (rawAge !== null && rawAge !== undefined && String(rawAge).trim() !== "") {
    const numericAge = Number(rawAge);
    if (!Number.isNaN(numericAge) && numericAge >= 0) {
      return `${Math.round(numericAge)} Years`;
    }
    return sanitizeFilenameSegment(String(rawAge), "Age N-A");
  }

  if (patient?.dateOfBirth) {
    const dob = new Date(patient.dateOfBirth);
    const refDate = prescriptionDate ? new Date(prescriptionDate) : new Date();
    if (!Number.isNaN(dob.getTime()) && !Number.isNaN(refDate.getTime())) {
      let years = refDate.getFullYear() - dob.getFullYear();
      const monthDiff = refDate.getMonth() - dob.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && refDate.getDate() < dob.getDate())) {
        years -= 1;
      }
      if (years >= 0) {
        return `${years} Years`;
      }
    }
  }

  return "Age N-A";
}

/**
 * Generates the base document title used by browser Print / Save As PDF dialogs
 * (browsers automatically append `.pdf`):
 * `PatientName_Gender_Age_Date`
 */
export function buildPrescriptionPdfBaseName(rx: PrescriptionFilenameInput): string {
  const patientName = sanitizeFilenameSegment(rx.patient?.name, "Patient");
  const gender = sanitizeFilenameSegment(rx.patient?.gender, "Unknown");
  const age = formatPatientAgeSegment(rx.patient, rx.prescriptionDate);
  const date = formatPrescriptionFilenameDate(rx.prescriptionDate);
  return `${patientName}_${gender}_${age}_${date}`;
}

/**
 * Generates the full `.pdf` filename:
 * `PatientName_Gender_Age_Date.pdf`
 */
export function buildPrescriptionPdfFilename(rx: PrescriptionFilenameInput): string {
  return `${buildPrescriptionPdfBaseName(rx)}.pdf`;
}
