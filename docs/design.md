# Design notes: what who reads, how, and what was tested

The technical side of the project: how it compares with the other privacy tests (what each reads), what has been built
and how it works, what was tested and turned out not to work, and the data that needs upkeep. How to build, test and
deploy is in AGENTS.md.

## Against the other tests (127 readings, 14 disguise checks, 4 protocol checks; 2026-11-11)

Ahead of the field: the portrait (one paragraph from all readings), disguise checks that cross-read the readings
(time zone, language, DNS, split routing, WebRTC, data center, user agent, round trip, system languages, anti-detect
browser traces, tampering, connection fingerprint, automation), six exits per destination type, post-quantum and ECH
checks, real anonymous counts for how common a value is, 10 languages, topic pages.

What the others had that a page needed work for, and how who covers it now:

| Reading | Who has it | In who |
| --- | --- | --- |
| Lie detection: prototype and getter lies, Proxy traces, iframe and worker scope compared | CreepJS | 54 APIs, a fresh iframe, one worker |
| Naming the protection: Brave farbling, Firefox RFP / FPP, Tor Browser, Safari ATFP, extensions | CreepJS | from how it scrambles |
| Rendering fingerprints: DOMRect / ClientRects, SVGRect, text metrics, WebGL pixels, WebGPU limits | CreepJS, BrowserLeaks, BrowserScan | all |
| Engine fingerprints: key counts, CSS features, timer resolution, stack depth | CreepJS | all, shown, not in the ID |
| Codecs and media: WebRTC codecs, MediaRecorder types, speech voices | CreepJS | all |
| Tracker blocking actually working | Cover Your Tracks (EFF) | behind a button |
| Cookie-less re-identification: ETag / cache | supercookie.me-style demos | the Worker's ETag |
| Same machine across browsers (hardware-only ID) | research demos | screen, cores, GPU, fonts |
| Opt-in: precise location vs the IP's, motion sensors | BrowserLeaks, BrowserScan | behind a button each |
| TCP/IP OS (p0f, JA4T), HTTP/2 (Akamai), QUIC, JA3 / JA4 | BrowserLeaks, BrowserScan | the probe (a server of its own: a Worker never sees the raw packets) |
| IP reputation (block lists) | BrowserScan, whoer | not read: it takes a lookup per visit from the server |

## Built

- 2026-11-04: stored traces (four stores), sensitive APIs, how common each reading is (after kuber.studio/cookie).
- 2026-11-04: the probe: TCP/IP (OS family, TTL, hops, MTU, JA4T), JA4 / JA3, HTTP/2 (engine, pseudo-header order,
  Akamai) and the "connection fingerprint" check (TCP OS against the user agent's, HTTP/2 against the engine's),
  dual stack (the SYN captured over IPv4 and IPv6); later the QUIC JA4 over HTTP/3 (443/udp).
- 2026-11-04: lie detection: 54 APIs checked for being the browser's own (source by a fresh iframe's toString, no own
  prototype, getters that refuse a stranger), own properties on navigator / screen, a fresh iframe's readings against
  the page's; feeds the tampering check.
- 2026-11-04: whose protection: Brave (farbling, navigator.brave), Firefox resistFingerprinting (Tor, Mullvad),
  Firefox FPP, Safari ATFP, a fingerprint extension, a user-agent switcher, or none.
- 2026-11-04: rendering and engine fingerprints: DOMRect, SVG text sizes, text metrics, WebGL image, WebGPU limits and
  features, WebRTC codecs, MediaRecorder formats, engine key counts, timer step, call stack depth.
- 2026-11-04: tracker blocking, behind a button: seven common trackers' scripts, without cookies or referrer; refused
  within 50 ms counts as blocked, slower failures as the network.
- 2026-11-04: hardware ID across browsers, and the ETag cache ID.
- 2026-11-04: behind a button each: the precise location against the IP's guess (Permissions-Policy
  geolocation=(self)); a phone's motion sensors (rate, noise, offsets as an ID).
- 2026-11-04: the stats page's week-over-week change; comparing with a friend (a shared portrait's "test myself"
  carries it, ?vs=, and after the run a card sets the two side by side).
- 2026-11-04: the probe's /conn for other tools; an MTU over 1500 read as a cloud's inside network.
- 2026-11-04: IPv6 leaking the MAC (EUI-64), ICU data, scrollbar width, an extension scan, the CSS feature level, font
  smoothing, data saver.
- 2026-11-04: the portrait tells the new readings: the worst of it (or good news) after the first paragraph, who opened
  the connection, who protects the fingerprint, how a site recognizes you anyway (cache ID, a surviving store, the
  hardware ID), labels for tunnels, returning visitors and password managers, a softer origin when only the language
  says it.
- 2026-11-06: the device model (src/models.mjs: iPhone / iPad by screen points, pixel ratio and iOS version; MacBook by
  its built-in display and the chip Chromium's WebGL names; Android by its Client Hints model code in Google Play's
  device list and MobileModels; a laptop by its battery or GPU); an AI agent or a script at the controls (the pointer's
  path before each click, after FP-Agent, arXiv 2605.01247; feeds the automation check); the browser's built-in AI and
  downloaded translation languages; passkey capabilities (getClientCapabilities).
- 2026-11-07: a WebKit browser off Apple's systems (GNOME Web on Linux) reads as "WebKit", not Safari: WebKit reports
  "Apple GPU" on every platform, so that name alone is no Apple tell.
- 2026-11-09: Client Hints the request itself carries (the Worker asks with Accept-CH, the page reads them back and
  compares them with navigator, which a script can rewrite but a header cannot); device form (`formFactors`) and 32-bit
  Windows (`wow64`); automation traces (headless browser, driver globals, Electron) feeding the automation check; the
  identity strings a user-agent switcher forgets (`vendor`, `productSub`, plugins); a game controller behind a button;
  VR/AR availability; audio output latency; folded-posture, slow-update, HDR-video and hybrid touchscreen-pointer
  readings; the full HTTP/2 SETTINGS in the tooltip; two topic pages (`/ai-agent/`, `/client-hints/`).
- 2026-11-09: the help's questions and answers moved out of every page's HTML into one `h.<lang>.js` per language,
  fetched when help is opened (topic pages keep their own set), the FAQ structured data only on the main language
  pages, and the page-size test ceiling raised to 100,000 characters so the French, German and Russian FAQ answers
  could be written out in full again (gzip of the page stayed around 19 KB).
