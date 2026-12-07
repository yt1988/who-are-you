// The no-script view: the Worker writes it from the request alone, so it must show the edge's readings, link back to
// the language's page, escape every value, and contain no script at all.
import { test } from "node:test";
import assert from "node:assert/strict";
import { plainPage, plainLang } from "../src/plain.mjs";
import en from "../src/i18n/en.mjs";
import zhCN from "../src/i18n/zh-CN.mjs";

const cf = { country: "JP", city: "Tokyo", region: "Tokyo", asn: 2516, asOrganization: "KDDI", timezone: "Asia/Tokyo", colo: "NRT", httpProtocol: "HTTP/2", tlsVersion: "TLSv1.3" };
const h = { "user-agent": "Mozilla/5.0", "accept-language": "en-US,en;q=0.9", accept: "text/html,application/xhtml+xml", "sec-ch-ua": '"Chromium";v="158"', "accept-encoding": "gzip, br" };

test("the plain view shows the request's readings, with no script and no outside files", () => {
  const html = plainPage({ lang: "en", d: en, slug: "", ip: "203.0.113.7", cf, h });
  assert.match(html, /203\.0\.113\.7 · IPv4/);
  assert.match(html, /Tokyo · Japan/);
  assert.match(html, /KDDI · AS2516/);
  assert.match(html, /text\/html,application\/xhtml\+xml/);
  assert.match(html, /Asia\/Tokyo/);
  assert.match(html, /href="\/"/);
  assert.ok(!/<script/i.test(html), "no script in the no-script view");
  assert.ok(!/<(link|img|iframe)\b/i.test(html), "nothing loads from outside the response");
  assert.match(html, /<meta name="robots" content="noindex">/);
});

test("the plain view answers at /plain/ and its language folders, nowhere else", () => {
  assert.equal(plainLang("/plain/"), "en");
  assert.equal(plainLang("/plain"), "en");
  assert.equal(plainLang("/zh-cn/plain/"), "zh-CN");
  assert.equal(plainLang("/zh-TW/plain"), "zh-TW");
  assert.equal(plainLang("/zh-cn/plain/extra"), null);
  assert.equal(plainLang("/zh-cn/"), null);
  assert.equal(plainLang("/en/plain/"), null);
});

test("the language's folder is the way back, and every value is escaped", () => {
  const zh = plainPage({ lang: "zh-CN", d: zhCN, slug: "zh-cn", ip: "203.0.113.7", cf, h });
  assert.match(zh, /<html lang="zh-CN">/);
  assert.match(zh, /href="\/zh-cn\/"/);
  assert.match(zh, /Tokyo · 日本/);
  const evil = plainPage({ lang: "en", d: en, cf: {}, h: { "user-agent": '<script>alert(1)</script><img src=x onerror=y>' } });
  assert.ok(!/<script|<img/i.test(evil), "a hostile header is escaped");
  assert.match(evil, /&lt;script&gt;/);
});
