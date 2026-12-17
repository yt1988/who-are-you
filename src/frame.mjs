// The cross-site frame page: served on this tool's second domain (cross.1ms.one), framed by its own pages. It lives
// apart from the Worker so it can be tested without Cloudflare's runtime, which the Worker's other imports need.

// The cross-site frame (2026-11-14): a second registrable domain (cross.1ms.one, the owner's) so the page can finally
// ask the one question a first-party page can't — whether a site on another domain can still recognise the visitor.
// It stores nothing about anyone: one short-lived cookie of its own, a localStorage tag, and the answers back over
// postMessage. Since 2026-12-17 it also draws the main page's canvas twice and returns only a checksum of each drawing,
// so the page can compare its own canvas fingerprint with what another domain reads (per-site randomization).
// Served by this Worker only on that host; every other host gets the usual 404 from the end of fetch().
const FRAME = `<!doctype html><meta charset="utf-8"><title>3p</title><body><script>
(function(){var r={};
var put=function(n,a){try{document.cookie=n+"=1; "+a+"; Max-Age=30; Path=/"}catch(e){}return ("; "+document.cookie).indexOf("; "+n+"=")>=0};
try{r.c3p=put("w3p","SameSite=None; Secure")}catch(e){r.c3p=false}
try{r.chips=put("w3pp","SameSite=None; Secure; Partitioned")}catch(e){r.chips=false}
try{localStorage.setItem("w3p","1");r.ls=localStorage.getItem("w3p")==="1"}catch(e){r.ls=false}
// the same canvas the main page draws (src/app.js canvasPrint; keep the two in step), twice so a browser that
// randomizes per read shows it; only a small checksum of each drawing goes back, never the image
var cvSum=function(s){var h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return (h>>>0).toString(16)+":"+s.length};
var paint=function(){try{var cv=document.createElement("canvas");cv.width=280;cv.height=60;var c=cv.getContext("2d");if(!c)return "";
var g=c.createLinearGradient(0,0,280,0);g.addColorStop(0,"#f60");g.addColorStop(1,"#06c");c.fillStyle=g;c.fillRect(0,0,280,60);
c.textBaseline="top";c.font="18px Arial";c.fillStyle="#069";c.fillText("Who are you? 你是谁 😃 1ms",4,8);
c.font="bold 15px serif";c.fillStyle="rgba(255,255,255,.7)";c.fillText("Cwm fjordbank glyphs vext quiz",6,32);
c.beginPath();c.arc(250,30,18,0,Math.PI*2);c.strokeStyle="#fc0";c.lineWidth=3;c.stroke();return cv.toDataURL()}catch(e){return ""}};
var p1=paint(),p2=paint();
if(p1&&p2){r.cv1=cvSum(p1);r.cv2=cvSum(p2)}
if(window.parent!==window)window.parent.postMessage(r,"*")})();
</script>`;
export function framePage(url) {
  if (url.pathname !== "/" && url.pathname !== "/f") return new Response(null, { status: 404 });
  return new Response(FRAME, {
    headers: {
      "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
      // framable by this tool alone (its pages, every language), not by anyone else
      "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; frame-ancestors https://*.1ms.dog https://1ms.dog",
      "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex",
    },
  });
}
