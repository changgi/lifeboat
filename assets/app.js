/*!
 * app.js — Lifeboat 화면. 셈은 lifeboat.js, 이 파일은 입력·그리기·내보내기만 한다.
 */
import { analyze, toCsv, SIGNALS, FIELDS, VERSION, RULE_DATE } from "./lifeboat.js";
import { sample } from "../data/samples.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const EN = document.documentElement.lang === "en";
const NF = new Intl.NumberFormat(EN ? "en-US" : "ko-KR");

let state = null;
let filter = "all";
let rtoGoal = 24;
let checkDays = 365;

const d1 = (v) => Number(v).toFixed(1);
const pct = (v) => `${Math.round(v * 100)}%`;
const h = (v) => (v === null || v === undefined ? "—" : `${v}h`);

const T = {
  ko: {
    ready: (s) => `기록물 ${NF.format(s.total)}건 · 필수 ${NF.format(s.critical)}건 · 1등급 ${NF.format(s.grade1)}건 · 기준 1등급 ${rtoGoal}h`,
    empty: "대장을 기다리는 중입니다.",
    noDoc: "판정할 대장이 없습니다.",
    badHeader: (h2) => `머리글에서 아는 열을 찾지 못했습니다. 지금 머리글: ${h2 || "없음"}`,
    emptyTable: "표에 읽을 행이 없습니다.",
    missingCols: (c) => `필수 열이 없습니다: ${c}`,
    scoreNote: (v) => `규칙 ${v}`,
    axesNote: (p) => `${p} / 8 신호`,
    sev: { high: "높음", med: "보통", low: "낮음" },
    sevShort: { high: "높음", med: "보통", low: "낮음" },
    noFindings: "기준을 벗어난 기록을 찾지 못했습니다. 남은 것은 사람이 확인할 몫입니다.",
    axes: SIGNALS.reduce((o, s) => ({ ...o, [s.key]: s.ko }), {}),
    gate: {
      ready: "재해가 나도 필수 기록물이 돌아옵니다. 남은 것은 실제 훈련으로 확인하는 일입니다.",
      partial: "복제본과 복구 목표가 일부만 갖춰졌습니다. 한 곳이 잃으면 함께 사라지는 기록이 남아 있습니다.",
      poor: "다른 위치의 복제와 복구 목표가 거의 없습니다. 지금 재해가 나면 되돌릴 수 없는 기록이 많습니다.",
    },
    rank: (r) => `${r}순위`,
    dotNone: "복구 목표 없음",
    mapNote: (n) => `${n}곳`,
    mapHint: (a, b, c) => `다른 위치에 복제가 있는 필수 기록물은 ${a}건, 복제본이 아예 없는 기록물은 ${b}건, 복제본이 같은 위치에 있는 기록물은 ${c}건입니다.`,
    siteVerdict: { both: "복제 보관", origin: "원본만", copy: "복제만", mixed: "혼합" },
    timelineNote: (n) => `${n}건`,
    timelineHint: (n) => `복구 목표가 적힌 필수 기록물 ${n}건을 시간 순으로 놓았습니다. 96시간을 넘는 목표는 오른쪽 끝에 모았습니다.`,
    orderNote: (n) => `${n}건`,
    queue: { yes: "다른 곳", same: "같은 곳", no: "없음" },
    status: { ok: "보호", gap: "미보호" },
    copyDone: "보고 문장을 복사했습니다.",
    copyFail: "복사하지 못했습니다. 문장을 선택해 복사해 주세요.",
    savedMd: "Markdown 파일을 만들었습니다.",
    savedCsv: "CSV 파일을 만들었습니다.",
  },
  en: {
    ready: (s) => `${NF.format(s.total)} records · ${NF.format(s.critical)} vital · ${NF.format(s.grade1)} grade 1 · grade-1 target ${rtoGoal}h`,
    empty: "Waiting for a register.",
    noDoc: "There is no register to judge.",
    badHeader: (h2) => `No known column in the header. Header now: ${h2 || "none"}`,
    emptyTable: "The table has no readable rows.",
    missingCols: (c) => `Required columns are missing: ${c}`,
    scoreNote: (v) => `rules ${v}`,
    axesNote: (p) => `${p} / 8 signals`,
    sev: { high: "High", med: "Medium", low: "Low" },
    sevShort: { high: "high", med: "medium", low: "low" },
    noFindings: "Nothing fell outside the rules. What remains is for people to confirm.",
    axes: SIGNALS.reduce((o, s) => ({ ...o, [s.key]: s.en }), {}),
    gate: {
      ready: "Vital records would come back after a disaster. What is left is to prove it in a real drill.",
      partial: "Copies and recovery targets exist only in part. Records that vanish together with one site remain.",
      poor: "More than half of the vital records have no copy anywhere else. A disaster today would not be reversible.",
    },
    rank: (r) => `#${r}`,
    dotNone: "no recovery target",
    mapNote: (n) => `${n} sites`,
    mapHint: (a, b, c) => `${a} vital records have a copy at another site, ${b} have no copy at all, and ${c} keep their copy at the same site.`,
    siteVerdict: { both: "Holds copies", origin: "Originals only", copy: "Copies only", mixed: "Mixed" },
    timelineNote: (n) => `${n} records`,
    timelineHint: (n) => `${n} vital records with a recovery target, in time order. Targets beyond 96 hours are gathered at the right edge.`,
    orderNote: (n) => `${n} records`,
    queue: { yes: "Elsewhere", same: "Same site", no: "None" },
    status: { ok: "Protected", gap: "Not protected" },
    copyDone: "Report sentences copied.",
    copyFail: "Could not copy. Please select the sentences and copy them.",
    savedMd: "Markdown file created.",
    savedCsv: "CSV file created.",
  },
}[EN ? "en" : "ko"];

