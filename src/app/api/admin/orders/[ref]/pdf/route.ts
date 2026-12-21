import fs from "node:fs";
import { requireAdmin } from "@/lib/security";
import { createSessionToken, SESSION_COOKIE } from "@/lib/session";
import { getOrder } from "@/lib/orders-server";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Find a Chrome to drive: Vercel uses @sparticuz/chromium; locally, the installed Chrome/Edge. */
async function launch() {
  const puppeteer = (await import("puppeteer-core")).default;
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    const chromium = (await import("@sparticuz/chromium")).default;
    return puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true, defaultViewport: { width: 1100, height: 1400 } });
  }
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].filter(Boolean) as string[];
  const exe = candidates.find((p) => fs.existsSync(p));
  if (!exe) throw new Error("No Chrome found. Set CHROME_PATH to generate PDFs locally.");
  return puppeteer.launch({ executablePath: exe, headless: true, defaultViewport: { width: 1100, height: 1400 } });
}

/**
 * Generates the print-ready PDF of a customer's journal from the same templates as the preview:
 * opens the admin proof page in headless Chrome (with a short-lived admin session) and prints it.
 */
export async function GET(req: Request, ctx: { params: Promise<{ ref: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return new Response("Not signed in", { status: 401 });
  const { ref } = await ctx.params;
  const order = await getOrder(ref);
  if (!order) return new Response("Not found", { status: 404 });

  const url = new URL(req.url);
  const origin = process.env.PDF_ORIGIN || url.origin;
  const coloured = url.searchParams.get("coloured") === "1";
  let browser;
  try {
    browser = await launch();
    const page = await browser.newPage();
    const host = new URL(origin);
    await page.setCookie({ name: SESSION_COOKIE, value: await createSessionToken(admin.email), domain: host.hostname, path: "/", httpOnly: true, secure: host.protocol === "https:" });
    await page.goto(`${origin}/admin/proof/${encodeURIComponent(ref)}?pdf=1${coloured ? "&coloured=1" : ""}`, { waitUntil: "networkidle0", timeout: 45000 });
    await page.waitForSelector("body[data-proof-ready='1']", { timeout: 40000 });
    await page.evaluate(() => document.fonts.ready);
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
    return new Response(Buffer.from(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${ref}-journal${coloured ? "-coloured" : ""}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    console.error("PDF generation failed", e);
    return new Response(`PDF generation failed: ${e instanceof Error ? e.message : "unknown error"}`, { status: 500 });
  } finally {
    await browser?.close();
  }
}
