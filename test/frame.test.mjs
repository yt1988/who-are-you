// The cross-site frame: served on its own host only, framable by this tool alone, and it stores nothing but a
// 30-second cookie. (The page itself is src/frame.mjs; the Worker's imports need Cloudflare's runtime, so the routing
// is checked in its source rather than by calling it.)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { framePage } from "../src/frame.mjs";

const at = p => framePage(new URL("https://cross.1ms.one" + p));

test("the frame answers at /f and /, and nowhere else", async () => {
  for (const p of ["/", "/f"]) {
    const r = at(p);
    assert.equal(r.status, 200, p);
    assert.match(r.headers.get("content-type"), /text\/html/, p);
    assert.equal(r.headers.get("x-frame-options"), null, p + ": X-Frame-Options would stop the parent framing it");
    assert.match(r.headers.get("content-security-policy"), /frame-ancestors https:\/\/\*\.1ms\.dog https:\/\/1ms\.dog/, p);
    assert.match(r.headers.get("content-security-policy"), /default-src 'none'/, p + ": nothing loads inside it");
    assert.equal(r.headers.get("cache-control"), "no-store", p);
  }
  assert.equal(at("/anything").status, 404);
});

test("the Worker sends that host to the frame, and only that host", async () => {
  const s = await readFile(new URL("../src/worker.js", import.meta.url), "utf8");
  assert.match(s, /if \(url\.hostname === "cross\.1ms\.one"\) return framePage\(url\);/);
  assert.match(s, /import \{ framePage \} from "\.\/frame\.mjs";/);
});

test("the frame writes a 30-second cookie and asks for nothing else", async () => {
  const html = await at("/f").text();
  assert.match(html, /SameSite=None; Secure/);
  assert.match(html, /Partitioned/);
  assert.match(html, /Max-Age=30/);
  assert.match(html, /getItem\("w3p"\)/);                 // the localStorage half
  assert.match(html, /window\.parent\.postMessage/);       // how the answer comes back
  assert.ok(!/fetch\(|XMLHttpRequest|src=|href=/.test(html), "the frame sends nothing anywhere");
  // the cross-domain canvas comparison: the same drawing twice, only a checksum goes back
  assert.match(html, /toDataURL\(\)/);
  assert.match(html, /r\.cv1=cvSum/);
  assert.match(html, /r\.cv2=cvSum/);
  assert.ok(!/data:image|toBlob/.test(html), "only the checksum is posted back, not the image");
});

// The frame's canvas drawing and checksum must stay in step with the main page's canvasPrint() and cvSum(), or the
// comparison would read a different picture. Check the markers of both sources rather than trusting two copies.
test("the frame draws the same canvas as the page", async () => {
  const frame = await readFile(new URL("../src/frame.mjs", import.meta.url), "utf8");
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  for (const [name, s] of [["frame", frame], ["app", app]]) {
    assert.ok(s.includes("Who are you? 你是谁 😃 1ms"), name + ": first canvas line");
    assert.ok(s.includes("Cwm fjordbank glyphs vext quiz"), name + ": second canvas line");
    assert.ok(s.includes("#f60") && s.includes("#06c") && s.includes("#fc0"), name + ": canvas colours");
    assert.ok(/h\s*=\s*\(h\s*\*\s*31\s*\+\s*s\.charCodeAt\(i\)\)\s*\|\s*0/.test(s), name + ": checksum");
  }
});
