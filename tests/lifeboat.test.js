/*! Lifeboat 엔진 단위 테스트 — node --test tests/*.test.js */
import test from "node:test";
import assert from "node:assert/strict";
import { analyze, parseTable, readVital, readMedia, readDate, toCsv, gradeOf, siteKey, VERSION } from "../assets/lifeboat.js";
import { sample } from "../data/samples.js";

const ko = (kind) => analyze(sample(kind, "ko"));
const en = (kind) => analyze(sample(kind, "en"));

test("CSV와 TSV를 모두 읽는다", () => {
  const a = parseTable("번호,필수등급,보관위치\nA-1,1,서고\n");
  assert.equal(a.ok, true);
  assert.equal(a.rows.length, 1);
  assert.equal(a.cols.vital.index, 1);
  const b = parseTable("번호\t필수등급\t보관위치\nA-1\t2\t서고\n");
  assert.equal(b.ok, true);
  assert.equal(b.cols.site.index, 2);
});

test("영문 머리글도 같은 열을 찾는다", () => {
  const p = parseTable("Record no.,Title,Vital grade,Holding site,Media,Copy site,Backup every (days),Recovery target (h),Last verified,Owner,Contact,Extent (m)\nX-1,Test,1,Seongnam A,Paper,Osong,,24,2026-11-01,Records,031,1.0\n");
  assert.equal(p.ok, true);
  assert.equal(p.cols.id.index, 0);
  assert.equal(p.cols.site.index, 3);
  assert.equal(p.cols.backup.index, 6);
});

test("필수등급 표기를 1·2·3으로 읽는다", () => {
  assert.equal(readVital("1").value, 1);
  assert.equal(readVital("V1").value, 1);
  assert.equal(readVital("1급").value, 1);
  assert.equal(readVital("핵심").value, 1);
  assert.equal(readVital("중요").value, 2);
  assert.equal(readVital("일반").value, 3);
  assert.equal(readVital("비필수").value, 3);
  assert.equal(readVital("").ok, false);
  assert.equal(readVital("아마도").ok, false);
});

test("매체를 다섯 갈래로 읽는다", () => {
  assert.equal(readMedia("종이"), "paper");
  assert.equal(readMedia("전자"), "electronic");
  assert.equal(readMedia("시청각"), "av");
  assert.equal(readMedia("마이크로필름"), "microfilm");
  assert.equal(readMedia("사진"), "photo");
  assert.equal(readMedia(""), null);
});

test("점검일 형식을 읽고 미래·오류를 가른다", () => {
  assert.equal(readDate("2026-11-18").ok, true);
  assert.equal(readDate("2026.11.18").ok, true);
  assert.equal(readDate("20261118").ok, true);
  assert.equal(readDate("2026-13-01").ok, false);
  assert.equal(readDate("어제").ok, false);
});

test("공백만 다른 같은 위치를 같은 곳으로 본다", () => {
  assert.equal(siteKey("성남서고 A"), siteKey("성남서고A"));
  assert.equal(siteKey("Seongnam A"), siteKey("Seongnam A "));
  assert.notEqual(siteKey("성남서고 A"), siteKey("오송서고"));
});

test("방비된 대장은 100.0 A+", () => {
  const r = ko("ready");
  assert.equal(r.ok, true);
  assert.equal(r.score, 100);
  assert.equal(r.grade, "A+");
  assert.equal(r.findings.length, 0);
  assert.equal(r.stats.critical, 5);
  assert.equal(r.stats.protected, 5);
  assert.equal(r.band, "ready");
});

test("방비 없는 대장은 66.6 D — 복제·목표·백업 결손을 센다", () => {
  const r = ko("urgent");
  assert.equal(r.score, 66.6);
  assert.equal(r.grade, "D");
  assert.equal(r.stats.total, 25);
  assert.equal(r.stats.critical, 21);
  assert.equal(r.stats.grade1, 11);
  assert.equal(r.stats.noCopy, 8);
  assert.equal(r.stats.sameSite, 5);
  assert.equal(r.stats.rtoMissing, 6);
  assert.equal(r.stats.elecNoBackup, 3);
  assert.equal(r.stats.protected, 5);
  assert.equal(r.band, "partial");
});

test("같은 곳 복제본은 이중 보관으로 세지 않는다", () => {
  const csv = "기록물번호,필수등급,보관위치,복제본위치\nA-1,1,성남서고 A,성남서고A\nA-2,1,성남서고 A,오송서고\n";
  const r = analyze(csv);
  assert.equal(r.stats.sameSite, 1);
  assert.equal(r.stats.offSite, 1);
  assert.ok(r.records[0].issues.includes("same_site_copy"));
  assert.ok(!r.records[1].issues.includes("same_site_copy"));
});

test("번호 중복과 표기 변이를 지적으로 남긴다", () => {
  const csv = "기록물번호,필수등급,보관위치\nA-1,1,서고\nA-1,V1,서고\n";
  const r = analyze(csv);
  assert.ok(r.findings.some((f) => f.code === "id_dup"));
  assert.ok(r.findings.some((f) => f.code === "label_variant"));
});

test("한국어와 영어 대장의 판정이 같다", () => {
  const a = ko("urgent");
  const b = en("urgent");
  assert.equal(a.score, b.score);
  assert.deepEqual(a.axes, b.axes);
  assert.equal(a.stats.noCopy, b.stats.noCopy);
});

test("빈 입력과 머리글 없는 입력", () => {
  assert.equal(analyze("").ok, false);
  assert.equal(analyze("").error, "empty");
  assert.equal(analyze("가,나,다\n1,2,3\n").error, "header");
});

test("필수 열이 없으면 missing_col로 알린다", () => {
  const r = analyze("기록물번호,보관위치\nA-1,서고\n");
  assert.ok(r.missingCols.includes("vital"));
  assert.ok(r.findings.some((f) => f.code === "missing_col"));
});

test("복구 대기열은 필수 기록물만, 미보호가 앞선다", () => {
  const r = ko("urgent");
  assert.equal(r.queue.length, r.stats.critical);
  assert.equal(r.queue[0].protected, false);
  assert.equal(r.queue[0].grade1, true);
  assert.equal(r.queue[0].hasCopy, false);
  assert.ok(r.queue.filter((x) => x.protected).length === r.stats.protected);
});

test("CSV 내보내기는 BOM과 전 행을 담는다", () => {
  const r = ko("urgent");
  const csv = toCsv(r, "ko");
  assert.equal(csv.charCodeAt(0), 0xfeff);
  assert.equal(csv.trim().split("\r\n").length, r.records.length + 1);
  assert.ok(csv.includes("HB-001"));
});

test("등급 경계", () => {
  assert.equal(gradeOf(95), "A+");
  assert.equal(gradeOf(94.9), "A");
  assert.equal(gradeOf(60), "D");
  assert.equal(gradeOf(59.9), "F");
  assert.equal(VERSION, "1.0.0");
});
