import fs from "node:fs";
import { NextResponse } from "next/server";
import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium-min";
import { PersistenceUnavailableError } from "@/lib/db";
import { getPublicationBySlug } from "@/lib/queries";
import { buildPublicationPdfDocument } from "@/lib/pdf-template";

export const maxDuration = 60;

const LOCAL_CHROME_CANDIDATES = [
  process.env.PUPPETEER_EXECUTABLE_PATH || "",
  process.env.CHROME_EXECUTABLE_PATH || "",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];

let chromiumPackPromise: Promise<string> | null = null;

async function resolveBrowserLaunchConfig(): Promise<{
  executablePath: string;
  args: string[];
  headless: boolean | "shell";
}> {
  const localPath = LOCAL_CHROME_CANDIDATES.find(
    (candidate) => candidate && fs.existsSync(candidate)
  );
  if (localPath && process.env.VERCEL !== "1") {
    return {
      executablePath: localPath,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--font-render-hinting=none",
      ],
      headless: true,
    };
  }

  chromium.setGraphicsMode = false;
  if (!chromiumPackPromise) {
    const arch = process.arch === "arm64" ? "arm64" : "x64";
    const packUrl = `https://github.com/Sparticuz/chromium/releases/download/v147.0.0/chromium-v147.0.0-pack.${arch}.tar`;
    chromiumPackPromise = chromium.executablePath(packUrl).catch((err) => {
      chromiumPackPromise = null;
      throw err;
    });
  }

  const executablePath = await chromiumPackPromise;
  return {
    executablePath,
    args: puppeteer.defaultArgs({
      args: chromium.args,
      headless: "shell",
    }),
    headless: "shell",
  };
}

function buildSafeContentDisposition(slug: string): string {
  const safeAscii = slug
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const asciiFilename = `malabar-${safeAscii || "article"}.pdf`;
  const utf8Filename = `malabar-${slug}.pdf`;
  return `attachment; filename="${asciiFilename}"; filename*=UTF-8''${encodeURIComponent(utf8Filename)}`;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  let browser: Awaited<ReturnType<typeof puppeteer.launch>> | null = null;

  try {
    const { slug } = await context.params;
    const decodedSlug = decodeURIComponent(slug || "").trim();
    if (!decodedSlug) {
      return NextResponse.json(
        { error: "معرّف المادة غير صالح." },
        { status: 400 }
      );
    }

    const article = await getPublicationBySlug(decodedSlug, false);
    if (!article) {
      return NextResponse.json(
        { error: "المادة غير موجودة أو غير منشورة." },
        { status: 404 }
      );
    }

    const { html, headerTemplate, footerTemplate } =
      buildPublicationPdfDocument(article);
    const launchConfig = await resolveBrowserLaunchConfig();

    browser = await puppeteer.launch({
      executablePath: launchConfig.executablePath,
      args: launchConfig.args,
      headless: launchConfig.headless,
      defaultViewport: {
        width: 794,
        height: 1123,
        deviceScaleFactor: 2,
      },
    });

    const page = await browser.newPage();
    await page.setRequestInterception(true);
    page.on("request", (req) => {
      const url = req.url();
      if (url === "about:blank" || url.startsWith("data:")) {
        req.continue();
        return;
      }
      if (req.resourceType() === "image") {
        try {
          const parsed = new URL(url);
          if (
            parsed.protocol === "https:" &&
            (parsed.hostname.endsWith(".supabase.co") ||
              parsed.hostname.endsWith(".public.blob.vercel-storage.com"))
          ) {
            req.continue();
            return;
          }
        } catch {
          // block malformed URLs
        }
      }
      req.abort();
    });

    await page.setContent(html, {
      waitUntil: "domcontentloaded",
      timeout: 15000,
    });
    await page.evaluate(async () => {
      await document.fonts.ready;
    });

    const pdfBytes = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: {
        top: "21mm",
        right: "17mm",
        bottom: "22mm",
        left: "17mm",
      },
      displayHeaderFooter: true,
      headerTemplate,
      footerTemplate,
      timeout: 30000,
    });

    const pdfBuffer = Buffer.from(pdfBytes);

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Length": String(pdfBuffer.length),
        "Content-Disposition": buildSafeContentDisposition(article.slug),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=300, s-maxage=300",
      },
    });
  } catch (err) {
    if (err instanceof PersistenceUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    console.error("PDF generation failed:", err);
    return NextResponse.json(
      { error: "تعذر إنشاء ملف PDF حاليًا، يرجى المحاولة مرة أخرى." },
      { status: 500 }
    );
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
  }
}
