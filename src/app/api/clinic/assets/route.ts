import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getTenantContext } from "@/lib/tenant";
import { assertSameOriginRequest } from "@/lib/rbac";
import {
  bufferToDataUrl,
  sanitizeSvgContent,
  validateClinicAssetFile,
  type ClinicAssetType,
} from "@/lib/asset-validation";

export const dynamic = "force-dynamic";

function revalidateBrandingPaths() {
  for (const p of ["/clinic", "/prescriptions", "/prescriptions/new", "/dashboard"]) {
    try {
      revalidatePath(p);
    } catch {}
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!assertSameOriginRequest(request)) {
      return NextResponse.json(
        { error: "Cross-origin upload rejected." },
        { status: 403 }
      );
    }

    const { tenantId } = await getTenantContext();
    const formData = await request.formData();
    const assetTypeRaw = formData.get("assetType");
    const file = formData.get("file");

    if (assetTypeRaw !== "logo" && assetTypeRaw !== "signature") {
      return NextResponse.json(
        { error: "Invalid assetType. Must be 'logo' or 'signature'." },
        { status: 400 }
      );
    }
    const assetType: ClinicAssetType = assetTypeRaw;

    if (!file || typeof file === "string") {
      return NextResponse.json(
        { error: "No file uploaded." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const check = validateClinicAssetFile(assetType, file.type || "", buffer.byteLength);
    if (!check.valid) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    if (check.normalizedMime === "image/svg+xml") {
      const svgCheck = sanitizeSvgContent(buffer.toString("utf8"));
      if (!svgCheck.valid) {
        return NextResponse.json({ error: svgCheck.error }, { status: 400 });
      }
    }

    const dataUrl = bufferToDataUrl(buffer, check.normalizedMime);

    // Update ONLY the targeted asset column for the authenticated tenant
    if (assetType === "logo") {
      await db.tenant.update({
        where: { id: tenantId },
        data: { logo: dataUrl },
      });
    } else {
      await db.tenant.update({
        where: { id: tenantId },
        data: { digitalSignature: dataUrl },
      });
    }

    revalidateBrandingPaths();
    return NextResponse.json({
      success: true,
      assetType,
      url: dataUrl,
    });
  } catch (err: any) {
    const msg = err?.message || "Failed to upload clinic asset.";
    const status = msg.startsWith("UNAUTHORIZED")
      ? 401
      : msg.startsWith("FORBIDDEN")
      ? 403
      : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (!assertSameOriginRequest(request)) {
      return NextResponse.json(
        { error: "Cross-origin delete rejected." },
        { status: 403 }
      );
    }

    const { tenantId } = await getTenantContext();
    const assetTypeRaw = request.nextUrl.searchParams.get("assetType");

    if (assetTypeRaw !== "logo" && assetTypeRaw !== "signature") {
      return NextResponse.json(
        { error: "Invalid assetType. Must be 'logo' or 'signature'." },
        { status: 400 }
      );
    }

    if (assetTypeRaw === "logo") {
      await db.tenant.update({
        where: { id: tenantId },
        data: { logo: null },
      });
    } else {
      await db.tenant.update({
        where: { id: tenantId },
        data: { digitalSignature: null },
      });
    }

    revalidateBrandingPaths();
    return NextResponse.json({ success: true, assetType: assetTypeRaw });
  } catch (err: any) {
    const msg = err?.message || "Failed to remove clinic asset.";
    const status = msg.startsWith("UNAUTHORIZED")
      ? 401
      : msg.startsWith("FORBIDDEN")
      ? 403
      : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
