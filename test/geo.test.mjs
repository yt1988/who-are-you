// The geo row's value: the IP database's city when it gives one; when it gives only a region, the region is named in
// the note, never printed where the city goes — visitors outside that city (behind a proxy registered there) read it as
// their own location (#57, #66, #70, #160, #161).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
const from = app.indexOf("  const geoLine = ");
const to = app.indexOf("\n  // a language's name", from);
const src = app.slice(from, to);
assert.ok(from > 0 && to > from, "geoLine() moved: update the slice");

function line(c, { sep = ", " } = {}) {
  const context = {
    t: (k, v) => v ? `${k}:${JSON.stringify(v)}` : k,
    country: cc => "country:" + cc,
    cityName: s => "city:" + s,
    citySep: () => sep,
    place: (...parts) => parts.filter(Boolean).map(s => "city:" + s).filter((p, i, a) => a.indexOf(p) === i),
  };
  vm.createContext(context);
  const c1 = JSON.stringify(c);
  vm.runInContext(src + `\nglobalThis.out = geoLine(${c1});`, context);
  return { ...context.out };
}

test("a city is named, with its region and country", () => {
  const r = line({ city: "Tokyo", region: "Tokyo", country: "JP" });
  assert.equal(r.text, "city:Tokyo, country:JPex_geo");
  assert.equal(r.note, "s_geo_note");
  assert.equal(r.short, "s_geo_note_short");
  // the table's own separator is used (Chinese "，", Japanese "、")
  assert.equal(line({ city: "Tokyo", region: "Tokyo", country: "JP" }, { sep: "、" }).text, "city:Tokyo、country:JPex_geo");
});

test("a region alone is not printed where the city goes", () => {
  const r = line({ city: "", region: "Shanghai", country: "CN" });
  assert.equal(r.text, "country:CNgeo_nocity");
  assert.ok(!/Shanghai/.test(r.text), "the region must not read as the city");
  assert.equal(r.note, 's_geo_note_region:{"r":"city:Shanghai"}');
  assert.equal(r.short, "s_geo_note_short");
});

test("with neither city nor region the country stands alone", () => {
  const r = line({ city: "", region: "", country: "CN" });
  assert.equal(r.text, "country:CNgeo_nocity");
  assert.equal(r.note, "s_geo_note_short");
  assert.equal(r.short, "s_geo_note_short");
});
