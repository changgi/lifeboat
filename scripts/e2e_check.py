#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""화면 실조작 검증 (Playwright) — 표본 → 점수 → 필터 → 생존 지도 → 대기열 → 기준 변경 → 내보내기 → 영문판 → 모바일.

정적 서버를 이 프로세스 안에서 띄우고 실제 브라우저로 눌러 확인한다. 실패하면 종료코드 1.

사용법: python3 scripts/e2e_check.py [--shots snapshots]
"""
from __future__ import annotations

import argparse
import functools
import http.server
import os
import pathlib
import re
import socketserver
import sys
import threading

ROOT = pathlib.Path(__file__).resolve().parents[1]
for cand in (pathlib.Path("/workspace/pwlibs"), pathlib.Path.home() / "pwlibs"):
    if cand.exists():
        os.environ["LD_LIBRARY_PATH"] = str(cand) + ":" + os.environ.get("LD_LIBRARY_PATH", "")
sys.path.insert(0, str(ROOT / "scripts"))

import sandbox_browser as sb  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

HANGUL = re.compile(r"[\uac00-\ud7af]")


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve(directory: pathlib.Path, port: int = 0):
    handler = functools.partial(Quiet, directory=str(directory))
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", port), handler)
    httpd.daemon_threads = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots", default="")
    args = ap.parse_args()

    shots = pathlib.Path(args.shots) if args.shots else None
    if shots:
        shots.mkdir(parents=True, exist_ok=True)

    httpd = serve(ROOT)
    port = httpd.server_address[1]
    url = f"http://127.0.0.1:{port}/index.html"

    results: list[tuple[str, bool, str]] = []
    errors: list[str] = []

    def check(name: str, ok: bool, detail: str = "") -> None:
        results.append((name, bool(ok), detail))
        print(("  ✓ " if ok else "  ✗ ") + name + (f" — {detail}" if detail else ""))

    with sync_playwright() as p:
        browser = sb.launch(p, attempts=5, retry_wait=(0.5, 1.0, 2.0, 3.0))
        ctx = browser.new_context(viewport={"width": 1920, "height": 1080}, accept_downloads=True,
                                 permissions=["clipboard-read", "clipboard-write"])
        page = ctx.new_page()
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))

        resp = None
        for _ in range(3):
            try:
                resp = page.goto(url, wait_until="load", timeout=30000)
                break
            except Exception:
                page.wait_for_timeout(500)
        page.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)

        check("응답 200", resp is not None and resp.status == 200, str(resp.status if resp else "none"))
        check("h1 하나", page.locator("h1").count() == 1)
        check("표본 자동 판정 — 입력 상태", "기록물" in page.inner_text("#input-status"), page.inner_text("#input-status"))
        check("표본 점수 66.6", abs(float(page.inner_text("#score")) - 66.6) < 0.05, page.inner_text("#score"))
        check("등급 D", page.inner_text("#grade") == "D", page.inner_text("#grade"))
        check("발견 14건", page.locator("#findings li").count() == 14, str(page.locator("#findings li").count()))
        check("높음 4건", page.inner_text("#c-high") == "4", page.inner_text("#c-high"))
        check("보통 7건", page.inner_text("#c-med") == "7", page.inner_text("#c-med"))
        check("낮음 3건", page.inner_text("#c-low") == "3", page.inner_text("#c-low"))
        check("여덟 신호 막대", page.locator("#axis-bars .axis").count() == 8, str(page.locator("#axis-bars .axis").count()))
        check("보관 지도 8곳", page.locator("#site-table tbody tr").count() == 8, str(page.locator("#site-table tbody tr").count()))
        check("시간 축 점 15개", page.locator("#timeline .lb-dot").count() == 15, str(page.locator("#timeline .lb-dot").count()))
        check("시간 축 눈금 6개", page.locator("#timeline .lb-tick").count() == 6, str(page.locator("#timeline .lb-tick").count()))
        check("복구 대기열 21행", page.locator("#queue-table tbody tr").count() == 21, str(page.locator("#queue-table tbody tr").count()))
        check("보고서 문장 7개", page.locator("#report-body li").count() == 7, str(page.locator("#report-body li").count()))
        check("할 일 카드 3장", page.locator("#fix-cards .fixcard").count() == 3, str(page.locator("#fix-cards .fixcard").count()))
        first_queue = page.locator("#queue-table tbody tr").first.inner_text()
        check("대기열 1번은 HB-003", "HB-003" in first_queue, first_queue.replace("\n", " ")[:40])

        if shots:
            page.screenshot(path=str(shots / "lifeboat-01-urgent-1920.png"), full_page=True)

        page.click('.seg[data-sev="high"]')
        check("높음 필터 4건", page.locator("#findings li").count() == 4, str(page.locator("#findings li").count()))
        page.click('.seg[data-sev="low"]')
        check("낮음 필터 3건", page.locator("#findings li").count() == 3, str(page.locator("#findings li").count()))
        page.click('.seg[data-sev="all"]')

        first_row = page.locator("#findings .finding__line").first.inner_text()
        check("행 번호 표시", "행" in first_row and any(ch.isdigit() for ch in first_row), first_row)

        page.click("#sample-ready")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '100.0'", timeout=15000)
        check("방비된 대장 100.0", page.inner_text("#score") == "100.0", page.inner_text("#score"))
        check("A+ 등급", page.inner_text("#grade") == "A+", page.inner_text("#grade"))
        page.wait_for_selector("#findings .finding--empty", timeout=10000)
        check("발견 없음 문장", "찾지 못했습니다" in page.inner_text("#findings"), page.inner_text("#findings")[:40])
        check("방비된 대장 10행", page.inner_text("#input-status").startswith("기록물 10건"), page.inner_text("#input-status"))

        page.click("#sample-urgent-2")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '66.6'", timeout=15000)

        # 기준을 조이면 같은 대장이 더 엄하게 판정된다
        page.select_option("#rto-select", "12")
        page.wait_for_timeout(600)
        check("12시간 기준 — 점수 하락", float(page.inner_text("#score")) < 66.6, page.inner_text("#score"))
        page.select_option("#rto-select", "24")
        page.wait_for_timeout(400)
        page.select_option("#check-select", "180")
        page.wait_for_timeout(600)
        check("180일 기준 — 점수 하락", float(page.inner_text("#score")) < 66.6, page.inner_text("#score"))
        page.select_option("#check-select", "365")
        page.wait_for_timeout(400)

        with page.expect_download() as dl:
            page.click("#export-csv")
        csv = pathlib.Path(dl.value.path())
        text = csv.read_text(encoding="utf-8-sig")
        check("CSV 내려받기", "기록물번호" in text.splitlines()[0] and text.count("\n") >= 25, text.splitlines()[0][:40])
        with page.expect_download() as dl2:
            page.click("#export-md")
        md = pathlib.Path(dl2.value.path()).read_text(encoding="utf-8")
        check("Markdown 내려받기", "Lifeboat" in md and "여덟 신호" in md, md[:40])
        page.click("#copy-report")
        page.wait_for_timeout(300)
        check("문장 복사", "복사했습니다" in page.inner_text("#report-status"), page.inner_text("#report-status"))

        # 영문판
        en = ctx.new_page()
        en.on("console", lambda m: errors.append("en:" + m.text) if m.type == "error" else None)
        en.goto(url + "?lang=en", wait_until="load")
        en.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)
        check("영문 html lang", en.evaluate("document.documentElement.lang") == "en", en.evaluate("document.documentElement.lang"))
        en_txt = en.inner_text("body")
        ratio = len(HANGUL.findall(en_txt)) / max(1, len(re.findall(r"[A-Za-z\uac00-\ud7af]", en_txt)))
        check("영문판 한글 0.1% 미만", ratio < 0.001, f"{ratio:.4f}")
        check("영문 표본 점수 66.6", en.inner_text("#score") == "66.6", en.inner_text("#score"))
        check("영문 보관 지도 8곳", en.locator("#site-table tbody tr").count() == 8, str(en.locator("#site-table tbody tr").count()))
        en.click("#sample-ready")
        en.wait_for_function("document.querySelector('#score').textContent.trim() === '100.0'", timeout=15000)
        en.wait_for_selector("#findings .finding--empty", timeout=10000)
        check("영문 방비된 대장 100.0", en.inner_text("#score") == "100.0", en.inner_text("#score"))
        if shots:
            en.screenshot(path=str(shots / "lifeboat-02-en-1920.png"), full_page=True)
        en.close()

        # 모바일
        mob = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        mp = mob.new_page()
        mp.on("console", lambda m: errors.append("m:" + m.text) if m.type == "error" else None)
        mp.goto(url, wait_until="load")
        mp.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)
        ow = mp.evaluate("Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth")
        check("390 가로 넘침 0", ow <= 1, f"{ow}px")
        small = mp.evaluate("""() => [...document.querySelectorAll('a,button,input,select,textarea,summary')]
            .filter(el => el.offsetParent !== null)
            .filter(el => Number(getComputedStyle(el).opacity) > 0.05)
            .filter(el => { const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && (r.height < 44 || r.width < 24); }).length""")
        check("390 터치 타겟 44px", small == 0, f"{small} small")
        if shots:
            mp.screenshot(path=str(shots / "lifeboat-03-390.png"), full_page=True)
        mob.close()

        check("콘솔 오류 0", len(errors) == 0, "; ".join(errors[:3]))
        ctx.close()
        browser.close()

    passed = sum(1 for _, ok, _ in results if ok)
    print(f"\n{passed}/{len(results)} 통과")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