/** 발견 코드별 문장 */
const FIND = {
  no_copy: {
    sev: "high",
    ko: { title: "다른 위치에 복제본이 없습니다", text: (n, d) => `필수 ${d.critical}건 가운데 ${n}건이 이 상태입니다. 이 기록이 있는 곳이 잃으면 되살릴 원본이 없습니다.`, fix: "다른 건물의 보존서고나 인증된 외부 보관소로 복제본을 보내고, 복제본 위치를 대장에 적으세요." },
    en: { title: "No copy at another site", text: (n, d) => `${n} of ${d.critical} vital records are in this state. If their site is lost, there is no original to restore from.`, fix: "Send a copy to another building or a certified off-site store, and write that site into the register." },
  },
  same_site_copy: {
    sev: "high",
    ko: { title: "복제본이 원본과 같은 위치입니다", text: (n) => `${n}건은 복제본이 같은 건물(표기만 다른 같은 곳 포함)에 있습니다. 화재·침수 한 번에 원본과 복제본이 함께 사라집니다.`, fix: "같은 서고 안의 사본은 복제로 세지 않습니다. 실제로 떨어진 위치로 옮기세요." },
    en: { title: "The copy sits with the original", text: (n) => `${n} records keep their copy in the same building (including the same place written differently). One fire or flood takes both.`, fix: "A copy inside the same stack room is not a copy. Move it to a genuinely separate site." },
  },
  rto_missing: {
    sev: "high",
    ko: { title: "복구 목표 시간이 없습니다", text: (n) => `필수 ${n}건에 복구 목표가 없습니다. 목표가 없으면 재해 당일 무엇을 먼저 꺼낼지 정할 수 없습니다.`, fix: "1등급은 업무 재개에 필요한 시간을 정해 24시간 안쪽으로, 2등급은 72시간 안쪽으로 적으세요." },
    en: { title: "No recovery target", text: (n) => `${n} vital records have no recovery target. Without one, nobody can decide what to retrieve first on the day.`, fix: "Set grade 1 within 24 hours and grade 2 within 72 hours, based on when work must resume." },
  },
  backup_missing: {
    sev: "high",
    ko: { title: "전자·시청각 기록에 백업 주기가 없습니다", text: (n) => `매체가 전자·시청각인 ${n}건에 백업 주기가 없습니다. 매체 하나가 죽으면 내용이 통째로 사라집니다.`, fix: "일 단위 백업 주기를 정하고, 백업본의 위치와 복원 시험 결과를 대장에 남기세요." },
    en: { title: "No backup cycle for electronic or AV records", text: (n) => `${n} records on electronic or AV media have no backup cycle. When the carrier dies, the content goes with it.`, fix: "Set a backup cycle in days and record where the backup lives and when restore was last tested." },
  },
  vital_missing: {
    sev: "high",
    ko: { title: "필수등급이 비어 있습니다", text: (n) => `${n}건에 등급이 없습니다. 등급이 없으면 보호 대상으로 세지 못합니다.`, fix: "1·2·3 가운데 하나로 등급을 정하세요. 판단이 서지 않으면 일단 3으로 두고 검토 일자를 적으세요." },
    en: { title: "Vital grade is blank", text: (n) => `${n} records have no grade. Without a grade they cannot count as protected.`, fix: "Choose 1, 2 or 3. If you cannot decide yet, mark 3 and note a review date." },
  },
  vital_unknown: {
    sev: "high",
    ko: { title: "필수등급을 알아볼 수 없습니다", text: (n, d) => `${n}건의 등급 표기를 읽지 못했습니다(${d.sample.join(", ")}).`, fix: "1·2·3, 또는 핵심·중요·일반으로 통일하세요." },
    en: { title: "Vital grade cannot be read", text: (n, d) => `${n} records carry a grade this tool cannot read (${d.sample.join(", ")}).`, fix: "Use 1, 2, 3 only, or one word for each level." },
  },
  missing_col: {
    sev: "high",
    ko: { title: "필수 열이 빠졌습니다", text: (n, d) => `대장에 ${d.sample.join(", ")} 열이 없습니다. 이 열 없이는 해당 신호를 계산하지 못했습니다.`, fix: "머리글을 확인하고 빠진 열을 채워 다시 넣으세요." },
    en: { title: "A required column is missing", text: (n, d) => `The register has no ${d.sample.join(", ")} column. Those signals could not be calculated.`, fix: "Check the header, add the missing column, and run again." },
  },
  rto_over: {
    sev: "med",
    ko: { title: "복구 목표가 기준을 넘습니다", text: (n, d) => `${n}건의 복구 목표가 기준(1등급 ${d.rto1}시간·2등급 ${d.rto2}시간)을 넘습니다.`, fix: "목표를 당기거나, 그 시간을 감당할 복제본·절차를 함께 적으세요." },
    en: { title: "Recovery target is beyond the rule", text: (n, d) => `${n} records aim beyond the rule (grade 1 ${d.rto1}h, grade 2 ${d.rto2}h).`, fix: "Tighten the target, or record the copy and procedure that make the longer time survivable." },
  },
  rto_far: {
    sev: "med",
    ko: { title: "복구 목표가 사실상 없습니다", text: (n) => `${n}건의 복구 목표가 기준의 세 배를 넘습니다. 재해 당일 순서를 정하는 데 쓰기 어렵습니다.`, fix: "1등급은 24시간, 길어도 72시간 안쪽으로 다시 정하세요." },
    en: { title: "Recovery target is effectively absent", text: (n) => `${n} records aim beyond three times the rule. They cannot order work on the day.`, fix: "Reset grade 1 within 24 hours, and no longer than 72 hours." },
  },
  check_missing: {
    sev: "med",
    ko: { title: "점검한 날이 없습니다", text: (n) => `${n}건은 복제본과 복구 가능성을 확인한 기록이 없습니다. 대장에 적힌 보호가 실제로 있는지 알 수 없습니다.`, fix: "복제본을 실제로 열어 보고 확인한 날짜를 적으세요." },
    en: { title: "Never verified", text: (n) => `${n} records have no date on which the copy or restore was checked. Whether the protection exists is unknown.`, fix: "Open the copy, check it, and write the date into the register." },
  },
  check_stale: {
    sev: "med",
    ko: { title: "점검이 오래되었습니다", text: (n, d) => `${n}건의 최근 점검이 기준(1등급 180일·보통 ${d.checkDays}일)을 넘었습니다.`, fix: "이번 분기 점검 목록에 넣고, 복원 시험 결과를 남기세요." },
    en: { title: "Verification is stale", text: (n, d) => `${n} records were last checked beyond the rule (grade 1: 180 days, otherwise ${d.checkDays} days).`, fix: "Put them on this quarter's check list and record the restore test." },
  },
  check_due: {
    sev: "low",
    ko: { title: "점검 기한이 지났습니다", text: (n) => `${n}건이 기준을 조금 넘겼습니다.`, fix: "다음 점검 일정에 넣으세요." },
    en: { title: "Verification is due", text: (n) => `${n} records passed the rule only slightly.`, fix: "Add them to the next check round." },
  },
  backup_far: {
    sev: "med",
    ko: { title: "백업 간격이 너무 깁니다", text: (n) => `${n}건의 백업 주기가 30일을 넘습니다. 한 달치가 매체와 함께 사라질 수 있습니다.`, fix: "7일 안쪽으로 줄이고, 백업본을 다른 위치에 두세요." },
    en: { title: "Backup interval is too long", text: (n) => `${n} records are backed up less often than every 30 days. A month could vanish with the carrier.`, fix: "Bring it within 7 days and keep the backup at another site." },
  },
  backup_wide: {
    sev: "low",
    ko: { title: "백업 간격이 주 단위를 넘습니다", text: (n) => `${n}건의 백업 주기가 7일을 넘습니다.`, fix: "업무 중요도에 따라 주 단위 백업을 검토하세요." },
    en: { title: "Backup interval is wider than a week", text: (n) => `${n} records are backed up less often than weekly.`, fix: "Consider weekly backups according to business need." },
  },
  owner_missing: {
    sev: "med",
    ko: { title: "담당이 없습니다", text: (n) => `필수 ${n}건에 담당 부서·사람이 없습니다. 재해 당일 누구에게 물을지 정해지지 않았습니다.`, fix: "부서 단위라도 담당을 적고, 대체 담당을 함께 정하세요." },
    en: { title: "No owner", text: (n) => `${n} vital records have no owning team or person. On the day, nobody knows whom to ask.`, fix: "Name an owner, even a team, and a deputy." },
  },
  contact_missing: {
    sev: "med",
    ko: { title: "연락처가 없습니다", text: (n) => `${n}건에 연락처가 없습니다. 재해 당일 대장이 있어도 사람을 부를 수 없습니다.`, fix: "부서 대표 번호라도 적으세요. 개인 번호는 대장에 남기지 않아도 됩니다." },
    en: { title: "No contact", text: (n) => `${n} records have no contact. On the day the register exists but no one can be called.`, fix: "Record a team number at least; personal numbers can stay out of the register." },
  },
  id_dup: {
    sev: "med",
    ko: { title: "기록물번호가 겹칩니다", text: (n) => `${n}건의 번호가 다른 행과 같습니다. 복구 대기열에서 두 건이 한 건으로 보일 수 있습니다.`, fix: "번호를 고유하게 다시 매기고, 이관·중복본은 별도 표시를 쓰세요." },
    en: { title: "Duplicate record numbers", text: (n) => `${n} records repeat a number used on another row. Two records can look like one in the queue.`, fix: "Make numbers unique; mark transfers and duplicates separately." },
  },
  id_blank: {
    sev: "med",
    ko: { title: "기록물번호가 비었습니다", text: (n) => `${n}건에 번호가 없습니다.`, fix: "번호를 채우세요. 번호 없는 기록은 대기열에서 가리킬 수 없습니다." },
    en: { title: "Record number is blank", text: (n) => `${n} records have no number.`, fix: "Fill the number; a record without one cannot be pointed to in the queue." },
  },
  site_blank: {
    sev: "med",
    ko: { title: "보관위치가 비었습니다", text: (n) => `${n}건에 보관위치가 없습니다. 어디서 꺼낼지 알 수 없습니다.`, fix: "서고·선반 단위로 위치를 적으세요." },
    en: { title: "Holding site is blank", text: (n) => `${n} records have no site. Nobody knows where to retrieve them.`, fix: "Record the site down to the stack or shelf." },
  },
  media_missing: {
    sev: "med",
    ko: { title: "매체를 알 수 없습니다", text: (n) => `필수 ${n}건에 매체가 없어 전자 기록인지 종이인지 가르지 못했습니다.`, fix: "매체를 적으세요. 전자라면 백업 주기까지 함께 적어야 합니다." },
    en: { title: "Medium is unknown", text: (n) => `${n} vital records have no medium, so electronic and paper cannot be told apart.`, fix: "Record the medium; if electronic, add the backup cycle too." },
  },
  date_bad: {
    sev: "med",
    ko: { title: "날짜를 읽지 못했습니다", text: (n, d) => `${n}건의 최근점검 날짜 형식을 읽지 못했습니다(${d.sample.join(", ")}).`, fix: "YYYY-MM-DD로 통일하세요." },
    en: { title: "A date cannot be read", text: (n, d) => `${n} last-verified dates are in a format this tool cannot read (${d.sample.join(", ")}).`, fix: "Use YYYY-MM-DD throughout." },
  },
  date_future: {
    sev: "med",
    ko: { title: "점검일이 미래입니다", text: (n) => `${n}건의 점검일이 기준일(2026-12-09)보다 뒤입니다. 아직 하지 않은 점검을 적은 것으로 보입니다.`, fix: "실제로 점검한 날짜로 고치세요." },
    en: { title: "Verification date is in the future", text: (n) => `${n} dates fall after the rule date (2026-12-09). They record a check that has not happened.`, fix: "Replace them with the date the check actually took place." },
  },
  value_bad: {
    sev: "med",
    ko: { title: "숫자로 읽을 수 없는 값이 있습니다", text: (n, d) => `${n}건의 백업주기·복구목표·규모 값에 숫자가 아닌 글자가 섞였습니다(${d.sample.join(", ")}).`, fix: "단위를 빼고 숫자만 적으세요. 단위는 머리글에 있습니다." },
    en: { title: "A value is not a number", text: (n, d) => `${n} backup, target or extent cells carry text besides a number (${d.sample.join(", ")}).`, fix: "Keep the cell to a number; the unit belongs in the header." },
  },
  site_variant: {
    sev: "low",
    ko: { title: "위치 표기가 섞였습니다", text: (n, d) => `같은 곳을 다르게 적은 행이 ${n}건 있습니다(${d.sample.join(", ")}). 같은 곳인지 판정이 흔들립니다.`, fix: "위치 이름을 한 가지로 통일하세요." },
    en: { title: "Site names are written inconsistently", text: (n, d) => `${n} rows write the same place differently (${d.sample.join(", ")}). Judging whether two copies share a site becomes unreliable.`, fix: "Use one spelling for each site." },
  },
  label_variant: {
    sev: "low",
    ko: { title: "등급 표기가 섞였습니다", text: (n) => `같은 등급을 다른 방식으로 적은 행이 ${n}건 있습니다(예: 1 / V1 / 핵심).`, fix: "한 가지 표기로 통일하세요." },
    en: { title: "Grade labels are mixed", text: (n) => `${n} rows write the same grade differently (1 / V1 / essential).`, fix: "Choose one notation." },
  },
};

