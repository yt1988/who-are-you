import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
const intro = app.slice(app.indexOf("  function paintIntro("), app.indexOf("  function paint(P, shared)"));
const blankKeys = ["nat", "city", "lang", "tz", "clock"];
function fixture() {
  const calls = [], classes = {};
  const context = {
    esc: x => x, t: (k, v) => v ? `${k}:${JSON.stringify(v)}` : k,
    flagged: (c, text) => c + ":" + text, country: c => c, place: c => c ? [c] : [], citySep: () => ", ",
    language: x => x, tzLabel: x => x,
    BLANKS: Object.fromEntries(blankKeys.map(k => [k, [k]])),
    BL: { city: { classList: { toggle: (k, value) => { classes[k] = value; } } } },
    blank: (...args) => calls.push(args),
    P: { nat: "JP", natFrom: ["langs"], cc: "JP", city: "Tokyo", langs: ["ja-JP"], tz: "Asia/Tokyo", h12: false },
  };
  vm.createContext(context);
  vm.runInContext(intro, context);
  return { context, calls, classes };
}

test("progressive intro paints only settled fields without finalization side effects", () => {
  const { context, calls } = fixture();
  vm.runInContext('paintIntro(P, ["lang", "tz", "clock"]);', context);
  assert.deepEqual(calls.map(c => c[0]), ["lang", "tz", "clock"]);
  calls.length = 0;
  vm.runInContext('paintIntro(P, ["city"]);', context);
  assert.deepEqual(calls.map(c => c[0]), ["city"]);
  calls.length = 0;
  vm.runInContext('paintIntro(P, ["nat"]);', context);
  assert.deepEqual(calls.map(c => c[0]), ["nat"]);
  // No mocks for idCard, returnVisit, storage, history, sharing or judge exist here: calling one fails.
  assert.doesNotMatch(intro, /idCard\(|returnVisit\(|judge\(|minHeight|\.disabled\s*=/);
});

test("final and shared intro reuse the same templates, preserving privacy and RFP wording", () => {
  const { context, calls, classes } = fixture();
  vm.runInContext('paintIntro(P);', context);
  assert.deepEqual(calls.map(c => c[0]), blankKeys);
  assert.match(calls[0][1], /pt_nat_soft/);
  calls.length = 0;
  vm.runInContext('P.city = null; P.rf = true; paintIntro(P, undefined, true);', context);
  assert.equal(calls.find(c => c[0] === "city")[1], "masked");
  assert.equal(calls.find(c => c[0] === "city")[3], "masked_why");
  assert.equal(calls.find(c => c[0] === "tz")[1], "pt_tz_rfp");
  assert.equal(classes.hid, true);
  assert.match(app, /function paint\(P, shared\)[\s\S]*?paintIntro\(P, undefined, shared\);/);
});

function deferred() { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; }
test("nationality waits for the address and the device, and for the system languages only where they can matter", async () => {
  const begin = app.indexOf("    const intro = keys =>");
  const line = app.slice(begin, app.indexOf("\n", begin));
  const start = app.indexOf("    const introCity =");
  const end = app.indexOf("    await Promise.all([srv, hw", start);
  // A Chinese-language browser on any OS: the system-language readings cannot move the guess, so the first sentence
  // does not wait for keyboard or voices (their own rows still fill when they answer; each is capped at LAYOUT_WAIT).
  {
    const srv = deferred(), hw = deferred(), kbd = deferred(), voices = deferred(), calls = [];
    const context = { NEED: null, g: 1, gen: 1, srv: srv.promise, srvMe: srv.promise, citiesP: Promise.resolve(), hw: hw.promise, R: { langs: ["zh-CN", "zh"], dev: { os: "macOS" } },
      tasks: new Map([["kbd", kbd.promise], ["voices", voices.promise]]), sysOf: () => ({ cc: ["CN"], from: ["fonts"], parts: [] }),
      sysMatters: ({ langs, os }) => os === "Windows" && /^en\b/i.test(langs[0] || ""),
      portrait: () => ({}), paintIntro: (p, keys) => calls.push([...keys]), schedulePortrait: () => calls.push(["fill"]), Promise };
    vm.createContext(context);
    vm.runInContext(line + "\n" + app.slice(start, end) + "\nglobalThis.ready = Promise.all([introCity, introNat]);", context);
    srv.resolve(); hw.resolve();
    await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
    assert.deepEqual(calls, [["city"], ["nat"], ["fill"]]); // neither keyboard nor voices answered, and it did not wait
    context.gen = 2;
    voices.resolve(); kbd.resolve(); await context.ready;
    assert.deepEqual(calls, [["city"], ["nat"], ["fill"]]); // a callback from the old run cannot paint into the new one
  }
  // Plain English on Windows: the system languages can be the deciding witness, so the first sentence waits for
  // keyboard and voices (both capped in the page at LAYOUT_WAIT, so the wait cannot run on).
  {
    const srv = deferred(), hw = deferred(), kbd = deferred(), voices = deferred(), calls = [];
    const context = { NEED: null, g: 1, gen: 1, srv: srv.promise, srvMe: srv.promise, citiesP: Promise.resolve(), hw: hw.promise, R: { langs: ["en-US", "en"], dev: { os: "Windows" } },
      tasks: new Map([["kbd", kbd.promise], ["voices", voices.promise]]), sysOf: () => ({ cc: ["CN"], from: ["fonts", "voices"], parts: [] }),
      sysMatters: ({ langs, os }) => os === "Windows" && /^en\b/i.test(langs[0] || ""),
      portrait: () => ({}), paintIntro: (p, keys) => calls.push([...keys]), schedulePortrait: () => calls.push(["fill"]), Promise };
    vm.createContext(context);
    vm.runInContext(line + "\n" + app.slice(start, end) + "\nglobalThis.ready = Promise.all([introCity, introNat]);", context);
    srv.resolve(); hw.resolve(); kbd.resolve();
    await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
    assert.deepEqual(calls, [["city"]]); // voices is still pending: never guess nationality before the system readings
    voices.resolve(); await context.ready;
    await Promise.resolve();
    assert.deepEqual(calls, [["city"], ["nat"], ["fill"]]);
    assert.deepEqual(context.R.natSys, { cc: ["CN"], from: ["fonts", "voices"], parts: [] });
  }
  // A stale generation from an earlier run cannot replace the new skeleton: no intro paint, no fill, no natSys.
  {
    const srv = deferred(), hw = deferred(), calls = [];
    const context = { NEED: null, g: 1, gen: 1, srv: srv.promise, srvMe: srv.promise, citiesP: Promise.resolve(), hw: hw.promise, R: { langs: ["zh-CN"], dev: { os: "macOS" } },
      tasks: new Map(), sysOf: () => ({}), sysMatters: () => false,
      portrait: () => ({}), paintIntro: (p, keys) => calls.push([...keys]), schedulePortrait: () => calls.push(["fill"]), Promise };
    vm.createContext(context);
    vm.runInContext(line + "\n" + app.slice(start, end) + "\nglobalThis.ready = Promise.all([introCity, introNat]);", context);
    context.gen = 2; srv.resolve(); hw.resolve(); await context.ready;
    assert.deepEqual(calls, []);
  }
});
