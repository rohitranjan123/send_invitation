/**
 * End-to-end journey, against the running app (npm run dev):
 *   guided start (no sign-in) → pick a design with its own price → add a photo →
 *   create an account at checkout with a WhatsApp code → pay on the mock
 *   payment sheet → render and download the video →
 *   publish the live invite → a guest replies → the host sees it →
 *   receipts and alerts land in the development inbox.
 *
 *   npm run e2e                       (BASE_URL defaults to http://localhost:3000)
 *   SHOTS=./e2e-shots npm run e2e     (also saves a screenshot of each step)
 *
 * Uses your installed Google Chrome (or CHROME_PATH), so nothing is downloaded.
 */
import { existsSync, mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SHOTS = process.env.SHOTS;
const CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PHONE = `98${String(Date.now()).slice(-8)}`; // a fresh test number each run
const PHOTO = path.resolve("public/art/rang-mahal/couple-haldi.webp");
const PHOTO2 = path.resolve("public/art/rang-mahal/courtyard.webp"); // not yet in My photos
const TEMPLATE = "rang-mahal";

let step = 0;
const results = [];
async function check(name, fn, page) {
  step += 1;
  const t = Date.now();
  try {
    await fn();
    results.push({ step, name, ok: true, ms: Date.now() - t });
    console.log(`✓ ${step}. ${name} (${((Date.now() - t) / 1000).toFixed(1)}s)`);
    if (SHOTS && page) await page.screenshot({ path: path.join(SHOTS, `${String(step).padStart(2, "0")}-${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.png`) });
  } catch (e) {
    results.push({ step, name, ok: false, error: String(e?.message ?? e) });
    console.log(`✗ ${step}. ${name}\n   ${String(e?.message ?? e).split("\n")[0]}`);
    if (SHOTS && page) await page.screenshot({ path: path.join(SHOTS, `${String(step).padStart(2, "0")}-FAILED.png`) }).catch(() => {});
    throw e;
  }
}

async function inbox(page, filter) {
  const res = await page.request.get(`${BASE}/api/dev/inbox`);
  const all = await res.json();
  return all.filter(filter);
}

if (SHOTS) mkdirSync(SHOTS, { recursive: true });
if (!existsSync(CHROME)) throw new Error(`Chrome not found at ${CHROME}; set CHROME_PATH`);

const browser = await chromium.launch({ executablePath: CHROME, headless: process.env.HEADED ? false : true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await context.newPage();
page.setDefaultTimeout(30_000);

try {
  await check("API is up", async () => {
    const r = await page.request.get(`${BASE}/api/health`);
    if (!r.ok()) throw new Error(`health ${r.status()}`);
  });

  await check("Home: offer bar with a real countdown, no pricing section", async () => {
    await page.goto(`${BASE}/?utm_source=e2e`);
    await page.getByRole("timer").waitFor();
    const t1 = await page.getByRole("timer").innerText();
    await page.reload();
    const t2 = await page.getByRole("timer").innerText();
    // Reloading must not restart the countdown (48:00:00 again).
    if (t2 === "48:00:00" && t1 !== "48:00:00") throw new Error("countdown restarted");
    if (await page.locator("#pricing").count()) throw new Error("pricing section still on the home page");
    await page.locator("#offer").waitFor();
    await page.locator("#faq").waitFor();
  }, page);

  await check("Templates page: format tabs, filters, preview with like and share", async () => {
    await page.goto(`${BASE}/templates`);
    await page.getByRole("link", { name: /PDF cards/ }).click();
    await page.waitForURL("**/templates?format=pdf");
    const pdfCards = await page.locator("article").count();
    if (pdfCards < 6) throw new Error(`only ${pdfCards} PDF cards`);
    await page.getByRole("link", { name: /^Website/ }).click();
    await page.waitForURL("**/templates?format=website");
    await page.getByRole("link", { name: /^All/ }).click();
    await page.waitForURL((u) => !u.search.includes("format="));
    await page.getByLabel("Muslim").click();
    await page.waitForURL("**tradition=muslim**");
    await page.getByRole("heading", { name: "Noor Mahal" }).waitFor();
    if ((await page.locator("article").count()) !== 1) throw new Error("tradition filter didn't narrow the list");
    // Buttons sit below the picture, and preview opens in a window.
    await page.getByRole("button", { name: "Preview", exact: true }).first().click();
    await page.getByRole("heading", { name: "Preview of Noor Mahal" }).waitFor();
    const likeBtn = page.getByRole("button", { name: "Like" });
    const before = Number(await likeBtn.innerText());
    await likeBtn.click();
    await page.getByRole("button", { name: "Unlike" }).waitFor();
    if (Number(await page.getByRole("button", { name: "Unlike" }).innerText()) !== before + 1) throw new Error("like not counted");
    await page.getByRole("button", { name: "Unlike" }).click(); // take it back
    await page.getByRole("button", { name: "Like" }).waitFor();
    await page.keyboard.press("Escape");
  }, page);

  await check("PDF cards are their own designs: PDF plan only at checkout", async () => {
    await page.goto(`${BASE}/editor/gulabi-bagh?format=pdf`);
    await page.getByRole("button", { name: /Get it without watermark/ }).click();
    await page.getByRole("radio", { name: /PDF card/ }).waitFor();
    if (await page.getByRole("radio", { name: /Event pack/ }).count()) throw new Error("Event pack offered for a PDF card");
    await page.keyboard.press("Escape");
  }, page);

  await check("Start window: video, occasion, names, pick a design", async () => {
    await page.goto(`${BASE}/`);
    await page.getByRole("link", { name: /Start free/ }).first().click();
    await page.getByRole("heading", { name: "What would you like to make?" }).waitFor();
    await page.getByRole("listitem").filter({ hasText: "Video invite" }).click();
    await page.getByRole("radio", { name: "Wedding" }).click();
    await page.getByLabel("Bride's name").fill("Meera");
    await page.getByLabel("Groom's name").fill("Kabir");
    await page.getByRole("button", { name: /See my invites/ }).click();
    await page.getByRole("heading", { name: /Your invite is ready/ }).waitFor();
    await page.getByRole("button", { name: /Choose this design/ }).first().click();
    await page.waitForURL(`**/editor/${TEMPLATE}?**`);
    await page.getByRole("heading", { name: "Your invite is ready" }).waitFor();
  }, page);

  await check("Basics: the names carried over", async () => {
    await page.getByRole("button", { name: /Personalise more first/ }).click();
    await page.getByRole("button", { name: /Basics/ }).first().click();
    const [n1, n2] = [await page.locator("#g-name1").inputValue(), await page.locator("#g-name2").inputValue()];
    if (n1 !== "Meera" || n2 !== "Kabir") throw new Error(`names were ${n1} / ${n2}`);
  }, page);

  await check("Slides: add a photo and frame it", async () => {
    await page.getByRole("button", { name: /Slides/ }).first().click();
    await page.getByRole("button", { name: "Add photo" }).click();
    await page.getByRole("tab", { name: "Upload" }).click();
    await page.locator("#photo-upload").setInputFiles(PHOTO);
    await page.getByRole("heading", { name: "Edit photo" }).waitFor({ timeout: 60_000 });
    await page.getByRole("button", { name: "Circle" }).click();
    await page.getByRole("button", { name: "Done" }).click();
    await page.getByText("Photos and stickers").waitFor();
  }, page);

  let shownTotal = "";
  await check("Checkout: sale, coupon, account by WhatsApp code, pay the Event pack", async () => {
    await page.getByRole("button", { name: /Get it without watermark/ }).click();
    await page.getByRole("radio", { name: /Event pack/ }).click();
    await page.getByText("You pay").waitFor();
    // A sale is running in this period (see sales.ts), so the regular price is struck through.
    await page.getByText(/sale|Design of the week/i).first().waitFor();
    await page.locator("#co-code").fill("SHAADI15");
    await page.getByRole("button", { name: "Apply" }).click();
    await page.getByText(/Code applied: −₹\d+|A bigger offer is already applied/).waitFor();
    shownTotal = (await page.locator("dl").filter({ hasText: "You pay" }).locator("dd").last().innerText()).trim();
    await page.getByRole("button", { name: /Continue to pay ₹\d+/ }).click();
    await page.getByRole("heading", { name: /save this purchase to your account/ }).waitFor();
    await page.getByRole("tab", { name: "WhatsApp" }).click();
    await page.locator("#si-to").fill(PHONE);
    await page.getByRole("button", { name: "Send code" }).click();
    await page.getByText("We sent a 6-digit code").waitFor();
    const [msg] = await inbox(page, (m) => m.kind === "Sign-in code" && m.to.endsWith(PHONE));
    if (!msg) throw new Error("No code in the development inbox");
    await page.locator("#si-code").fill(msg.text.slice(0, 6));
    await page.locator("#si-name").fill("Test Host");
    await page.getByRole("button", { name: /Continue to pay ₹\d+/ }).click();
    await page.getByRole("region", { name: "Payment" }).waitFor();
    const sheet = await page.getByRole("button", { name: /^Pay ₹/ }).innerText();
    if (!sheet.includes(shownTotal)) throw new Error(`payment sheet "${sheet}" != shown total ${shownTotal}`);
    await page.getByRole("button", { name: /^Pay ₹/ }).click();
    await page.getByText("Payment successful").waitFor({ timeout: 30_000 });
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByText(/Paid\. Your video downloads without a watermark/).waitFor();
    await page.getByRole("heading", { name: "Map QR codes" }).waitFor();
  }, page);

  let downloadPath = "";
  await check("Render and download the HD video", async () => {
    await page.getByRole("button", { name: "Create video" }).click();
    const link = page.getByRole("link", { name: /Download HD video/ });
    await link.waitFor({ timeout: 8 * 60_000 });
    const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 120_000 }), link.click()]);
    downloadPath = path.resolve(SHOTS ?? ".", `invite-${Date.now()}.mp4`);
    await dl.saveAs(downloadPath);
    const size = statSync(downloadPath).size;
    if (size < 200_000) throw new Error(`Video too small: ${size} bytes`);
    console.log(`   saved ${downloadPath} (${(size / 1e6).toFixed(1)} MB)`);
  }, page);

  let live;
  await check("Publish the live invite page", async () => {
    await page.getByRole("button", { name: "Create my invite link" }).click();
    await page.getByText(/Your invite page is live/).waitFor();
    live = await page.evaluate((t) => JSON.parse(localStorage.getItem(`invite-live:${t}`) ?? "null"), TEMPLATE);
    if (!live?.slug) throw new Error("No live invite saved");
  }, page);

  const guest = await context.newPage();
  await check("A guest opens the website invite (doors, QR) and replies", async () => {
    await guest.goto(`${live.url}?to=${encodeURIComponent("Sharma Family")}`);
    await guest.getByRole("button", { name: /Tap to open/ }).click();
    await guest.getByText("Dear Sharma Family,").first().waitFor();
    await guest.getByText("Scan for directions").first().waitFor(); // map QR (in the Event pack)
    await guest.getByText("Will you join us?").scrollIntoViewIfNeeded();
    await guest.getByLabel("Phone").fill("9876511122");
    await guest.getByRole("button", { name: /Yes, I.ll be there/ }).click();
    await guest.getByText(/Thank you, Sharma Family/).waitFor();
  }, guest);

  await check("The host sees the reply on the dashboard", async () => {
    await page.goto(live.manageUrl);
    await page.getByRole("cell", { name: /Sharma Family/ }).waitFor({ timeout: 30_000 });
  }, page);

  await check("Receipt and guest reply alert are in the development inbox", async () => {
    const receipt = await inbox(page, (m) => m.kind === "Payment receipt" && m.to.endsWith(PHONE));
    const alert = await inbox(page, (m) => m.kind === "New guest reply" && m.to.endsWith(PHONE));
    if (!receipt.length) throw new Error("No payment receipt");
    if (!receipt[0].text.includes(`Payment of ${shownTotal}`)) throw new Error(`receipt "${receipt[0].text.slice(0, 60)}" doesn't match ${shownTotal}`);
    if (!alert.length) throw new Error("No guest reply alert");
    await page.goto(`${BASE}/dev/inbox`);
    await page.getByText("Payment receipt").first().waitFor();
  }, page);

  await check("My account lists the live invite and purchase", async () => {
    await page.goto(`${BASE}/account`);
    await page.getByRole("link", { name: /Guest list and replies/ }).first().waitFor();
    await page.getByText("Purchases").waitFor();
    await page.getByRole("link", { name: /Create a new invitation/ }).waitFor();
    await page.getByText("Your referral code:").waitFor();
  }, page);

  await check("My photos: upload, rotate and delete", async () => {
    const count = async () => Number((await page.getByRole("heading", { name: /My photos/ }).innerText()).match(/\((\d+)\)/)?.[1] ?? -1);
    const before = await count();
    await page.locator("#acc-photo-upload").setInputFiles(PHOTO2);
    await page.getByText("Photo added").waitFor();
    if ((await count()) !== before + 1) throw new Error("upload not counted");
    await page.getByRole("button", { name: "Edit photo 1" }).click();
    await page.getByRole("button", { name: "Rotate" }).click();
    await page.getByText("Photo rotated").waitFor();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Delete photo 1" }).click();
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await page.getByText("Photo deleted").waitFor();
    if ((await count()) !== before) throw new Error("delete not counted");
  }, page);
  await check("A change after purchase asks first, then uses 1 of 3", async () => {
    await page.goto(`${BASE}/editor/${TEMPLATE}`);
    await page.getByRole("button", { name: /Basics/ }).first().click();
    await page.locator("#g-name1").fill("Meera Rani");
    await page.waitForTimeout(800); // autosave
    await page.getByRole("button", { name: /Download video/ }).first().click();
    await page.getByText(/Includes 3 rounds of changes|Changes left: 3 of 3/).waitFor();
    await page.getByRole("button", { name: "Create video" }).click();
    await page.getByText(/uses 1 of your 3 rounds of changes/).waitFor();
    await page.getByRole("button", { name: "Use 1 change and create" }).click();
    await page.getByText("Changes left: 2 of 3.").waitFor();
    await page.getByRole("link", { name: /Download HD video/ }).waitFor({ timeout: 8 * 60_000 });
  }, page);
  await check("Contact form reaches support, with a reference", async () => {
    await page.goto(`${BASE}/contact`);
    await page.locator("#ct-name").fill("E2E Tester");
    await page.locator("#ct-phone").fill("9876500000");
    await page.locator("#ct-message").fill("Testing the contact form end to end.");
    await page.getByRole("button", { name: "Send message" }).click();
    await page.getByText(/We got your message \(reference/).waitFor();
    const [m] = await inbox(page, (x) => x.kind === "Contact form" && x.text.includes("Testing the contact form"));
    if (!m) throw new Error("support didn't get the message");
  }, page);

  await check("FAQ search, About page", async () => {
    await page.goto(`${BASE}/faq`);
    await page.getByRole("searchbox").fill("refund");
    await page.getByText("Can I get a refund?").waitFor();
    await page.goto(`${BASE}/about`);
    await page.getByRole("heading", { name: /What we stand for/ }).waitFor();
  }, page);
  await check("Cart: two PDF cards, one payment, both unlocked", async () => {
    await page.goto(`${BASE}/templates?format=pdf`);
    for (const name of ["Gulabi Bagh", "Panna"]) {
      await page.locator("article").filter({ hasText: name }).getByRole("button", { name: "Preview", exact: true }).click();
      await page.getByRole("heading", { name: `Preview of ${name}` }).waitFor();
      await page.getByRole("button", { name: "Add to cart" }).click();
      await page.getByRole("link", { name: /In cart/ }).waitFor();
      await page.keyboard.press("Escape");
    }
    await page.getByRole("link", { name: /Cart, 2 items/ }).click();
    await page.getByRole("heading", { name: /Your cart/ }).waitFor();
    await page.getByText("You pay").waitFor();
    await page.getByRole("button", { name: /Pay ₹\d+ with UPI or card/ }).click();
    await page.getByRole("region", { name: "Payment" }).waitFor();
    await page.getByRole("button", { name: /^Pay ₹/ }).click();
    await page.getByText("Payment successful").waitFor({ timeout: 30_000 });
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("heading", { name: /Your designs are unlocked/ }).waitFor();
    await page.getByRole("link", { name: /Open/ }).first().click();
    await page.waitForURL("**/editor/**format=pdf");
    await page.getByRole("button", { name: /Download PDF/ }).first().waitFor({ timeout: 30_000 });
  }, page);

  await check("SEO: robots, sitemap, llms.txt, share image, occasion page", async () => {
    const robots = await (await page.request.get(`${BASE}/robots.txt`)).text();
    if (!robots.includes("Disallow: /admin") || !robots.includes("Sitemap:")) throw new Error("robots.txt incomplete");
    const sitemap = await (await page.request.get(`${BASE}/sitemap.xml`)).text();
    if (!sitemap.includes("/templates/panna") || !sitemap.includes("/invitations/wedding")) throw new Error("sitemap incomplete");
    const llms = await (await page.request.get(`${BASE}/llms.txt`)).text();
    if (!llms.includes("## What we sell")) throw new Error("llms.txt incomplete");
    const og = await page.request.get(`${BASE}/opengraph-image`);
    if (og.headers()["content-type"] !== "image/png") throw new Error("no share image");
    await page.goto(`${BASE}/invitations/wedding`);
    await page.getByRole("heading", { name: /Wedding invitation maker/ }).waitFor();
    const ld = await page.locator('script[type="application/ld+json"]').count();
    if (ld < 2) throw new Error("structured data missing");
  }, page);

  const admin = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await check("Control panel: admins only; a price change goes live, then reset", async () => {
    const denied = await admin.request.get(`${BASE}/api/admin/settings`);
    if (denied.status() !== 403) throw new Error("admin API open to visitors");
    await admin.goto(`${BASE}/login?next=/admin`);
    await admin.locator("#si-to").fill("9569114916");
    await admin.getByRole("button", { name: "Send code" }).click();
    await admin.getByText("We sent a 6-digit code").waitFor();
    const [msg] = await inbox(admin, (m) => m.kind === "Sign-in code" && m.to.endsWith("9569114916"));
    await admin.locator("#si-code").fill(msg.text.slice(0, 6));
    await admin.getByRole("button", { name: "Verify and continue" }).click();
    await admin.getByRole("heading", { name: "Dashboard" }).waitFor();
    await admin.goto(`${BASE}/admin/pricing`);
    await admin.getByLabel("Gulabi Bagh pdf price").fill("211");
    await admin.getByRole("button", { name: "Save changes" }).click();
    await admin.getByText("Live on the site now.").waitFor();
    const q = await (await admin.request.post(`${BASE}/api/checkout/quote`, { data: { templateId: "gulabi-bagh", plan: "pdf" } })).json();
    if (q.regular !== 211) throw new Error(`price didn't change (${q.regular})`);
    await admin.goto(`${BASE}/admin/features`);
    await admin.getByRole("heading", { name: "Features" }).waitFor();
    await admin.goto(`${BASE}/admin/templates`);
    await admin.getByText("Gulabi Bagh").first().waitFor();
    const reset = await admin.request.post(`${BASE}/api/admin/settings/reset`, { data: { section: "commerce" } });
    if (!reset.ok()) throw new Error("reset failed");
  }, admin);
  await check("Phone app: manifest, service worker, tab bar, start sheet, editor preview", async () => {
    const manifest = await (await page.request.get(`${BASE}/manifest.webmanifest`)).json();
    if (manifest.display !== "standalone" || !manifest.icons?.some((i) => i.purpose === "maskable")) throw new Error("manifest incomplete");
    const sw = await page.request.get(`${BASE}/sw.js`);
    if (!sw.ok()) throw new Error("no service worker");
    const phone = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" })).newPage();
    await phone.goto(`${BASE}/`);
    const tabs = phone.getByRole("navigation", { name: "App" });
    await tabs.getByRole("link", { name: "Templates" }).waitFor();
    await tabs.getByRole("button", { name: "Make an invitation" }).click();
    await phone.getByRole("heading", { name: "What would you like to make?" }).waitFor();
    await phone.keyboard.press("Escape");
    await phone.goto(`${BASE}/editor/rang-mahal?format=video`);
    if (await phone.getByRole("navigation", { name: "App" }).count()) throw new Error("tab bar shown in the editor");
    await phone.getByRole("button", { name: /Slides/ }).first().click();
    await phone.getByRole("list", { name: "Slides" }).waitFor();
    await phone.getByRole("button", { name: "Preview", exact: true }).click();
    await phone.getByRole("heading", { name: "Preview" }).waitFor();
    await phone.context().close();
  }, page);

  await check("Inside Instagram on Android: offer to open in Chrome", async () => {
    const ig = await (await browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36 Instagram 312.0.0.0 Android" })).newPage();
    await ig.goto(`${BASE}/?utm_source=instagram`);
    const open = ig.getByRole("region", { name: "Open in your browser" }).getByRole("link", { name: "Open" });
    await open.waitFor();
    if (!(await open.getAttribute("href"))?.startsWith("intent://")) throw new Error("not a Chrome intent link");
    await ig.context().close();
  }, page);
} finally {
  const ok = results.filter((r) => r.ok).length;
  console.log(`\n${ok} of ${results.length} steps passed`);
  await browser.close();
  process.exitCode = ok === results.length ? 0 : 1;
}