const sevOf = (code) => (FIND[code] ? FIND[code].sev : "low");
const F = (code, key) => (FIND[code] ? FIND[code][EN ? "en" : "ko"][key] : "");

function setStatus(text) {
  const el = $("#input-status");
  if (el) el.textContent = text;
}

function render(result) {
  const s = result.stats;
  $("#input-status").textContent = T.ready(s);
  $("#score").textContent = d1(result.score);
  $("#grade").textContent = result.grade;
  $("#score-note").textContent = T.scoreNote(VERSION);
  $("#gate").textContent = T.gate[result.band];

  const bySev = (k) => result.findings.filter((f) => f.severity === k).length;
  $("#c-high").textContent = NF.format(bySev("high"));
  $("#c-med").textContent = NF.format(bySev("med"));
  $("#c-low").textContent = NF.format(bySev("low"));
  $("#k-critical").textContent = NF.format(s.critical);
  $("#k-protected").textContent = NF.format(s.protected);
  $("#k-nocopy").textContent = NF.format(s.noCopy);

  const full = SIGNALS.filter((x) => Math.round(result.axes[x.key]) === x.max).length;
  $("#axes-note").textContent = T.axesNote(full);

  const bars = $("#axis-bars");
  bars.innerHTML = "";
  for (const sig of SIGNALS) {
    const val = result.axes[sig.key];
    const li = document.createElement("div");
    li.className = "axis";
    li.dataset.q = val / sig.max >= 0.85 ? "ok" : val / sig.max >= 0.6 ? "mid" : "low";
    li.innerHTML = `<span class="axis__name">${T.axes[sig.key]}</span>
      <span class="axis__track"><i style="width:${Math.max(0, Math.min(100, (val / sig.max) * 100)).toFixed(1)}%"></i></span>
      <span class="axis__val">${d1(val)}<small>/${sig.max}</small></span>`;
    bars.appendChild(li);
  }

  renderFindings(result);
  renderSites(result);
  renderTimeline(result);
  renderQueue(result);
  renderFixes(result);
  renderReport(result);
}

