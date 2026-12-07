// The Privacy Sandbox row: presence is no longer proof. Chrome 158 keeps document.browsingTopics but calling it throws
// "deprecated and has been removed", while Protected Audience, Shared Storage and Attribution Reporting are gone — so
// Topics counts only when it answers. Read sandbox() out of the page script, where it runs against window and document.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
const from = app.indexOf("  async function sandbox() {");
const to = app.indexOf("\n\n  // an element with the class names ad blockers hide", from);
const src = app.slice(from, to);
assert.ok(from > 0 && to > from, "sandbox() moved: update the slice");

async function run({ topics, adAuction = false, shared = false, attribution = false } = {}) {
  const context = {
    window: { sharedStorage: shared ? {} : undefined, attributionReporting: attribution ? {} : undefined },
    document: topics ? { browsingTopics: topics } : {},
    navigator: adAuction ? { runAdAuction() {} } : {},
    within: p => Promise.resolve(p),
    t: (k, v) => v ? `${k}:${v.list}` : k,
    txt: (id, s) => { context.out = s; },
    R: {},
  };
  vm.createContext(context);
  vm.runInContext(src + "\nglobalThis.done = sandbox();", context);
  await context.done;
  return { list: [...context.R.psb], out: context.out };
}

test("Topics counts only when the API answers, not when it is merely present", async () => {
  assert.deepEqual((await run({ topics: () => Promise.resolve([]) })).list, ["Topics"]);
  // the Chrome 158 stub: present, and throws NotSupportedError
  const removed = Object.assign(new Error("deprecated and has been removed"), { name: "NotSupportedError" });
  const r = await run({ topics: () => Promise.reject(removed) });
  assert.deepEqual(r.list, []);
  assert.equal(r.out, "psb_none");
  // a stub that throws before returning a promise is no Topics either
  assert.deepEqual((await run({ topics: () => { throw removed; } })).list, []);
});

test("the remaining ad interfaces still count by presence", async () => {
  assert.deepEqual((await run({ adAuction: true })).list, ["Protected Audience"]);
  assert.deepEqual((await run({ shared: true })).list, ["Shared Storage"]);
  assert.deepEqual((await run({ attribution: true })).list, ["Attribution Reporting"]);
  const all = await run({ topics: () => Promise.resolve([]), adAuction: true, shared: true, attribution: true });
  assert.equal(all.out, "psb_v:Topics · Protected Audience · Shared Storage · Attribution Reporting");
  const none = await run();
  assert.deepEqual(none.list, []);
  assert.equal(none.out, "psb_none");
});
