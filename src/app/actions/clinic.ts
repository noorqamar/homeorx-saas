"use server";

import { db } from "@/lib/db";
import { getTenantContext } from "@/lib/tenant";
import { recordAuditLog } from "@/lib/audit";
import {
  clinicProfileSchema,
  prescriptionLayoutSchema,
  type ClinicProfileFormData,
} from "@/lib/validations";
import {
  normalizePrescriptionLayout,
  resolveDoctorDefaultLayout,
  type PrescriptionLayoutId,
} from "@/components/prescription-templates/template-presets";
import {
  clampClinicFontSize,
  clampDoctorFontSize,
  clampMonogramSize,
  clampSubClinicFontSize,
  clampTaglineFontSize,
  normalizeHeaderFontStyle,
} from "@/lib/header-typography";
import { resolveLetterheadBackgroundColor } from "@/lib/letterhead-colors";
import { revalidatePath } from "next/cache";

export async function getClinicProfile() {
  const { tenantId, doctorId } = await getTenantContext();

  const tenant = await db.tenant.findUnique({
    where: { id: tenantId },
    include: {
      doctors: {
        where: { id: doctorId },
      },
    },
  });

  if (!tenant) throw new Error("Clinic profile not found");

  const doctor = tenant.doctors[0];

  return {
    clinicId: tenant.id,
    clinicName: tenant.clinicName || tenant.name,
    tagline: tenant.tagline,
    address: tenant.address,
    phone: tenant.phone,
    whatsapp: tenant.whatsapp,
    email: tenant.email,
    website: tenant.website,
    timings: tenant.timings,
    logo: tenant.logo,
    digitalSignature: tenant.digitalSignature,
    accentColor: resolveLetterheadBackgroundColor(tenant.accentColor),
    templatePreset: resolveDoctorDefaultLayout({
      doctorLayout: doctor?.prescriptionLayout,
      clinicLayout: tenant.templatePreset,
    }),
    doctorPrescriptionLayout: doctor?.prescriptionLayout
      ? normalizePrescriptionLayout(doctor.prescriptionLayout)
      : null,
    clinicDefaultLayout: normalizePrescriptionLayout(tenant.templatePreset),
    showQrCode: tenant.showQrCode ?? true,
    prescriptionHeader: tenant.prescriptionHeader,
    prescriptionFooter: tenant.prescriptionFooter,
    clinicNameFontSize: clampClinicFontSize(tenant.clinicNameFontSize),
    clinicNameFontStyle: normalizeHeaderFontStyle(tenant.clinicNameFontStyle),
    subClinicName: tenant.subClinicName || "",
    subClinicNameFontSize: clampSubClinicFontSize(tenant.subClinicNameFontSize),
    subClinicNameFontStyle: normalizeHeaderFontStyle(tenant.subClinicNameFontStyle),
    taglineFontSize: clampTaglineFontSize(tenant.taglineFontSize),
    taglineFontStyle: normalizeHeaderFontStyle(tenant.taglineFontStyle),
    monogramSize: clampMonogramSize(tenant.monogramSize),
    doctorNameFontSize: clampDoctorFontSize(tenant.doctorNameFontSize),
    doctorNameFontStyle: normalizeHeaderFontStyle(tenant.doctorNameFontStyle),
    doctorId: doctor?.id,
    doctorName: doctor?.name,
    qualification: doctor?.qualification,
    registrationNumber: doctor?.registrationNumber,
  };
}