function renderFindings(result) {
  const list = $("#findings");
  list.innerHTML = "";
  const items = result.findings.filter((f) => filter === "all" || f.severity === filter);
  if (!items.length) {
    const li = document.createElement("li");
    li.className = "finding finding--empty";
    li.textContent = T.noFindings;
    list.appendChild(li);
    return;
  }
  for (const f of items) {
    const li = document.createElement("li");
    li.dataset.sev = f.severity;
    const rows = f.rows.length ? (EN ? `row ${f.rows.slice(0, 4).join(", ")}${f.rows.length > 4 ? ` +${f.rows.length - 4}` : ""}` : `행 ${f.rows.slice(0, 4).join(", ")}${f.rows.length > 4 ? ` 외 ${f.rows.length - 4}` : ""}`) : "";
    const sig = SIGNALS.find((x) => x.key === signalFor(f.code));
    li.innerHTML = `
      <span class="sev">${T.sevShort[f.severity]}</span>
      <div class="finding__body">
        <div class="finding__head">
          <code class="finding__code">${sig ? T.axes[sig.key] : "—"}</code>
          <b class="finding__title">${F(f.code, "title")}</b>
          <span class="finding__line">${rows}</span>
        </div>
        <p class="finding__text">${F(f.code, "text")(f.count, { ...result.stats, ...result.limits, sample: f.data.sample.length ? f.data.sample : f.rows.slice(0, 3) })}</p>
        <p class="finding__fix">${F(f.code, "fix")}</p>
      </div>`;
    list.appendChild(li);
  }
}

