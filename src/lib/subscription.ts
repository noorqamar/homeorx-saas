import { db } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit";
export * from "./subscription-plans";

/**
 * Idempotent reconciliation job:
 * Finds any Doctor with a PAID plan whose subscriptionExpiryAt <= now,
 * reverts them to FREE plan with EXPIRED status, records SubscriptionHistory
 * and immutable AuditLog, and preserves 100% of clinical data.
 */
export async function reconcileExpiredSubscriptions(now: Date = new Date()): Promise<{
  reconciledCount: number;
  doctorIds: string[];
}> {
  const expiredDoctors = await db.doctor.findMany({
    where: {
      planType: "PAID",
      subscriptionExpiryAt: { lte: now },
    },
    select: {
      id: true,
      firebaseUid: true,
      email: true,
      planCode: true,
      subscriptionStatus: true,
      subscriptionExpiryAt: true,
    },
  });

  if (expiredDoctors.length === 0) {
    return { reconciledCount: 0, doctorIds: [] };
  }

  const reconciledIds: string[] = [];

  for (const doc of expiredDoctors) {
    const updated = await db.$transaction(async (tx) => {
      const fresh = await tx.doctor.findUnique({
        where: { id: doc.id },
        select: {
          id: true,
          planCode: true,
          planType: true,
          subscriptionStatus: true,
          subscriptionExpiryAt: true,
        },
      });
      if (
        !fresh ||
        fresh.planType !== "PAID" ||
        !fresh.subscriptionExpiryAt ||
        fresh.subscriptionExpiryAt > now
      ) {
        return false;
      }

      await tx.doctor.update({
        where: { id: doc.id },
        data: {
          planCode: "FREE",
          planType: "FREE",
          subscriptionStatus: "EXPIRED",
        },
      });

      await tx.subscriptionHistory.create({
        data: {
          doctorId: doc.id,
          action: "AUTO_EXPIRED_REVERT_TO_FREE",
          previousPlan: fresh.planCode,
          newPlan: "FREE",
          previousStatus: fresh.subscriptionStatus,
          newStatus: "EXPIRED",
          previousExpiryAt: fresh.subscriptionExpiryAt,
          newExpiryAt: fresh.subscriptionExpiryAt,
          reason:
            "Subscription expired automatically; reverted to Free plan while preserving all clinical records.",
          actorAdminId: "SYSTEM_RECONCILIATION",
        },
      });

      return true;
    });

    if (updated) {
      reconciledIds.push(doc.id);
      await recordAuditLog({
        actorUid: "SYSTEM_RECONCILIATION",
        targetUid: doc.firebaseUid || doc.id,
        eventType: "SUBSCRIPTION_AUTO_EXPIRED",
        outcome: "SUCCESS",
        metadata: {
          doctorId: doc.id,
          email: doc.email,
          previousPlan: doc.planCode,
          newPlan: "FREE",
          expiredAt: doc.subscriptionExpiryAt?.toISOString(),
        },
      }).catch(() => {});
    }
  }

  return {
    reconciledCount: reconciledIds.length,
    doctorIds: reconciledIds,
  };
}
