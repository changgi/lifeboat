/*!
 * lifeboat.js — Lifeboat 판정 엔진. 브라우저 밖으로 아무것도 보내지 않는다.
 *
 * 기록물 대장(번호·명칭·필수등급·보관위치·매체·복제본·백업주기·RTO·최근점검·담당·연락처)을 받아
 * 재해 뒤에 남는 기록과 먼저 잃는 기록을 여덟 신호로 가른다.
 *   S1 필수 지정(20) S2 이중 보관(18) S3 분리 보관(14) S4 복구 목표(12)
 *   S5 점검 주기(12) S6 매체 위험(10) S7 담당·연락(8)  S8 대장 정합(6)
 * 화면 문구는 app.js 가, 이 파일은 셈만 한다.
 */

export const VERSION = "1.0.0";
export const RULE_DATE = "2026-12-09";
export const TODAY = Date.parse("2026-12-09T00:00:00Z");

export const SIGNALS = [
  { key: "vital", max: 20, ko: "필수 지정", en: "Vital marking" },
  { key: "copy", max: 18, ko: "이중 보관", en: "Off-site copy" },
  { key: "separation", max: 14, ko: "분리 보관", en: "Separation" },
  { key: "rto", max: 12, ko: "복구 목표", en: "Recovery target" },
  { key: "check", max: 12, ko: "점검 주기", en: "Verification" },
  { key: "media", max: 10, ko: "매체 위험", en: "Media risk" },
  { key: "owner", max: 8, ko: "담당·연락", en: "Owner & contact" },
  { key: "register", max: 6, ko: "대장 정합", en: "Register" },
];

export const FIELDS = [
  { key: "id", ko: "기록물번호", en: "Record no.", need: true, aliases: ["기록물번호", "번호", "관리번호", "id", "recordno", "recordid", "no", "recordnumber"] },
  { key: "title", ko: "명칭", en: "Title", need: false, aliases: ["명칭", "제목", "기록물명", "title", "name"] },
  { key: "vital", ko: "필수등급", en: "Vital grade", need: true, aliases: ["필수등급", "필수여부", "등급", "vital", "vitalgrade", "grade", "criticality"] },
  { key: "site", ko: "보관위치", en: "Holding site", need: true, aliases: ["보관위치", "위치", "서고", "보관장소", "site", "location", "room", "storage", "holdingsite", "storagesite"] },
  { key: "media", ko: "매체", en: "Media", need: false, aliases: ["매체", "형태", "유형", "media", "format", "carrier", "type"] },
  { key: "copy", ko: "복제본위치", en: "Copy site", need: false, aliases: ["복제본위치", "복제본", "사본위치", "사본", "copy", "copysite", "duplicate", "replica"] },
  { key: "backup", ko: "백업주기(일)", en: "Backup every (days)", need: false, aliases: ["백업주기", "백업주기(일)", "백업", "backup", "backupdays", "backupinterval", "backupevery", "backupeverydays"] },
  { key: "rto", ko: "복구목표(시간)", en: "Recovery target (h)", need: false, aliases: ["복구목표", "복구목표(시간)", "rto", "rtohours", "recoverytarget", "recoverytime"] },
  { key: "checked", ko: "최근점검", en: "Last verified", need: false, aliases: ["최근점검", "점검일", "최근점검일", "checked", "verified", "lastcheck", "lastverified"] },
  { key: "owner", ko: "담당", en: "Owner", need: false, aliases: ["담당", "담당자", "담당부서", "owner", "custodian", "manager"] },
  { key: "contact", ko: "연락처", en: "Contact", need: false, aliases: ["연락처", "연락", "전화", "contact", "phone", "email"] },
  { key: "extent", ko: "규모(m)", en: "Extent (m)", need: false, aliases: ["규모", "규모(m)", "물량", "extent", "extentm", "volume"] },
];

const GRADES = [[95, "A+"], [90, "A"], [85, "B+"], [80, "B"], [70, "C"], [60, "D"], [0, "F"]];
export const gradeOf = (score) => GRADES.find(([min]) => score >= min)[1];
export const round1 = (v) => Math.round(v * 10) / 10;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const mean = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
/** 문제 비율이 커질수록 감점이 가팔라진다 — 한 건은 작게, 절반은 크게. */
const curve = (max, w, p = 1.3) => max * Math.pow(1 - clamp01(w), p);

export function splitCells(line, delim) {
  const out = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cell += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) { out.push(cell); cell = ""; }
    else cell += ch;
  }
  out.push(cell);
  return out;
}

