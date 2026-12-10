import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { requireAdmin } from "@/lib/auth";
import { isVercelRuntime, UPLOADS_DIR } from "@/lib/db";
import { detectImageFormat, verifySameOrigin } from "@/lib/security";

const MAX_BYTES = 8 * 1024 * 1024;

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

    if (file.size === 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "حجم الصورة يجب أن يكون بين ١ بايت و٨ ميجابايت." },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const detected = detectImageFormat(bytes);
    if (!detected) {
      return NextResponse.json(
        { error: "ملف الصورة غير صالح أو صيغته غير مدعومة (JPG, PNG, WEBP, GIF)." },
        { status: 400 }
      );
    }

    const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${detected.ext}`;

    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`media/${filename}`, bytes, {
        access: "public",
        contentType: detected.contentType,
      });
      return NextResponse.json({
        url: blob.url,
        filename,
        storage: "vercel-blob",
      });
    }

    if (isVercelRuntime()) {
      return NextResponse.json(
        {
          error:
            "يلزم ضبط مخزن الوسائط الدائم (BLOB_READ_WRITE_TOKEN) لحفظ الصور المرفوعة في بيئة الإنتاج.",
        },
        { status: 503 }
      );
    }

    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }

    const dest = path.join(UPLOADS_DIR, filename);
    fs.writeFileSync(dest, bytes);

    return NextResponse.json({
      url: `/api/media/${filename}`,
      filename,
      storage: "local",
    });
  } catch (err) {
    console.error("Image upload error:", err);
    return NextResponse.json(
      { error: "تعذر رفع الصورة." },
      { status: 500 }
    );
  }
}