function signalFor(code) {
  if (["vital_missing", "vital_unknown", "label_variant", "missing_col"].includes(code)) return "vital";
  if (["no_copy", "same_site_copy"].includes(code)) return "copy";
  if (["rto_missing", "rto_over", "rto_far", "value_bad"].includes(code)) return "rto";
  if (["check_missing", "check_stale", "check_due", "date_bad", "date_future"].includes(code)) return "check";
  if (["backup_missing", "backup_far", "backup_wide", "media_missing"].includes(code)) return "media";
  if (["owner_missing", "contact_missing"].includes(code)) return "owner";
  if (["id_dup", "id_blank", "site_blank", "site_variant"].includes(code)) return "register";
  return "";
}

function renderSites(result) {
  const body = $("#site-table tbody");
  body.innerHTML = "";
  for (const site of result.sites) {
    const verdict = site.copyHolds > 0 ? (site.originals > 0 ? T.siteVerdict.mixed : T.siteVerdict.copy) : T.siteVerdict.origin;
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${site.name}</td><td>${NF.format(site.originals)}</td><td>${NF.format(site.critical)}</td>
      <td>${NF.format(site.grade1)}</td><td>${NF.format(site.copyCritical)}</td><td>${verdict}</td>`;
    body.appendChild(tr);
  }
  $("#map-note").textContent = T.mapNote(result.sites.length);
  $("#map-hint").textContent = T.mapHint(result.stats.offSite, result.stats.noCopy, result.stats.sameSite);
}

function renderTimeline(result) {
  const box = $("#timeline");
  box.innerHTML = "";
  const max = 96;
  const ticks = [0, 12, 24, 48, 72, 96];
  for (const t of ticks) {
    const el = document.createElement("span");
    el.className = "lb-tick";
    el.style.left = `${(t / max) * 100}%`;
    el.innerHTML = `<i></i><b>${t}${t === max ? "+" : ""}</b>`;
    box.appendChild(el);
  }
  const lanes = new Map();
  for (const item of result.timeline) {
    const pos = Math.min(item.rto, max) / max;
    const laneKey = Math.round(pos * 40);
    const lane = lanes.get(laneKey) || 0;
    lanes.set(laneKey, lane + 1);
    const dot = document.createElement("span");
    dot.className = "lb-dot";
    dot.dataset.k = item.offSite ? "safe" : "risky";
    dot.style.left = `${pos * 100}%`;
    dot.style.top = `${8 + lane * 15}px`;
    dot.textContent = "";
    box.appendChild(dot);
  }
  const noRto = result.stats.rtoMissing;
  $("#timeline-note").textContent = T.timelineNote(result.timeline.length);
  $("#timeline-hint").textContent = noRto
    ? `${T.timelineHint(result.timeline.length)} ${EN ? `${noRto} vital records have no target and are not on the axis.` : `복구 목표가 없는 ${noRto}건은 축에 놓지 못했습니다.`}`
    : T.timelineHint(result.timeline.length);
}

function renderQueue(result) {
  const body = $("#queue-table tbody");
  body.innerHTML = "";
  result.queue.forEach((r, i) => {
    const copy = r.hasCopy ? (r.offSite ? T.queue.yes : T.queue.same) : T.queue.no;
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${i + 1}</td><td>${r.id || "—"}</td><td>${r.title || "—"}</td><td>${r.vital ?? "—"}</td>
      <td>${h(r.rto)}</td><td>${copy}</td><td>${r.checkedRaw || "—"}</td>
      <td><span class="pill" data-k="${r.protected ? "ok" : "gap"}">${r.protected ? T.status.ok : T.status.gap}</span></td>`;
    body.appendChild(tr);
  });
  $("#order-note").textContent = T.orderNote(result.queue.length);
}