export function parseTable(text) {
  const raw = String(text || "").replace(/^\uFEFF/, "");
  if (!raw.trim()) return { ok: false, error: "empty" };
  const lines = raw.split(/\r?\n/).filter((l) => l.trim());
  const head = lines[0];
  const counts = [[",", (head.match(/,/g) || []).length], ["\t", (head.match(/\t/g) || []).length], [";", (head.match(/;/g) || []).length]];
  counts.sort((a, b) => b[1] - a[1]);
  const delim = counts[0][1] > 0 ? counts[0][0] : ",";
  const header = splitCells(head, delim).map((s) => s.trim());
  const cols = {};
  const norm = (v) => String(v).toLowerCase().replace(/\(.*?\)/g, "").replace(/[^0-9a-z\uac00-\ud7af]/g, "");
  for (const f of FIELDS) {
    const keys = new Set(f.aliases.map(norm));
    const idx = header.findIndex((h) => keys.has(norm(h)));
    if (idx >= 0) cols[f.key] = { index: idx, name: header[idx] };
  }
  if (!Object.keys(cols).length) return { ok: false, error: "header", header };
  const rows = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cells = splitCells(lines[i], delim);
    if (cells.some((c) => c.trim() !== "")) rows.push({ row: i + 1, cells });
  }
  if (!rows.length) return { ok: false, error: "empty", header };
  return { ok: true, delim, header, cols, rows };
}

export function readNumber(value) {
  const s = String(value ?? "").trim();
  if (!s) return { ok: false, reason: "empty" };
  if (/[^0-9.,\-+\s]/.test(s)) return { ok: false, reason: "unit", raw: s };
  const n = Number(s.replace(/\s/g, "").replace(",", "."));
  if (!Number.isFinite(n)) return { ok: false, reason: "nan", raw: s };
  return { ok: true, value: n };
}

const cellOf = (row, cols, key) => {
  const c = cols[key];
  if (!c) return "";
  const v = row.cells[c.index];
  return v === undefined ? "" : String(v).trim();
};

/** 필수등급 표기 → 1·2·3 (모르면 null) */
export function readVital(value) {
  const s = String(value ?? "").trim().toLowerCase().replace(/\s+/g, "");
  if (!s) return { ok: false, reason: "empty" };
  const map = {
    "1": 1, "1급": 1, "v1": 1, "1등급": 1, "핵심": 1, "매우중요": 1, "필수1": 1, "필수": 1, "critical": 1,
    "2": 2, "2급": 2, "v2": 2, "2등급": 2, "중요": 2, "필수2": 2, "important": 2,
    "3": 3, "3급": 3, "v3": 3, "3등급": 3, "일반": 3, "비필수": 3, "해당없음": 3, "아니오": 3, "n": 3, "no": 3, "-": 3, "normal": 3,
  };
  if (s in map) return { ok: true, value: map[s] };
  const m = s.match(/^(?:v|필수)?([123])(?:급|등급|순위)?$/);
  if (m) return { ok: true, value: Number(m[1]) };
  return { ok: false, reason: "unknown", raw: String(value).trim() };
}

/** 매체 표기 → paper | electronic | av | microfilm | photo | other */
export function readMedia(value) {
  const s = String(value ?? "").trim().toLowerCase().replace(/\s+/g, "");
  if (!s) return null;
  if (/(종이|paper|문서|서류)/.test(s)) return "paper";
  if (/(전자|electronic|digital|디지털|파일|db|데이터|문서파일)/.test(s)) return "electronic";
  if (/(마이크로|micro)/.test(s)) return "microfilm";
  if (/(시청각|영상|음성|av|audio|video|필름|film)/.test(s)) return "av";
  if (/(사진|photo|image|이미지|슬라이드)/.test(s)) return "photo";
  return "other";
}

/** 점검일 표기 → epoch ms (YYYY-MM-DD, YYYY.MM.DD, YYYY/MM/DD, YYYYMMDD, YYYY-MM) */
export function readDate(value) {
  const s = String(value ?? "").trim();
  if (!s) return { ok: false, reason: "empty" };
  const m = s.match(/^(\d{4})[-./년\s]?(\d{1,2})[-./월\s]?(\d{1,2})?일?$/);
  if (!m) return { ok: false, reason: "format", raw: s };
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = m[3] ? Number(m[3]) : 1;
  if (y < 1950 || y > 2100 || mo < 1 || mo > 12 || d < 1 || d > 31) return { ok: false, reason: "format", raw: s };
  return { ok: true, value: Date.parse(`${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}T00:00:00Z`), y, mo, d };
}

