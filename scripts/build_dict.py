#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Lifeboat 영문 사전을 만든다(키 = 화면에 보이는 한국어 그대로).

실행: python3 scripts/build_dict.py → data/i18n-ko-en.json
"""
from __future__ import annotations

import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]

DICT = {
    "__title_en": "Lifeboat — What survives the disaster",
    "__meta": {
        "og:locale": "en_US",
        "og:title": "What survives the disaster",
        "og:description": "Eight signals for vital records — marking, off-site copy, separation, recovery target, checks, media, owner, register. The register is never sent.",
        "twitter:title": "Lifeboat — What survives the disaster",
        "twitter:description": "Which record disappears first, and what to retrieve first. In the browser only.",
        "description": "Paste a records register (vital grade, site, copy, backup cycle, recovery target, last check) and Lifeboat weighs eight signals to show what survives a disaster and what is lost first, then sets the recovery order. The register never leaves the browser.",
        "og:image:alt": "Lifeboat screen — the recovery timeline and survival map of vital records",
    },
    # ── 머리말·상단
    "대장 넣기로 바로 가기": "Skip to the register input",
    "필수기록물 복구 판정": "Vital records recovery verdict",
    "Lifeboat 홈": "Lifeboat home",
    "주요 섹션": "Main sections",
    "대장": "Register",
    "판정": "Verdict",
    "생존 지도": "Survival map",
    "복구 순서": "Recovery order",
    "보고서": "Report",
    "규칙": "Rules",
    # ── 히어로
    "재해가 와도": "What survives",
    "남는 기록": "a disaster",
    "기록물 대장을 그대로 넣으면 필수 기록물마다 여덟 신호 — 필수 지정, 이중 보관, 분리 거리, 복구 목표, 점검 주기, 매체 위험, 담당과 연락, 대장 정합 — 를 견주어 어느 기록이 먼저 사라지는지 가려냅니다. 복구 순서를 세우고, 대장은 저장하지도 전송하지도 않습니다.":
        "Paste the register as it is and Lifeboat weighs every vital record against eight signals — vital marking, off-site copy, separation, recovery target, check cycle, media risk, owner and contact, register consistency — to show which record disappears first. It sets the recovery order, and the register is neither stored nor sent.",
    "바로 판정하기": "Try the sample",
    "내 대장 넣기": "Add my own register",
    "판정 규칙": "Verdict rules",
    "판정 신호": "signals",
    "시간 축": "hour axis",
    "점 만점": "points",
    "전송": "sent",
    "표본 기록물 대장 판정 요약": "Sample register verdict summary",
    "표본 · 한빛기록원 성남분원": "Sample · Hanbit Records, Seongnam",
    "기록물 25건 · 필수 21건": "25 records · 21 vital",
    "보호 5건": "5 protected",
    "보호": "Protected",
    "여덟 신호 가운데 넷": "Four of the eight signals",
    "이중 보관": "Off-site copy",
    "분리 보관": "Separation",
    "복구 목표": "Recovery target",
    "매체 위험": "Media risk",
    "번호": "No.",
    "등급": "Grade",
    "복구": "Target",
    "복제 없음": "No copy",
    "같은 곳": "Same site",
    "RTO 없음": "No target",
    # ── 01 입력
    "01 — 대장": "01 — Register",
    "기록물 대장을 그대로 넣으세요": "Paste the register as it is",
    "한 행이 기록물 한 건입니다. 머리글 이름으로 열을 찾으므로 순서는 상관없습니다. 등급·위치·복제본·백업주기·복구목표·최근점검이 판정의 뼈대이고, 담당·연락처와 규모는 복구 순서와 시간 계산에 쓰입니다.":
        "One row is one record. Columns are found by header name, so their order does not matter. Grade, site, copy, backup cycle, recovery target and last check form the verdict; owner, contact and extent feed the recovery order and the time estimates.",
    "기록물 대장": "Record register",
    "대장 파일 고르기": "Choose a register file",
    "표본 — 방비 없는 대장": "Sample — an unprepared register",
    "표본 — 방비된 대장": "Sample — a prepared register",
    "판정하기": "Judge",
    "비우기": "Clear",
    "1등급 복구 목표": "Grade-1 target",
    "12시간 안에": "within 12 hours",
    "24시간 안에": "within 24 hours",
    "48시간 안에": "within 48 hours",
    "점검 기준": "Check rule",
    "180일": "180 days",
    "365일": "365 days",
    "730일": "730 days",
    "머리글": "Header",
    "기록물번호, 명칭, 필수등급, 보관위치, 매체, 복제본위치, 백업주기(일), 복구목표(시간), 최근점검, 담당, 연락처, 규모(m)":
        "record no., title, vital grade, holding site, media, copy site, backup every (days), recovery target (h), last verified, owner, contact, extent (m)",
    "— 등급은 1·2·3 또는 핵심·중요·일반입니다. 복제본위치가 비면 이중 보관 없음으로 셉니다.":
        "— A grade is 1, 2 or 3. A blank copy site counts as no off-site copy.",
    # ── 02 판정
    "02 — 판정": "02 — Verdict",
    "어느 기록부터 잃는가": "Which record do you lose first",
    "점수는 여덟 신호의 합입니다. 점수와 별도로, 이 대장만으로는 알 수 없는 것(실제 서고 구조와 소방 설비, 복제본의 물리적 매체 상태, 직원이 실제로 대응할 수 있는 시간)을 늘 함께 적습니다.":
        "The score is the sum of eight signals. Apart from the score, the page always states what the register cannot tell — the real building, its fire and water services, the physical condition of copies, and the time staff can actually respond.",
    "재해 대비 정합 점수": "Disaster-readiness score",
    "높음": "High",
    "보통": "Medium",
    "낮음": "Low",
    "여덟 신호": "Eight signals",
    "발견한 것": "What we found",
    "전체": "All",
    "심각도 필터": "Severity filter",
    # ── 03 생존 지도
    "03 — 생존 지도": "03 — Survival map",
    "한 곳이 잃으면 둘 다 잃는가": "If one site is lost, are both lost",
    "위치는 원본을 세는 자리이고, 복제본은 다른 위치에 있을 때만 살아남습니다. 왼쪽 표는 위치마다 무엇을 가지고 있는지, 오른쪽 축은 필수 기록물이 몇 시간 안에 돌아와야 하는지 보여 줍니다.":
        "A site is where originals are counted, and a copy survives only when it sits somewhere else. The table on the left shows what each site holds; the axis on the right shows how soon each vital record must come back.",
    "보관 지도": "Holding map",
    "위치": "Site",
    "원본": "Originals",
    "필수": "Vital",
    "1등급": "Grade 1",
    "복제본": "Copies",
    "복구 시간 축": "Recovery timeline",
    "복구 목표 시간 분포": "Recovery target distribution",
    "다른 곳에 복제": "Copied elsewhere",
    "복제 없음·같은 곳": "No copy · same site",
    "복구 목표 없음": "No recovery target",
    # ── 04 순서
    "04 — 복구 순서": "04 — Recovery order",
    "불이 꺼진 뒤 누구부터": "After the fire, who goes first",
    "1등급이면서 복제본이 없고 복구 목표도 없는 기록이 맨 앞에 섭니다. 아래 표는 대장 순서가 아니라 재해 당일의 순서입니다.":
        "Grade 1 with no copy and no recovery target stands first. The table below is not the register order; it is the order of the day.",
    "복구 대기열": "Recovery queue",
    "순서": "Order",
    "명칭": "Title",
    "점검": "Checked",
    "상태": "Status",
    # ── 05 보고서
    "05 — 보고서": "05 — Report",
    "숫자에 조건을 붙여": "Put conditions on the numbers",
    "문장마다 그 숫자가 나온 조건(기록물 수·1등급 복구 목표·점검 기준·규칙 버전)을 함께 적습니다. 이 보고서는 기록물의 내용을 평가하지 않고, 재해 당일 확인할 자리만 남깁니다.":
        "Each sentence carries the conditions it came from — record count, grade-1 recovery target, check rule, rule version. The report does not judge the content of any record; it leaves only the places to check on the day.",
    "문장 복사": "Copy sentences",
    "Markdown 저장": "Save Markdown",
    "CSV 저장": "Save CSV",
    "인쇄 · PDF": "Print · PDF",
    # ── 06 규칙
    "06 — 규칙": "06 — Rules",
    "무엇을 세고, 무엇은 세지 않는가": "What is counted, and what is not",
    "등급이 먼저다": "Grade comes first",
    "1등급은 기관의 존립과 권리를 증명하는 기록, 2등급은 업무 재개에 필요한 기록입니다. 등급이 비어 있거나 알아볼 수 없으면 그 기록은 보호 대상으로 세지 못하고, 그 사실을 필수 지정 신호에서 감점합니다. 모든 기록을 필수라고 적은 대장은 아무것도 고르지 않은 대장입니다.":
        "Grade 1 proves the institution's existence and rights; grade 2 is what work needs to resume. A blank or unreadable grade cannot count as protected, and the vital-marking signal loses points for it. A register that calls every record vital has chosen nothing.",
    "같은 건물은 복제가 아니다": "The same building is not a copy",
    "복제본이 원본과 같은 위치(공백·표기만 다른 같은 곳)에 있으면 이중 보관으로 세지 않습니다. 1등급은 복구 목표 24시간, 2등급은 72시간을 기본으로 보고, 점검은 1등급 180일·보통 365일을 넘으면 감점합니다. 이 값들은 법령이 아니라 이 도구가 정한 실무 기준이며 화면에서 바꿀 수 있습니다.":
        "A copy in the same place as the original — even written differently — does not count as an off-site copy. Grade 1 is expected within 24 hours and grade 2 within 72; checks older than 180 days for grade 1 and 365 days otherwise lose points. These are working rules set by this tool, not law, and can be changed on screen.",
    "대장은 남지 않는다": "The register does not stay",
    "붙여넣은 대장은 브라우저 안에서만 읽고, 판정이 끝나면 아무것도 저장하지 않습니다. 내려받는 보고서·CSV는 사용자가 직접 저장할 때만 만들어집니다. 표본은 모두 가상 기관의 가상 기록물이고, 담당자 이름과 연락처는 쓰지 않습니다.":
        "A pasted register is read inside the browser and nothing is stored. The report and CSV exist only when the visitor saves them. Every sample is a fictional record of a fictional institution, with no personal names or numbers.",
    "이 도구는 서고의 소방·배관·전원 설비, 복제본의 물리적 상태, 실제 직원의 대응 시간을 보지 못합니다. 점수는 대장에 적힌 것만으로 계산한 값이며, 재해 대응 계획 자체를 대신하지 않습니다.":
        "This tool cannot see a building's fire, water and power services, the physical condition of copies, or how fast staff can really respond. The score is calculated from the register alone and does not replace a disaster response plan.",
    # ── 바닥글
    "기록물 대장에서 필수 지정·이중 보관·분리·복구 목표·점검·매체·담당·정합을 여덟 신호로 판정하고 복구 순서와 보고 문장을 만드는 정적 페이지입니다. 대장을 저장하거나 어디로 보내지 않습니다.":
        "A static page that judges vital marking, off-site copy, separation, recovery target, checks, media, owner and register consistency from a records register, and builds the recovery order and report sentences. It neither stores nor sends the register.",
    "GitHub 저장소": "GitHub repository",
    "사용 안내": "Guide",
    "MIT 라이선스": "MIT licence",
    "판정 기준": "Verdict rules",
    "만든 사람": "Made by",
    "바닥글 링크": "Footer links",
    "© 2026 송창기 · MIT License · 개인정보 처리 없음(no server)": "© 2026 Song Chang-gi · MIT License · no personal data (no server)",
    "버전": "version",
    "· 외부 CDN 0 · 정적 페이지": "· no external CDN · static page",
    "이 도구는 브라우저에서 대장을 셉니다. JavaScript를 켜 주세요.": "This tool counts the register in your browser. Please turn on JavaScript.",
}


def main() -> None:
    out = ROOT / "data" / "i18n-ko-en.json"
    out.write_text(json.dumps(DICT, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(DICT)} keys → {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