function renderFixes(result) {
  const box = $("#fix-cards");
  box.innerHTML = "";
  const lost = SIGNALS.map((s) => ({ ...s, lost: s.max - result.axes[s.key] })).sort((a, b) => b.lost - a.lost).slice(0, 3);
  const hints = {
    vital: EN ? "Give every record a grade; a register where everything is vital has chosen nothing." : "모든 기록에 등급을 주세요. 전부 필수인 대장은 아무것도 고르지 않은 대장입니다.",
    copy: EN ? "Move a copy to another building and write that site in." : "복제본을 다른 건물로 보내고 그 위치를 대장에 적으세요.",
    separation: EN ? "A copy in the same stack room is not a copy." : "같은 서고 안의 사본은 복제가 아닙니다.",
    rto: EN ? "Set grade 1 within 24 hours, grade 2 within 72." : "1등급 24시간, 2등급 72시간으로 목표를 정하세요.",
    check: EN ? "Open the copy and record the date you checked it." : "복제본을 열어 확인한 날짜를 적으세요.",
    media: EN ? "Set a backup cycle for every electronic and AV record." : "전자·시청각 기록마다 백업 주기를 정하세요.",
    owner: EN ? "Name an owner and a contact for each vital record." : "필수 기록물마다 담당과 연락처를 정하세요.",
    register: EN ? "Make numbers unique and one spelling per field." : "번호를 고유하게, 표기는 한 가지로 통일하세요.",
  };
  lost.forEach((s, i) => {
    const card = document.createElement("div");
    card.className = "fixcard";
    card.innerHTML = `<span class="fixcard__rank">${T.rank(i + 1)}</span>
      <h3>${T.axes[s.key]}</h3>
      <p>${hints[s.key] || ""}</p>
      <span class="fixcard__lost">${EN ? `${d1(s.lost)} of ${s.max} points lost` : `${s.max}점 중 ${d1(s.lost)}점 잃음`}</span>`;
    box.appendChild(card);
  });
}

