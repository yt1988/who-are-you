// The no-script view: a page the Worker writes from the request alone, with no script in it and nothing stored. It is
// the edge's half of the test — address, network, headers, connection — shown to a visitor whose browser runs no
// JavaScript. (Every label is the reading list's own; plain_h/plain_lead/plain_back are the page's copy.)
import { regionName } from "./regions.mjs";
import { SLUG } from "./share.mjs";

// the language a /plain/ or /<lang>/plain/ path asks for, or null when the path is not the plain view
export function plainLang(pathname) {
  const m = /^\/(?:(zh-cn|zh-tw|ja|ko|es|fr|de|pt|ru)\/)?plain\/?$/i.exec(pathname);
  if (!m) return null;
  return m[1] ? (Object.keys(SLUG).find(k => SLUG[k] === m[1].toLowerCase()) || "en") : "en";
}

const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const CSS = "body{margin:0;background:#f6f6f4;color:#1a1a1a;font:16px/1.55 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica Neue,Arial,Noto Sans,sans-serif}"
  + "main{max-width:680px;margin:0 auto;padding:32px 20px}h1{font-size:22px;line-height:1.3;margin:0 0 12px}"
  + ".lead{color:#5a5a5a;margin:0 0 24px}dl{display:grid;grid-template-columns:minmax(110px,auto) 1fr;gap:8px 16px;margin:0 0 28px}"
  + "dt{color:#666;font-size:13px}dd{margin:0;overflow-wrap:anywhere}.back a{color:inherit}"
  + "@media(prefers-color-scheme:dark){body{background:#141414;color:#e8e8e8}.lead,dt{color:#aaa}}";

// lang: the language tag; d: its strings; slug: its folder; ip/cf/h: the request's own readings
export function plainPage({ lang = "en", d, slug = "", ip = "", cf = {}, h = {} }) {
  const rows = [], add = (label, value) => { if (value) rows.push([label, value]); };
  const cn = cf.country ? regionName(cf.country, lang) : "";
  add(d.s_ip, ip ? ip + " · IPv" + (ip.includes(":") ? 6 : 4) : "");
  add(d.s_geo, [cf.city, cf.region, cn].filter((x, i, a) => x && a.indexOf(x) === i).join(" · "));
  add(d.s_isp, [cf.asOrganization, cf.asn ? "AS" + cf.asn : ""].filter(Boolean).join(" · "));
  add(d.s_tzip, cf.timezone);
  add(d.s_edge, cf.colo);
  add(d.s_proto, [cf.httpProtocol, cf.tlsVersion].filter(Boolean).join(" · "));
  add(d.s_h_ua, h["user-agent"]);
  add(d.s_h_lang, h["accept-language"]);
  add(d.s_h_acc, h.accept);
  add(d.s_h_chua, h["sec-ch-ua"]);
  add(d.s_h_enc, h["accept-encoding"]);
  add(d.s_h_dnt, [h.dnt != null ? "DNT: " + h.dnt : "", h["sec-gpc"] != null ? "Sec-GPC: " + h["sec-gpc"] : ""].filter(Boolean).join(" · "));
  const back = "/" + (slug ? slug + "/" : "");
  return `<!doctype html><html lang="${esc(lang)}"><head><meta charset="utf-8">`
    + `<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">`
    + `<title>${esc(d.plain_h + " · " + d.app_name)}</title><style>${CSS}</style></head><body><main>`
    + `<h1>${esc(d.plain_h)}</h1><p class="lead">${esc(d.plain_lead)}</p><dl>`
    + rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")
    + `</dl><p class="back"><a href="${esc(back)}">${esc(d.plain_back)}</a></p></main></body></html>`;
}