export async function updateClinicProfile(data: ClinicProfileFormData) {
  const { tenantId, doctorId } = await getTenantContext();
  const validated = clinicProfileSchema.parse(data);

  // Update Tenant / Clinic information
  await db.tenant.update({
    where: { id: tenantId },
    data: {
      name: validated.clinicName,
      clinicName: validated.clinicName,
      tagline: validated.tagline || null,
      address: validated.address || null,
      phone: validated.phone || null,
      whatsapp: validated.whatsapp || null,
      email: validated.email || null,
      website: validated.website || null,
      timings: validated.timings || null,
      prescriptionHeader: validated.prescriptionHeader || null,
      prescriptionFooter: validated.prescriptionFooter || null,
      clinicNameFontSize: clampClinicFontSize(validated.clinicNameFontSize),
      clinicNameFontStyle: normalizeHeaderFontStyle(validated.clinicNameFontStyle),
      subClinicName: validated.subClinicName?.trim() || null,
      subClinicNameFontSize: clampSubClinicFontSize(validated.subClinicNameFontSize),
      subClinicNameFontStyle: normalizeHeaderFontStyle(validated.subClinicNameFontStyle),
      taglineFontSize: clampTaglineFontSize(validated.taglineFontSize),
      taglineFontStyle: normalizeHeaderFontStyle(validated.taglineFontStyle),
      monogramSize: clampMonogramSize(validated.monogramSize),
      doctorNameFontSize: clampDoctorFontSize(validated.doctorNameFontSize),
      doctorNameFontStyle: normalizeHeaderFontStyle(validated.doctorNameFontStyle),
      logo: validated.logo || null,
      digitalSignature: validated.digitalSignature || null,
      accentColor: resolveLetterheadBackgroundColor(validated.accentColor),
      templatePreset: normalizePrescriptionLayout(validated.templatePreset),
      showQrCode: validated.showQrCode ?? true,
    },
  });

  // Update Doctor information
  if (doctorId) {
    await db.doctor.update({
      where: { id: doctorId },
      data: {
        name: validated.name,
        qualification: validated.qualification || null,
        registrationNumber: validated.registrationNumber || null,
        phone: validated.phone || null,
      },
    });
  }

  try {
    revalidatePath("/clinic");
    revalidatePath("/settings");
    revalidatePath("/prescriptions");
    revalidatePath("/prescriptions/new");
    revalidatePath("/dashboard");
  } catch {}
  return { success: true };
}

export async function getDoctorPrescriptionLayoutPreference(): Promise<{
  effectiveLayout: PrescriptionLayoutId;
  doctorLayout: PrescriptionLayoutId | null;
  clinicDefaultLayout: PrescriptionLayoutId;
}> {
  const { tenantId, doctorId } = await getTenantContext();

  const [tenant, doctor] = await Promise.all([
    db.tenant.findUnique({
      where: { id: tenantId },
      select: { templatePreset: true },
    }),
    doctorId
      ? db.doctor.findFirst({
          where: { id: doctorId, tenantId },
          select: { prescriptionLayout: true },
        })
      : Promise.resolve(null),
  ]);

  const clinicDefaultLayout = normalizePrescriptionLayout(tenant?.templatePreset);
  const doctorLayout = doctor?.prescriptionLayout
    ? normalizePrescriptionLayout(doctor.prescriptionLayout)
    : null;

  return {
    effectiveLayout: resolveDoctorDefaultLayout({
      doctorLayout,
      clinicLayout: clinicDefaultLayout,
    }),
    doctorLayout,
    clinicDefaultLayout,
  };
}

export async function updateDoctorPrescriptionLayout(
  layoutId: string,
  prescriptionId?: string,
  accentColor?: string
) {
  const ctx = await getTenantContext();
  if (!ctx.doctorId) {
    throw new Error("Doctor account is required to update prescription layout preference.");
  }

  const parsed = prescriptionLayoutSchema.safeParse(layoutId);
  if (!parsed.success) {
    throw new Error("Invalid prescription layout identifier.");
  }

  const validLayout = parsed.data;

  // Strictly scope update to the authenticated doctor within their own tenant
  const updated = await db.doctor.updateMany({
    where: {
      id: ctx.doctorId,
      tenantId: ctx.tenantId,
    },
    data: {
      prescriptionLayout: validLayout,
    },
  });

  if (updated.count === 0) {
    throw new Error("Doctor profile not found or unauthorized.");
  }

  if (prescriptionId && prescriptionId.trim().length > 0) {
    await db.prescription.updateMany({
      where: {
        id: prescriptionId.trim(),
        tenantId: ctx.tenantId,
        doctorId: ctx.doctorId,
      },
      data: {
        layoutId: validLayout,
      },
    });
  }

  if (accentColor && accentColor.trim().length > 0) {
    const safeColor = resolveLetterheadBackgroundColor(accentColor);
    await db.tenant.updateMany({
      where: {
        id: ctx.tenantId,
      },
      data: {
        accentColor: safeColor,
      },
    });
  }

  await recordAuditLog({
    actorUid: ctx.actorUid,
    eventType: "PRESCRIPTION_LAYOUT_UPDATED",
    outcome: "SUCCESS",
    metadata: {
      doctorId: ctx.doctorId,
      tenantId: ctx.tenantId,
      prescriptionLayout: validLayout,
    },
  }).catch(() => {});

  try {
    revalidatePath("/clinic");
    revalidatePath("/settings");
    revalidatePath("/prescriptions");
    revalidatePath("/prescriptions/new");
    revalidatePath("/dashboard");
  } catch {}

  return {
    success: true as const,
    prescriptionLayout: validLayout,
  };
}