function reportLines(result) {
  const s = result.stats;
  const L = EN ? [
    `${s.total} records, of which ${s.critical} are vital and ${s.grade1} are grade 1. The disaster-readiness score is ${d1(result.score)} out of 100 (${result.grade}).`,
    `Of the ${s.critical} vital records, ${s.noCopy} have no copy at another site and ${s.sameSite} keep their copy at the same site, so ${s.noCopy + s.sameSite} would vanish with one site.`,
    `${s.rtoMissing} vital records have no recovery target; the rule is ${result.limits.rto1}h for grade 1 and ${result.limits.rto2}h for grade 2.`,
    `${s.checkOverdue} of ${s.total} records have never been verified or are past the check rule.`,
    `${s.elecNoBackup} of ${s.elec} electronic or AV records have no backup cycle.`,
    `${s.critical - s.protected} vital records are not protected in the sense of the rule (copy elsewhere, target, and a recent check).`,
    `This judgement used only what the register states; building services, the physical state of copies and the real response time of staff were not observed.`,
  ] : [
    `기록물 ${NF.format(s.total)}건 가운데 필수 ${NF.format(s.critical)}건, 1등급 ${NF.format(s.grade1)}건입니다. 재해 대비 정합 점수는 100점 만점에 ${d1(result.score)}점(${result.grade})입니다.`,
    `필수 ${NF.format(s.critical)}건 중 다른 위치에 복제본이 없는 것이 ${NF.format(s.noCopy)}건, 복제본이 같은 위치에 있는 것이 ${NF.format(s.sameSite)}건입니다. 한 곳이 잃으면 ${NF.format(s.noCopy + s.sameSite)}건이 함께 사라집니다.`,
    `복구 목표가 없는 필수 기록물이 ${NF.format(s.rtoMissing)}건입니다. 기준은 1등급 ${result.limits.rto1}시간, 2등급 ${result.limits.rto2}시간입니다.`,
    `전체 ${NF.format(s.total)}건 가운데 ${NF.format(s.checkOverdue)}건은 점검한 날이 없거나 점검 기준을 넘겼습니다.`,
    `전자·시청각 기록 ${NF.format(s.elec)}건 가운데 ${NF.format(s.elecNoBackup)}건에 백업 주기가 없습니다.`,
    `규칙이 뜻하는 보호(다른 위치 복제·복구 목표·최근 점검)를 모두 갖춘 필수 기록물은 ${NF.format(s.protected)}건이고, 나머지 ${NF.format(s.critical - s.protected)}건은 미보호입니다.`,
    `이 판정은 대장에 적힌 것만으로 계산했습니다. 서고 설비, 복제본의 물리적 상태, 직원의 실제 대응 시간은 보지 못했습니다.`,
  ];
  return L;
}

