/**
 * End-to-end journey, against the running app (npm run dev):
 *   guided start (no sign-in) → pick a design with its own price → add a photo →
 *   create an account at checkout with a WhatsApp code → pay on the mock
 *   payment sheet → render and download the video →
 *   publish the live invite → a guest RSVPs → the host sees it →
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

  await check("Guided start: occasion, names, pick a design", async () => {
    await page.goto(`${BASE}/start?occasion=wedding&utm_source=e2e`);
    await page.getByLabel("Bride's name").fill("Meera");
    await page.getByLabel("Groom's name").fill("Kabir");
    await page.getByRole("button", { name: /See my invites/ }).click();
    await page.getByRole("heading", { name: /Your invite is ready/ }).waitFor();
    await page.getByRole("button", { name: /Choose this design · ₹\d+/ }).first().click();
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

  await check("Checkout: create an account with a WhatsApp code, then pay", async () => {
    await page.getByRole("button", { name: /Get it without watermark/ }).click();
    await page.getByRole("radio", { name: /Video invite/ }).click();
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
    await page.getByRole("button", { name: /^Pay ₹/ }).click();
    await page.getByText("Payment successful").waitFor({ timeout: 30_000 });
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByText(/Paid\. Your video downloads without a watermark/).waitFor();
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
  await check("A guest opens a personal link and RSVPs", async () => {
    await guest.goto(`${live.url}?to=${encodeURIComponent("Sharma Family")}`);
    await guest.getByText("Dear Sharma Family,").first().waitFor();
    await guest.getByText("Will you join us?").scrollIntoViewIfNeeded();
    await guest.getByLabel("Phone").fill("9876511122");
    await guest.getByRole("button", { name: /Yes, I.ll be there/ }).click();
    await guest.getByText(/Thank you, Sharma Family/).waitFor();
  }, guest);

  await check("The host sees the reply on the dashboard", async () => {
    await page.goto(live.manageUrl);
    await page.getByRole("cell", { name: /Sharma Family/ }).waitFor({ timeout: 30_000 });
  }, page);

  await check("Receipt and RSVP alert are in the development inbox", async () => {
    const receipt = await inbox(page, (m) => m.kind === "Payment receipt" && m.to.endsWith(PHONE));
    const alert = await inbox(page, (m) => m.kind === "New RSVP" && m.to.endsWith(PHONE));
    if (!receipt.length) throw new Error("No payment receipt");
    if (!alert.length) throw new Error("No RSVP alert");
    await page.goto(`${BASE}/dev/inbox`);
    await page.getByText("Payment receipt").first().waitFor();
  }, page);

  await check("My account lists the live invite and purchase", async () => {
    await page.goto(`${BASE}/account`);
    await page.getByRole("link", { name: /RSVPs and guest links/ }).first().waitFor();
    await page.getByText("Purchases").waitFor();
    await page.getByRole("link", { name: /Create a new invitation/ }).waitFor();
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
} finally {
  const ok = results.filter((r) => r.ok).length;
  console.log(`\n${ok} of ${results.length} steps passed`);
  await browser.close();
  process.exitCode = ok === results.length ? 0 : 1;
}
