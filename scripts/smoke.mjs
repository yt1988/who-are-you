#!/usr/bin/env node
// Smoke test in a real browser: serves public/ (with a stand-in for /api/me and Cloudflare's trace), opens every
// language page in headless Chrome and checks that the page script ran through: no script errors, every sniffer row
// filled, every blank of the portrait filled with no placeholder or "undefined" left, every check judged. Then it
// shares the English portrait (link and image card) and opens the link: the link must carry no address, city,
// network or fingerprint, and the shared view must show the portrait with the city and fingerprint masked. Last, every
// topic page in every language: its focus panel must get a verdict and fill every row.
// Requests to other sites (the exit and DNS probes, analytics) are cut off at once, so those rows read "couldn't read"
// right away instead of after their timeouts; a row must not stay "…". Several pages run at a time; the topic pages
// are a sample.
// Usage: node scripts/smoke.mjs            (finds Chrome or Edge; CHROME_PATH=… to pick one)
//        node scripts/smoke.mjs quick      the language pages and the share only (about 20 s), for a small change
import { createServer } from "node:http";
import { readFile, access } from "node:fs/promises";
import { extname } from "node:path";
import puppeteer from "puppeteer-core";
import { LANGS } from "./build.mjs";
import { SNIFFERS, BLANKS, CHECKS, PROTO } from "../src/sniffers.mjs";
import { decode, SLUG, parsePath } from "../src/share.mjs";
import { PAGES } from "../src/pages.mjs";
import { framePage } from "../src/frame.mjs";

const pub = new URL("../public/", import.meta.url);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".ico": "image/x-icon" };
const ME = { ip: "203.0.113.7", v: 4, ptr: null, h: { "user-agent": "smoke", "accept-language": "en-US" },
  cf: { country: "JP", city: "Tokyo", region: "Tokyo", latitude: "35.69", longitude: "139.69", timezone: "Asia/Tokyo", asn: 2516, asOrganization: "KDDI Corporation",
    colo: "NRT", httpProtocol: "HTTP/2", tlsVersion: "TLSv1.3", tlsCipher: "AEAD-AES128-GCM-SHA256", clientTcpRtt: 12 } };

// the shell's event counter, stood in for by the test server: what the next-steps block sends (1ms-shell#148)
const events = [];
const handle = async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (path === "/_ms/ev") {
    let b = ""; req.on("data", c => b += c);
    req.on("end", () => { try { events.push(JSON.parse(b)); } catch (e) {} res.writeHead(204); res.end(); });
    return;
  }
  if (path === "/api/stats") { const d = new Date().toISOString().slice(0, 10); res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify({ total: 5000, days: { [d]: { tz: { ok: 600, bad: 400 }, split: { ok: 500, warn: 500 }, dns: { ok: 800, bad: 200 } } }, top: { os: [["Windows 11", 2000]], tz: [["Asia/Shanghai", 1500]] } })); }
  if (path === "/api/me") { res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify({ ...ME, at: Date.now() })); }
  // a shared portrait: the Worker serves its language's page (here without the preview tags it adds)
  const r = parsePath(path);
  if (r) {
    const P = decode(r.code), slug = P && SLUG[r.lang || P.l];
    res.writeHead(P ? 200 : 404, { "content-type": TYPES[".html"] });
    return res.end(P ? await readFile(new URL((slug ? slug + "/" : "") + "index.html", pub)) : "");
  }
  if (path === "/cdn-cgi/trace") { res.writeHead(200, { "content-type": "text/plain" }); return res.end("ip=203.0.113.7\nkex=X25519MLKEM768\nsni=plaintext\nwarp=off\ngateway=off\n"); }
  try {
    let body = await readFile(new URL("." + (path.endsWith("/") ? path + "index.html" : path), pub));
    // a test page can opt into deploy anchors; the normal pages stay on the no-meta fallback
    const q = new URL(req.url, "http://x").searchParams;
    if ((path.endsWith("/") || extname(path) === ".html") && q.has("anchors"))
      body = Buffer.from(String(body).replace("</head>", '<meta name="ms-anchors" content="cn=https://cn.test/conn;intl=https://intl.test/conn"></head>'));
    // a test page can also opt into a page token; normal pages and self-hosted copies keep no meta and no header
    if ((path.endsWith("/") || extname(path) === ".html") && q.has("auth"))
      body = Buffer.from(String(body).replace("</head>", '<meta name="ms-auth" content="v1.test"></head>'));
    // and opt into the shell's event counter: the next-steps block only beacons when the shell announces one
    if ((path.endsWith("/") || extname(path) === ".html") && q.has("events"))
      body = Buffer.from(String(body).replace("</head>", '<meta name="shortener" content="https://s.test/"></head>'));
    // and opt into the shell's check meta: the verdict then links to Network Checkup in the page's language
    if ((path.endsWith("/") || extname(path) === ".html") && q.has("check"))
      body = Buffer.from(String(body).replace("</head>", '<meta name="check" content="https://check.1ms.dog"></head>'));
    res.writeHead(200, { "content-type": TYPES[extname(path)] || (path.endsWith("/") ? TYPES[".html"] : "application/octet-stream") }); res.end(body);
  } catch (e) { res.writeHead(404); res.end(); }
};
// one server per page running at a time, each on its own port: Chrome keeps six connections per host and port, and six
// pages sharing one would wait on each other
const N = 6, servers = [];
for (let i = 0; i < N; i++) { const s = createServer(handle); await new Promise(r => s.listen(0, "127.0.0.1", r)); servers.push(s); }
const bases = servers.map(s => `http://127.0.0.1:${s.address().port}`), base = bases[0];