function renderReport(result) {
  const ol = $("#report-body");
  ol.innerHTML = "";
  for (const line of reportLines(result)) {
    const li = document.createElement("li");
    li.textContent = line;
    ol.appendChild(li);
  }
}

function message(text) {
  $("#report-status").textContent = text;
}

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function run(text) {
  const result = analyze(text, { rto1: rtoGoal, checkDays });
  if (!result.ok) {
    setStatus(result.error === "header" ? T.badHeader((result.header || []).join(", ")) : T.emptyTable);
    return null;
  }
  state = result;
  render(result);
  return result;
}

function currentText() {
  return $("#doc-text").value;
}

function loadSample(kind) {
  $("#doc-text").value = sample(kind, EN ? "en" : "ko");
  rtoGoal = Number($("#rto-select").value) || 24;
  checkDays = Number($("#check-select").value) || 365;
  run(currentText());
}

function init() {
  $("#sample-urgent").addEventListener("click", () => {
    loadSample("urgent");
    $("#scorecard").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $("#sample-urgent-2").addEventListener("click", () => loadSample("urgent"));
  $("#sample-ready").addEventListener("click", () => loadSample("ready"));
  $("#run-btn").addEventListener("click", () => {
    const r = run(currentText());
    if (r) $("#scorecard").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $("#clear-btn").addEventListener("click", () => {
    $("#doc-text").value = "";
    state = null;
    setStatus(T.empty);
  });
  $("#file-input").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const text = await file.text();
    $("#doc-text").value = text;
    run(text);
  });
  $("#rto-select").addEventListener("change", () => {
    rtoGoal = Number($("#rto-select").value) || 24;
    if (state) run(currentText());
  });
  $("#check-select").addEventListener("change", () => {
    checkDays = Number($("#check-select").value) || 365;
    if (state) run(currentText());
  });
  $$(".seg").forEach((b) => b.addEventListener("click", () => {
    filter = b.dataset.sev;
    $$(".seg").forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
    if (state) renderFindings(state);
  }));
  $("#copy-report").addEventListener("click", async () => {
    if (!state) return;
    try {
      await navigator.clipboard.writeText(reportLines(state).join("\n"));
      message(T.copyDone);
    } catch {
      message(T.copyFail);
    }
  });
  $("#export-md").addEventListener("click", () => {
    if (!state) return;
    download("lifeboat-report.md", toMarkdown(state), "text/markdown;charset=utf-8");
    message(T.savedMd);
  });
  $("#export-csv").addEventListener("click", () => {
    if (!state) return;
    download("lifeboat-register.csv", toCsv(state, EN ? "en" : "ko"), "text/csv;charset=utf-8");
    message(T.savedCsv);
  });
  $("#print-report").addEventListener("click", () => window.print());

  // 표본을 바로 판정해 화면을 채운다 (빈 화면으로 두지 않는다)
  loadSample("urgent");
}

function toMarkdown(result) {
  const s = result.stats;
  const lines = [];
  lines.push(`# ${EN ? "Lifeboat — disaster-readiness verdict" : "Lifeboat — 재해 대비 판정"}`);
  lines.push("");
  lines.push(`- ${EN ? "Rule" : "규칙"} ${VERSION} · ${RULE_DATE}`);
  lines.push(`- ${EN ? "Records" : "기록물"} ${s.total} · ${EN ? "vital" : "필수"} ${s.critical} · ${EN ? "grade 1" : "1등급"} ${s.grade1}`);
  lines.push(`- ${EN ? "Score" : "점수"} **${d1(result.score)} / 100 (${result.grade})**`);
  lines.push("");
  lines.push(`## ${EN ? "Signals" : "여덟 신호"}`);
  for (const sig of SIGNALS) lines.push(`- ${T.axes[sig.key]}: ${d1(result.axes[sig.key])} / ${sig.max}`);
  lines.push("");
  lines.push(`## ${EN ? "Findings" : "발견한 것"}`);
  for (const f of result.findings) lines.push(`- [${T.sevShort[f.severity]}] ${F(f.code, "title")} — ${f.count}`);
  lines.push("");
  lines.push(`## ${EN ? "Report" : "보고"}`);
  for (const line of reportLines(result)) lines.push(`- ${line}`);
  return lines.join("\n") + "\n";
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();

export { run, currentText };
