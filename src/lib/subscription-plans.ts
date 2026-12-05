export type PlanCode = "FREE" | "PRO_MONTHLY" | "PRO_YEARLY" | "ENTERPRISE";
export type PlanType = "FREE" | "PAID";
export type EffectiveSubscriptionStatus =
  | "ACTIVE"
  | "EXPIRING_SOON"
  | "EXPIRED"
  | "SUSPENDED";

export interface PlanDefinition {
  code: PlanCode;
  name: string;
  planType: PlanType;
  defaultDurationDays: number | null;
  dailyPrescriptionLimit: number | null; // null = unlimited
  features: {
    cleanLetterhead: boolean;
    qrVerification: boolean;
    customThemes: boolean;
    repertoryAccess: boolean;
    exportRecords: boolean;
  };
  summary: string;
}

export const PLAN_CATALOG: Record<PlanCode, PlanDefinition> = {
  FREE: {
    code: "FREE",
    name: "Free Clinical Plan",
    planType: "FREE",
    defaultDurationDays: null,
    dailyPrescriptionLimit: 5,
    features: {
      cleanLetterhead: false,
      qrVerification: false,
      customThemes: false,
      repertoryAccess: true,
      exportRecords: false,
    },
    summary: "Up to 5 prescriptions/day, standard letterhead, and repertory search.",
  },
  PRO_MONTHLY: {
    code: "PRO_MONTHLY",
    name: "Pro Monthly",
    planType: "PAID",
    defaultDurationDays: 30,
    dailyPrescriptionLimit: null,
    features: {
      cleanLetterhead: true,
      qrVerification: true,
      customThemes: true,
      repertoryAccess: true,
      exportRecords: true,
    },
    summary: "Unlimited prescriptions, clean A4 letterhead, QR verification, and custom themes.",
  },
  PRO_YEARLY: {
    code: "PRO_YEARLY",
    name: "Pro Annual",
    planType: "PAID",
    defaultDurationDays: 365,
    dailyPrescriptionLimit: null,
    features: {
      cleanLetterhead: true,
      qrVerification: true,
      customThemes: true,
      repertoryAccess: true,
      exportRecords: true,
    },
    summary: "Full Pro Clinical Suite billed annually with unlimited prescriptions and exports.",
  },
  ENTERPRISE: {
    code: "ENTERPRISE",
    name: "Clinic Enterprise",
    planType: "PAID",
    defaultDurationDays: 365,
    dailyPrescriptionLimit: null,
    features: {
      cleanLetterhead: true,
      qrVerification: true,
      customThemes: true,
      repertoryAccess: true,
      exportRecords: true,
    },
    summary: "Unlimited clinical capacity, priority support, and full suite entitlements.",
  },
};

export const EXPIRING_SOON_DAYS = 7;

export interface DoctorSubscriptionInput {
  accountStatus?: string | null;
  active?: boolean | null;
  planCode?: string | null;
  planType?: string | null;
  subscriptionStatus?: string | null;
  subscriptionStartAt?: Date | string | null;
  subscriptionExpiryAt?: Date | string | null;
  paidFeaturesRestricted?: boolean | null;
}

export interface ResolvedSubscriptionState {
  planCode: PlanCode;
  planName: string;
  planType: PlanType;
  effectiveStatus: EffectiveSubscriptionStatus;
  isExpired: boolean;
  isExpiringSoon: boolean;
  isSuspended: boolean;
  paidFeaturesRestricted: boolean;
  hasPaidEntitlements: boolean;
  startAt: Date | null;
  expiryAt: Date | null;
  daysRemaining: number | null;
  dailyPrescriptionLimit: number | null;
  features: PlanDefinition["features"];
}

export function normalizePlanCode(code?: string | null): PlanCode {
  if (
    code === "PRO_MONTHLY" ||
    code === "PRO_YEARLY" ||
    code === "ENTERPRISE" ||
    code === "FREE"
  ) {
    return code;
  }
  return "FREE";
}

export function resolveDoctorSubscriptionState(
  doc: DoctorSubscriptionInput,
  now: Date = new Date()
): ResolvedSubscriptionState {
  const rawPlanCode = normalizePlanCode(doc.planCode);
  const startAt = doc.subscriptionStartAt ? new Date(doc.subscriptionStartAt) : null;
  const expiryAt = doc.subscriptionExpiryAt ? new Date(doc.subscriptionExpiryAt) : null;
  const isSuspended = doc.accountStatus === "suspended" || doc.active === false;
  const paidFeaturesRestricted = Boolean(doc.paidFeaturesRestricted);

  let daysRemaining: number | null = null;
  if (expiryAt && !Number.isNaN(expiryAt.getTime())) {
    daysRemaining = Math.ceil((expiryAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  }

  const isPaidPlan = PLAN_CATALOG[rawPlanCode].planType === "PAID" || doc.planType === "PAID";
  const isExpired =
    Boolean(isPaidPlan && expiryAt && expiryAt.getTime() <= now.getTime()) ||
    doc.subscriptionStatus === "EXPIRED";

  const effectivePlanCode: PlanCode =
    isExpired || paidFeaturesRestricted || isSuspended ? "FREE" : rawPlanCode;
  const effectiveDef = PLAN_CATALOG[effectivePlanCode];

  const isExpiringSoon =
    !isSuspended &&
    !isExpired &&
    isPaidPlan &&
    daysRemaining !== null &&
    daysRemaining > 0 &&
    daysRemaining <= EXPIRING_SOON_DAYS;

  let effectiveStatus: EffectiveSubscriptionStatus = "ACTIVE";
  if (isSuspended) {
    effectiveStatus = "SUSPENDED";
  } else if (isExpired) {
    effectiveStatus = "EXPIRED";
  } else if (isExpiringSoon) {
    effectiveStatus = "EXPIRING_SOON";
  }

  return {
    planCode: isExpired ? "FREE" : rawPlanCode,
    planName: isExpired ? PLAN_CATALOG.FREE.name : PLAN_CATALOG[rawPlanCode].name,
    planType: isExpired ? "FREE" : PLAN_CATALOG[rawPlanCode].planType,
    effectiveStatus,
    isExpired,
    isExpiringSoon,
    isSuspended,
    paidFeaturesRestricted,
    hasPaidEntitlements:
      !isSuspended && !isExpired && !paidFeaturesRestricted && effectiveDef.planType === "PAID",
    startAt,
    expiryAt,
    daysRemaining,
    dailyPrescriptionLimit: effectiveDef.dailyPrescriptionLimit,
    features: effectiveDef.features,
  };
}
