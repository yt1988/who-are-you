// The automation check's headless verdict: a zero-size window is what minimized, background, remote and virtual
// sessions report, and a Chromium browser without window.chrome can be ordinary Opera, so neither is proof on its own
// (#158). Read autoTraces() out of the page script, where it runs against window, document and navigator.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
const from = app.indexOf("  function autoTraces() {");
const to = app.indexOf("\n\n  // settings and preferences", from);
const src = app.slice(from, to);
assert.ok(from > 0 && to > from, "autoTraces() moved: update the slice");

const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36";
const OPERA = CHROME + " OPR/141.0.0.0";
const LANGS = ["zh-CN", "zh", "en-US", "en", "ja", "ko", "de", "fr", "es", "ru"];

function run({ ua = CHROME, outerWidth = 1200, outerHeight = 900, innerWidth = 1200, languages = LANGS, chrome = {}, visibility = "visible", process, extra = {} } = {}) {
  const context = {
    window: { outerWidth, outerHeight, chrome, process, ...extra },
    document: { visibilityState: visibility },
    navigator: { userAgent: ua, languages },
    innerWidth,
  };
  vm.createContext(context);
  vm.runInContext(src + "\nglobalThis.out = autoTraces();", context);
  // the function runs in its own realm: copy the list out so it compares as an ordinary array
  return { list: [...context.out.list], why: String(context.out.why) };
}

test("a minimized or remote window is not a headless browser", () => {
  // the report in #158: outer sizes 0, a page width and ten languages, Opera on Windows
  const hidden = run({ ua: OPERA, outerWidth: 0, outerHeight: 0, innerWidth: 2439, chrome: null, visibility: "hidden" });
  assert.deepEqual(hidden.list, []);
  assert.equal(hidden.why, "");
  // the same frame while the page still says visible: said in the tooltip, never a verdict
  const visible = run({ ua: OPERA, outerWidth: 0, outerHeight: 0, innerWidth: 2439, chrome: null });
  assert.deepEqual(visible.list, []);
  assert.equal(visible.why, "zero-size window");
  // zero sizes plus no window.chrome are still two weak signs, not proof
  assert.deepEqual(run({ outerWidth: 0, outerHeight: 0, chrome: null }).list, []);
});

test("Opera without window.chrome is not headless", () => {
  assert.deepEqual(run({ ua: OPERA, chrome: null, languages: [] }).list, []);
});

test("headless is still named on its own evidence", () => {
  assert.deepEqual(run({ ua: CHROME.replace("Chrome/141", "HeadlessChrome/141"), chrome: null, languages: [] }).list, ["headless"]);
  assert.deepEqual(run({ chrome: null, languages: [] }).list, ["headless"]);
  assert.deepEqual(run({ languages: [] }).list, []);
});

test("driver globals and Electron still stand on their own", () => {
  const cdp = run({ extra: { cdc_adoQpoasnfa76pfcZLmcfl_Array: 1 } });
  assert.deepEqual(cdp.list, ["cdp"]);
  assert.match(cdp.why, /driver globals: cdc_/);
  const electron = run({ process: { versions: { electron: "38.0.0" } } });
  assert.deepEqual(electron.list, ["electron"]);
  assert.match(electron.why, /process\.versions\.electron 38/);
});
