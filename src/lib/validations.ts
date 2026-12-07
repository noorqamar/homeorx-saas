import { z } from "zod";

export const patientSchema = z.object({
  name: z.string().min(2, "Patient name must be at least 2 characters"),
  fatherName: z.string().optional().nullable(),
  gender: z.enum(["Male", "Female", "Other"] as const, {
    message: "Please select gender",
  }),
  dateOfBirth: z.string().optional().nullable(),
  age: z.coerce.number().min(0).max(130).optional().nullable(),
  phone: z.string().optional().nullable(),
  whatsapp: z.string().optional().nullable(),
  email: z.string().email("Invalid email address").optional().or(z.literal("")).nullable(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  occupation: z.string().optional().nullable(),
  chiefComplaint: z.string().optional().nullable(),
  medicalHistory: z.string().optional().nullable(),
  familyHistory: z.string().optional().nullable(),
  allergies: z.string().optional().nullable(),
  currentMedicines: z.string().optional().nullable(),
  previousTreatment: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export type PatientFormData = z.infer<typeof patientSchema>;

export const inlinePatientSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
  phone: z
    .string()
    .trim()
    .min(7, "Mobile number must be at least 7 digits")
    .max(25, "Mobile number is too long"),
  age: z.coerce
    .number({ message: "Age must be a valid number" })
    .min(0, "Age cannot be negative")
    .max(130, "Age must be 130 or less"),
  gender: z.enum(["Male", "Female"] as const, {
    message: "Please select Male or Female",
  }),
  address: z.string().trim().max(300).optional().or(z.literal("")).nullable(),
  email: z.string().trim().email("Invalid email address").optional().or(z.literal("")).nullable(),
});

export type InlinePatientFormData = z.infer<typeof inlinePatientSchema>;

export const prescriptionItemSchema = z.object({
  medicineName: z.string().min(1, "Medicine name is required"),
  medicineId: z.string().optional().nullable(),
  potency: z.string().min(1, "Potency is required"),
  form: z.string().optional().nullable(),
  dose: z.string().optional().nullable(),
  frequency: z.string().optional().nullable(),
  duration: z.string().optional().nullable(),
  instructions: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  sortOrder: z.number().default(0),
});

export type PrescriptionItemFormData = z.infer<typeof prescriptionItemSchema>;

export const selectedFactorSchema = z.object({
  factorId: z.string().optional().nullable(),
  name: z.string().trim().min(1, "Factor name is required").max(160),
  category: z.string().trim().max(100).optional().nullable(),
  isCustom: z.boolean().optional().default(false),
});

export type SelectedFactorData = z.infer<typeof selectedFactorSchema>;

export const selectedInvestigationSchema = z.object({
  investigationId: z.string().optional().nullable(),
  name: z.string().trim().min(1, "Investigation name is required").max(160),
  category: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(300).optional().nullable(),
  isCustom: z.boolean().optional().default(false),
});

export type SelectedInvestigationData = z.infer<typeof selectedInvestigationSchema>;

export const prescriptionSchema = z.object({
  patientId: z.string().min(1, "Please select a patient"),
  prescriptionDate: z.string().min(1, "Prescription date is required"),
  chiefComplaint: z.string().optional().nullable(),
  symptoms: z.string().optional().nullable(),
  clinicalNotes: z.string().optional().nullable(),
  generalInstructions: z.string().optional().nullable(),
  followUpDays: z.coerce.number().min(0).optional().nullable(),
  layoutId: z.string().optional().nullable(),
  items: z.array(prescriptionItemSchema).min(1, "Add at least one medicine to the prescription"),
  aggravatingFactors: z.array(selectedFactorSchema).optional().default([]),
  relievingFactors: z.array(selectedFactorSchema).optional().default([]),
  investigations: z.array(selectedInvestigationSchema).optional().default([]),
});

export type PrescriptionFormData = z.infer<typeof prescriptionSchema>;

export const prescriptionLayoutSchema = z.enum([
  "classic-blue",
  "elegant-green",
  "modern-purple",
  "luxury-gold",
  "minimal-bw",
]);

export type PrescriptionLayoutSchemaValue = z.infer<typeof prescriptionLayoutSchema>;

export const clinicProfileSchema = z.object({
  name: z.string().min(2, "Doctor name is required"),
  qualification: z.string().optional().nullable(),
  registrationNumber: z.string().optional().nullable(),
  clinicName: z.string().min(2, "Clinic name is required"),
  tagline: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  whatsapp: z.string().optional().nullable(),
  email: z.string().email("Invalid email address").optional().or(z.literal("")).nullable(),
  website: z.string().optional().nullable(),
  timings: z.string().optional().nullable(),
  prescriptionHeader: z.string().optional().nullable(),
  prescriptionFooter: z.string().optional().nullable(),
  clinicNameFontSize: z.coerce.number().int().min(12).max(32).optional().default(19),
  clinicNameFontStyle: z.string().optional().default("serif"),
  subClinicName: z.string().max(120).optional().nullable(),
  subClinicNameFontSize: z.coerce.number().int().min(10).max(26).optional().default(14),
  subClinicNameFontStyle: z.string().optional().default("serif"),
  taglineFontSize: z.coerce.number().int().min(8).max(18).optional().default(10),
  taglineFontStyle: z.string().optional().default("serif"),
  monogramSize: z.coerce.number().int().min(64).max(160).optional().default(122),
  doctorNameFontSize: z.coerce.number().int().min(14).max(34).optional().default(26),
  doctorNameFontStyle: z.string().optional().default("serif"),
  logo: z.string().optional().nullable(),
  digitalSignature: z.string().optional().nullable(),
  accentColor: z.string().optional().nullable(),
  templatePreset: z.string().optional().default("sage"),
  showQrCode: z.boolean().optional().default(true),
});

export type ClinicProfileFormData = z.infer<typeof clinicProfileSchema>;

export const doctorRegistrationSchema = z.object({
  idToken: z.string().min(20, "Verified authentication token is required"),
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
  professionalEmail: z.string().trim().email("Valid professional email address is required"),
  phone: z.string().trim().min(7, "Valid phone number is required").max(30),
  qualification: z.string().trim().min(2, "Professional qualification is required").max(150),
  registrationNumber: z.string().trim().min(2, "Medical registration number is required").max(80),
  clinicName: z.string().trim().min(2, "Clinic name is required").max(150),
  clinicAddress: z.string().trim().min(4, "Clinic address is required").max(300),
  country: z.string().trim().min(2, "Country is required").max(80),
});

export type DoctorRegistrationData = z.infer<typeof doctorRegistrationSchema>;

export const superAdminBootstrapSchema = z.object({
  idToken: z.string().min(20, "Verified Firebase ID token is required"),
  bootstrapSecret: z.string().min(8, "Bootstrap secret is required"),
  fullName: z.string().trim().min(2, "Administrator name is required").max(120).optional(),
});

export const adminRejectionSchema = z.object({
  doctorId: z.string().min(1, "Doctor ID is required"),
  reason: z.string().trim().min(5, "Please provide a clear rejection reason").max(500),
});
