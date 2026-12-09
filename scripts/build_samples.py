#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""표본 대장 두 벌을 만든다 — 재해에 취약한 대장 / 방비된 대장.

같은 값을 한국어·영어 머리글로 두 번 쓴다(판정은 언어와 무관하게 같다).
기관·서고·기록물은 모두 가상(한빛기록원 성남분원)이며, 사람 이름은 쓰지 않는다.

실행: python3 scripts/build_samples.py
"""
from __future__ import annotations

import csv
import io
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
DATA = ROOT / "data"

KO_HEAD = ["기록물번호", "명칭", "필수등급", "보관위치", "매체", "복제본위치", "백업주기(일)", "복구목표(시간)", "최근점검", "담당", "연락처", "규모(m)"]
EN_HEAD = ["Record no.", "Title", "Vital grade", "Holding site", "Media", "Copy site", "Backup every (days)", "Recovery target (h)", "Last verified", "Owner", "Contact", "Extent (m)"]

# (번호, 명칭, 등급, 위치, 매체, 복제본, 백업주기, RTO, 최근점검, 담당, 연락처, 규모)
BUSY = [
    ("HB-001", "이사회 회의록 1998–2012", "1", "성남서고 A", "종이", "오송서고", "", "12", "2026-11-18", "기록관리과", "031-000-0001", "4.2"),
    ("HB-002", "직원 인사기록 카드", "1", "성남서고 A", "종이", "성남서고A", "", "48", "2026-02-10", "인사과", "031-000-0002", "6.0"),
    ("HB-003", "예산 편성 근거 문서 2005–2025", "1", "성남서고 B", "종이", "", "", "", "2024-06-30", "", "", "9.5"),
    ("HB-004", "전자문서시스템 이관 패키지", "1", "전산실", "전자", "대전기록관", "30", "", "2025-12-01", "정보화팀", "031-000-0004", "0.4"),
    ("HB-005", "기관 연혁·조직 변천 자료", "2", "성남서고 B", "종이", "", "", "72", "2026-09-12", "기록관리과", "031-000-0001", "1.8"),
    ("HB-006", "주요 사업 계약서 원본", "1", "성남서고 C", "종이", "", "", "24", "2026-11-30", "계약과", "031-000-0006", "3.1"),
    ("HB-007", "기관 홍보 영상 마스터", "2", "미디어실", "시청각", "대전기록관", "", "96", "2023-10-05", "홍보팀", "031-000-0007", "0.2"),
    ("HB-008", "감사 결과 보고서 2010–2025", "1", "성남서고 C", "종이", "성남서고 C", "", "24", "2026-08-20", "감사과", "", "5.4"),
    ("HB-009", "보존대상 사진 원판", "2", "수장고", "사진", "수장고", "", "", "2025-04-11", "보존팀", "031-000-0009", "0.8"),
    ("HB-010", "퇴직자 급여 대장", "3", "성남서고 A", "종이", "", "", "", "2025-01-15", "", "", "2.0"),
    ("HB-011", "민원 처리 대장 2018–2024", "3", "성남서고 B", "종이", "", "", "", "", "민원과", "031-000-0011", "3.8"),
    ("HB-012", "시설 도면·안전 점검 기록", "2", "성남서고 C", "종이", "", "", "72", "2026-10-02", "", "031-000-0012", "2.6"),
    ("HB-013", "기록물 이관 대장", "2", "전산실", "전자", "대전기록관", "7", "48", "2026-11-05", "기록관리과", "031-000-0001", "0.1"),
    ("HB-014", "주요 위원회 회의 속기록", "1", "성남서고 A", "종이", "오송서고", "", "", "2026-06-01", "운영과", "031-000-0014", "4.0"),
    ("HB-015", "법령·규정 원문 철", "2", "성남서고 B", "종이", "성남서고 B", "", "72", "2026-09-30", "법무과", "031-000-0015", "1.2"),
    ("HB-016", "기관 정보시스템 백업 파일", "1", "전산실", "전자", "", "", "", "2026-02-01", "정보화팀", "", "2.4"),
    ("HB-017", "국외 교류 기록 2001–2019", "3", "성남서고 C", "종이", "", "", "", "2024-03-03", "", "", "1.6"),
    ("HB-018", "재난 대응 훈련 기록", "2", "성남서고 A", "종이", "성남서고 A", "", "72", "2026-11-20", "안전과", "", "0.9"),
    ("HB-025", "웹 기록물 수집 패키지", "2", "전산실", "전자", "", "", "", "2025-03-14", "정보화팀", "031-000-0004", "0.2"),
    ("HB-019", "장기보존 전자기록 마이그레이션 결과", "1", "전산실", "전자", "대전기록관", "1", "8", "2026-11-28", "정보화팀", "031-000-0004", "0.3"),
    ("HB-00 6", "주요 사업 계약서 원본(중복)", "1", "성남서고 C", "종이", "", "", "24", "2026-11-30", "계약과", "031-000-0006", "3.1"),
    ("HB-021", "간행물·발간물 철", "3", "성남서고 B", "종이", "", "", "", "2026-05-05", "도서실", "031-000-0021", "2.2"),
    ("HB-022", "인사 발령 대장", "핵심", "성남서고 A", "종이", "오송서고", "", "24", "2026-11-25", "인사과", "031-000-0002", "1.1"),
    ("HB-023", "예산 집행 전표 2020–2025", "2", "성남서고 C", "종이", "오송서고", "", "72", "2026-12-20", "재무과", "031-000-0023", "3.3"),
    ("HB-024", "기관 백서 원고·사진", "2", "성남서고 B", "종이", "", "", "72", "2026-10-10", "기획과", "031-000-0024", "1.4"),
]

CLEAN = [
    ("HB-101", "이사회 회의록 2015–2025", "1", "성남서고 A", "종이", "오송서고", "", "12", "2026-11-18", "기록관리과", "031-000-0101", "4.2"),
    ("HB-102", "핵심 정책 결정 문서", "1", "성남서고 A", "종이", "오송서고", "", "24", "2026-11-20", "기획과", "031-000-0102", "3.0"),
    ("HB-103", "전자문서 이관 패키지", "1", "전산실", "전자", "대전기록관", "7", "12", "2026-11-28", "정보화팀", "031-000-0103", "0.4"),
    ("HB-104", "주요 사업 계약서", "2", "성남서고 B", "종이", "오송서고", "", "48", "2026-10-02", "계약과", "031-000-0104", "2.1"),
    ("HB-105", "기관 연혁 자료", "2", "성남서고 B", "종이", "오송서고", "", "72", "2026-09-12", "기록관리과", "031-000-0105", "1.8"),
    ("HB-106", "민원 처리 대장", "3", "성남서고 C", "종이", "", "", "", "2026-06-30", "민원과", "031-000-0106", "3.8"),
    ("HB-107", "간행물 철", "3", "성남서고 C", "종이", "", "", "", "2026-05-05", "도서실", "031-000-0107", "2.2"),
    ("HB-108", "훈련·교육 기록", "3", "성남서고 C", "종이", "", "", "", "2026-07-11", "교육팀", "031-000-0108", "0.9"),
    ("HB-109", "시설 점검 일지", "3", "성남서고 C", "종이", "", "", "", "2026-08-01", "시설과", "031-000-0109", "0.6"),
    ("HB-110", "홍보 사진 아카이브", "3", "미디어실", "사진", "", "", "", "2026-04-20", "홍보팀", "031-000-0110", "0.5"),
]


def write_csv(path: pathlib.Path, head, rows) -> None:
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator="\n")
    w.writerow(head)
    for r in rows:
        w.writerow(r)
    path.write_text("\ufeff" + buf.getvalue(), encoding="utf-8")


EN_SITES = {
    "성남서고 A": "Seongnam A", "성남서고A": "SeongnamA", "성남서고 B": "Seongnam B",
    "성남서고 C": "Seongnam C", "오송서고": "Osong", "대전기록관": "Daejeon Archive",
    "전산실": "Server room", "미디어실": "Media room", "수장고": "Vault",
}
EN_MEDIA = {"종이": "Paper", "전자": "Electronic", "시청각": "Audiovisual", "사진": "Photo"}
EN_UNITS = {
    "이사회 회의록 1998–2012": "Board minutes 1998–2012",
    "직원 인사기록 카드": "Staff personnel cards",
    "예산 편성 근거 문서 2005–2025": "Budget basis papers 2005–2025",
    "전자문서시스템 이관 패키지": "EDMS transfer package",
    "기관 연혁·조직 변천 자료": "Institutional history and reorganisation",
    "주요 사업 계약서 원본": "Major project contracts (originals)",
    "기관 홍보 영상 마스터": "Promotional video masters",
    "감사 결과 보고서 2010–2025": "Audit reports 2010–2025",
    "보존대상 사진 원판": "Preservation photo negatives",
    "퇴직자 급여 대장": "Retired staff payroll ledgers",
    "민원 처리 대장 2018–2024": "Civil petition registers 2018–2024",
    "시설 도면·안전 점검 기록": "Facility drawings and safety inspections",
    "기록물 이관 대장": "Records transfer register",
    "주요 위원회 회의 속기록": "Committee verbatim minutes",
    "법령·규정 원문 철": "Statutes and regulations file",
    "기관 정보시스템 백업 파일": "Agency system backup files",
    "국외 교류 기록 2001–2019": "International exchange records 2001–2019",
    "재난 대응 훈련 기록": "Disaster drill records",
    "장기보존 전자기록 마이그레이션 결과": "Long-term electronic migration results",
    "주요 사업 계약서 원본(중복)": "Major project contracts (duplicate)",
    "간행물·발간물 철": "Publications file",
    "인사 발령 대장": "Personnel appointment registers",
    "예산 집행 전표 2020–2025": "Budget execution vouchers 2020–2025",
    "기관 백서 원고·사진": "Agency white paper drafts and photos",
    "이사회 회의록 2015–2025": "Board minutes 2015–2025",
    "핵심 정책 결정 문서": "Key policy decisions",
    "전자문서 이관 패키지": "Electronic transfer package",
    "주요 사업 계약서": "Major project contracts",
    "기관 연혁 자료": "Institutional history",
    "민원 처리 대장": "Civil petition registers",
    "간행물 철": "Publications file",
    "훈련·교육 기록": "Training and education records",
    "시설 점검 일지": "Facility inspection logs",
    "홍보 사진 아카이브": "Promotion photo archive",
    "웹 기록물 수집 패키지": "Web records harvest package",
}
EN_OWNER = {
    "기록관리과": "Records office", "인사과": "HR", "정보화팀": "IT", "계약과": "Contracts",
    "홍보팀": "Communications", "감사과": "Audit", "보존팀": "Preservation", "민원과": "Petitions",
    "시설과": "Facilities", "운영과": "Operations", "법무과": "Legal", "안전과": "Safety",
    "재무과": "Finance", "기획과": "Planning", "도서실": "Library", "교육팀": "Training",
}


def to_en(row):
    cells = list(row)
    cells[1] = EN_UNITS.get(cells[1], cells[1])
    cells[3] = EN_SITES.get(cells[3], cells[3])
    cells[4] = EN_MEDIA.get(cells[4], cells[4])
    cells[5] = EN_SITES.get(cells[5], cells[5])
    cells[9] = EN_OWNER.get(cells[9], cells[9])
    return tuple(cells)


def main() -> None:
    write_csv(DATA / "sample-urgent-ko.csv", KO_HEAD, BUSY)
    write_csv(DATA / "sample-urgent-en.csv", EN_HEAD, [to_en(r) for r in BUSY])
    write_csv(DATA / "sample-ready-ko.csv", KO_HEAD, CLEAN)
    write_csv(DATA / "sample-ready-en.csv", EN_HEAD, [to_en(r) for r in CLEAN])

    js = ["/*! 표본 — 모두 가상 기관(한빛기록원 성남분원)·가상 기록물. 언어별 머리글만 다르다. */"]
    for name, path in [
        ("SAMPLE_URGENT_KO", "sample-urgent-ko.csv"),
        ("SAMPLE_READY_KO", "sample-ready-ko.csv"),
        ("SAMPLE_URGENT_EN", "sample-urgent-en.csv"),
        ("SAMPLE_READY_EN", "sample-ready-en.csv"),
    ]:
        text = (DATA / path).read_text(encoding="utf-8")
        js.append(f"export const {name} = {json.dumps(text, ensure_ascii=False)};")
    js.append("""
export function sample(kind, lang = 'ko') {
  const en = lang === 'en';
  if (kind === 'ready') return en ? SAMPLE_READY_EN : SAMPLE_READY_KO;
  return en ? SAMPLE_URGENT_EN : SAMPLE_URGENT_KO;
}
""")
    (DATA / "samples.js").write_text("\n".join(js), encoding="utf-8")
    print(f"urgent {len(BUSY)}건 · ready {len(CLEAN)}건 → data/*.csv, data/samples.js")


if __name__ == "__main__":
    main()