const CANDIDATES = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome", "/usr/bin/chromium-browser", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].filter(Boolean);
let exe = null;
for (const c of CANDIDATES) { try { await access(c); exe = c; break; } catch (e) {} }
if (!exe) { console.error("No Chrome or Edge found; set CHROME_PATH."); process.exit(1); }
const browserArgs = ["--no-sandbox", "--use-fake-ui-for-media-stream",
  // the host rules below must apply to every request, not go out through the machine's system proxy
  "--no-proxy-server",
  // pages run side by side: none is throttled for being in the background
  "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows",
  // only these servers answer: every other name fails to resolve at once, as a blocked network would (in the browser, not
  // through request interception, which stalls with several pages at a time)
  "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"];
let browser = await puppeteer.launch({ executablePath: exe, headless: true, args: browserArgs });
// after a group of pages the renderer can be left fat enough to crash a later one: start a clean browser for the
// language and topic groups rather than make the tests depend on what ran before them
async function freshBrowser() { await browser.close(); browser = await puppeteer.launch({ executablePath: exe, headless: true, args: browserArgs }); }

const failures = [];
const fail = (where, what) => { failures.push(where + ": " + what); console.log("  ✖ " + where + ": " + what); };
const quick = process.argv.includes("quick");
// a few at a time: each page spends most of its run waiting
// (each runner on its own server: fn gets the item and that server's address)
async function pool(items, n, fn) { const q = [...items]; await Promise.all(Array.from({ length: n }, async (_, i) => { while (q.length) await fn(q.shift(), bases[i]); })); }
// before: a function run in the page before any of its own scripts (a stand-in for a reading a report is about)
async function open(url, before, arg) {
  const page = await browser.newPage(), errors = [];
  page.on("pageerror", e => errors.push(String(e.message || e)));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource|ERR_NAME_NOT_RESOLVED/.test(m.text())) errors.push("console: " + m.text()); });
  await page.setViewport({ width: 1280, height: 900 });
  if (before) await page.evaluateOnNewDocument(before, arg);
  await page.goto(url, { waitUntil: "load" });
  return { page, errors };
}

// WebGL blocked or stood in for by an extension: getContext("webgl") answers an object that is not a context. The GPU
// rows must say so and the rest of the run must finish (17 front-end errors, `t.getExtension is not a function`)
console.log("webgl: a stand-in context");
{
  const { page, errors } = await open(`${base}/?lang=en`, () => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return /^(experimental-)?webgl/.test(String(type)) ? {} : orig.call(this, type, ...rest);
    };
  });
  await page.waitForFunction(() => !document.querySelector("#rerun").disabled, { timeout: 30000 }).catch(() => fail("webgl", "the run never finished"));
  const r = await page.evaluate(() => ({
    rows: Object.fromEntries(["gpu", "webgl", "glx", "glimg"].map(id => [id, (document.querySelector(`.pr[data-s="${id}"] .pa`) || {}).textContent || ""])),
    waiting: document.querySelectorAll(".bl.wait").length,
  }));
  for (const e of errors) fail("webgl", "script error: " + e);
  for (const [id, v] of Object.entries(r.rows)) if (!v.trim() || v === "…") fail("webgl", `the ${id} row is empty ("${v}")`);
  if (r.waiting) fail("webgl", `${r.waiting} blanks still waiting`);
  await page.close();
}

// Two measuring points for a visitor in China: the domestic probe's device reading and the Tokyo probe's cross-border
// reading, with an MSS difference called out, and one side failing leaving the other. The probes and /api/me are
// answered by the test (the browser's host rules otherwise cut every outside name).
console.log("two probes: domestic and cross-border");
{
  const page = await browser.newPage(), errors = [];
  page.on("pageerror", e => errors.push(String(e.message || e)));
  await page.setViewport({ width: 1280, height: 900 });
  await page.setRequestInterception(true);
  let nearFail = false, nearCalls = 0, authSeen = false;
  const json = (body) => ({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify(body) });
  const tcp = (mss, mtu) => ({ proto: "HTTP/2.0", ip: "203.0.113.7", tcp: { os: "windows", mss, mtu, ja4t: `65535_2-1-3-1-1-4_${mss}_8`, initial_ttl: 64, hops: 0, window: 65535 }, http2: { pseudo: "m,a,s,p" }, tls: { ja4: "t13d1516h2" } });
  page.on("request", req => {
    const u = req.url();
    if ((u.includes("intl.test/fp") || u.includes("cn.test/fp")) && req.headers()["authorization"]) authSeen = true;
    if (u.includes("/api/me")) return req.respond(json({ ...ME, cf: { ...ME.cf, country: "CN", city: "Shanghai" }, at: Date.now() }));
    if (u.includes("intl.test/fp?h3")) return req.respond({ status: 404, body: "" });
    if (u.includes("intl.test/fp")) return req.respond(json(tcp(1400, 1440)));
    if (u.includes("cn.test/fp")) { nearCalls++; return req.respond(nearFail ? { status: 500, body: "no" } : json(tcp(1460, 1500))); }
    req.continue();
  });
  await page.goto(`${base}/?lang=en&anchors=test`, { waitUntil: "load" });
  await page.waitForFunction(() => !document.querySelector("#rerun").disabled, { timeout: 30000 }).catch(() => fail("two probes", "the run never finished"));
  let r = await page.evaluate(() => ({
    visible: !document.querySelector("#probe2").hidden,
    near: [...document.querySelectorAll("#p2Near dd")].map(x => x.textContent.trim()),
    far: [...document.querySelectorAll("#p2Far dd")].map(x => x.textContent.trim()),
    nearMss: ((document.querySelector('#p2Near [data-k="mss"]') || {}).textContent || "").trim(),
    farMss: ((document.querySelector('#p2Far [data-k="mss"]') || {}).textContent || "").trim(),
    diff: (document.querySelector("#p2Diff") || {}).textContent || "",
    na: (document.querySelector("#p2Na") || {}).textContent || "",
    first: !document.querySelector("#p2first").hidden && !!document.querySelector("#p2firstBody").textContent.trim(),
    firstText: (document.querySelector("#p2firstBody") || {}).textContent || "",
  }));
  for (const e of errors) fail("two probes", "script error: " + e);
  if (!r.visible) fail("two probes", "the card is hidden for a visitor in China");
  if (r.nearMss !== "1460" || r.farMss !== "1400") fail("two probes", `MSS columns read ${r.nearMss} / ${r.farMss}`);
  if (!/1400/.test(r.diff)) fail("two probes", "the MSS difference is not called out: " + r.diff);
  if (!r.first || !/TTL|1400/.test(r.firstText)) fail("two probes", "the first-screen conclusion is missing: " + r.firstText);
  if (!nearCalls) fail("two probes", "the domestic probe was not asked");
  if (authSeen) fail("two probes", "no ms-auth meta must send no Authorization");
  nearFail = true;
  await page.reload({ waitUntil: "load" });
  await page.waitForFunction(() => !document.querySelector("#rerun").disabled, { timeout: 30000 }).catch(() => fail("two probes", "the fallback run never finished"));
  r = await page.evaluate(() => ({ visible: !document.querySelector("#probe2").hidden, na: (document.querySelector("#p2Na") || {}).textContent || "", far: [...document.querySelectorAll("#p2Far dd")].map(x => x.textContent.trim()), farMss: ((document.querySelector('#p2Far [data-k="mss"]') || {}).textContent || "").trim(), firstText: (document.querySelector("#p2firstBody") || {}).textContent || "" }));
  if (!r.visible || !/Shanghai reading is unavailable/.test(r.na)) fail("two probes", "a failed domestic probe should say so: " + r.na);
  if (!/Shanghai reading is unavailable/.test(r.firstText)) fail("two probes", "the first screen should say the domestic reading is unavailable: " + r.firstText);
  if (r.farMss !== "1400") fail("two probes", "the cross-border reading should remain: " + r.farMss);
  await page.close();
}

