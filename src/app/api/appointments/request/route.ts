import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getAuthorizedSuperAdminEmail } from "@/lib/auth";
import { assertSameOriginRequest, checkEndpointRateLimit, getClientIp } from "@/lib/rbac";

const appointmentRequestSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  phone: z.string().trim().max(40).optional().default(""),
  concern: z.string().trim().min(2, "Health concern is required").max(300),
  preferredTime: z.string().trim().max(80).optional().default(""),
  consultationType: z.string().trim().max(80).optional().default("Online Consultation"),
});

export async function POST(request: NextRequest) {
  if (!assertSameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden: Invalid request origin." }, { status: 403 });
  }

  const ip = getClientIp(request);
  const rate = checkEndpointRateLimit(`appointment-req:${ip}`, 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many appointment requests. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = appointmentRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid appointment request." },
        { status: 400 }
      );
    }

    const primaryEmail = getAuthorizedSuperAdminEmail();
    const targetDoctor = await db.doctor.findFirst({
      where: {
        email: primaryEmail,
        active: true,
      },
      select: {
        id: true,
        tenantId: true,
      },
    });

    if (!targetDoctor) {
      return NextResponse.json({ success: true }, { status: 200 });
    }

    await db.appointmentRequest.create({
      data: {
        tenantId: targetDoctor.tenantId,
        doctorId: targetDoctor.id,
        patientName: parsed.data.name,
        patientPhone: parsed.data.phone || null,
        condition: parsed.data.concern,
        preferredTime: parsed.data.preferredTime || null,
        consultationType: parsed.data.consultationType || null,
        status: "PENDING",
      },
    });

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (err: any) {
    console.error("[API /appointments/request] Error:", err?.message || err);
    return NextResponse.json(
      { error: "Unable to record appointment request." },
      { status: 500 }
    );
  }
}
