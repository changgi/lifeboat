/*!
 * i18n.template.js v2.1 — KO/EN bilingual overlay, zero network requests.
 *
 *   <script src="./i18n.js" data-base="ko" data-slot=".topbar__inner" data-theme="light" defer></script>
 *
 * Language resolution, highest priority first:
 *   1. URL            ?lang=ko | ?lang=en      (explicit; remembered for this browser)
 *   2. localStorage   i18n-lang                (the visitor pressed KO | EN)
 *   3. automatic      timezone Asia/Seoul or navigator.language "ko*" → ko, else en
 * Search/preview bots are left on the base language so the Korean original stays indexed.
 *
 * The KO/EN control sits in the header (data-slot); on ≤640px, or inside a header that
 * has backdrop-filter/transform, it moves to <body> as a fixed 44×44 pill (a fixed child
 * of a filtered element would be positioned by that element, not the viewport).
 * <html lang> and data-lang are set synchronously so hub-nav.js (which watches them)
 * follows without extra wiring.
 *
 * Dictionary keys are Korean strings exactly as rendered; values are the English edition.
 * Inline markup (<em>, <b>, <a>) is allowed in values.
 */
(function () {
  'use strict';

  var DICT = {
"01 — 대장": "01 — Register",
"02 — 판정": "02 — Verdict",
"03 — 생존 지도": "03 — Survival map",
"04 — 복구 순서": "04 — Recovery order",
"05 — 보고서": "05 — Report",
"06 — 규칙": "06 — Rules",
"12시간 안에": "within 12 hours",
"180일": "180 days",
"1등급": "Grade 1",
"1등급 복구 목표": "Grade-1 target",
"1등급은 기관의 존립과 권리를 증명하는 기록, 2등급은 업무 재개에 필요한 기록입니다. 등급이 비어 있거나 알아볼 수 없으면 그 기록은 보호 대상으로 세지 못하고, 그 사실을 필수 지정 신호에서 감점합니다. 모든 기록을 필수라고 적은 대장은 아무것도 고르지 않은 대장입니다.": "Grade 1 proves the institution's existence and rights; grade 2 is what work needs to resume. A blank or unreadable grade cannot count as protected, and the vital-marking signal loses points for it. A register that calls every record vital has chosen nothing.",
"1등급이면서 복제본이 없고 복구 목표도 없는 기록이 맨 앞에 섭니다. 아래 표는 대장 순서가 아니라 재해 당일의 순서입니다.": "Grade 1 with no copy and no recovery target stands first. The table below is not the register order; it is the order of the day.",
"24시간 안에": "within 24 hours",
"365일": "365 days",
"48시간 안에": "within 48 hours",
"730일": "730 days",
"CSV 저장": "Save CSV",
"GitHub 저장소": "GitHub repository",
"Lifeboat 홈": "Lifeboat home",
"MIT 라이선스": "MIT licence",
"Markdown 저장": "Save Markdown",
"RTO 없음": "No target",
"© 2026 송창기 · MIT License · 개인정보 처리 없음(no server)": "© 2026 Song Chang-gi · MIT License · no personal data (no server)",
"· 외부 CDN 0 · 정적 페이지": "· no external CDN · static page",
"— 등급은 1·2·3 또는 핵심·중요·일반입니다. 복제본위치가 비면 이중 보관 없음으로 셉니다.": "— A grade is 1, 2 or 3. A blank copy site counts as no off-site copy.",
"같은 건물은 복제가 아니다": "The same building is not a copy",
"같은 곳": "Same site",
"규칙": "Rules",
"기록물 25건 · 필수 21건": "25 records · 21 vital",
"기록물 대장": "Record register",
"기록물 대장에서 필수 지정·이중 보관·분리·복구 목표·점검·매체·담당·정합을 여덟 신호로 판정하고 복구 순서와 보고 문장을 만드는 정적 페이지입니다. 대장을 저장하거나 어디로 보내지 않습니다.": "A static page that judges vital marking, off-site copy, separation, recovery target, checks, media, owner and register consistency from a records register, and builds the recovery order and report sentences. It neither stores nor sends the register.",
"기록물 대장을 그대로 넣으면 필수 기록물마다 여덟 신호 — 필수 지정, 이중 보관, 분리 거리, 복구 목표, 점검 주기, 매체 위험, 담당과 연락, 대장 정합 — 를 견주어 어느 기록이 먼저 사라지는지 가려냅니다. 복구 순서를 세우고, 대장은 저장하지도 전송하지도 않습니다.": "Paste the register as it is and Lifeboat weighs every vital record against eight signals — vital marking, off-site copy, separation, recovery target, check cycle, media risk, owner and contact, register consistency — to show which record disappears first. It sets the recovery order, and the register is neither stored nor sent.",
"기록물 대장을 그대로 넣으세요": "Paste the register as it is",
"기록물번호, 명칭, 필수등급, 보관위치, 매체, 복제본위치, 백업주기(일), 복구목표(시간), 최근점검, 담당, 연락처, 규모(m)": "record no., title, vital grade, holding site, media, copy site, backup every (days), recovery target (h), last verified, owner, contact, extent (m)",
"남는 기록": "a disaster",
"낮음": "Low",
"내 대장 넣기": "Add my own register",
"높음": "High",
"다른 곳에 복제": "Copied elsewhere",
"대장": "Register",
"대장 넣기로 바로 가기": "Skip to the register input",
"대장 파일 고르기": "Choose a register file",
"대장은 남지 않는다": "The register does not stay",
"등급": "Grade",
"등급이 먼저다": "Grade comes first",
"만든 사람": "Made by",
"매체 위험": "Media risk",
"머리글": "Header",
"명칭": "Title",
"무엇을 세고, 무엇은 세지 않는가": "What is counted, and what is not",
"문장 복사": "Copy sentences",
"문장마다 그 숫자가 나온 조건(기록물 수·1등급 복구 목표·점검 기준·규칙 버전)을 함께 적습니다. 이 보고서는 기록물의 내용을 평가하지 않고, 재해 당일 확인할 자리만 남깁니다.": "Each sentence carries the conditions it came from — record count, grade-1 recovery target, check rule, rule version. The report does not judge the content of any record; it leaves only the places to check on the day.",
"바닥글 링크": "Footer links",
"바로 판정하기": "Try the sample",
"발견한 것": "What we found",
"버전": "version",
"번호": "No.",
"보고서": "Report",
"보관 지도": "Holding map",
"보통": "Medium",
"보호": "Protected",
"보호 5건": "5 protected",
"복구": "Target",
"복구 대기열": "Recovery queue",
"복구 목표": "Recovery target",
"복구 목표 시간 분포": "Recovery target distribution",
"복구 목표 없음": "No recovery target",
"복구 순서": "Recovery order",
"복구 시간 축": "Recovery timeline",
"복제 없음": "No copy",
"복제 없음·같은 곳": "No copy · same site",
"복제본": "Copies",
"복제본이 원본과 같은 위치(공백·표기만 다른 같은 곳)에 있으면 이중 보관으로 세지 않습니다. 1등급은 복구 목표 24시간, 2등급은 72시간을 기본으로 보고, 점검은 1등급 180일·보통 365일을 넘으면 감점합니다. 이 값들은 법령이 아니라 이 도구가 정한 실무 기준이며 화면에서 바꿀 수 있습니다.": "A copy in the same place as the original — even written differently — does not count as an off-site copy. Grade 1 is expected within 24 hours and grade 2 within 72; checks older than 180 days for grade 1 and 365 days otherwise lose points. These are working rules set by this tool, not law, and can be changed on screen.",
"분리 보관": "Separation",
"불이 꺼진 뒤 누구부터": "After the fire, who goes first",
"붙여넣은 대장은 브라우저 안에서만 읽고, 판정이 끝나면 아무것도 저장하지 않습니다. 내려받는 보고서·CSV는 사용자가 직접 저장할 때만 만들어집니다. 표본은 모두 가상 기관의 가상 기록물이고, 담당자 이름과 연락처는 쓰지 않습니다.": "A pasted register is read inside the browser and nothing is stored. The report and CSV exist only when the visitor saves them. Every sample is a fictional record of a fictional institution, with no personal names or numbers.",
"비우기": "Clear",
"사용 안내": "Guide",
"상태": "Status",
"생존 지도": "Survival map",
"순서": "Order",
"숫자에 조건을 붙여": "Put conditions on the numbers",
"시간 축": "hour axis",
"심각도 필터": "Severity filter",
"어느 기록부터 잃는가": "Which record do you lose first",
"여덟 신호": "Eight signals",
"여덟 신호 가운데 넷": "Four of the eight signals",
"원본": "Originals",
"위치": "Site",
"위치는 원본을 세는 자리이고, 복제본은 다른 위치에 있을 때만 살아남습니다. 왼쪽 표는 위치마다 무엇을 가지고 있는지, 오른쪽 축은 필수 기록물이 몇 시간 안에 돌아와야 하는지 보여 줍니다.": "A site is where originals are counted, and a copy survives only when it sits somewhere else. The table on the left shows what each site holds; the axis on the right shows how soon each vital record must come back.",
"이 도구는 브라우저에서 대장을 셉니다. JavaScript를 켜 주세요.": "This tool counts the register in your browser. Please turn on JavaScript.",
"이 도구는 서고의 소방·배관·전원 설비, 복제본의 물리적 상태, 실제 직원의 대응 시간을 보지 못합니다. 점수는 대장에 적힌 것만으로 계산한 값이며, 재해 대응 계획 자체를 대신하지 않습니다.": "This tool cannot see a building's fire, water and power services, the physical condition of copies, or how fast staff can really respond. The score is calculated from the register alone and does not replace a disaster response plan.",
"이중 보관": "Off-site copy",
"인쇄 · PDF": "Print · PDF",
"재해 대비 정합 점수": "Disaster-readiness score",
"재해가 와도": "What survives",
"전송": "sent",
"전체": "All",
"점 만점": "points",
"점검": "Checked",
"점검 기준": "Check rule",
"점수는 여덟 신호의 합입니다. 점수와 별도로, 이 대장만으로는 알 수 없는 것(실제 서고 구조와 소방 설비, 복제본의 물리적 매체 상태, 직원이 실제로 대응할 수 있는 시간)을 늘 함께 적습니다.": "The score is the sum of eight signals. Apart from the score, the page always states what the register cannot tell — the real building, its fire and water services, the physical condition of copies, and the time staff can actually respond.",
"주요 섹션": "Main sections",
"판정": "Verdict",
"판정 규칙": "Verdict rules",
"판정 기준": "Verdict rules",
"판정 신호": "signals",
"판정하기": "Judge",
"표본 · 한빛기록원 성남분원": "Sample · Hanbit Records, Seongnam",
"표본 — 방비 없는 대장": "Sample — an unprepared register",
"표본 — 방비된 대장": "Sample — a prepared register",
"표본 기록물 대장 판정 요약": "Sample register verdict summary",
"필수": "Vital",
"필수기록물 복구 판정": "Vital records recovery verdict",
"한 곳이 잃으면 둘 다 잃는가": "If one site is lost, are both lost",
"한 행이 기록물 한 건입니다. 머리글 이름으로 열을 찾으므로 순서는 상관없습니다. 등급·위치·복제본·백업주기·복구목표·최근점검이 판정의 뼈대이고, 담당·연락처와 규모는 복구 순서와 시간 계산에 쓰입니다.": "One row is one record. Columns are found by header name, so their order does not matter. Grade, site, copy, backup cycle, recovery target and last check form the verdict; owner, contact and extent feed the recovery order and the time estimates."
};
  var RULES = [];
  var TITLE_EN = "Lifeboat — What survives the disaster";
  var META_EN = {"og:locale": "en_US", "og:title": "What survives the disaster", "og:description": "Eight signals for vital records — marking, off-site copy, separation, recovery target, checks, media, owner, register. The register is never sent.", "twitter:title": "Lifeboat — What survives the disaster", "twitter:description": "Which record disappears first, and what to retrieve first. In the browser only.", "description": "Paste a records register (vital grade, site, copy, backup cycle, recovery target, last check) and Lifeboat weighs eight signals to show what survives a disaster and what is lost first, then sets the recovery order. The register never leaves the browser.", "og:image:alt": "Lifeboat screen — the recovery timeline and survival map of vital records"};
  var SITE_CSS = "";

  var KO = /[\uac00-\ud7af]/;
  var KO_G = /[\uac00-\ud7af]/g;
  var LS_KEY = 'i18n-lang';
  var BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|pinterest|kakaotalk|telegrambot|whatsapp|discordbot/i;

  var script = document.currentScript || document.querySelector('script[src*="i18n.js"]');
  var ds = (script && script.dataset) || {};
  var slotSel = ds.slot || '';
  var baseLang = (ds.base || 'ko').toLowerCase().slice(0, 2) === 'en' ? 'en' : 'ko';
  if (ds.key) LS_KEY = ds.key;

  var params = null;
  try { params = new URLSearchParams(location.search); } catch (e) { params = null; }

  function paramLang() {
    try {
      var v = String((params && params.get('lang')) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function storedLang() {
    try {
      var v = String(localStorage.getItem(LS_KEY) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function remember(lang) {
    try { localStorage.setItem(LS_KEY, lang); } catch (e) { /* private mode */ }
  }

  function autoLang() {
    try {
      if (BOT.test(navigator.userAgent || '')) return baseLang;
      var tz = '';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { tz = ''; }
      var nav = String(navigator.language || navigator.userLanguage || '').toLowerCase();
      if (tz === 'Asia/Seoul' || nav.indexOf('ko') === 0) return 'ko';
      return 'en';
    } catch (e) { return baseLang; }
  }

  var qLang = paramLang();
  var lang, source;
  if (qLang) {
    lang = qLang;
    source = 'url';
    remember(lang);          // a shared ?lang=en link keeps its language on later pages
  } else {
    var s = storedLang();
    if (s) { lang = s; source = 'stored'; }
    else { lang = autoLang(); source = 'auto'; }
  }
  var isEN = lang === 'en';

  /* 계열 내비(hub-nav.js)가 실행 순서와 무관하게 같은 언어를 보도록 즉시 동기화한다. */
  try {
    document.documentElement.lang = lang;
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.setAttribute('data-i18n-source', source);
  } catch (e) { /* noop */ }

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  function lookup(s) {
    var k = norm(s);
    if (!k || !KO.test(k)) return null;
    return Object.prototype.hasOwnProperty.call(DICT, k) ? DICT[k] : null;
  }

  /* Dynamic strings (counts, dates, numbers) — an ordered rule list per site. */
  /* 억원 → KRW with a readable magnitude (437억원 → KRW 43.7bn, 74,000억원 → KRW 7.4tn). */
  function eok(n) {
    if (!isFinite(n)) return null;
    var v, u;
    if (n >= 10000) { v = n / 10000; u = 'tn'; }
    else if (n >= 10) { v = n / 10; u = 'bn'; }
    else { v = n * 100; u = 'm'; }
    var d = v >= 100 ? 0 : 1;
    return 'KRW ' + v.toFixed(d).replace(/\.0$/, '') + u;
  }

  function ruleify(s) {
    if (!KO.test(s)) return null;
    var out = s;
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i], fmt = r[3] || '';
      try {
        if (fmt === 'eok') {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), function (m, g1) {
            var t = eok(parseFloat(String(g1).replace(/,/g, '')));
            return t == null ? m : t;
          });
        } else {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), r[2]);
        }
      } catch (e) { /* noop */ }
    }
    /* Accept a partial rule pass when most of the Korean is gone — the echo of a
       user's own query (?q=진료기록부) legitimately stays in Korean. */
    if (out === s) return null;
    var before = (s.match(KO_G) || []).length, after = (out.match(KO_G) || []).length;
    return !after || after <= before * 0.4 ? out : null;
  }

  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'aria-description'];

  function applyAttrs(root) {
    var els = root.querySelectorAll('[placeholder],[aria-label],[title],[alt],[aria-description]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], tag = (el.tagName || '').toLowerCase();
      if (tag === 'script' || tag === 'style') continue;
      for (var j = 0; j < ATTRS.length; j++) {
        var a = ATTRS[j], v = el.getAttribute(a);
        if (!v || !KO.test(v)) continue;
        var t = lookup(v) || ruleify(v);
        if (t != null) el.setAttribute(a, t);
      }
    }
  }

  /* A text node inside <pre>/<code> can hold several lines; translate line by line so the
     terminal layout and its indentation survive. */
  function applyLines(n) {
    var raw = n.nodeValue;
    if (raw.indexOf('\n') < 0) return null;
    var lines = raw.split('\n'), hit = false;
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!m || !KO.test(m[2])) continue;
      var t = lookup(m[2]) || ruleify(m[2]);
      if (t != null) { lines[i] = m[1] + t + m[3]; hit = true; }
    }
    return hit ? lines.join('\n') : null;
  }

  function applyTextNodes(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var jobs = [], n, t, r;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !KO.test(n.nodeValue)) continue;
      var parent = (n.parentNode && n.parentNode.nodeName || '').toLowerCase();
      if (parent === 'script' || parent === 'style') continue;   /* JS/CSS 문자열은 건드리지 않는다 */
      t = lookup(n.nodeValue);
      if (t != null) { jobs.push([n, t, 1]); continue; }
      var pl = applyLines(n);
      if (pl != null) { jobs.push([n, pl, 0]); continue; }
      r = ruleify(n.nodeValue);
      if (r != null) jobs.push([n, r, 0]);
    }
    for (var i = 0; i < jobs.length; i++) {
      if (!jobs[i][2]) { jobs[i][0].nodeValue = jobs[i][1]; continue; }
      var raw = jobs[i][0].nodeValue;
      var lead = (raw.match(/^\s*/) || [''])[0];
      var trail = (raw.match(/\s*$/) || [''])[0];
      jobs[i][0].nodeValue = lead + jobs[i][1] + trail;
    }
  }

  /* Block pass: a sentence split by inline markup (<b>, <br>, <em>) is matched whole.
     Only an element that holds Korean in its *own* text nodes qualifies — a decorative
     container (<div class="ph"><span class="dots">…</span><b>실측 규모</b></div>) whose
     Korean sits inside styled children keeps its structure; the child is translated by
     the text-node pass instead. Interactive or media descendants are never replaced
     unless the EN edition carries its own <a>/<button> markup. */
  var BLOCK_SEL = 'h1,h2,h3,h4,h5,h6,p,li,td,th,summary,figcaption,dt,dd,blockquote,caption,label,div,strong,em,b,small';
  var GUARD = 'a,button,input,select,textarea,img,svg,video,iframe,audio,[role="button"],[onclick]';

  function ownText(el) {
    var s = '';
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) s += n.nodeValue;
    }
    return s;
  }

  function applyBlocks(root) {
    var els = root.querySelectorAll(BLOCK_SEL);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el.children.length) continue;
      if (!KO.test(ownText(el))) continue;
      if (!KO.test(el.textContent)) continue;
      var t = lookup(el.innerText) || lookup(el.textContent);
      if (t == null) continue;
      if (el.querySelector(GUARD) && t.indexOf('<a ') === -1 && t.indexOf('<button') === -1) continue;
      el.innerHTML = t;
    }
  }

  function setMeta() {
    if (!isEN) return;
    if (TITLE_EN && document.title !== TITLE_EN) document.title = TITLE_EN;
    for (var k in META_EN) {
      if (!Object.prototype.hasOwnProperty.call(META_EN, k)) continue;
      var el = document.querySelector('meta[name="' + k + '"],meta[property="' + k + '"]');
      if (el) el.setAttribute('content', META_EN[k]);
    }
  }

  var applying = false;
  function applyAll() {
    if (applying) return;
    applying = true;
    try {
      if (document.body) {
        applyBlocks(document.body);
        applyTextNodes(document.body);
        applyAttrs(document.body);
      }
      setMeta();
    } finally { applying = false; }
  }

  /* ── KO/EN control — header slot, fixed pill as fallback ─────────────────── */
  var CSS = '' +
    '.ls{--ls-line:rgba(127,127,127,.42);--ls-hover:rgba(127,127,127,.14);--ls-on:rgba(127,127,127,.20);' +
    '--ls-ink:#0f172a;color:var(--ls-ink);' +
    'display:inline-flex;align-items:center;gap:0;flex:0 0 auto;padding:2px;border:1px solid var(--ls-line);' +
    'border-radius:999px;font:800 12px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;' +
    'letter-spacing:.04em;vertical-align:middle}' +
    '.ls[data-ink="light"]{--ls-ink:#f5f7fa;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24)}' +
    '.ls a{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 10px;' +
    'border-radius:999px;color:var(--ls-ink);text-decoration:none;transition:background-color .18s,color .18s}' +
    '.ls a:hover{background:var(--ls-hover)}' +
    '.ls a:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.ls a[aria-current="true"]{background:var(--ls-on);text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:2px}' +
    '.ls-sep{width:1px;height:14px;background:var(--ls-line)}' +
    '.ls .ls-d{display:contents}' +
    '.ls .ls-m{display:none}' +
    '@media (max-width:640px){.ls .ls-d{display:none}.ls .ls-m{display:inline-flex}}' +
    /* 떠 있는 필: backdrop-filter/transform 이 걸린 헤더 안에서는 position:fixed 의 기준이
       그 헤더가 되므로 body 로 옮겨 단다. 어두운 판 위에서도 4.5:1 이 넘는 밝은 잉크. */
    '.ls[data-placed="float"]{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    '--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    'background:rgba(18,22,30,.92);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);' +
    'box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '.ls[data-placed="float"] a{min-width:44px;min-height:44px}' +
    '#ls-fixed{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    'background:rgba(18,22,30,.92);color:#f8fafc;--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);' +
    '--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    '-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '#ls-fixed a{min-width:44px;min-height:44px}' +
    '#ls-fixed[data-inv="1"]{background:rgba(255,255,255,.94);color:#0f172a;--ls-ink:#0f172a;' +
    '--ls-line:rgba(15,23,42,.20);--ls-hover:rgba(15,23,42,.06);--ls-on:rgba(15,23,42,.12)}' +
    '@media print{.ls,#ls-fixed{display:none}}';

  function hrefFor(target) {
    var u;
    try { u = new URL(location.href); } catch (e) {
      return target === 'en' ? '?lang=en' : '?lang=ko';
    }
    u.searchParams.set('lang', target);   /* KO 쪽도 lang=ko 로 못 박아 공유·재방문에 같은 언어가 뜨게 */
    return u.pathname + (u.search || '') + u.hash;
  }

  function esc(s) { return String(s).replace(/"/g, '%22').replace(/</g, '%3C'); }

  function buildSwitch() {
    if (document.getElementById('ls-fixed') || document.querySelector('.ls')) return;
    var st = document.createElement('style');
    st.textContent = CSS + SITE_CSS;
    document.head.appendChild(st);

    var box = document.createElement('div');
    box.className = 'ls';
    box.setAttribute('data-ink', ds.ink || 'dark');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', isEN ? 'Language' : 'Language / 언어');
    box.innerHTML =
      '<span class="ls-d">' +
      '<a href="' + esc(hrefFor('ko')) + '" lang="ko" hreflang="ko" data-set="ko"' + (isEN ? '' : ' aria-current="true"') + '>KO</a>' +
      '<span class="ls-sep" aria-hidden="true"></span>' +
      '<a href="' + esc(hrefFor('en')) + '" lang="en" hreflang="en" data-set="en"' + (isEN ? ' aria-current="true"' : '') + '>EN</a>' +
      '</span>' +
      '<a class="ls-m" href="' + esc(hrefFor(isEN ? 'ko' : 'en')) + '" lang="' + (isEN ? 'ko' : 'en') + '"' +
      ' data-set="' + (isEN ? 'ko' : 'en') + '" hreflang="' + (isEN ? 'ko' : 'en') + '"' +
      ' aria-label="' + (isEN ? 'View in Korean' : 'View in English') + '">' +
      (isEN ? 'KO' : 'EN') + '</a>';

    /* 토글 클릭 = 수동 선택 → localStorage 에 남겨 다음 페이지·재방문에도 유지. */
    box.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target;
      while (a && a !== box && !(a.getAttribute && a.getAttribute('data-set'))) a = a.parentNode;
      if (a && a !== box) remember(a.getAttribute('data-set'));
    });

    var host = null;
    if (slotSel) {
      try { host = document.querySelector(slotSel); } catch (e) { host = null; }
    }

    function narrow() {
      try { return window.matchMedia('(max-width:640px)').matches; } catch (e) { return false; }
    }
    /* 헤더에 backdrop-filter 가 있으면 fixed 자식이 뷰포트가 아니라 그 헤더 기준으로
       놓인다 → body 로 옮긴다(transform 은 애니메이션 중인 헤더까지 끌어내지 않도록 보지 않는다). */
    function filtered(el) {
      try {
        var cs = window.getComputedStyle(el);
        var v = cs.backdropFilter || cs.webkitBackdropFilter || '';
        return !!v && v !== 'none';
      } catch (e) { return false; }
    }
    function place() {
      if (!host) {
        box.id = 'ls-fixed';
        box.setAttribute('data-placed', 'float');
        if (box.parentNode !== document.body) document.body.appendChild(box);
        return;
      }
      var float = narrow() || filtered(host);
      var target = float ? document.body : host;
      if (box.parentNode !== target) target.appendChild(box);
      box.setAttribute('data-placed', float ? 'float' : 'header');
    }
    place();
    if (window.matchMedia) {
      try {
        var mq = window.matchMedia('(max-width:640px)');
        if (mq.addEventListener) mq.addEventListener('change', place);
        else if (mq.addListener) mq.addListener(place);
      } catch (e) { /* noop */ }
    }
    window.addEventListener('resize', place, { passive: true });
  }

  function start() {
    if (isEN) applyAll();
    buildSwitch();
    if (!isEN) return;
    // dynamic content (React views, hub-nav, tab panels) — re-apply as it appears
    var pending = false;
    var obs = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; applyAll(); }, 60);
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function boot() {
    var delay = Number(ds.delay || 0);
    if (ds.when === 'load') setTimeout(start, delay || 150);
    else start();
  }
  if (document.readyState === 'complete') boot();
  else if (ds.when === 'load') window.addEventListener('load', boot);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
