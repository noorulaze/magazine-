import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { requireAdmin } from "@/lib/auth";
import {
  dbRun,
  isVercelRuntime,
  isVercelWithoutPersistentDb,
  recordAuditLog,
  sqlBool,
  UPLOADS_DIR,
} from "@/lib/db";
import { detectImageFormat, getClientIp, verifySameOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  getSupabaseStorageBucket,
  isSupabaseStorageConfigured,
} from "@/lib/supabase/config";

const MAX_BYTES = 8 * 1024 * 1024;

async function registerMediaAsset(opts: {
  storageProvider: "supabase" | "vercel-blob" | "local";
  bucket: string;
  objectPath: string;
  publicUrl: string;
  originalFilename: string;
  mimeType: string;
  byteSize: number;
  sha256: string;
  uploadedBy: number;
}) {
  if (isVercelWithoutPersistentDb()) return;
  try {
    await dbRun(
      `INSERT INTO media_assets (
        storage_provider, bucket, object_path, public_url, original_filename,
        mime_type, byte_size, sha256, is_public, uploaded_by, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(public_url) DO NOTHING`,
      [
        opts.storageProvider,
        opts.bucket,
        opts.objectPath,
        opts.publicUrl,
        opts.originalFilename.slice(0, 180),
        opts.mimeType,
        opts.byteSize,
        opts.sha256,
        sqlBool(true),
        opts.uploadedBy,
        new Date().toISOString(),
      ]
    );
  } catch {
    // Do not fail successful object storage upload if metadata log is skipped locally
  }
}

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "طلب غير مصرح به." }, { status: 403 });
  }

  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "لم يتم إرفاق أي ملف صورة." },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json({ error: "ملف الصورة فارغ." }, { status: 400 });
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "حجم الصورة يتجاوز الحد المسموح (٨ ميجابايت)." },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const detected = detectImageFormat(bytes);
    if (!detected) {
      return NextResponse.json(
        { error: "صيغة الصورة غير صالحة. الصيغ المسموحة: JPG, PNG, WEBP, GIF." },
        { status: 400 }
      );
    }

    const sha256 = crypto.createHash("sha256").update(bytes).digest("hex");
    const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${detected.ext}`;
    const ipAddress = getClientIp(req);

    // 1. Long-term primary media storage: Supabase Storage
    if (isSupabaseStorageConfigured()) {
      const bucket = getSupabaseStorageBucket();
      const objectPath = `uploads/${filename}`;
      const supabaseAdmin = createSupabaseAdminClient();

      const { error: uploadErr } = await supabaseAdmin.storage
        .from(bucket)
        .upload(objectPath, bytes, {
          contentType: detected.contentType,
          cacheControl: "31536000",
          upsert: false,
        });

      if (uploadErr) {
        console.error("Supabase storage upload error:", uploadErr.message);
        return NextResponse.json(
          { error: "تعذر رفع الصورة إلى مخزن Supabase Storage." },
          { status: 500 }
        );
      }

      const { data: pubData } = supabaseAdmin.storage
        .from(bucket)
        .getPublicUrl(objectPath);
      const publicUrl = pubData.publicUrl;

      await registerMediaAsset({
        storageProvider: "supabase",
        bucket,
        objectPath,
        publicUrl,
        originalFilename: file.name || filename,
        mimeType: detected.contentType,
        byteSize: bytes.length,
        sha256,
        uploadedBy: admin.userId,
      });

      await recordAuditLog({
        actorUserId: admin.userId,
        actorEmail: admin.email,
        action: "media.upload",
        targetType: "media_asset",
        targetId: objectPath,
        summary: `رفع صورة عبر Supabase Storage: ${filename}`,
        metadata: { provider: "supabase", bucket, size: bytes.length },
        ipAddress,
      });

      return NextResponse.json({
        url: publicUrl,
        filename,
        provider: "supabase",
      });
    }

    // 2. Migration fallback: existing Vercel Blob support
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`al-irshad/${filename}`, bytes, {
        access: "public",
        contentType: detected.contentType,
        addRandomSuffix: false,
      });

      await registerMediaAsset({
        storageProvider: "vercel-blob",
        bucket: "vercel-blob",
        objectPath: `al-irshad/${filename}`,
        publicUrl: blob.url,
        originalFilename: file.name || filename,
        mimeType: detected.contentType,
        byteSize: bytes.length,
        sha256,
        uploadedBy: admin.userId,
      });

      await recordAuditLog({
        actorUserId: admin.userId,
        actorEmail: admin.email,
        action: "media.upload",
        targetType: "media_asset",
        targetId: filename,
        summary: `رفع صورة عبر Vercel Blob: ${filename}`,
        metadata: { provider: "vercel-blob", size: bytes.length },
        ipAddress,
      });

      return NextResponse.json({
        url: blob.url,
        filename,
        provider: "vercel-blob",
      });
    }

    if (isVercelRuntime()) {
      return NextResponse.json(
        {
          error:
            "يلزم ضبط مخزن الوسائط الدائم (SUPABASE_SERVICE_ROLE_KEY أو BLOB_READ_WRITE_TOKEN) لحفظ الصور المرفوعة في بيئة الإنتاج.",
        },
        { status: 503 }
      );
    }

    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
    const dest = path.join(UPLOADS_DIR, filename);
    fs.writeFileSync(dest, bytes);

    const localUrl = `/api/media/${filename}`;
    await registerMediaAsset({
      storageProvider: "local",
      bucket: "local-uploads",
      objectPath: filename,
      publicUrl: localUrl,
      originalFilename: file.name || filename,
      mimeType: detected.contentType,
      byteSize: bytes.length,
      sha256,
      uploadedBy: admin.userId,
    });

    await recordAuditLog({
      actorUserId: admin.userId,
      actorEmail: admin.email,
      action: "media.upload",
      targetType: "media_asset",
      targetId: filename,
      summary: `رفع صورة محلياً: ${filename}`,
      metadata: { provider: "local", size: bytes.length },
      ipAddress,
    });

    return NextResponse.json({
      url: localUrl,
      filename,
      provider: "local",
    });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json(
      { error: "تعذر رفع الصورة." },
      { status: 500 }
    );
  }
}