- 2026-11-11: the proxy conclusion names each giveaway's own country: the clock's and the DNS resolver's can be
  different places (a visitor in Vietnam on Bangkok's clock was told both pointed to Thailand). `giveaways()` in
  `src/infer.mjs`, unit tested; they are merged into one name only when they agree. A nationality resting on the
  clock alone now says where the device is set, not where the visitor is from.
- 2026-11-11: different exits for different sites are reported as what was measured, with the usual cause (rule-based
  splitting) given as one of several: a proxy, the network (a mobile carrier, a company line) or security software can
  all do it, and the help says it is not proof that the visitor set up a proxy. The check's tips separate the proxy
  case from the network's.
- 2026-11-11: the permissions reading asks all 21 names the Permissions API knows here (clipboard, push, persistent
  and third-party storage, local fonts, window management, wake lock, Bluetooth, idle, the three sensors, the local
  network, screen capture, speaker selection, beside the first four). Only granted and blocked ones are printed; a
  browser that doesn't know a name rejects it and the rest stand. The query never prompts, and the tooltip says so.
- 2026-11-11: a WebAssembly row (17 features, each its own tiny module from wasm-feature-detect 1.10.0, Apache-2.0;
  the sender's fixtures unchanged, attributed in `src/wasm.mjs`): the count and the missing ones tell an engine's
  version apart the way the JS feature probes do. The WebGL row adds the shader precision each driver reports, and
  the IPv6 row names a 6to4 or Teredo tunnel or an interface ID that changes between destinations, not only the MAC.
- 2026-11-11: the exit's kind from its network's registered name (`netKind`): a VPN provider's own network is named as
  that, not lumped in as "a data center"; hosting and cloud networks keep the data-center wording, and a home line, a
  mobile carrier and an office all read as ordinary. The check says a VPN provider's network is visible, never that
  the visitor uses it.
- 2026-11-11: the Tor check: the Worker keeps Tor Project's public exit list an hour (isolate memory and the edge
  cache) and answers `/api/tor` with whether the request's IPv4 address is on it. The list never reaches the browser,
  and the visitor's address never goes to the Tor Project. IPv6 says it cannot be checked: the bulk list is IPv4 only.
- 2026-11-11: a virtual-machine row from the renderer string (`vmOf`): VMware, VirtualBox, QEMU, Parallels, Hyper-V and
  Citrix name themselves, and no card at all is reported as that, with its other causes (a server, acceleration off)
  in the tooltip; never "you are in a VM".
- 2026-11-11: two topic pages, `/vpn-leak/` (DNS, WebRTC, exits and Tor, headed by the DNS check) and `/webgpu/` (the
  adapter, its limits and the fingerprint they add), in all 10 languages.
- 2026-11-11: every check's verdict carries its own report entry once the run ends: the button hands the host shell a
  prefilled sentence (the check's name, what it concluded, and a blank for the truth), so a wrong verdict takes one
  click to report. Only for the shell's own dialog, never in an embed, a shared portrait or a focus view.
- 2026-11-11: the returning visitor's card compares this visit's seven fingerprint parts with the last one stored
  (`who:last`), marking each the same or changed and counting them; it explains that a site needs all of them equal
  to recognize a visitor without a cookie, and one changed part breaks the ID. It shows whenever parts were stored,
  even when the fingerprint as a whole is unchanged.
- 2026-11-11: an ad-profile card builds the OpenRTB bid request this page's readings would fill (site, device, IP,
  languages, time zone, screen, OS, geo from the edge, consent absent), says which parts a real exchange adds and
  that the interests come from a profile rather than these readings, and never sends it. It is built only when the
  card is opened. The JSON is available whether or not the host dialog is.
- 2026-11-11: the readings export as a JSON file (site, page, time, portrait, grade, fingerprint, every row and every
  check's verdict, from the page as it stands) and the page prints through the browser's own dialog.
- 2026-11-11: the font row offers the full local list behind the browser's Local Font Access permission, listing the
  families it returns in place of the guessed one; a refusal leaves the denied note. Staged loading stays as it was:
  rows paint as they finish, the help arrives when opened, and a topic page runs only its own subset.
- 2026-11-11: the paragraph fills a blank at a time as its readings land (`schedulePortrait` and a partial pass in
  `blank`), instead of six paragraphs appearing together after the slowest probe. A partial pass fills only a blank
  whose listed sources are all in and only while it waits; the checks' verdict, the labels and the store sentence
  keep their own timing.
- 2026-11-11: the fingerprint card follows the paragraph instead of sitting at the foot of the column
  (`margin-top: auto`): opening the two cards under it used to move it up by their height. It now sits 14px under
  the labels and stays put; the blank left at the column's foot is the layout's, not a shift.
- 2026-11-11: the portrait's network sentence names a VPN provider's own network or a Tor exit (`nt_vpn`,
  `nt_tor`), the read sentence says what a site makes of it (`rd_vpn`, `rd_tor`, and Tor first), and Tor leads the
  worst-of line. Before, a VPN provider's exit read as "an ordinary home or mobile network" in the prose while the
  check named the provider.
- 2026-11-11: the stats page's "what gives people away" list gives its value column the width of its widest row and
  keeps the percentage and its week-over-week change on one line in two columns; a fixed 3em could not hold
  "48% ↑7.7", so the change wrapped under the percentage or ran into the card's edge.
- 2026-11-11: a topic page's values are shown whole: a long one (the DNS server, both addresses, the font list) wraps
  inside its column instead of ending in an ellipsis, and a link at the end of a value (the IPv6 test after the two
  addresses) takes the next line rather than sitting over the text. The local-fonts button's label wraps inside the
  column too, instead of running past it on a phone.
- 2026-11-11: printing is its own layout: light colors even in dark mode (the browser drops backgrounds but keeps
  light text, which made the Print button put pale text on white paper), one column, no controls or dialogs, the
  cards and rows kept from breaking across pages. No URLs or theme chrome on paper.
- 2026-11-12: the page no longer jumps while it runs (the shell repo's rule: tool-contract.md §4, blocks drawn at the
  start and filled in place). The fonts load `font-display: optional`, and the three faces the first screen draws
  with are preloaded, so a font that lands late is never swapped in (0.15 of the live page's shift; the Cyrillic face
  alone took 1.2 s here). A paragraph keeps the height it had while it waited — releasing it at the end of the run
  moved the labels, the ID card and everything below them by a paragraph's worth (126 px). (Dropped on 2026-11-13: the
  waiting paragraph is now measured at the answer's width instead, so it mostly keeps its own height; see that entry.)
  A paragraph now fills in
  one frame, when its last reading lands, instead of at every answer: each rewrap moved the words after it, and
  filling a line at a time took the story's share of the shift from about 0.2 to under 0.1. The checks' action strip
  (one line, 18 px, since 2026-11-13 — and none at all on a row with nothing to do), the verdict's two lines, the headline's
  two-line row and the anti-detect card (drawn when the run starts, not when it ends: it pushed the tally down 60 px)
  keep their space from the first paint, so the right column does not move when the verdicts land. Measured at 1280×900 against a mocked Worker: en 0.11, zh 0.08, ru 0.07 CLS
  (0.24/0.24/0.16 with the story filling a blank at a time; 0.4–1.0 before any of this).
- 2026-11-12: the system-language check lets two sources confirm each other only when they name the same country.
  `sysLangs` now returns each row's own countries (`parts`), and `checks` warns only when the rows share one; rows
  naming different countries are one hint, and the line names only the rows pointing at the country it reports. A
  Chinese font beside Russian voices used to count as two witnesses for China and read "Installed fonts, Speech
  voices look like a system from China" for a visitor in Britain (1ms-shell#107). The nationality guess already
  required a single country.
- 2026-11-12: a DNS resolver in another country is a hint, not a contradiction. It costs 8 points (`warn`) and
  stays `bad` only when another check already says the route is inconsistent: another system opened the connection
  (`c_conn_os`, a proxy in front) or WebRTC gave away an address the page's exit does not have. Reason: there are a
  few hundred public resolvers in the world, so a small country's ordinary visitor resolves through a neighbour's,
  and a visitor in Hungary with the resolver in Germany was told they looked like a proxy and dropped from A+ to B
  (1ms-shell#108). The story's giveaway list (`giveaways`) counts the resolver only with the clock already off, so a
  lone resolver claims nothing and a clock plus a resolver still names both places. The check row and its hints now
  say 解析器 in Chinese, as the glossary asks for a public resolver.
- 2026-11-13: the connection check names the carrier's and a company gateway's TCP proxy too. On a phone the OS
  mismatch is often a carrier (or the Wi-Fi gateway at the office) terminating the connection, not a proxy or VPN
  server of the visitor's own (`c_conn_os`, wording only; the level stays `warn`).
- 2026-11-13: the clock read twice in the browser. `Date.getTimezoneOffset` and the offset `Date.toString` ends with
  are compared with the zone Intl names; agreeing readings add nothing, and one that disagrees means a script rewrites
  the clock, so the tz check says the browser contradicts itself (`c_tz_self`, `bad`) whatever the address's zone is.
  That case gets its own fix tip (`tip_tz_self`): the system-settings one the other tz tips give cannot fix a
  rewritten Date.
- 2026-11-13: `navigator.connection` is read like the rest of navigator. An anti-detect browser describes a phone's
  network on a machine that has none, so the tamper check now asks whether `connection` and its getters are the
  browser's own, and whether the values are ones the API can produce: `type` and `effectiveType` only from the spec's
  lists, and in Chromium `rtt` in its 25 ms steps (`tp_conn`). Not judged from the values themselves: the browser's
  own `rtt` is an estimate with a deliberately conservative bias, so it can sit far above the measured round trip
  without anyone rewriting it, and a claim built on it would be wrong often.
- 2026-11-13: the resolver is looked up twice. A second random name right after the first; when the two answers come
  from resolvers in two countries the dns check says the route varies from request to request (`c_dns_rot`, `warn`)
  instead of naming one country — a proxy pool whose nodes resolve for themselves, or a DoH endpoint that moved. The
  same country twice changes nothing, and the row's hover shows the second answer when it differs at all.
- 2026-11-13: `npm run touch` measures every control the visitor can tap at 390 px in every language, plus the topic
  pages in Chinese, against WCAG 2.2's minimum of 24 by 24 CSS px; a text run set to display: inline is exempt, as
  the rule exempts a link in a sentence. It found the local-fonts button one pixel short (`pa-go`, 23 px tall), which
  now has a 24 px minimum height.
- 2026-11-13: the public resolver's name follows the shared glossary in every language: en said "DNS server" in
  the story, Chinese said 服务器/伺服器 in the row label, the story and the country checklist while its checks said
  解析器, and ja, ko, es, fr, de, pt and ru said their DNS-server word everywhere. The reading, the checks, the story
  sentence, the checklist and the dns-leak page's visible copy now use the glossary's word (DNS resolver ·
  解析器 · DNS リゾルバー · DNS 리졸버 · resolvedor DNS · résolveur DNS · DNS-Resolver · DNS-резолвер). The page's
  `seo_*` fields keep the word people search for, and a name server (ip-api's own) stays a サーバー / server.
- 2026-11-13: the comparison card says when it is probably the same machine. The audit's idea was to compare the
  hardware ID, but a shared link deliberately carries no fingerprint (no `hw`, no `fp`; the smoke test checks it), so
  the card uses what the link does carry: the same screen and the same system with a different browser, worded as a
  possibility ("if these are your own two browsers…"). A friend's identical laptop matches the same way, which is why
  the sentence does not claim it.
- 2026-11-13: the row-level 「Check this again」 now covers the protocol rows too: the post-quantum, ECH and WARP
  verdicts re-read the edge's trace, so switching a proxy and re-checking shows the new answer without a reload. The
  rows that rest on what the page read as it loaded (the request's headers, the environment's fingerprints, the
  browser's own choice of HTTP/3) needed a reload, and offered no button. (The row-level button was dropped the same
  day — the owner: not worth a control; see the entry below.)
- 2026-11-13: a paragraph is never held taller than its words. Each paragraph used to be pinned at the height it had
  while its blanks waited — a line or so more than the filled text — so filling moved nothing under it, and the pin
  stayed after the run: on a wide screen that leftover was blank space under every paragraph, until a resize cleared
  it (the owner's report, with a screenshot). Giving the height back at the end (a 0.3 s settle) only moved the blank
  to the loading state, which the owner rejected too. The pin is gone, and the placeholder is the right size instead:
  the filler was built "a fifth longer than measured", because a longer answer must not push the page down while the
  paragraph had room to spare — with no pin, that fifth is a line of the paragraph's own height given back at every
  fill. `scripts/build.mjs` now measures the filler at the answer's own width, so the waiting paragraph has the filled
  paragraph's height. Measured on zh-CN at 1100 px: the story is 563 px from the first paint to the last, and nothing
  moves at all; ru, de, fr and ja still move by a line or two, an answer being not exactly its measured width. CLS
  measured 2026-11-13 at 1280×900 against a mocked Worker: en 0.19, zh-CN 0.05, ru 0.12 (0.11/0.08/0.07 with the pins):
  the pins did hold the story still, and what they cost in blank lines is what the owner saw. zh-CN, which is what the
  placeholders are measured from most often, came out better than before.
- 2026-11-13: the checks' controls moved out of the name's column into one strip across the row, and a row with
  nothing to do keeps no strip. In the name's narrow column (129 px at 1180) the controls wrapped onto a second line,
  and each row held both lines from the first paint so it would not grow when a fix appeared — which left every fine
  row showing an empty line, the "broken layout" the owner reported (screenshots of rows with a void under the name).
  The strip is one line (怎么改 · the check's own test) and its height goes to zero on a row that has neither. The
  price is the one the earlier design paid the strip's height for: a row grows by that line when a verdict — and with
  it a fix — turns up at the end of a run.
- 2026-11-13: 「反馈」 is an icon, not a word. Spelled out it was on all eighteen rows — the owner called the
  repetition out twice: too many of the same word, and the width it took ("if they stay like that it shows up again
  and again, and wastes the layout"). It is the shell's own flag now, the mark every page's 「报告问题」 carries
  (`src/fragments.js` FLAG in the shell repo; the owner asked for it, 2026-11-13 — a speech bubble of our own would
  be a second mark for one action), drawn at the shell's 1.5 stroke in a 24 px button at the row's right end, muted
  until the row is pointed at. The column is a fixed 24 px and not one that fits each row, or the names and verdicts
  would each start at their own x from row to row — the same misalignment in a different place. It waits for the row
  to be pointed at or focused (`:focus-within`, so the keyboard reaches it — opacity rather than visibility, which
  would take it out of the tab order).
- 2026-11-13: the per-row 「重测」 is gone, and with it its code. The owner, having seen it as an icon, decided the
  re-check of one row is not worth a control ("this feature means little") and asked for it removed completely. What
  it read — `RETEST`, the click handler, the busy arrow, the `re_btn` string in ten languages, `.ck-re`, the flash on
  the row when it finished — is deleted; a re-check is the whole page's now (`重新测试`, which runs everything again).
  `#113` stays fixed: the same stale Resource Timing entry came back on a second run of the whole test.
- 2026-11-13: a `.pa-go` that is a button is a link in everything but the element. base.css gives a button the page's
  font and colour and nothing else, so the browser drew its own control underneath: on a machine set to dark, a grey
  block on the light page carrying the ink's green — 列出全部本地字体 in the fonts row was unreadable (the owner's
  screenshot). `button.pa-go` drops the control's border, background and padding. Those rows also lay the link along
  the value's first line (`align-items: baseline`): given the value's whole height to stretch into, the words hung in
  the middle of a tall column.
- 2026-11-13: the CPU architecture is read against the machine, not only from the browser. A Huawei tablet on
  HarmonyOS 7.0 was reported as x86 (#114, the visitor's own report): ArkWeb copies the user agent's Windows
  compatibility segment into `navigator.platform` ("Win32"), the client hints carried no architecture, and the row
  took what the browser said — beside a Maleoon 920, an ARM card. `armSay` in `infer.mjs` recognizes the combination
  (a machine that is ARM by its system — HarmonyOS, OpenHarmony, Android, iOS — or by its card, and a browser answering
  x86, x64 or Win32), and the row names the card's answer instead: ARM when the renderer names Mali, Maleoon, Adreno,
  Immortalis, Xclipse or PowerVR, and 未知 beside the browser's claim when the card says nothing — "ARM（浏览器报的是
  Win32，与这台设备不符）". The system alone never claims ARM: an x86 Android emulator exists, so the card decides.
  The tamper check keeps its HarmonyOS exemption on purpose: every HarmonyOS browser reports Win32, so counting that
  as a contradiction would mark a whole system as tampered; the arch row is where the contradiction is said.
- 2026-11-13: on a phone the verdict goes under the name, across the icon's column too. Three columns beside the dot
  left the name 74 px at 390: UA 和真实系统 broke into three lines and the rows came out anywhere from 44 to 129 px
  tall, each a different shape. Name on the first line with the icon at its right, verdict on the next line
  across the rest of the width: two heights only, 65 px for a fine row and 82 or more for one with a fix. The verdict
  gives up the height it keeps for a second line on a phone (`min-height: 0`, it is not clamped there anyway): that
  line was blank under every short verdict. Nothing above moves when a row below the fold grows — the checks are
  under the first screen on a phone.

## Wording

The sentences beside the readings follow these rules (the reports in `1ms-shell` #102, #103 each broke one):

- A measurement is reported as measured; a meaning drawn from it names what it rests on. "The clock is set to
  Bangkok's time" is a reading; "you are in Thailand" is not.
- Two sources that disagree are never merged into one place. The clock's country, the resolver's and the browser
  language's are named separately; they become one name only when they agree.
- A check with more than one possible cause says so in the help (a proxy, the network, security software), and the
  label keeps the neutral name of the measurement ("rule-based splitting", not "a proxy").
- One weak signal is a hint, not a finding: a nationality from the clock alone says it is a guess; system-language
  fonts alone may have come with Office.
- The portrait's prose carries no inline basis annotations ("(by IP)"): the source lives on hover or tap and in the
  reading's own row, where a reader who wants it looks.
- The page never points "below" or "on the right": the same result sits beside the text on a wide screen and under it
  on a phone, so the copy says "here", "this page" or "this list". Directions inside another app's own UI (WeChat's
  ··· at the top right, a setting to move a language to the top of a list) keep the real direction, because there it
  is true.

## Tested, and why not

- Private-window detection and disk size from the storage quota: Chrome 156 reports a fixed 10 GB quota in a normal
  window and an incognito one alike (measured 2026-11-06).
- :visited history sniffing: Chrome partitions visited links per site.
- Local port scans (localhost services): Chrome's local network access prompt; nothing may prompt on load.
- Opening apps by URL scheme (scheme flooding): pops dialogs.
- Detecting logins on other sites: it requests other sites on the visitor's behalf, and breaks as they change.
- A Windows laptop's brand and model: no web API gives it; only laptop or not (battery, GPU).
- iPhone models: Apple builds several on one screen, so the screen, the pixel ratio and the iOS version narrow it to a
  short list; refresh rate doesn't help (Safari caps requestAnimationFrame at 60 by default), nor does the GPU name.
- A link inside the IP row moved the row after the first paint (CLS 0.01): links go where the markup has room from
  the start.
- Third-party cookies (whether a cross-site frame may keep one) need a second registrable domain to frame from: a
  subdomain of the site's own is the same site.

## Not yet verified

- Built-in AI: in a fresh Chrome profile every translation pair reads "downloadable"; whether a Chrome that has
  downloaded languages reads them "available", or Chrome masks them, is still to see.

## Layout shifts measured and left (2026-11-05/06, measured again 2026-11-12)

Fixed on 2026-11-12: the Cyrillic font swapping in on ru (optional + preload), the portrait filling in (heights kept,
one frame a paragraph), and the blocks that appeared when a run ended (the checks' buttons, the verdict, the
anti-detect card). Smoke at 1280×900: en 0.11, zh 0.08, ru 0.07.

Changed on 2026-11-13: the kept heights are gone (the gap they left was worse than the move they saved), and the
placeholder is measured at the answer's width instead, so most paragraphs hold their height from the first paint
(zh-CN measured: no movement). The checks' rows now grow by one line when a verdict and its fix turn up — the strip
they used to reserve for that was the empty line the owner reported.

What is left is text filling inside boxes that already have their size: a paragraph's own words rewrapping as it
fills, the checks' verdicts, the values in the readings list. Removing that would mean not filling after the first
paint at all — the whole story filled once at the end of a run measured 0.07–0.08 — which gives up the "fills in as
you are read" the page is built on. Keeping the progressive fill was the owner's call on 2026-11-12 (the other
option measured under the 0.1 gate but left the story a skeleton until the run ended; fixed-width slots were tried
and rejected: long answers wrap into a column inside the prose).

- The stats pill wraps to two lines on phones in fr, de, es, pt, ru, ja and pushes the title down 12 px (fr phone CLS
  about 0.23 in production).

Changed on 2026-11-14, the owner's call: nothing a visitor has to read is cut. The check verdicts were clamped to two
lines and the fixes in 先改这几项 to one, and the longest ones stopped mid-sentence — "IP 在日本标准时间 UTC+09:00，你设备的
时钟…" in a verdict, "Clash Verge Rev：打开「TUN 模式」，DNS 用 fa…" in a fix. Both wrap now and their row grows with
them; the two-line height is still kept while a verdict is read, so short rows keep their shape. A verdict past two
lines therefore makes its row taller at the end of a run, which is where the small rise comes from: measured with the
same page twice, ru desktop 0.250 → 0.262, zh-CN 0.090 → 0.095, phones (390 px) unchanged at 0.024 and 0.031–0.041.
Prose that is cut is worse than a shift: a fix you can't finish reading is a fix you can't follow.

The same rule reached the readings card the same day, on the owner's word ("标签也完整显示"): the method tag on the right
of a reading (request.cf.latitude, www.cloudflare.com/cdn-cgi/trace) was cut to the column with no title to fall back
on — 94 of the 133 readings. The longest tag needs about 300 px on one line, three times what the card can give it, so
it wraps; what was left to decide is which column pays. The tag now gets 11fr where the reading had 13fr
(6fr/10fr/11fr, was 7fr/13fr/7fr), the split that leaves 103 of 133 tags on one line and breaks inside an identifier in
only four (www.cloudflare.com/cdn-cgi/trace, navigator.xr.isSessionSupported, MediaRecorder.isTypeSupported,
mediaCapabilities.decodingInfo) against 15 for the next candidate tried. A tag breaks between its words where it can and
inside one only when it must; it is a source path, not prose, so it is never shortened or split with " · " to make it
fit. Cost: the reading column narrows from 225 to 173 px, 11 more readings take a second line, and the page grows about
6%.

## Upkeep

- A new iPhone or iPad screen size (usually each September) needs a row in src/models.mjs; until then the page says
  it can't name the model, never a wrong one.
- `npm run models` monthly (Android model names); the time zone → country table comes from the shared egress core.
- `src/wasm.mjs` is wasm-feature-detect 1.10.0's fixtures (Apache-2.0; the notice is in the file). A new WebAssembly
  feature worth probing is copied from that package's release, modules only, and the count in the row follows.
- MobileModels is CC BY-NC-SA 4.0 (non-commercial, share-alike): public/assets/m/ carries that license; a commercial
  deployment has to drop it from scripts/models.mjs and keep Google Play's list only.
- `/api/tor` reads the Tor Project's bulk exit list (IPv4 only) and holds it an hour; if that URL moves, the row says
  it couldn't check rather than answering, and the list stays on the Worker.
- The ad-profile card follows OpenRTB's bid-request names (`src/app.js`, `adProfile`); a field added upstream is a
  change there and a sentence in its note, nothing else.

## Research (2026-11-04, 2026-11-06)

- BrowserLeaks: IP, JavaScript, WebRTC, Canvas, WebGL, fonts, Geolocation, feature detection, TLS (JA3 / JA4, ECH),
  content filters; experimental: QUIC, TCP/IP (JA4T, MTU, hops), HTTP/2 (Akamai), extension scanner, WebGPU,
  Client Hints, CSS media-query brute force, ClientRects, DNT / GPC.
- CreepJS: WebRTC (codecs, devices), time zone, Intl, headless / like-headless / stealth scores, resistance (privacy,
  security, mode, extension), worker scope, WebGL (image, pixels, params, extensions), screen, canvas, fonts, DOMRect,
  SVGRect, audio (trap values), speech, media types, feature version (JS / CSS / Window), CSS media queries, computed
  style, Math, Error, Window / HTMLElement keys, navigator, status (timer resolution, stack size, storage, memory),
  fuzzy hash.
- BrowserScan: authenticity score, IP blacklist, IP seen count, incognito detection, port scan (22, 3389), kernel
  detection, Client Rects, gyroscope visualizer, HTTP2 / TLS test.
- kuber.studio/cookie: narrative reveal, supercookie stores, sensitive API list, OpenRTB bid request, typing rhythm,
  reading pace.
- AmIUnique, Cover Your Tracks (EFF): uniqueness against a dataset; tracker-blocking test, bits of entropy.
- FP-Agent (arXiv 2605.01247): browser fingerprints barely tell AI browsing agents apart; behavior does (a single
  mousemove straight before each click, pasted or programmatic input, zero-duration scroll jumps).
- Chrome's built-in AI (Translator, LanguageModel, Summarizer): availability() answers without downloading; the
  Language Detector's model is shared, so it leaks at most one bit.

## 2026-11-14 — the frontier pass

Five rows and a wider counter, none of which asks for a permission:

- **`wba` (AI agent signature).** A request can carry Web Bot Auth (RFC 9421): `Signature-Agent` names the operator,
  and a page script cannot fake it because the Worker reads it. Most visitors get "no signature", which is the honest
  answer; an agent that signs shows who runs it. Six user-agent names are recognised beside it (ChatGPT-User,
  Claude-User, Claude-SearchBot, PerplexityBot, Perplexity-User, Operator); a name without a signature says so.
- **`devs` (devices already allowed).** `usb.getDevices()`, `hid.getDevices()` and `serial.getPorts()` list what a
  site was once given, with no prompt. The page never opens a chooser (no `requestDevice`/`requestPort` call), and
  Permissions-Policy is now `usb=(self)` where it was `usb=()`: a device appears only if the visitor granted it to
  this site before.
- **`psb` (Privacy Sandbox).** The ad-targeting interfaces this browser exposes (Topics, Protected Audience, Shared
  Storage, Attribution Reporting). Presence, not state: the sentence says "work in this browser", not "on".
  `document.hasStorageAccess` is left out on purpose — it is standard everywhere now and would make the row answer
  "available" on a browser with no ad interfaces at all.
- **`adsp` (anti-detect tells).** Readings a real browser cannot produce: a phone user agent with 0 touch points, an
  available screen larger than the screen, a zero-size or smaller-than-viewport window, a desktop claiming almost no
  fonts. This is the class the lie check cannot see, because nothing was rewritten — the values are simply impossible
  together. It runs after every reading is in, since it compares them.
- **`exif` (a photo's small print).** A picked JPEG is read in the page (`src/exif.mjs`, `test/exif.test.mjs`):
  camera, software, shutter time, GPS point. The file never leaves the tab; the page has no upload path at all. A
  photo stripped by a social network is a clean result, not an error. JPEG only: HEIC needs a decoder the page
  doesn't carry.
- **Rarity on 13 more rows.** `TRAITS` goes from 14 to 27: arch, cores, memory, refresh rate, engine and its version
  range, keyboard layout, locale, colour scheme, contrast setting, scrollbar width, touch points, form factor. A
  per-attribute share was AmIUnique's one real advantage; the corpus here already existed, so this is the trait list
  and nothing else. Values stay coarse and short, and a tag appears only past `MIN_TOTAL`.

Not done, and why:

- **Third-party cookie / CHIPS / storage partitioning.** The test needs a frame from a second registrable domain
  (`who.1ms.dog` and `1ms.dog` are same-site). `workers_dev` is off and the domain is routed from the 1ms.dog Worker,
  so a second origin is an infrastructure decision, not a code change.
- **DNS-level ad filtering (Pi-hole, AdGuard, NextDNS) and ISP script injection.** The first has no signal the
  tracker test does not already give (a filtered resolver fails the same requests); the second needs a pinned hash of
  a third-party file, which changes with every CDN release and would cry wolf.

## 2026-11-14 — the cross-site row (`xsite`)

The row the frontier pass left out, built once the owner put a second registrable domain in place. `1ms.dog` and
`who.1ms.dog` are the same site; a frame from either answers nothing about third-party storage.

- **The origin.** `cross.1ms.one`: a proxied `AAAA 100::` record and a Workers route (`cross.1ms.one/*`) to the `who`
  script, in the owner's own zone. Not a `workers.dev` subdomain (off everywhere here), not another Worker: the same
  script, told by hostname. `src/worker.js` hands that host to `framePage` (`src/frame.mjs`) and nothing else; every
  other path on the site's own host is unchanged. Universal SSL already covers `*.1ms.one`.
- **The frame** (`/f`, and `/` for anyone who types the host in): writes a `SameSite=None; Secure` cookie, a second
  one with `Partitioned` (CHIPS), and a localStorage tag, reads each back, and posts the three booleans to its parent.
  `Max-Age=30`, no identifier in either cookie, `default-src 'none'`, no request of any kind — it can't leak what it
  is asked to store. Framable by `https://*.1ms.dog` alone.
- **The row** asks when clicked, never on its own, and its value is the verdict, not the three booleans: a plain
  third-party cookie that survives means *another site can recognise you here*; one that fails while `Partitioned`
  succeeds means *blocked, but CHIPS still writes* (the browser's own replacement); both failing is *blocked*. The
  three readings sit in the row's tooltip. No answer in 8 s (offline, an extension, a network that drops the host)
  says so rather than guessing.
- **What it can't do.** Without a popup it cannot compare a first-party seed against the third-party copy, so it
  names the mechanism that survived rather than proving a partition boundary. A popup would have to be a user-gesture
  window whose `opener` reaches back — and this site sends `Cross-Origin-Opener-Policy: same-origin`, which severs
  exactly that. Trading COOP for one row wasn't worth it.
- **Cost:** one CSP source (`frame-src`), one Workers route and DNS record in the `1ms.one` zone, one row, one module
  and one test (`test/frame.test.mjs`), 11 strings × 10 languages.

## 2026-11-14 — the paragraph catches up with the rows

The five rows of the frontier pass and the cross-site row were on the page but not in the words at the top. The
paragraph now says three more things, and the cross-site frame runs on its own so it can.

- **`{cross}` — a site on another domain.** The frame moves from click-only to load-time, like the six exit probes:
  no prompt, and what it leaves behind is two unnamed cookies that expire in 30 seconds. That buys a sentence the
  tool could not say before: *a site on another domain would know you too, so switching sites doesn't shake it off*
  (or *would see a stranger* / *can still follow you while you stay on this one*, for CHIPS), and *the other domain
  didn't answer* when the frame is blocked. It sits right after `{track}`, which is the same question asked
  first-party.
- **`{adapi}` — ads without cookies.** What the browser still hands sites for ad targeting (Topics, Protected
  Audience, Shared Storage, Attribution Reporting) or that it hands them nothing extra. Runs from `psb`, already on
  every load.
- **`{wow}` gains the impossible reading.** "The worst of it" used to need three rewritten APIs. Now one reading
  that no real device can produce (a phone with no touch points, an available screen larger than the screen) is
  enough: that is the disguise nothing else on the page notices, because nothing was rewritten.
- Both new blanks are inline `<span class="bl">`s in the existing fifth paragraph, so `{cross}{adapi}` are one
  insertion in ten story strings (no space in zh/ja) and nothing about the layout changes. Story placeholders are
  compared across languages by the test, which is what keeps them in step.

**Not done: `navigator.managed`.** It looked like a free row — "this browser is run by an organization" — but
Chromium exposes the object on *unmanaged* browsers too (`typeof navigator.managed === "object"` on a plain
headless Chrome), and the only call that tells the difference, `getManagedConfiguration()`, needs a permission no
page can obtain. A row built on presence alone would tell every Chrome user they are managed. Dropped rather than
shipped wrong; the strings were taken back out.

**The words, written twice.** The first draft of those sentences read like a translation ("As for ad targeting without
cookies, this browser offers sites nothing extra"). The site's standard is `docs/translation.md` in the shell repo —
信·达·雅: a fact, short sentences, and the way a local would say it, rewritten per language rather than carried over.
The second pass:

- the fact first, the mechanism after: *"Ads have no other way to find you: this browser gives them nothing beyond
  cookies"*, not a subordinate clause about "ad targeting without cookies";
- a plain word beside every term: the cookie a partitioned frame keeps is *"that mark, and it only counts on that
  site"*, not "CHIPS allows it to write a partitioned cookie";
- no construction repeated from the sentence next to it. The row above already says *"switching browsers doesn't
  help"*, so the next one says *"another site would know it's you too"* — and in ru/de, where the first draft had
  copied that same "смена … не помогает" / "… hilft nicht" shape from the sentence before it, it was rewritten
to the plain statement.
- the metaphors stay where they land. "No other door in" works in zh, ja, ko, es, fr, pt; in ru and de the sentence
  uses "путь" / "Weg" instead, because a door into advertising doesn't.

The tool's own tests cannot see any of this, which is why it is in this file.

## 2026-11-15 — the floor: what browser can still read this page

The front-end error report (`npm run errors -- 7`) kept showing white pages: `SyntaxError: Unexpected token '?'` and
`'…'` on Chrome 79 and Chrome 57-64, `Unexpected token {` on Chrome 64 (an optional catch binding), `navigator.plugins
is not iterable` and `Ur.flatMap is not a function` under them. The build lowered to ES2019/Chrome 70, which is inside
the range of in-app browsers (an old LBBROWSER on Windows, an old WeChat WebView on Android) that still open this page,
and two runtime APIs were called bare.

What was wrong, in order of how many people it hit:

- `navigator.plugins` was spread (`[...navigator.plugins]`). A PluginArray is only iterable where someone added
  `Symbol.iterator` to it: Chrome and Edge have it, Firefox and Safari do not. So the reading threw for every Firefox and
  Safari visitor, and the throw took the rest of that sniffer's run with it. Read as an array-like now
  (`Array.prototype.map.call`), which is what the spec defines it as.
- `flatMap` (Chrome 69, Safari 12) ran at import in `sniffers.mjs` and `infer.mjs` and in the DOMRect reading. Replaced
  with plain loops: an import-time throw means nothing on the page runs at all.
- Syntax newer than Chrome 57: optional catch binding, object spread, and the rest ES2018+. The build's target is now
  `es2017, chrome57, safari11`, and esbuild refuses the build outright when it cannot lower something for that target —
  so a green build is the guarantee. (`firefox52` and `edge15` in the target list make esbuild error on default
  arguments and destructuring it cannot lower; es2017 covers them.)

Runtime APIs still newer than the floor are filled in by `src/compat.mjs` (Object.fromEntries, AbortSignal.timeout,
globalThis, CSS.supports), or guarded where a shim would lie (ResizeObserver, Intl.Locale in a try/catch,
structuredClone only ever probed).

Below the floor nothing can be read at all — iOS 9's WeChat, Chrome 39 — so the pre-paint snippet says so: it listens for
a SyntaxError naming `/assets/app.<hash>.js`, and for the script never marking `window.__whoAlive` within 8 s, then sets
`data-old` on the root and fills the notice with `old_b` (ten languages). `html[data-old]` hides everything that would
otherwise shimmer as "still loading" — the story's placeholders, the checks, the readings, the fixes, the actions, the
target picker. The notice is a strip, not a dialog, and it does not try to talk anyone into anything.

Measured before shipping, on the built page with the newer APIs deleted from the window (flatMap, flat, fromEntries,
hasOwn, CSS, AbortSignal.timeout, ResizeObserver, and a PluginArray that is array-like but not iterable): the page fills
in completely, story and readings included. With the app script served unparsable, only the notice appears.

### Modules at that floor: no `import()` in the page's script

Lowering the target to Chrome 57 took the two dynamically imported modules with it, silently. Chrome 57 and Safari 11
have no `import()` — esbuild cannot leave the syntax there — so it rewrote both calls as `require()`, and its `require`
shim throws `Dynamic require of "…" is not supported` inside a browser that has no `require` at all. The help panel
opened empty and the share dialog never appeared, with the throw swallowed by each call's own `catch`. Neither shows up
as a page error, so `npm run errors` stayed quiet; the smoke test caught the share.

So the page's script (which must parse where modules do not exist at all) no longer contains `import()`:

- The help's questions (`/assets/h.<lang>.<hash>.js`) are a classic script that leaves them on `window.L1MS_HELP`, like
  the strings file beside it, loaded by a `<script src>` when help first opens.
- 1ms.dog's share dialog is an ES module and stays one, copied verbatim. The build emits one tiny module script,
  `/assets/share-boot.<hash>.js` (`import*as m from"/assets/share/share.js?v=12";window.__1msShare=m;`), and the page
  loads it by tag. A browser with no module support ignores that tag and never parses the file; there the share button
  copies the plain link instead and says so on the button, and the "someone shared this" note simply doesn't appear.

`npm test` now fails if the built script contains `import(` or esbuild's require shim, so this cannot come back by
another route. Verified: the share dialog and the image card work in Chrome; with `HTMLScriptElement.prototype.noModule`
deleted (a browser with no modules), clicking share copies a link with no city, network or address in it and the button
reads "copied"; the help panel lists its questions.

## 2026-11-16 — the IP row says whose place it is

Visitors kept reading the `geo` row as "where I am" rather than "where the IP is registered" (1ms-shell#126,
after #110 and #103): the label was just "Location" / 「位置」, and nothing visible on the page said the two differ. The
label is now the IP's: "IP location" / 「IP 归属地」 (ja IP の登録地, ko IP 등록지, …) in all ten languages, and the row
keeps a muted line under the value — the note the graphics card's row uses, a short phrase after the value on a phone —
saying it is where the IP is registered, not where the visitor is right now. The value still ends in " (by IP)" and the
tooltip still explains that the city is an IP database's estimate; no reading changed. The note's line is in the HTML
from the first paint, so filling it moves nothing.

## 2026-11-16 — the proxy headers

A request can carry `Via` (RFC 9110) or `Forwarded` (RFC 7239), added by a proxy or gateway that forwards it; a site
reads both without any script. The readings list had neither, although the Worker already returned both (it drops only
Cloudflare's own `cf-*`, `x-forwarded-*` and the like). The `via` row now shows them, or says none were sent — the
ordinary answer, since a home line and most consumer VPNs add neither — and the `via` check reports a hint when one is
there: an intermediary is on the path, never who it is or why. Company, school and hotel networks and reverse proxies
often add them; the tip says so, and how to stop it on a proxy of your own. The value is marked sensitive (a
`Forwarded: for=` carries an address), so it blurs with the address in screenshot mode. One more reading (134) and one
more check (15); the check weighs as little as a language hint in "fix these first".

## 2026-11-17 — the share card fits the dialog

The share funnel sat at 48% (148 opens, 71 taking the link, image, download or share sheet) while other tools run at
63–65%. Measuring the live dialog found the cause in its geometry, not the options: who's card was 1200×1864, so at
1280×900 the dialog showed the title and the top of the card and put every action below the fold — the copy-link
button at y=1025 and the acts row at 1073 in a 900 px window. The dialog scrolls, but nothing says so. At 390 px the
card scales down and the actions were visible, which is why the phone kept working.

The card is now a summary sized to keep the whole dialog on one screen: the count and grade, the tags, the first two
portrait paragraphs (who the site thinks you are, and the worst of it), and all 15 checks in three columns. It measures
1200×860 in zh-CN, 900 in en, 936 in de and 976 in ru; at 1366×768 in Russian the actions sit at 584–670 inside a
734 px dialog. The full portrait stays one tap away in the linked result.

Two smaller measurements, both real but not the cause: the first click spent about 400 ms loading the dialog module
and its stylesheet (boot 147 ms, share.js 119 ms, share.css 118 ms on a fast line; 648 ms at 390 px with 4G and 4×
CPU), and the card then waited for the shortener (350 ms warm, 915 ms cold) before drawing. The page now warms the
module and stylesheet once the run ends (first click opens in about 60 ms against the mocked Worker), and the build
puts the stylesheet's address in the boot file so the preload uses the same `?v`. The shortener wait is the shared
component's order — shorten, then draw — and its fix (draw with the long link, swap the QR when the short link
arrives) belongs to the shell, not this repo.

The card loses no words: the two paragraphs are selected, not cut; each check's label shrinks to its column with the
component's `fit` rather than an ellipsis; the tags line now shrinks too instead of clipping. `npm run smoke:quick`
fails if the dialog's link row or actions fall below the fold at 1280×900.

## 2026-11-19 — the fingerprint page's layout, and the defender's view

The fingerprint page's intro had grown into a wall of text, and the column beside the result was mostly empty. Its
three-layer explanation now sits under a short lede as three rows — network and edge, protocol, page script — with one
caveat line, built from a new optional `explain` block a topic page may carry; the details stay in the help. Measured
at 1280 and 390 px: the left column is scannable and no longer a paragraph, and the phone stacks label over text.

Every topic page's opening text is now two blocks, split at a sentence (or semicolon) near its middle — one block
when the text is a single short sentence — with a 62ch measure, more leading and a slightly stronger first block; one
wall of text across the whole column read badly. The focus verdict's mark is a 12 px dot again (the check row's "!"
glyph had been copied into it, unreadable at that size), and the "see the whole portrait" button sits at the foot of
the text column, so a short intro no longer leaves the column's bottom empty.

A new topic page `/server-log/` ("You in a server log") shows the other side: one access-log line built from this
visit's readings, and this visit against the last one's record in this browser — every fingerprint part marked same or
changed, with a verdict worded as a candidate ("most likely the same machine or environment"), never a person. It
reads `who:last` (written by the main page) and stores or sends nothing new; the exit IP is not part of that record,
so the last visit never shows one. Its questions cover what a log holds, how a honeypot links visits, and the three
attribution levels; automation, an AI agent and an attack stay three judgments. The page joins the topic list and gets
its own OG images.

## 2026-11-19 — a WebGL context that isn't one

A browser with WebGL blocked, or an extension standing in for it, can answer `getContext("webgl")` with an object that
has no `getExtension`; calling it threw 17 times in a week. Because `gpu()` runs before the guarded tasks, that throw
took the rest of the run with it. The GPU reading now checks `getExtension` and `getParameter` (and the extension list
and shader-precision call where used), treats such a context as no WebGL — the rows say the browser doesn't provide it
— and carries on. The triangle readback and the WebGPU limits check their methods too, and the other reads that a
rewritten browser object can sit behind are feature-checked before they are called (battery, gamepads, media devices,
permissions, keyboard layout, voices, XR, passkeys, DRM); `navigator.languages` is read as an array-like rather than
spread, as `navigator.plugins` already was. `npm run smoke:quick` now replaces `getContext("webgl")` with an empty
object and requires the run to finish with those rows filled.

## 2026-11-19 — where a reading stops, said in the copy

An external write-up of this page went through the public source and listed the boundary of each signal: a TTL alone,
MTU estimates, whose stack a proxy leaves, TLS termination, the round-trip difference as a heuristic, fonts and
languages as configuration rather than nationality, the hardware ID as a configuration hash rather than a serial, the
limits of iframes and `[native code]`, and closed-set agent classifiers. Most of the page's wording already followed
that; four strings did not, and are fixed in all ten languages:

- the clean verdict said the readings were "the real you" — now "this is how a site reads you from these readings";
- the round-trip tip said a proxy *always* adds the extra leg — now usually, and a clear gap is what makes sites
  suspect one;
- `hw_why` now says the ID is not a serial number: the same model and setup can match, and a new screen or font
  changes it;
- the automation tip now separates automation traces, an AI agent at the controls and an attack, and says this check
  cannot judge the last.

The fingerprint topic page also gained the answers it was missing — where the readings come from (network and edge,
the protocol probe, the page's script), what each one can prove, and what a site log or a honeypot could do with them
— and its intro now states the three layers and the rule that a reading proves only what it measured.

The per-check 「这项看着不对」 entries opened the host's report dialog with the page's one-tap candidates (the
graphics card first), so choosing one wrote "the time zone check says X, it should be: graphics card Y" — two empty
reports arrived that way (1ms-shell#129's body; #120 the same entry; #131). A report opened from a check row
now carries no candidates, and the visitor types what is wrong; the page-level entries keep the list. The page records
which entry was clicked in a capture listener (the host opens the dialog on the bubble phase) and `msReport` consumes
it once; any other report entry clears it. Verified against a stand-in host: the time-zone row's report has no `picks`,
`#rpRead` still has all eight with the graphics card first.


## 2026-11-20 — a 120 Hz Mac is not a console; freshness is a lower bound (P0 audit #6)

The external P0 audit said a recent Chrome was called four versions behind and an Apple Silicon Mac with a 120 Hz
screen was called a gaming machine. Reproduced the second on this Mac (Chrome 157.0.8103.79, M1 Pro, 120 Hz): the
portrait said 「八成是拿来打游戏的」. The rule `pc && hi && hz >= 120` counted `kind: "mac"` as `pc`; the game verdict
now asks for `kind === "pc"`, so the same machine says 「是台能写代码、剪视频的高配机器」.

The first did not reproduce on today's table (Chrome 157 was shown as latest, not four behind), but the rule behind it
was wrong: `LATEST` held a version and a date, and `behind` projected one release every 28 days from them, so a table
that ages can invent a "current" version and call a browser behind; and a browser at or above the table was called
"latest" although the table cannot know. `freshOf` now compares with the newest version on record only: lower → at
least N behind; equal → the same as the record; higher → unknown (`fr_na`). The copy says "at least" and "same as the
newest on record", never "about" or "latest"; `LATEST` updates monthly (AGENTS.md). The engine-feature table keeps its
mismatch check, but a feature set that contradicts itself (a later feature present, an earlier one gone, as when an API
is renamed) now returns unknown instead of calling the browser disguised.

Tests: `rigOf` (Mac 120 Hz → power, Windows RTX 144 Hz → game), `freshOf` (157 → 0, 158 → unknown, 153 → 4),
`engineOff` with a contradictory table. Re-checked in the real Chrome on this Mac: 120 Hz, "high-end machine", "same as
the newest on record".

## 2026-11-20 — a public DNS's nearest site is not a leak (#135)

The resolver lookup returns a `geo` string whose first part is the city and whose rest is the operator. The DNS check
compared only the resolver's country with the address's, so a Malaysian visitor on Cloudflare's private DNS (DoH) was
told the resolver in Singapore was a leak, put into the todo and given DNS-fix steps. `isPublicDns` now reads the
operator (Cloudflare, Google, Quad9, OpenDNS, AdGuard, NextDNS, CleanBrowsing, Mullvad, Control D, DNS0, DNS.SB): a
public resolver answering from another country is info (`c_dns_public`), or info when two of its nearest sites answered
(`c_dns_public_rot`), never warn or bad, so it stays out of the todo and shows no fix. A resolver outside that list
keeps the old judgment. Tests: the public operators; TM Net is not one; MY vs SG is info; same country is ok; a public
resolver rotating between SG and JP is info. All ten languages have the two strings.

### The resolver's country from its organization, and an honest unknown on the target tile

A second local report: the resolver row read `111.206.4.140 · China Unicom Beijing Province Network`, the DNS check
said "couldn't locate the resolver", and the target tile (gray) still read "DNS resolver in Japan" (the goal, not the
reading). The API's `geo` starts with a country for Cloudflare or Google ("Japan - Cloudflare, Inc.") but with a city
for some ISPs ("Beijing - China Unicom…"), and `ccOfName` only knew country names. `ccOfText` now falls back to a
country named in the city or organization (five letters or more, so short names don't match inside words). The same
machine behind a Japanese exit now gets "resolver in China, IP in Japan", the fix step and the red target tile. The
target tile also stopped claiming a country when nothing was read: gray says "DNS resolver: can't tell where"; a public
resolver is green "answers nearby; nothing to change" instead of a mismatch. Verified with the exact China Unicom
string, Cloudflare and an unlocatable KDDI resolver.

## 2026-11-21 — the SYN's OS family comes from its option layout (#138)

The probe guessed the OS family from the initial TTL. Over IPv6 the first hop's hop limit is what the router's RA
advertises (RFC 4861 6.3.4), commonly 64, so a Windows host sent 64 there and `osOf()` fell through to "unix": the
connection check then blamed a proxy or VPN for a direct connection (a Windows 11 visitor, reproduced on a second
machine on the same LAN). The option layout is what the host's stack writes and does not change with the hop limit:
`2-1-3-1-1-4` is Windows, `2-1-3-1-1-8-4` Apple, `2-4-8-1-3` Linux/Android. `osOf` now uses only that; anything else
is "other", which the check treats as no evidence (an info row, not an agreement), and the page's TCP row falls back
to "another system" rather than "unix". The initial TTL is still shown, with the hops, but no family claim rests on it. A page
served by a probe built before this fix can still receive the old `"unix"` fallback: the page treats it as unknown too
(an info row, no blame), so the visitor-facing false positive goes away without waiting for the server binary. The
probe release `server-8ff6ff7` carries the real fix.
#130 (Windows read as Linux) had a Linux-looking layout plus a 582 ms round trip, so it was a different signature, not
this TTL-only path; it stays closed.

## 2026-11-23 — the ad-block probe's requests are disclosed (#139)

The ad-block reading also sends two HEAD requests — to pagead2.googlesyndication.com (Google's ad script) and
www.google.com/generate_204 — when the bait element is not hidden. The privacy FAQ named every external service
except these, and the row's source said only "bait element". The FAQ now names both requests and says those servers
see the visitor's address; the row's source says "bait element + ad-script HEAD". Disclosure (the audit's option a)
was chosen over making the probes on demand, so the reading stays automatic; an owner could later move it behind a
click.

The topic-page render test already covered all 20 pages × 10 languages for title, one h1, canonical and hreflang;
it now also asserts each page's meta description. (The shell's patrol spot list still samples two URLs; who's CI
test covers every page on each push.)

## 2026-11-23 — two measuring points for a visitor in China

The Tokyo probe sees a connection after the international path, so a mainland visitor's MSS/MTU and SYN can be
changed by the border. A second, mainland probe (its host, operator and location are kept in the private ops
notes, `vps/who.md`; the page uses the configured `PROBE_CN` default) reads the same browser before it leaves the
country. For a visitor whose address Cloudflare places in China, the page asks both in parallel
(6 s and 7 s caps): the domestic reading is the primary for the portrait and the connection check, the cross-border
reading is shown beside it in a two-column card, with an MSS difference called out (`MSS 1460 → 1400`). If one side
fails, the other is still shown and the card says which reading is unavailable; outside China only Tokyo is asked, so
no extra address goes to the mainland probe. The domestic probe uses a certificate pair from disk and a nonstandard port; the
page's CSP allows its origin. Ten languages; the smoke test answers both probes (including one failing) with
interception. The order is deliberate: avoid a false proxy verdict first, then restore the device family.


## 2026-11-23 — who's exits use the site-wide egress core

`src/egress.js` is vendored from `1ms.dog/src/egress.js` VERSION 7 (414073e), with the header naming the commit. The
local `DC_ASN`/`DC_NAME`/`VPN_NAME`, `netKind` and `splitOf` are gone: `netKind` reads the core's `kindOf()` (VPN brand
first, then data center/cloud) and `isDataCenter` its `DC_RE`/`DC_ASN`; `splitOf` groups the exits with
`groupExits()` and compares the paths from `pathOf()`. Path and kind stay separate: an exit matching an anchor says
which route it took, not that it is direct. The two anchors (the mainland `/conn` and the Tokyo `/conn`) are rows in
`EXITS` (not displayed) and are fetched for the main page's exit check; the
domestic `/fp` reading stays for visitors in China. Missing anchors give no split verdict, not a network-difference
guess. Tor, the tunnel MTU, WebRTC, Via, the UA/tamper checks, the giveaways and every fingerprint and string stay in
this repository. Tests: the existing netKind/isDataCenter cases and split cases now include anchor addresses; the
build and full smoke pass.

## 2026-11-25 — measuring endpoints are deploy data (#142 三.7, option A)

`src/egress.js` is VERSION 7 (414073e): the `ANCHORS` constant is gone, `endpoints(name, doc)` parses a
`<meta name="ms-anchors" content="cn=…;intl=…">` and `readAnchors(doc)` returns the two base URLs. who's page reads
those bases and appends `/fp` and `/conn`; no host literal remains in the page or infer. The 1ms.dog shell Worker
proxies the pages and writes the four `ms-*` metas (and the CSP origins) itself; this repository has no Worker-side
injection, ASSETS binding or `run_worker_first`. Without the meta the probe rows say "no measuring point configured",
the connection cards are hidden, the anchors are not fetched, and the rest of the portrait is unchanged. The smoke
test covers both the no-meta fallback (every language page) and a test-injected meta.

## 2026-11-28 — the next steps after the portrait (#148)

After the last sentence of the portrait (「放在人群里」/ "In a crowd"), a folded block says how to be less
distinctive: at most three items — one contradiction a site reads first (time zone, DNS, language, WebRTC, connection
fingerprint, data center, stable fingerprint), the rarest of the fingerprint's own values (font list, canvas, WebGL,
audio), and the commonest of them (so nobody changes what is not picking them out). Each links to its topic page. The
rarest and commonest use the same counts and 2% line as the per-row badges (`src/traits.mjs`); when the count is short
of 1,000 or the visitor is not counted, only the contradictions show.

The block is a `<details>` in the HTML, so it keeps one row of height from the first paint and filling it after the
checks (or when `/api/seen` answers) moves nothing. It is built only for zh-CN and en while the experiment runs; the
strings exist in all ten languages so the other eight are one condition away in `scripts/build.mjs`. Expanding it and
a link click send one `/_ms/ev` beacon each (`tn_open`, `tn_go_<id>`), only where the shell announces a counter, as the
share dialog does; a self-hosted copy sends nothing.

Tests: `npm test` (49), `npm run smoke:quick` (the block exists and is filled in zh-CN/en, waits in the other eight,
links are local, and the two beacons fire in a test-injected shell page), `npm run touch -- en` and a phone scan of the
block's controls (24×24). The first screen's inline styles moved from 13,000 to 13,500 characters, all of it the folded
block's rules.

## 2026-11-30 — the screen row's scale is the one its size implies

The screen row printed `devicePixelRatio` as the display's "×", next to a size that `physicalScreen()` had recovered
by trying the system's usual scales. Those agree only when the page is not zoomed: a 6K panel at 2× with the page at
115% reads 3008×1692 CSS and dpr 2.3, the size is found at 2× (6016×3384), and the row said "6016×3384 · 2.3 倍" — a
factor no panel has, and one the size beside it contradicts. The row now shows `physical size / CSS size`, the factor
the two numbers it prints imply; on an unzoomed page that is the same number as before. The tooltip already says the
screen is the one the window is on, not necessarily the main one, which is what a Mac with the lid shut reports.

Checked in a mocked page with the reported values (3008×1692, dpr 2.3, window 1709×1346): the row reads
"6016×3384 · 2× · 24-bit color" with no page error. `npm run build`, `npm test` (49) and `npm run smoke:quick` pass.

## 2026-12-03 — the OS row says when its version is a stand-in (#154)

Tor Browser and Firefox with resistFingerprinting report one frozen system version to every site (Android 10,
Windows 10, macOS 10.15). #153 was a visitor on Tor reading a true Android 10 as the site's mistake. The condition is
the same `rfp()` heuristic that feeds the time zone's `c_tz_rfp` check: when it is true, the OS row carries a short
parenthetical in the same inline style as the time zone's China note —「防指纹浏览器统一上报的系统版本」/ "the system
version fingerprint-resistant browsers report" — in all ten languages (key `os_rfp`). It is written with the value,
once, so no line is reserved and nothing shifts afterwards.

Checked in a mocked page (Tor's Android UA, `Atlantic/Reykjavik`, a `Mozilla` WebGL renderer): the OS row reads
`Android 10（防指纹浏览器统一上报的系统版本）`; a Chrome control on `Asia/Tokyo` shows no note, and neither page logs
an error. `npm run build`, `npm test` (49) and `npm run smoke:quick` pass.

## 2026-12-04 — the automation check waits for proof (#158)

#158 was a visitor on Opera 141 / Windows 10, in what reads as a virtual or remote session, shown as
`c_bot_headless`. `autoTraces()` counted five weak signs and called any two of them a headless browser: a zero
outer/inner width, no `navigator.languages`, and no `window.chrome` on Chromium. A minimized or background window, a
remote desktop session and a virtual machine can report a zero frame while the page inside still has a width (the
report: outer 0×0, inner 2439), and Opera is Chromium without a guaranteed `window.chrome`.

Now a zero-size frame is listed in the row's tooltip — only while `document.visibilityState === "visible"`, since a
hidden window explains itself — but never counts toward the verdict. `no window.chrome` is skipped for Opera's `OPR/`
user agent. The headless verdict needs either the user agent's own `HeadlessChrome`, or a Chromium browser with empty
languages *and* no `window.chrome`. Driver globals (`cdp`) and Electron are unchanged: they are evidence on their own.
The signals that were seen now travel into the report dialog's raw data (`auto`), so the next report of this kind shows
which of them fired; `navigator.webdriver` still gives its own `c_bot_bad` before this row is consulted.

Tests: `test/auto.test.mjs` runs `autoTraces()` against a mocked window, document and navigator for the #158 shape
(Opera, zero frame, ten languages, hidden and visible), Opera without `window.chrome`, empty languages + no chrome,
`HeadlessChrome`, driver globals and Electron. `npm test` (53) and `npm run smoke:quick` pass.

## 2026-12-04 — the geo row does not print a region as the city (#161)

#160: a visitor in Shenzhen, behind a proxy whose address is registered in Shanghai, saw 「中国 上海」 and read it as
the site locating them. The same confusion came in as #57, #66 and #70; #126 had already renamed the row "IP location"
and added the note under it. Two rows were involved. The geo row joined `place(c.city, c.region)`, so with no city the
region sat exactly where the city goes. The mainland-China exit row printed myip.ipip.net's "中国 上海" with only the
small "（按 IP 估）" suffix after it, and a phone has no hover.

Now `geoLine()` in `src/app.js` prints the city only when the IP database gives one. With a region only, the value is
the country plus `geo_nocity` —「（IP 库没给到城市）」/ " (the IP database gives no city)" — and the region is named in
the note under it, `s_geo_note_region`:「IP 库只登记到上海，不是你此刻的所在地。」The mainland-China exit row keeps its
third-party string, but gets the same visible note line as the geo row (`ex_cn` now carries `note: 1`, so the line is
reserved in the HTML and nothing shifts). Two new keys, in all ten languages.

Tests: `test/geo.test.mjs` runs `geoLine()` with a city (keeping the table's separator), a region alone (asserting the
region is not in the value) and neither; `npm test` (56) and `npm run smoke:quick` pass. Rendered with the #160 shape
(city "", region Shanghai, myip "中国 上海"): the geo row reads「中国（IP 库没给到城市）」with the region note, the exit
row reads「209.9.1.2 · 中国 上海（按 IP 估）」with its note, and the portrait's city is「中国」.

## 2026-12-04 — the language check reads the same language the portrait does (#163)

#162 (and #157 before it) put two sentences side by side: the portrait said "Your language settings point to China"
while the Language vs IP check said "Your language matches United States". Both were true under their own rules. The
portrait skips English — every device ships it — and used the zh-CN further down the list; the check accepted any entry
that matched the address's country, so en-US answered for the visitor.

The check now picks the same tag: the first language that is not English and names a country (`src/infer.mjs`). If it
points to the IP's country, or is widely spoken there, the check passes; a list with only English stays `info` ("English
is used everywhere"); otherwise it warns `c_lang_warn`, and the existing emigrant note (clock and DNS in the IP's
country too) turns that into `c_lang_abroad`. English further down the list no longer answers for the visitor, which
also closes a false pass: a Chinese speaker on a US exit used to read "matches" because their list carried en-US.

Tests: `test/infer.test.mjs` carries the #162 list (`en-US`, `en`, `zh-CN`, `ja`) with a US address: the portrait and
the check both point to China, the check is `c_lang_warn`, and with a New York clock and US DNS it becomes
`c_lang_abroad`. English alone on a US address stays `info`. `npm test` (56) and `npm run smoke:quick` pass.

## 2026-12-05 — the report keeps the scene's count, and an ambiguous language says why (#164)

A visitor's report said "1 处可能暴露你 · 等级 B". The 1 came from the page in the privacy scene; the B came from
the report's fixed `COUNTED` (split and rtt, 84), so one run was counted two ways. The report's grade now uses the
same `counted()` as the header, its one-tap candidates leave out the checks greyed out in the scene, `history()`
records the scene's count, and the raw data records `scene`, so an archived report says which checks its number
counted.

The same report showed #163's remaining shape: `langs=[zh-CN,en]`, a Singapore address, and `tz=Etc/GMT-8`, a fixed
offset name `tzCC` cannot map to a country. The portrait said China (the language's own country); the check said
"matches Singapore", because Chinese is spoken there. The check now has a second ok sentence for that case,
`c_lang_also` —「语言指向中国，但新加坡也讲这种语言」/ "Your language points to China, but it is also spoken in
Singapore" — so the two rows explain each other instead of contradicting. All ten languages.

Tests: `test/infer.test.mjs` expects `c_lang_also` (with `{cc}`) for Chinese on a Singapore address and keeps
`c_lang_ok` when the language's own country is the IP's; `npm test` (56) and `npm run smoke:quick` pass. A mocked
#164 page (privacy scene, Singapore address, `Etc/GMT-8`, `zh-CN` + `en`) shows the page and the report summary
agreeing ("6 处可能暴露你 · 等级 F" in both), `raw.scene` = `priv`, candidates carrying only counted checks, and the
language row reading `c_lang_also` beside a portrait that points to China.

## 2026-12-05 — the time zone check explains what it compares (#166)

#165 was the third visitor (#68, #119 before it) to read the time zone check as a wrong verdict: they were in
Thailand, the IP's zone was +07:00, they had set the phone to Asia/Shanghai themselves, and the tip said a site
"reads that as a proxy or a VPN". The reading was right; the sentence assigned a motive. (`Etc/GMT-8` and other fixed
offsets are separate: they are also why #164's language row needed a second sentence.)

`tn_ck_tz` now says what the check compares — the device's system zone and the zone of the address the site sees —
that a zone set by hand lights it too, and that it is a signal sites read, not proof of a proxy or VPN; the advice
now says "set the zone back to where the device really is". `c_tz_off` gains a parenthetical for people who only read
the row: 「自己改的时区也一样」/ "a time zone you set yourself looks the same". All ten languages; no reading changed.

Tests: `npm test` (56) and `npm run smoke:quick` pass. Rendered with the #165 shape (Thailand address, clock on
Asia/Shanghai): the row reads「IP 在中南半岛时间 UTC+07:00，你设备的时钟却设成了中国标准时间 UTC+08:00（自己改的时区也一样）」,
and the next-steps body carries the new explanation.

## 2026-12-07 — the edge's half without a script, the stale ad interfaces, and three readings that were missing

A fresh look at what the page did not read found one wrong row and a few gaps, all checked in Chrome 158 (the build
the visitor reports use):

- **`psb` was wrong.** Chrome 158 keeps `document.browsingTopics` as a stub that throws `NotSupportedError:
  … deprecated and has been removed`, while `runAdAuction`, `sharedStorage` and `attributionReporting` are gone. The
  row listed Topics on presence alone. It now calls Topics and keeps it only if the call answers (sandbox test). The
  other three still count by presence, for browsers where they exist.
- **`h_acc` (Accept).** The request already names the image and document formats the browser takes; it is now a row
  beside `Accept-Encoding`, and the Worker already sent the header.
- **`storage`.** The row now reads `persisted()` (whether the browser promised not to evict this site's data — the
  difference sites read between first and returning visitors) and `usage`, with `usageDetails` in its tooltip.
- **`devs`.** `bluetooth.getDevices()` joins usb/hid/serial: the devices a site was already given, no prompt. The
  pages' Permissions-Policy now allows `bluetooth=(self)`.
- **No-script view.** A `<noscript>` block on every page says what stays empty and links to `/plain/` (and
  `/<lang>/plain/`), a Worker-rendered page with no script at all: address, network, headers and connection, escaped,
  `default-src 'none'`, nothing stored. The block only renders with JavaScript off, so the first screen's inlined CSS
  did not grow (it stayed under its 13,500-character guard by using inline styles in the block itself).
- **Typing rhythm.** A new row, opt-in like the gamepad and tracker readings: a dialog where the visitor types a
  sentence; `keystrokeStats()` (pure, tested) reports median hold, median gap, key count and a short pattern hash.
  Events stay in memory, the dialog says so; paste is called out because it has no rhythm to measure.

The readings count is 136; all ten languages carry the new strings. Tests: `npm test` (62), `npm run smoke:quick`,
and a mocked Chrome run showing `psb` empty on 158, the storage/Bluetooth/Accept rows filled, and the typing dialog
returning "held 45 ms · gaps 1 ms · 43 keys · pattern …" for a typed sentence. The `/plain/` route is served by the
Worker; if the 1ms.dog shell proxies only known page paths, that path needs adding there too.

## 2026-12-09 — a second WebRTC address on an ordinary network is the carrier's other exit (#175)

A Singapore visitor on a Singtel eSIM (iPhone, Chrome) was told the WebRTC row "leaked another address" (119.234.x,
SingTel Mobile, AS45143). The page's own exit was SG and tz, DNS, conn, via and dc all agreed with it: no proxy. Mobile
carriers' CGNAT commonly gives TCP and UDP different public pools, so the STUN address and the page's own differ — the
check compared addresses exactly and called any same-family difference a leak.

The second address is not looked up: that would send an address the visitor did not choose to share to a third party,
and the page's IP is never stored, so a report cannot compare them afterwards. The only network information at hand is
the page's own, `netKind(x.asn, x.org)`. A same-family second address now reads `c_rtc_second` (info: a carrier's
second exit, common on mobile; a site sees both) when the page exit is an ordinary home network and not a relay.
Behind a VPN, data-center or relay exit the other address is the real one and stays `bad`; the DNS contradiction only
escalates on that bad. The IPv4/IPv6 warning is unchanged. The new sentence is in all ten languages.

Tests: the #175 mobile shape is `info`; the same second address behind Mullvad is `bad`; the relay and dual-stack leak
cases keep their verdicts (now naming a non-home network where the test means a leak). `npm test` (62) and
`npm run smoke:quick` pass.

## 2026-12-13 — the DNS row says what it reads (#183)

#181 (and #37 before it) had a visitor reading the DNS check as a wrong verdict: they knew which resolver they had
set, but the row reads the resolver that actually performed the query (`*.edns.ip-api.com`), which is often the ISP's
or a proxy's DNS that didn't follow the proxy. The verdict was right; the tip named fixes without saying what was
compared. Each `tip_dns`, `tip_dns_win`, `tip_dns_mac`, `tip_dns_ios` and `tip_dns_and` now opens with that sentence —
the actual resolver, not the DNS in your settings; a country difference usually means the proxy's DNS doesn't follow
the proxy, or a phone or router points elsewhere — before the existing steps. Ten languages; no reading, level or
verdict changed (a warn stays a warn).

Tests: `npm test` (62) and `npm run smoke:quick` pass.

## 2026-12-14 — WARP's "not used" says so in Chinese (#184)

A zh-TW visitor read the WARP verdict 「沒用」 as "useless" — a judgement of the feature — rather than "not in use",
and reported the check as wrong. The reading was right: the same-domain `/cdn-cgi/trace` said `warp=off`. zh-CN and
zh-TW now say 「没在用」/「沒在用」; the other eight languages already said "Not used" / 「未使用」 / 未使用 and are
unchanged. The level (`info`), the logic and the tip stay as they were.

Tests: `npm test` (62) and `npm run smoke:quick` pass.

## 2026-12-15 — iOS protocol version, split wording, freshness table, abroad wording, fingerprint link

Five fixes from a maintainer review, all in copy or small logic, plus one stale count in the Chinese README:

- **iOS protocol version.** `src/app.js` read the iOS version with `/^(iOS|iPadOS) (d+)/`, where `d+` is the letter d,
  so it always returned 0; `protocols()` then used the app's own version as if it were the iOS version and treated
  iOS browsers as Safari-less. Extracted `iosOf()` in `src/infer.mjs` (the real `\d+`), unit tested. On iOS 26+ a
  classical key exchange now reads as `c_pq_mitm` for the right reason, not as "old browser".
- **Split-routing sentence.** `c_split_warn` used the exit row labels as its subjects, and in Chinese the labels ended
  in 「看到的」, so the sentence read 「中国大陆的站点看到的和其他国家的 IP 服务看到的看到的出口不同」 (「看到的」 twice;
  English had "Seen by… and Seen by… see different exits"). The five exit labels are now noun phrases without
  「看到的」/ "Seen by" (the row label still says what was seen; only the split sentence borrows it), and the en/es/fr/de/pt
  templates became `Different exits: {a} / {b}`; zh/zh-TW/ja/ko/ru keep their sentence and read correctly.
- **Freshness table.** `LATEST` was Chrome 157 / Edge 157 / Firefox 159; on 2026-12-15 the current stable versions are
  Chrome 160 (Dec 8), Edge 159, Firefox 162 (Dec 8), checked against ChromiumDash, Microsoft's Edge Updates API and
  endoflife.date. A visitor on Chrome 158–160 got "unknown" instead of a useful freshness answer. Tests updated to the
  new table (`freshOf` is a lower bound against the newest version on record, never an extrapolation).
- **Language-abroad wording.** `c_lang_abroad` (the `tz ok + dns ok + language elsewhere` case, a large share of the
  `lang` rows) now says what it is: a student, an expat or a long-term resident; not a contradiction, only what gives
  you away if you want to pass as a local. Ten languages.
- **Fingerprint row's next step.** `GO` gains `fp: "fp"`: a `fp` warn/bad row shows the 「指纹检测」 / "Fingerprint test"
  link beside 「怎么改」, pointing at the page's own `/fingerprint/` topic in the current language; the twelve other
  checks' links are unchanged. Ten languages have the `go_fp` label.
- **README.zh-CN.md** said 134 sniffers; the page and `SNIFFERS.length` are 136.

The `rtt` check and its wording were left as they are (the maintainer considers the browser-vs-Cloudflare round-trip
difference a real proxy signal; not tuned in this pass). The home-page hierarchy rework and the `tune` ten-language
rollout were prototyped separately for the owner and are not changed here.

Tests: `npm test` (62) and `npm run smoke:quick` pass.

## 2026-12-16 — the first sentence of the portrait no longer waits for voices or the keyboard (#187)

The snapshot's inspection (#187 item 2): `#story` is the LCP element in 85–91% of visits, but the first real
sentence only came after `introNat = Promise.all([srv, hw, kbd, voices])` resolved, and under 400 ms RTT / 400 kbps /
4× CPU the blank placeholders sat there for 12.9 s (my local reproduction with gzip: first real text ~7.4 s with
voices/keyboard never answering — the `voiceschanged` wait and `getLayoutMap` each burned their 1.5 s cap).

What changed:

- **The first sentence's lock.** `introNat` waits for `srvMe` (the `/api/me` answer, signalled by `server(notify)` the
  moment `R.srv` is set, before the slower rows below it are drawn) and `hw` (the device). It waits for keyboard and
  voices only where they can change the nationality guess at all: plain English on Windows (`sysMatters` in
  `src/infer.mjs`, unit tested). Everywhere else — including Chinese, Japanese, Russian and any non-Windows OS — the
  system-language readings are no longer on its path; the first sentence fills as soon as the address and the device
  are in. Their own rows keep filling when they answer.
- **A settled nationality is kept.** When the system readings are consulted, the result is stored in `R.natSys` and
  `portrait()` reads that instead of recomputing `sysOf()`; the final pass therefore cannot rewrite what the first
  sentence already said when the rows answer later.
- **500 ms caps instead of 1500 ms.** `keyboard()` and `voices()` each stop waiting after 500 ms and mark their row
  unknown ("this browser doesn't say") rather than holding the row for 1.5 s; an empty answer without a timeout still
  reads as before ("none"). The `voiceschanged` listener is removed on settle so a late event cannot double-resolve.
- **The city table is preloaded.** On the five pages that localize city names (ja, ko, zh-CN, zh-TW, ru) the main page's
  `<head>` preloads `/assets/city/<lang>.json` as `as="fetch" crossorigin="anonymous"`, which the page's own fetch
  reuses (verified in Chromium); the fetch no longer waits for the bundle to download before starting.
- `latency()` (the round-trip check) is anchored on `srvMe` too, so the rows drawn after the `/api/me` answer cannot
  delay it.

Measured under the same throttling (400 ms RTT / 400 kbps / 4× CPU, gzip, local mirror of the build): with voices and
keyboard never answering, the first real text (`nat`) landed at ~6.61 s on both phone 390 and desktop 1280, against
~7.36 s for the HEAD build — the 1.5 s cap and the 750 ms wait are gone from the path. Without the artificial hang the
first real text is at the same point as before (~6.6 s), the pace now set by the bundle download and `/api/me` alone.
This is a local A/B; production LCP p75 for `#story>p` is the metric to confirm it (a 48 h read after deployment, per
the site's lesson on local throttled tests).

Production (the #105 LCP element table, read 2026-12-19): phone `#story>p` p75 was 1,464–1,665 ms (mean ~1,574) in
the 7 days before `af306a390` deployed on 12-16 14:17, then 1,684 → 1,584 → 1,612 ms over the first 48 hours (12-19:
1,471 ms); desktop was 1,744–2,136 ms (mean ~1,934) before, 1,908 → 1,892 → 1,936 ms over 48 hours (12-19: 2,096
ms). Phone is steady or low, not a clear overall drop; desktop is level, since the change only removed the
keyboard/voices tail and the first sentence still waits for the main bundle and `/api/me`. The change is kept; the
desktop `#story>p` is not tuned further.

Tests: `npm test` (63; new `sysMatters` cases and the city-preload page test, rewritten intro test for the relaxed
lock), `npm run smoke` and `npm run touch -- en` pass.

## 2026-12-17 — the other domain's canvas, and CSS against JavaScript (#187 follow-up)

Two readings added from the maintainer's list, after reviewing what the page already reads (the rest were duplicates,
needed new infrastructure, or had no visitor action): cross-domain canvas randomization and CSS/JS environment
agreement.

- **Cross-domain canvas fingerprint (the `xsite` row).** The frame on `cross.1ms.one` now draws the same 280×60 canvas
  as `canvasPrint()` twice and posts back only a small checksum of each drawing (`cvSum`, length included), never
  the image. The page draws the same canvas twice itself and compares: both sides stable and equal → another domain
  sees the same Canvas fingerprint; both sides stable but different → the browser randomizes the Canvas fingerprint
  per site; two draws on the same page differing → it changes on every read (the cross-domain comparison cannot
  say anything then). The value line carries the result after the cookie verdict, and the tooltip (`xs_cv_why`)
  states what the two drawings compare. The portrait's `{cross}` blank treats `cv === "same"` like a surviving
  third-party cookie: another site would know you even when third-party cookies are blocked. The frame still keeps
  nothing and makes no request; its CSP and 30-second cookie are unchanged. Ten languages add `xs_cv_same/diff/rand`
  and `xs_cv_why`; `s_xsite`'s method string mentions the two canvas draws. A test keeps the frame's drawing and
  checksum markers in step with `src/app.js`'s `canvasPrint()`/`cvSum()`; the smoke test serves the real frame HTML
  through interception and expects the row to say "same" in an ordinary headless browser.
- **CSS media queries against JS `matchMedia` (new `tp_css` in the tampering check).** `cssEnvMismatches()` inserts
  one hidden probe per media query (colour scheme, reduced motion, contrast, forced colors, inverted colors,
  reduced transparency/data, pointer/hover and any-pointer/any-hover, colour gamut, dynamic range, display mode,
  update) with a media rule setting a custom property; CSS evaluated by the engine says 1, JS `matchMedia(q).matches`
  says true/false. A disagreement — an anti-detect tool that rewrites `matchMedia` or navigator without the CSS
  engine — adds `tp_css` to the tampering verdict. The probe is removed before returning; nothing is shown or
  stored. Verified with no mismatch in headless Chromium and WebKit (light, dark and reduced-motion contexts) and a
  smoke case that flips one query and expects `st-bad` on the tampering row.
- **Not done from the list:** multi-round DNS and ECS prefix display (the edns API only returns the resolver and
  ECS address, no prefix length; extra sampling would add external requests for a modest hit-rate gain), IPv4/IPv6
  independent TCP fingerprints (needs family-only hostnames/certs owned by Public; the client stack is the same),
  HTTP cache / Service Worker / BroadcastChannel partitioning (needs a second top-level site or popup; the framed
  domain shares this top-level site), TCP timestamp/ECN/QUIC transport parameters/TLS GREASE/session resumption
  (probe work, mostly duplicate of JA4/QUIC JA4, weak visitor benefit), and the rest of the list's already-read
  items (WebGPU limits, codec matrix, HDR/gamut/depth, timer precision, refresh rate, MSS/tunnel).

Tests: `npm test` (64; frame canvas tests, the `sysMatters` cases from #187, key completeness across ten languages)
and `npm run smoke:quick` (new cross-site canvas and CSS-vs-JS scenarios, all languages) pass.

## 2026-12-28 — share v12, the reported rows explain themselves, and the old-kernel audit

- **Share component v12.** `public/assets/share/{share.js,share.css,qr.js}` copied verbatim from the shell's
  `assets/share/` (VERSION 12, including `e756cd3`: the mobile banner no longer inherits the 220 px flex basis, the
  button uses `--ink-fg`, `aria-live` on the text). The build's `SHARE_V` is 12 so the boot module imports `?v=12`.
  Smoke checks the shared-result banner is visible above the result on desktop and phone, inside the first screen,
  and not stretched tall on a phone.
- **Why lines for the most-reported rows.** The checks `tz`, `dns`, `webrtc`, `fp` and the readings `os`, `browser`,
  `screen` carry a short always-visible line under the verdict/value (`why_ck_*`, `why_*` in all ten languages):
  common exceptions and how the row is judged (self-set zones and RFP's Iceland time; public DNS nearest-site answers
  versus a leak; carrier second exits versus VPN/data-center exits; stable fingerprints; RFP's fixed OS version;
  monthly version table and rollout; physical pixels, zoom and multi-monitor). Static in the HTML from the build,
  wraps in full and is never truncated; no new reading, card or judgment change.
- **Report context.** `window.msReport` now adds `data.check` when a report was opened from a check row, and
  `data.verdicts` with the rendered verdict text of that check and every flagged check; for a check-row report the
  summary starts with the check name and its verdict. The check-row prefill keeps `rp_one` (name and verdict). Smoke
  verifies a time-zone row report carries `check` and `verdicts`, and a page-level report carries no `check` but
  keeps the flagged verdicts.
- **Network Checkup entry verified.** It already existed since `4a7d592dc`: one secondary link `#checkGo` in
  `.v-acts` beside Share, from `<meta name="check">` and the `CHECK` constant, in the page's language, hidden without
  the meta and inside embed mode. Smoke now asserts the same-language `href` and that it stays hidden without the meta.
- **Old-kernel audit.** `src/compat.mjs` now also shims `Promise.prototype.finally` (Chrome 63 / Safari 11.1; used by
  the auth refresh and the intro readiness chain) and defines `window.AbortSignal` plus `AbortSignal.timeout`, which
  returns `undefined` when no `AbortController` exists (Chrome 57–65 and Safari 11–12.0 would throw before `fetch`).
  `Promise.allSettled` and `crypto.randomUUID` are not used by the page script and are asserted absent; the existing
  `Object.fromEntries`, `globalThis` and `CSS.supports` shims stay. Smoke removes those APIs (also `Intl.DisplayNames`,
  `Intl.PluralRules`, `Intl.RelativeTimeFormat` and `navigator.userAgentData`) before load and verifies the run, the
  share dialog and the help still work; the site test pins the shims and the absent APIs. Smoke's Chrome now passes
  `--no-proxy-server` so its host-resolver rules keep external names offline even when the machine has a system proxy.

Tests: `npm test` (65), `npm run smoke` (quick and full) and `npm run touch -- en` pass.