export const DAY = 86400000;
export const daysSince = (ms) => Math.round((TODAY - ms) / DAY);

/** 같은 곳인가 — 공백·가운뎃점·괄호를 지우고 비교한다. */
export const siteKey = (v) => String(v ?? "").toLowerCase().replace(/[\s·・.,\-_()]/g, "");
export const idKey = (v) => String(v ?? "").toLowerCase().replace(/\s+/g, "");

export function analyze(text, opts = {}) {
  const parsed = parseTable(text);
  if (!parsed.ok) return parsed;
  const cols = parsed.cols;
  const rto1 = Number(opts.rto1) || 24;
  const rto2 = Number(opts.rto2) || 72;
  const checkDays = Number(opts.checkDays) || 365;
  const missingCols = FIELDS.filter((f) => f.need && !cols[f.key]).map((f) => f.key);

  const issues = [];
  const add = (code, index, field, detail = "") => issues.push({ code, index, field, detail });

  const records = parsed.rows.map((raw, i) => {
    const r = {
      row: raw.row,
      id: cellOf(raw, cols, "id"),
      title: cellOf(raw, cols, "title"),
      vitalRaw: cellOf(raw, cols, "vital"),
      site: cellOf(raw, cols, "site"),
      mediaRaw: cellOf(raw, cols, "media"),
      copy: cellOf(raw, cols, "copy"),
      backupRaw: cellOf(raw, cols, "backup"),
      rtoRaw: cellOf(raw, cols, "rto"),
      checkedRaw: cellOf(raw, cols, "checked"),
      owner: cellOf(raw, cols, "owner"),
      contact: cellOf(raw, cols, "contact"),
      extentRaw: cellOf(raw, cols, "extent"),
      issues: [],
    };
    const mark = (code, field, detail) => { add(code, i, field, detail); r.issues.push(code); };

    if (!r.id) mark("id_blank", "id");
    if (!r.site) mark("site_blank", "site");

    const vital = readVital(r.vitalRaw);
    if (!vital.ok) mark(vital.reason === "empty" ? "vital_missing" : "vital_unknown", "vital", r.vitalRaw);
    r.vital = vital.ok ? vital.value : null;

    r.media = readMedia(r.mediaRaw);
    r.electronic = r.media === "electronic" || r.media === "av";

    const backup = r.backupRaw ? readNumber(r.backupRaw) : { ok: false, reason: "empty" };
    const rto = r.rtoRaw ? readNumber(r.rtoRaw) : { ok: false, reason: "empty" };
    const extent = r.extentRaw ? readNumber(r.extentRaw) : { ok: false, reason: "empty" };
    if (r.backupRaw && !backup.ok) mark("value_bad", "backup", r.backupRaw);
    if (r.rtoRaw && !rto.ok) mark("value_bad", "rto", r.rtoRaw);
    if (r.extentRaw && !extent.ok) mark("value_bad", "extent", r.extentRaw);
    r.backup = backup.ok ? backup.value : null;
    r.rto = rto.ok ? rto.value : null;
    r.extent = extent.ok ? extent.value : null;

    const checked = r.checkedRaw ? readDate(r.checkedRaw) : { ok: false, reason: "empty" };
    if (r.checkedRaw && !checked.ok) mark("date_bad", "checked", r.checkedRaw);
    r.checkedAt = checked.ok ? checked.value : null;
    r.checkedAge = checked.ok ? daysSince(checked.value) : null;
    if (checked.ok && (checked.value > TODAY + DAY || r.checkedAge < 0)) mark("date_future", "checked", r.checkedRaw);

    r.critical = r.vital === 1 || r.vital === 2;
    r.grade1 = r.vital === 1;
    r.hasCopy = Boolean(r.copy);
    r.sameSite = r.hasCopy && siteKey(r.copy) === siteKey(r.site) && siteKey(r.site) !== "";
    r.offSite = r.hasCopy && !r.sameSite;

    // ── S2 이중 보관
    if (r.critical && !r.hasCopy) mark("no_copy", "copy", r.id);
    // ── S3 분리 보관
    if (r.critical && r.sameSite) mark("same_site_copy", "copy", r.copy);
    // ── S4 복구 목표
    if (r.critical) {
      if (r.rto === null) mark("rto_missing", "rto", r.id);
      else if (r.grade1 && r.rto > rto1 * 3) mark("rto_far", "rto", `${r.rto}h`);
      else if (r.grade1 && r.rto > rto1) mark("rto_over", "rto", `${r.rto}h`);
      else if (!r.grade1 && r.rto > rto2) mark("rto_over", "rto", `${r.rto}h`);
      else if (r.rto <= 0) mark("value_bad", "rto", r.rtoRaw);
    }
    // ── S5 점검 주기
    const limit = r.grade1 ? Math.min(checkDays, 180) : r.critical ? checkDays : checkDays * 2;
    if (r.checkedAt === null) mark("check_missing", "checked", r.id);
    else if (r.checkedAge > limit * 2) mark("check_stale", "checked", `${r.checkedAge}d`);
    else if (r.checkedAge > limit) mark("check_due", "checked", `${r.checkedAge}d`);
    // ── S6 매체 위험
    if (r.electronic) {
      if (r.backup === null) mark("backup_missing", "backup", r.id);
      else if (r.backup <= 0) mark("value_bad", "backup", r.backupRaw);
      else if (r.backup > 30) mark("backup_far", "backup", `${r.backup}d`);
      else if (r.backup > 7) mark("backup_wide", "backup", `${r.backup}d`);
    } else if (r.critical && !r.mediaRaw) {
      mark("media_missing", "media", r.id);
    }
    // ── S7 담당·연락
    if (r.critical && !r.owner) mark("owner_missing", "owner", r.id);
    if (r.critical && !r.contact) mark("contact_missing", "contact", r.id);

    r.protected = r.critical && r.offSite && r.rto !== null && r.checkedAt !== null && r.checkedAge <= limit;
    return r;
  });

  // ── S8 대장 정합 — 번호 중복·표기 변이
  const idSeen = new Map();
  for (const r of records) {
    const k = idKey(r.id);
    if (!k) continue;
    if (idSeen.has(k)) {
      add("id_dup", records.indexOf(r), "id", r.id);
      r.issues.push("id_dup");
    } else idSeen.set(k, r);
  }
  const variantGroups = (getter, normKey, code) => {
    const groups = new Map();
    for (const r of records) {
      const v = getter(r);
      if (!v) continue;
      const k = normKey(v);
      if (!groups.has(k)) groups.set(k, new Map());
      const forms = groups.get(k);
      forms.set(String(v).trim(), (forms.get(String(v).trim()) || 0) + 1);
    }
    for (const [, forms] of groups) {
      if (forms.size < 2) continue;
      const first = [...forms.keys()].sort((a, b) => forms.get(b) - forms.get(a) || a.localeCompare(b))[0];
      for (const r of records) {
        const v = getter(r);
        if (!v) continue;
        const form = String(v).trim();
        if (form !== first && forms.has(form)) {
          add(code, records.indexOf(r), code === "site_variant" ? "site" : "vital", form);
          r.issues.push(code);
        }
      }
    }
  };
  variantGroups((r) => r.site, siteKey, "site_variant");
  variantGroups((r) => r.vitalRaw, (v) => String(readVital(v).value ?? v), "label_variant");

  if (missingCols.length) issues.push({ code: "missing_col", index: -1, field: "", detail: missingCols.join(", ") });

  // ── 신호별 점수
  const n = records.length;
  const has = (code) => issues.filter((x) => x.code === code).length;
  const axes = {};

  // S1 필수 지정
  const unknown = records.filter((r) => r.vital === null).length;
  const critical = records.filter((r) => r.critical);
  const concentration = n > 0 ? critical.length / n : 0;
  const everyOneVital = n >= 5 && concentration > 0.8;
  let vitalScore = 20 * (1 - 0.9 * (unknown / Math.max(1, n)));
  if (everyOneVital) vitalScore -= 3;
  axes.vital = round1(Math.max(0, vitalScore));

  // S2 이중 보관 — 필수(1·2등급)만 센다
  const copyW = critical.map((r) => (r.hasCopy ? 0 : 1));
  axes.copy = round1(critical.length ? curve(18, mean(copyW)) : 18);

  // S3 분리 보관 — 복제본이 있어도 같은 곳이면 0
  const sepW = critical.map((r) => (r.hasCopy ? (r.sameSite ? 1 : 0) : 0));
  axes.separation = round1(critical.length ? curve(14, mean(sepW)) : 14);

  // S4 복구 목표
  const rtoW = critical.map((r) => {
    if (r.rto === null) return 1;
    const lim = r.grade1 ? rto1 : rto2;
    if (r.rto <= 0) return 1;
    if (r.rto > lim * 3) return 1;
    if (r.rto > lim) return 0.6;
    return 0;
  });
  axes.rto = round1(critical.length ? curve(12, mean(rtoW), 1.2) : 12);

  // S5 점검 주기 — 모든 기록, 등급별 기준
  const checkW = records.map((r) => {
    const limit = r.grade1 ? Math.min(checkDays, 180) : r.critical ? checkDays : checkDays * 2;
    if (r.checkedAt === null) return r.critical ? 1 : 0.6;
    if (r.checkedAge > limit * 2) return 1;
    if (r.checkedAge > limit) return 0.5;
    return 0;
  });
  axes.check = round1(curve(12, mean(checkW), 1.2));

  // S6 매체 위험 — 전자·시청각만
  const elec = records.filter((r) => r.electronic);
  const mediaW = elec.map((r) => {
    if (r.backup === null) return 1;
    if (r.backup <= 0) return 1;
    if (r.backup > 30) return 1;
    if (r.backup > 7) return 0.6;
    return 0;
  });
  const mediaMiss = records.filter((r) => r.critical && !r.mediaRaw).length;
  axes.media = round1(elec.length ? Math.max(0, curve(10, mean(mediaW), 1.2) - mediaMiss * 0.5) : Math.max(0, 10 - mediaMiss * 0.5));

  // S7 담당·연락
  const ownerW = critical.map((r) => {
    const a = r.owner ? 0 : 0.6;
    const b = r.contact ? 0 : 0.6;
    return Math.min(1, a + b);
  });
  axes.owner = round1(critical.length ? curve(8, mean(ownerW), 1.2) : 8);

  // S8 대장 정합
  const regCount = has("id_dup") + has("site_variant") + has("label_variant") + has("date_bad") + has("date_future") + has("value_bad") + has("id_blank");
  axes.register = round1(Math.max(0, 6 - (regCount * 6) / Math.max(1, n) * 1.6));

  const score = round1(SIGNALS.reduce((sum, s) => sum + axes[s.key], 0));

  // ── 발견 묶음
  const SEVERITY = {
    no_copy: "high", same_site_copy: "high", rto_missing: "high", backup_missing: "high", vital_missing: "high",
    vital_unknown: "high", missing_col: "high",
    rto_over: "med", rto_far: "med", check_missing: "med", check_stale: "med", backup_far: "med",
    owner_missing: "med", contact_missing: "med", id_dup: "med", id_blank: "med", site_blank: "med",
    date_bad: "med", date_future: "med", value_bad: "med", media_missing: "med",
    check_due: "low", backup_wide: "low", site_variant: "low", label_variant: "low",
  };
  const grouped = new Map();
  for (const x of issues) {
    if (!grouped.has(x.code)) grouped.set(x.code, []);
    grouped.get(x.code).push(x);
  }
  const findings = [];
  for (const [code, list] of grouped) {
    const rows = [...new Set(list.filter((x) => x.index >= 0).map((x) => records[x.index].row))];
    findings.push({
      code,
      severity: SEVERITY[code] || "low",
      count: list.length,
      rows,
      data: { n: list.length, sample: list.filter((x) => x.detail).slice(0, 3).map((x) => x.detail) },
    });
  }
  findings.sort((a, b) => {
    const order = { high: 0, med: 1, low: 2 };
    return order[a.severity] - order[b.severity] || b.count - a.count;
  });

  // ── 보관 지도 — 위치(site)별 원본·복제본
  const sites = new Map();
  const touch = (name) => {
    const k = siteKey(name);
    if (!k) return null;
    if (!sites.has(k)) sites.set(k, { key: k, name: String(name).trim(), originals: [], copies: [], forms: new Set() });
    const s = sites.get(k);
    s.forms.add(String(name).trim());
    return s;
  };
  for (const r of records) {
    const s = touch(r.site);
    if (s) s.originals.push(r);
    if (r.copy) {
      const c = touch(r.copy);
      if (c) c.copies.push(r);
    }
  }
  const siteList = [...sites.values()].map((s) => ({
    key: s.key,
    name: [...s.forms].sort((a, b) => a.length - b.length)[0],
    variants: s.forms.size,
    originals: s.originals.length,
    critical: s.originals.filter((r) => r.critical).length,
    grade1: s.originals.filter((r) => r.grade1).length,
    copyHolds: s.copies.length,
    copyCritical: s.copies.filter((r) => r.critical).length,
  })).sort((a, b) => b.critical - a.critical || a.name.localeCompare(b.name));

  // ── 복구 시간 축 — RTO가 있는 기록을 시간 순으로
  const timeline = records
    .filter((r) => r.critical && r.rto !== null && r.rto > 0)
    .map((r) => ({ id: r.id, row: r.row, rto: r.rto, offSite: r.offSite, grade1: r.grade1, media: r.media }))
    .sort((a, b) => a.rto - b.rto);

  // ── 복구 순서 — 필수 등급·RTO·보호 상태로 줄 세운다
  const queue = critical.slice().sort((a, b) => {
    const p1 = a.protected ? 1 : 0;
    const p2 = b.protected ? 1 : 0;
    if (p1 !== p2) return p1 - p2;                       // 미보호가 앞
    if (a.grade1 !== b.grade1) return a.grade1 ? -1 : 1;  // 1등급이 앞
    const c = (r) => (r.hasCopy ? (r.sameSite ? 1 : 2) : 0); // 없음 → 같은 곳 → 다른 곳
    if (c(a) !== c(b)) return c(a) - c(b);
    const t = (r) => (r.rto === null ? 0 : 1);
    if (t(a) !== t(b)) return t(a) - t(b);                // 목표 없음이 앞
    return (a.rto ?? 999) - (b.rto ?? 999) || a.id.localeCompare(b.id);
  });

  const stats = {
    total: n,
    critical: critical.length,
    grade1: records.filter((r) => r.grade1).length,
    protected: critical.filter((r) => r.protected).length,
    noCopy: critical.filter((r) => !r.hasCopy).length,
    sameSite: critical.filter((r) => r.sameSite).length,
    offSite: critical.filter((r) => r.offSite).length,
    rtoMissing: critical.filter((r) => r.rto === null).length,
    checkOverdue: records.filter((r) => r.issues.includes("check_stale") || r.issues.includes("check_missing")).length,
    elecNoBackup: records.filter((r) => r.electronic && r.backup === null).length,
    elec: elec.length,
    sites: siteList.length,
    problems: issues.filter((x) => x.index >= 0).length,
    highCount: findings.filter((f) => f.severity === "high").length,
    medCount: findings.filter((f) => f.severity === "med").length,
    lowCount: findings.filter((f) => f.severity === "low").length,
    extent: round1(records.reduce((a, r) => a + (r.extent || 0), 0)),
    protectionRate: critical.length ? critical.filter((r) => r.protected).length / critical.length : 1,
  };
  const high = stats.highCount;
  const band = score >= 95 && high === 0 ? "ready" : score >= 60 ? "partial" : "poor";

  return {
    ok: true,
    ruleDate: RULE_DATE,
    version: VERSION,
    cols,
    missingCols,
    records,
    axes,
    score,
    grade: gradeOf(score),
    findings,
    sites: siteList,
    timeline,
    queue,
    stats,
    band,
    limits: { rto1, rto2, checkDays },
    fields: FIELDS.map((f) => ({
      key: f.key,
      ko: f.ko,
      en: f.en,
      present: Boolean(cols[f.key]),
      filled: records.filter((r) => String(r[`${f.key}Raw`] ?? "").trim() !== "").length,
      problems: new Set(issues.filter((x) => x.field === f.key).map((x) => x.index)).size,
    })),
  };
}

export function toCsv(result, lang = "ko") {
  const ko = lang !== "en";
  const head = ko
    ? ["행", "기록물번호", "명칭", "필수등급", "보관위치", "매체", "복제본위치", "분리", "복구목표(시간)", "최근점검", "경과(일)", "담당", "연락처", "보호", "지적"]
    : ["Row", "Record no.", "Title", "Vital grade", "Site", "Media", "Copy site", "Separated", "RTO (h)", "Last verified", "Age (days)", "Owner", "Contact", "Protected", "Flags"];
  const yes = ko ? "예" : "yes";
  const no = ko ? "아니오" : "no";
  const lines = [head.join(",")];
  for (const r of result.records) {
    const cells = [
      r.row, r.id, r.title, r.vital ?? "", r.site, r.media ?? "", r.copy,
      r.hasCopy ? (r.offSite ? yes : no) : "", r.rto ?? "", r.checkedRaw, r.checkedAge ?? "",
      r.owner, r.contact, r.protected ? yes : no, r.issues.join(" "),
    ];
    lines.push(cells.map((c) => {
      const str = String(c ?? "");
      return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    }).join(","));
  }
  return "\ufeff" + lines.join("\r\n") + "\r\n";
}