// Page auth: the meta token goes on our own probe requests, a 401 asks /_ms/token once and retries once, and a
// page without the meta sends nothing. The probes are intercepted; the same-origin token endpoint is answered here.
console.log("probe auth: token header and one retry");
{
  const page = await browser.newPage(), errors = [];
  page.on("pageerror", e => errors.push(String(e.message || e)));
  await page.setViewport({ width: 1280, height: 900 });
  await page.setRequestInterception(true);
  let farCalls = 0, nearCalls = 0, tokenCalls = 0, preflights = 0, firstAuth = "", retryAuth = "", nearAuth = "";
  const json = (body) => ({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify(body) });
  const tcp = (mss, mtu) => ({ proto: "HTTP/2.0", ip: "203.0.113.7", tcp: { os: "windows", mss, mtu, ja4t: `65535_2-1-3-1-1-4_${mss}_8`, initial_ttl: 64, hops: 0, window: 65535 }, http2: { pseudo: "m,a,s,p" }, tls: { ja4: "t13d1516h2" } });
  page.on("request", req => {
    const u = req.url();
    if (req.method() === "OPTIONS") {
      preflights++;
      return req.respond({ status: 204, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Authorization", "Access-Control-Allow-Methods": "GET, OPTIONS" } });
    }
    if (u.includes("/api/me")) return req.respond(json({ ...ME, cf: { ...ME.cf, country: "CN", city: "Shanghai" }, at: Date.now() }));
    if (u.includes("/_ms/token")) { tokenCalls++; return req.respond({ status: 200, contentType: "application/json", headers: { "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ token: "v1.fresh" }) }); }
    if (u.includes("intl.test/fp?h3")) return req.respond({ status: 404, body: "" });
    if (u.includes("intl.test/fp")) {
      farCalls++;
      const a = req.headers()["authorization"] || "";
      if (farCalls === 1) { firstAuth = a; return req.respond({ status: 401, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*", "WWW-Authenticate": "Bearer" }, body: '{"error":"bad_token"}' }); }
      retryAuth = a; return req.respond(json(tcp(1400, 1440)));
    }
    if (u.includes("cn.test/fp")) { nearCalls++; nearAuth = req.headers()["authorization"] || ""; return req.respond(json(tcp(1460, 1500))); }
    req.continue();
  });
  await page.goto(`${base}/?lang=en&anchors=test&auth=test`, { waitUntil: "load" });
  await page.waitForFunction(() => !document.querySelector("#rerun").disabled, { timeout: 30000 }).catch(() => fail("probe auth", "the run never finished"));
  const r = await page.evaluate(() => ({
    meta: ((document.querySelector('meta[name="ms-auth"]') || {}).content || ""),
    visible: !document.querySelector("#probe2").hidden,
    farMss: ((document.querySelector('#p2Far [data-k="mss"]') || {}).textContent || "").trim(),
  }));
  for (const e of errors) fail("probe auth", "script error: " + e);
  if (firstAuth !== "Bearer v1.test") fail("probe auth", "the meta token was not sent: " + JSON.stringify(firstAuth));
  if (tokenCalls !== 1) fail("probe auth", "the 401 should ask for a token exactly once: " + tokenCalls);
  if (retryAuth !== "Bearer v1.fresh") fail("probe auth", "the retry did not use the fresh token: " + JSON.stringify(retryAuth));
  if (farCalls !== 2) fail("probe auth", "the 401 should be retried exactly once: " + farCalls);
  if (nearAuth !== "Bearer v1.test") fail("probe auth", "the other probe should keep the original token: " + JSON.stringify(nearAuth));
  if (r.meta !== "v1.fresh") fail("probe auth", "the meta was not updated: " + JSON.stringify(r.meta));
  if (!r.visible || r.farMss !== "1400") fail("probe auth", "the retried reading did not render: " + JSON.stringify(r));
  if (!preflights) fail("probe auth", "the Authorization header should have produced a preflight");
  await page.close();
}

// The next steps (#148): folded until asked for, filled after the checks, and one count each for the expansion and a
// link click — and nothing at all when the shell announces no counter (the self-hosted copy).
console.log("next steps: expand and click counted");
{
  events.length = 0;
  const { page, errors } = await open(`${base}/?lang=en&events=test`);
  await page.waitForFunction(() => !document.querySelector("#rerun").disabled, { timeout: 30000 }).catch(() => fail("next steps", "the run never finished"));
  // (a link that navigated would take the page down before the beacon is seen here)
  await page.evaluate(() => { const a = document.querySelector("#tuneL a"); if (a) a.addEventListener("click", e => e.preventDefault()); });
  await page.click("#tune summary");
  await new Promise(r => setTimeout(r, 150));
  await page.click("#tuneL a");
  await new Promise(r => setTimeout(r, 300));
  const got = events.filter(x => /^tn_/.test(x.e));
  if (!got.some(x => x.e === "tn_open")) fail("next steps", "expanding was not counted: " + JSON.stringify(got));
  if (!got.some(x => /^tn_go_/.test(x.e))) fail("next steps", "the link click was not counted: " + JSON.stringify(got));
  if (got.some(x => x.g !== "en")) fail("next steps", "an event went out with another language: " + JSON.stringify(got));
  for (const e of errors) fail("next steps", "script error: " + e);
  await page.close();
}

// Intro fields settle independently of a deliberately slow, unrelated sniffer.
// Voices must not block nationality where they cannot change it (a browser not in plain English on Windows: #187);
// returnVisit must run only once per completed measurement.
console.log("progressive intro");
{
  const { page, errors } = await open(`${base}/?lang=en`, () => {
    const store = Storage.prototype.setItem;
    window.__lastWrites = 0;
    Storage.prototype.setItem = function (key, value) { if (key === "who:last") window.__lastWrites++; return store.call(this, key, value); };
    navigator.getBattery = () => new Promise(resolve => { window.__releaseBattery = () => resolve(null); });
    let ready = false, changed;
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
      getVoices: () => ready ? [{ localService: true, lang: "ja-JP" }] : [],
      addEventListener: (event, fn) => { if (event === "voiceschanged") changed = fn; },
      removeEventListener: () => {},
    } });
    window.__releaseVoices = () => { ready = true; if (changed) changed(); };
    window.msOpenReport = () => {};   // a stand-in for the shell's dialog: the entries must still wait for a result
  });
  // voices never fired and the battery is still pending, yet the address, city and nationality are in: the first
  // sentence no longer waits for the voice list
  await page.waitForFunction(() => !document.querySelector('.bl[data-b="nat"]').classList.contains("wait") && !document.querySelector('.bl[data-b="city"]').classList.contains("wait"), { timeout: 5000 }).catch(() => fail("intro", "nationality waited for voices on a browser where they cannot change it"));
  const early = await page.evaluate(() => ({ shareDisabled: document.querySelector("#share").disabled, writes: window.__lastWrites,
    reportHidden: document.querySelector("#rpRead").hidden && document.querySelector("#rpCheck").hidden }));
  if (!early.shareDisabled || early.writes || !early.reportHidden) fail("intro", "finalization or the report entry happened before the result was complete");
  await page.evaluate(() => window.__releaseVoices());
  const partial = await page.evaluate(() => ({ intro: [...document.querySelectorAll('#story p:first-child .bl')].map(x => x.textContent),
    batteryWait: document.querySelector('.pr[data-s="battery"]').classList.contains("wait"), shareDisabled: document.querySelector("#share").disabled, writes: window.__lastWrites }));
  if (!partial.batteryWait || !partial.shareDisabled || partial.writes) fail("intro", "a slow unrelated sniffer did not keep the final result pending");
  await page.evaluate(() => window.__releaseBattery());
  await page.waitForFunction(() => !document.querySelector("#rerun").disabled, { timeout: 30000 });
  const final = await page.evaluate(() => ({ intro: [...document.querySelectorAll('#story p:first-child .bl')].map(x => x.textContent),
    waiting: document.querySelectorAll(".bl.wait").length, writes: window.__lastWrites }));
  if (JSON.stringify(partial.intro) !== JSON.stringify(final.intro)) fail("intro", "a settled intro changed at finalization");
  if (final.waiting || final.writes !== 1) fail("intro", `finalization: ${final.waiting} blanks waiting, ${final.writes} last-visit writes`);
  if (await page.evaluate(() => document.querySelector("#rpRead").hidden || document.querySelector("#rpCheck").hidden)) fail("intro", "the report entries did not appear once the result was ready");
  await page.click("#rerun");
  await page.waitForFunction(() => document.querySelector("#rerun").disabled);
  await page.waitForFunction(() => window.__releaseBattery && !document.querySelector('.bl[data-b="lang"]').classList.contains("wait"));
  await page.evaluate(() => window.__releaseBattery());
  await page.waitForFunction(() => !document.querySelector("#rerun").disabled, { timeout: 30000 });
  if (await page.evaluate(() => window.__lastWrites) !== 2) fail("intro", "rerun wrote last-visit more or less than once");
  for (const e of errors) fail("intro", "script error: " + e);
  await page.close();
}

await freshBrowser();
// Network Checkup beside the verdict: one link, same language, only when the host announces check and not in its frame.
console.log("checkup link");
{
  const { page, errors } = await open(`${base}/zh-cn/?check=1`);
  await page.waitForFunction(() => !document.querySelector("#rerun").disabled, { timeout: 30000 }).catch(() => fail("checkup link", "the run never finished"));
  const r = await page.evaluate(() => {
    const a = document.querySelector("#checkGo");
    return { n: document.querySelectorAll("#checkGo").length, hidden: a.hidden, href: a.getAttribute("href"), target: a.getAttribute("target"), text: a.textContent.trim(), inActs: !!a.closest(".v-acts") };
  });
  for (const e of errors) fail("checkup link", "script error: " + e);
  if (r.n !== 1) fail("checkup link", "expected one checkup entry, found " + r.n);
  if (r.hidden || !r.inActs) fail("checkup link", "the checkup link is not beside the verdict: " + JSON.stringify(r));
  if (r.href !== "https://check.1ms.dog/zh-cn/") fail("checkup link", "the link is not the same-language check page: " + r.href);
  if (r.target !== "_blank" || !r.text) fail("checkup link", "the link lacks target or text: " + JSON.stringify(r));
  const plain = await open(`${base}/?lang=en`);
  await plain.page.waitForFunction(() => !document.querySelector("#rerun").disabled, { timeout: 30000 }).catch(() => fail("checkup link", "the plain run never finished"));
  if (!(await plain.page.evaluate(() => document.querySelector("#checkGo").hidden))) fail("checkup link", "the checkup link shows without the host meta");
  for (const e of plain.errors) fail("checkup link", "script error: " + e);
  await plain.page.close();
  await page.close();
}

// The rows visitors report most carry a visible why line, and the report keeps the current judgment in words.
console.log("why lines and report context");
{
  const { page, errors } = await open(`${base}/?lang=en`, () => { window.msOpenReport = () => {}; });
  await page.waitForFunction(() => !document.querySelector("#rerun").disabled, { timeout: 30000 }).catch(() => fail("why lines", "the run never finished"));
  const r = await page.evaluate(() => {
    const hints = [...document.querySelectorAll(".pwhy, .ck-why")].map(x => {
      const cs = getComputedStyle(x), b = x.getBoundingClientRect();
      return { cls: x.className, text: x.textContent.trim(), w: b.width, h: b.height, sw: x.scrollWidth, cw: x.clientWidth, to: cs.textOverflow };
    });
    const tzBtn = document.querySelector('.ckr[data-c="tz"] .ck-rp'), prefill = tzBtn ? tzBtn.getAttribute("data-ms-report") || "" : "";
    if (tzBtn) tzBtn.click();
    const one = window.msReport && window.msReport();
    document.querySelector("#rpRead").click();
    const pageLevel = window.msReport && window.msReport();
    return { hints, prefill, one, pageLevel };
  });
  for (const e of errors) fail("why lines", "script error: " + e);
  if (r.hints.length !== 7) fail("why lines", `expected 7 why lines, found ${r.hints.length}`);
  for (const h of r.hints) {
    if (!h.text || h.h < 10 || h.w < 40) fail("why lines", `a why line is empty or hidden: ${JSON.stringify(h)}`);
    if (h.sw > h.cw + 1 || /ellipsis/.test(h.to)) fail("why lines", `a why line is cut: ${JSON.stringify(h)}`);
  }
  if (!/Time zone vs IP/.test(r.prefill)) fail("why lines", "the check report prefill lacks the check context: " + r.prefill);
  if (!r.one || r.one.data.check !== "tz") fail("why lines", "a check-row report did not carry which check it is about");
  if (!r.one || !r.one.data.verdicts || !r.one.data.verdicts.tz || !r.one.summary.includes(r.one.data.verdicts.tz.slice(0, 20))) fail("why lines", "the report lacks the current verdict context");
  if (!r.pageLevel || r.pageLevel.data.check) fail("why lines", "a page-level report kept a check-row context");
  if (!r.pageLevel || !r.pageLevel.data.verdicts || !Object.keys(r.pageLevel.data.verdicts).length) fail("why lines", "a page-level report carries no flagged verdicts");
  await page.close();
}

// Old-kernel floor: the APIs Chrome 57 / Safari 11 lack are removed before the page script runs; the run, the share
// dialog and the help must still work through the compat shims and the guarded fallbacks.
await freshBrowser();
console.log("old browser floor: removed APIs");
{
  const { page, errors } = await open(`${base}/?lang=en`, () => {
    try { delete window.globalThis; } catch (e) {}
    try { delete window.AbortSignal; } catch (e) {}
    try { delete window.AbortController; } catch (e) {}
    try { delete Object.fromEntries; } catch (e) {}
    try { delete Promise.prototype.finally; } catch (e) {}
    try { delete Promise.allSettled; } catch (e) {}
    try { delete window.CSS; } catch (e) {}
    try { delete CSS.supports; } catch (e) {}
    try { Object.defineProperty(window.crypto, "randomUUID", { configurable: true, value: undefined }); } catch (e) {}
    try { delete Intl.DisplayNames; } catch (e) {}
    try { delete Intl.PluralRules; } catch (e) {}
    try { delete Intl.RelativeTimeFormat; } catch (e) {}
    try { Object.defineProperty(navigator, "userAgentData", { configurable: true, value: undefined }); } catch (e) {}
    window.msOpenReport = () => {};
  });
  await page.waitForFunction(() => !document.querySelector("#rerun").disabled, { timeout: 30000 }).catch(() => fail("old browser", "the run never finished"));
  const r = await page.evaluate(() => ({
    waiting: document.querySelectorAll(".bl.wait").length,
    rows: [...document.querySelectorAll(".pr[data-s]")].map(x => [x.dataset.s, x.querySelector(".pa").textContent]),
    checks: [...document.querySelectorAll(".ckr")].map(x => [x.dataset.c, x.className]),
    story: document.querySelector("#story").textContent,
    shim: [typeof Object.fromEntries, typeof Promise.prototype.finally, typeof (window.AbortSignal && AbortSignal.timeout)],
  }));
  for (const e of errors) fail("old browser", "script error: " + e);
  if (r.waiting) fail("old browser", `${r.waiting} blanks still waiting`);
  if (r.rows.some(([, v]) => !v.trim() || v === "…")) fail("old browser", "a sniffer row stayed empty");
  if (r.checks.length !== CHECKS.length + PROTO.length || r.checks.some(([, c]) => !/st-/.test(c))) fail("old browser", "a check was not judged");
  if (/\{\w+\}|undefined|null|NaN/.test(r.story)) fail("old browser", "the portrait has a leftover: " + r.story.slice(0, 80));
  if (r.shim.some(x => x !== "function")) fail("old browser", "a compat shim is missing: " + r.shim.join(", "));
  await page.click("#share");
  await page.waitForFunction(() => { const d = document.querySelector("dialog.ms-share"); return d && d.open && d.querySelector(".ms-share-link input").value; }, { timeout: 8000 })
    .catch(() => fail("old browser", "the share dialog did not open with the removed APIs"));
  const link = await page.$eval("dialog.ms-share .ms-share-link input", x => x.value).catch(() => "");
  if (!/\/r\/\d+\./.test(link)) fail("old browser", "the share link is empty: " + link);
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => { const d = document.querySelector("dialog.ms-share"); return !d || !d.open; }, { timeout: 3000 }).catch(() => fail("old browser", "the share dialog did not close on Escape"));
  await page.click("#helpBtn");
  await page.waitForFunction(() => !document.querySelector("#help").hidden && document.querySelector("#helpC").textContent.trim().length > 20, { timeout: 5000 }).catch(() => fail("old browser", "help did not open"));
  for (const e of errors) fail("old browser", "script error: " + e);
  await page.close();
}

// The visitor's report (1ms-shell#88): navigator.getBattery replaced with a stub, so a desktop read like a laptop.
// The lie check sees the swap, so the battery cannot name the device; and a NaN level is no reading at all, so no
// NaN may reach the page. A laptop-shaped stub (0.62, charging) would decide "laptop" if either defence failed.
for (const broken of [false, true]) {
  console.log(broken ? "battery: NaN" : "battery: replaced");
  const { page, errors } = await open(`${base}/`, nan => {
    navigator.getBattery = async () => nan ? { level: NaN, charging: true, chargingTime: 0 } : { level: 0.62, charging: true, chargingTime: 5400 };
  }, broken);
  await page.waitForFunction(() => !document.querySelector("#rerun").disabled, { timeout: 30000 }).catch(() => fail("battery", "the run never finished"));
  const r = await page.evaluate(() => ({
    model: (document.querySelector('.pr[data-s="model"] .pa') || {}).textContent || "",
    gpu: (document.querySelector('.pr[data-s="gpu"] .pa') || {}).textContent || "",
    battery: (document.querySelector('.pr[data-s="battery"] .pa') || {}).textContent || "",
    pc: (window.L1MS || {}).md_pc || "",
    story: document.querySelector("#story").textContent,
  }));
  for (const e of errors) fail("battery", "script error: " + e);
  // (a card sold as a laptop's names the laptop by itself, with or without a battery, and so does an Apple chip
  // ("Apple M1 Pro" names the Mac by its chip and display): only other machines are judged)
  if (!/Laptop GPU|Mobile|Max-Q|Adreno|Snapdragon|Apple M\d/i.test(r.gpu) && r.model !== r.pc) fail("battery", `a replaced getBattery named the device "${r.model}", not "${r.pc}"`);
  if (broken) { if (/NaN/.test(r.battery + r.story)) fail("battery", "a NaN reading reached the page: " + r.battery); }
  else if (!/62/.test(r.battery)) fail("battery", `the stand-in never reached the page (battery reads "${r.battery}")`);
  await page.close();
}

await freshBrowser();
// Cross-domain canvas fingerprint (#187 follow-up): the frame on the other domain draws the same canvas twice and
// returns checksums; the page compares them with its own two drawings. A frame answered by the test keeps the run
// offline. With an ordinary headless browser both sides draw alike, so the row says "same".
console.log("cross-site canvas");
{
  const page = await browser.newPage(), errors = [];
  page.on("pageerror", e => errors.push(String(e.message || e)));
  await page.setViewport({ width: 1280, height: 900 });
  await page.setRequestInterception(true);
  const fr = framePage(new URL("https://cross.1ms.one/f"));
  const frameHtml = await fr.text();
  page.on("request", req => {
    // (the frame's CSP frame-ancestors names *.1ms.dog; this test page is 127.0.0.1, so the answer carries no CSP)
    if (req.url() === "https://cross.1ms.one/f") return req.respond({ status: 200, contentType: "text/html; charset=utf-8", body: frameHtml });
    req.continue();
  });
  await page.goto(`${base}/?lang=en`, { waitUntil: "load" });
  await page.waitForFunction(() => !document.querySelector("#rerun").disabled, { timeout: 30000 }).catch(() => fail("cross-site canvas", "the run never finished"));
  const r = await page.evaluate(() => ({
    row: ((document.querySelector('.pr[data-s="xsite"] .pa') || {}).textContent || ""),
    same: window.L1MS && window.L1MS.xs_cv_same,
  }));
  for (const e of errors) fail("cross-site canvas", "script error: " + e);
  if (!r.same || !r.row.includes(r.same)) fail("cross-site canvas", "the same canvas on the other domain was not reported: " + JSON.stringify(r.row));
  await page.close();
}

await freshBrowser();
// CSS and JavaScript environment consistency: a script that flips matchMedia but not the CSS engine is a rewritten
// environment (tp_css), the new evidence in the tampering check.
console.log("css vs js");
{
  const { page, errors } = await open(`${base}/?lang=en`, () => {
    const mm = window.matchMedia.bind(window);
    window.matchMedia = function (q) {
      const r = mm(q);
      if (q !== "(prefers-reduced-motion: reduce)") return r;
      return { matches: !r.matches, media: r.media, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; } };
    };
  });
  await page.waitForFunction(() => !document.querySelector("#rerun").disabled, { timeout: 30000 }).catch(() => fail("css vs js", "the run never finished"));
  const r = await page.evaluate(() => ({
    cls: ((document.querySelector('#checks [data-c="tamper"]') || {}).className || ""),
    text: ((document.querySelector('#checks [data-c="tamper"] .ck-v') || {}).textContent || ""),
    key: window.L1MS && window.L1MS.tp_css,
  }));
  for (const e of errors) fail("css vs js", "script error: " + e);
  if (!/st-bad/.test(r.cls) || !r.key || !r.text.includes(r.key)) fail("css vs js", "the CSS/JavaScript mismatch was not flagged: " + JSON.stringify(r));
  await page.close();
}

await freshBrowser();
await pool(LANGS, N, async ([lang, slug], base) => {
  console.log(lang);
  const { page, errors } = await open(`${base}/${slug ? slug + "/" : ""}`);
  // done when the rerun button is enabled again (the run, WebRTC included, is over)
  await page.waitForFunction(() => !document.querySelector("#rerun").disabled, { timeout: 30000 }).catch(() => fail(lang, "the run never finished"));
  const r = await page.evaluate(() => ({
    rows: [...document.querySelectorAll(".pr[data-s]")].map(x => [x.dataset.s, x.querySelector(".pa").textContent]),
    waiting: document.querySelectorAll(".bl.wait").length, blanks: document.querySelectorAll(".bl[data-b]").length,
    story: document.querySelector("#story").textContent, checks: [...document.querySelectorAll(".ckr")].map(x => [x.dataset.c, x.className]),
    num: document.querySelector("#mNum").textContent, fp: document.querySelector("#fpId").textContent, ret: document.querySelector("#fpRet").textContent,
    firstHidden: document.querySelector("#p2first").hidden,
    probe2Hidden: document.querySelector("#probe2").hidden,
    // the next-steps block after the portrait: opened here, so its items must already be filled
    tune: (() => { const d = document.querySelector("#tune"); if (!d) return null; d.open = true;
      return { h: d.querySelector("summary").textContent.trim(), n: d.querySelectorAll(".tune-i").length,
        links: [...d.querySelectorAll("a[data-tn-go]")].map(a => a.getAttribute("href")), text: d.textContent }; })(),
  }));
  for (const e of errors) fail(lang, "script error: " + e);
  if (r.rows.length !== SNIFFERS.length) fail(lang, `${r.rows.length} rows, expected ${SNIFFERS.length}`);
  for (const [id, v] of r.rows) if (!v.trim() || v === "…") fail(lang, `row ${id} not filled ("${v}")`);
  if (r.blanks !== Object.keys(BLANKS).length) fail(lang, `${r.blanks} blanks, expected ${Object.keys(BLANKS).length}`);
  if (r.waiting) fail(lang, `${r.waiting} blanks still waiting`);
  if (/\{\w+\}|undefined|null|NaN/.test(r.story)) fail(lang, "portrait has a leftover: " + r.story.match(/.{0,20}(\{\w+\}|undefined|null|NaN).{0,20}/)[0]);
  for (const [id, cls] of r.checks) if (!/st-/.test(cls)) fail(lang, `check ${id} not judged`);
  if (r.checks.length !== CHECKS.length + PROTO.length) fail(lang, `${r.checks.length} checks, expected ${CHECKS.length + PROTO.length}`);
  if (!/^\d+$/.test(r.num)) fail(lang, `count "${r.num}"`);
  if (!r.fp.trim() || !r.ret.trim()) fail(lang, "ID card not filled");
  if (!r.firstHidden || !r.probe2Hidden) fail(lang, "without anchors the connection cards should be hidden");
  // the next steps (#148) are on trial in Chinese and English only, and must be filled before the run ends
  if (lang === "en" || lang === "zh-CN") {
    if (!r.tune || !r.tune.h) fail(lang, "the next-steps block is missing");
    else {
      if (!r.tune.n || r.tune.n > 3) fail(lang, `the next-steps block has ${r.tune.n} items`);
      if (/\{\w+\}|undefined|null|NaN/.test(r.tune.text)) fail(lang, "the next-steps block has a leftover: " + r.tune.text.match(/.{0,20}(\{\w+\}|undefined|null|NaN).{0,20}/)[0]);
      for (const h of r.tune.links) if (!/^\/(?:[\w-]+\/)+$/.test(h)) fail(lang, "a next-step link goes to " + h);
    }
  } else if (r.tune) fail(lang, "the next-steps block should wait for the other languages");

  if (lang === "zh-CN") {
    // share (1ms.dog's share dialog), then open the link as someone else would
    await page.click("#share");
    // the link, in this language's folder, and the image card, made in the page
    await page.waitForFunction(() => { const d = document.querySelector("dialog.ms-share"); return d && d.open && /\/zh-cn\/r\/\d+\./.test(d.querySelector(".ms-share-link input").value) && d.querySelector(".ms-share-img").src; }, { timeout: 8000 })
      .catch(() => fail("share", "no link or no image"));
    // the whole dialog on one screen: a card taller than the window put every action below the fold (2026-11-17)
    const fit = await page.evaluate(() => { const d = document.querySelector("dialog.ms-share"), b = s => Math.round(d.querySelector(s).getBoundingClientRect().bottom);
      return { vh: innerHeight, link: b(".ms-share-link"), acts: b(".ms-share-acts") }; });
    if (fit.link > fit.vh || fit.acts > fit.vh) fail("share", `the actions sit below the fold (link ${fit.link}, actions ${fit.acts}, window ${fit.vh})`);
    const link = await page.$eval("dialog.ms-share .ms-share-link input", x => x.value), P = decode(link.split("/r/")[1] || "");
    if (!P) fail("share", "the link doesn't decode");
    else {
      if (/203\.0\.113\.7|Tokyo|KDDI/.test(JSON.stringify(P))) fail("share", "the link carries the address, city or network");
      if ("fp" in P || "x" in P) fail("share", "the link carries the fingerprint");
    }
    const s = await open(link, () => { window.msOpenReport = () => {}; });
    await s.page.waitForSelector("html.shared", { timeout: 5000 }).catch(() => fail("share", "shared view not shown"));
    await s.page.waitForSelector(".ms-recv", { timeout: 5000 }).catch(() => {});   // the banner comes with the component
    const bannerAt = () => s.page.evaluate(() => {
      const el = document.querySelector(".ms-recv"), hero = document.querySelector(".hero");
      if (!el || !hero) return null;
      const r = el.getBoundingClientRect(), hr = hero.getBoundingClientRect(), cs = getComputedStyle(el);
      return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, vw: innerWidth, vh: innerHeight, heroTop: hr.top,
        visible: cs.display !== "none" && cs.visibility !== "hidden" && r.width > 0 && r.height > 0, button: !!el.querySelector(".ms-recv-b") };
    });
    const v = await s.page.evaluate(() => ({ waiting: document.querySelectorAll(".bl.wait").length, city: document.querySelector('.bl[data-b="city"]').textContent, fp: document.querySelector("#fpId").textContent,
      story: document.querySelector("#story").textContent, mine: !document.querySelector("#mine").hidden, reportHidden: document.querySelector("#rpRead").hidden }));
    if (!v.reportHidden) fail("share", "the report entry showed on a shared portrait, where there is no result of the viewer's own");
    for (const e of s.errors) fail("share", "script error: " + e);
    if (v.waiting) fail("share", `${v.waiting} blanks still waiting`);
    if (v.city !== "•••") fail("share", `city shows "${v.city}"`);
    if (v.fp !== "•••") fail("share", `fingerprint shows "${v.fp}"`);
    if (/\{\w+\}|undefined|null|NaN/.test(v.story)) fail("share", "portrait has a leftover");
    if (!v.mine) fail("share", "no \"check mine\" button");
    for (const [where, width, height] of [["desktop", 1280, 900], ["phone", 390, 844]]) {
      await s.page.setViewport({ width, height });
      await new Promise(r => setTimeout(r, 150));
      const b = await bannerAt();
      if (!b || !b.visible || !b.button) fail("share", `${where}: no visible banner with its button: ${JSON.stringify(b)}`);
      else if (b.top < -1 || b.bottom > b.vh || b.left < -1 || b.right > b.vw + 1) fail("share", `${where}: the banner is outside the first screen: ${JSON.stringify(b)}`);
      else if (b.bottom > b.heroTop + 1) fail("share", `${where}: the banner is not above the shared result: ${JSON.stringify(b)}`);
      else if (where === "phone" && b.bottom - b.top > 180) fail("share", `phone: the banner is too tall (${Math.round(b.bottom - b.top)} px): ${JSON.stringify(b)}`);
    }
    await s.page.close();
  }
  await page.close();
});

// the topic pages: their focus panel fills with the verdict and every row it repeats
// (a sample: every topic in Chinese and English, and one topic in every language; their texts in every language are the
// unit tests', and the page script is the same in all of them)
const SAMPLE = [...Object.keys(PAGES).flatMap(topic => LANGS.filter(([l]) => l === "zh-CN" || l === "en").map(l => [topic, ...l])),
  ...LANGS.filter(([l]) => l !== "zh-CN" && l !== "en").map(l => ["dns-leak", ...l])];
await freshBrowser();
await pool(quick ? [] : SAMPLE, 3, async ([topic, lang, slug], base) => {
  const where = `${lang} ${topic}`;
  const t0 = Date.now();
  // (?lang: the root language's pages would otherwise follow the language another page of this host remembered)
  const { page, errors } = await open(`${base}/${slug ? slug + "/" : ""}${topic}/?lang=${lang}`);
  if (PAGES[topic].stats) {
    await page.waitForFunction(() => /\d/.test(document.querySelector("#crN").textContent) && document.querySelectorAll("#crBars li").length, { timeout: 15000 }).catch(() => fail(where, "the numbers never came"));
    for (const e of errors) fail(where, "script error: " + e);
    await page.close();
    return;
  }
  // (90 s: once in a while a page takes a minute when several run; slow ones are named below, a stuck one fails)
  await page.waitForFunction(() => !document.querySelector("#rerun").disabled, { timeout: 90000 })
    .catch(async () => fail(where, "the run never finished; still waiting: " + ((await page.evaluate(() => [...document.querySelectorAll(".pr.wait")].map(x => x.dataset.s).join(" "))) || "no row")));
  const ms = Date.now() - t0;
  if (ms > 30000) console.log("  … " + where + " took " + Math.round(ms / 1000) + " s");
  const f = await page.evaluate(() => ({ v: document.querySelector("#focusV").className, rows: [...document.querySelectorAll(".focus-rows [data-f]")].map(x => [x.dataset.f, x.querySelector("b").textContent]) }));
  for (const e of errors) fail(where, "script error: " + e);
  if (!/st-/.test(f.v)) fail(where, "no verdict in the focus panel");
  for (const [id, v] of f.rows) if (!v.trim() || v === "…") fail(where, `focus row ${id} not filled`);
  // only its own topic: the way to the main page for the whole test, and none of the main page's other sniffers run
  const own = await page.evaluate(() => ({ all: (document.querySelector(".focus-all") || {}).pathname || null,
    ran: [...document.querySelectorAll(".pr[data-s]:not(.wait)")].map(r => r.dataset.s).filter(s => !document.querySelector(`.focus-rows [data-f="${s}"]`)) }));
  if (!own.all || own.all !== new URL(base + "/" + (slug ? slug + "/" : "")).pathname) fail(where, `no link to the whole test on the main page (${own.all})`);
  const extra = own.ran.filter(s => ["battery", "media", "codecs", "drm", "perms", "webgpu", "mathfp", "emoji", "heap", "sysui", "bt", "bio"].includes(s));
  if (extra.length) fail(where, "ran sniffers it doesn't need: " + extra.join(", "));
  await page.close();
});
await browser.close();
servers.forEach(s => s.close());
console.log(failures.length ? `\n${failures.length} failures` : "\nall ok");
process.exit(failures.length ? 1 : 0);
