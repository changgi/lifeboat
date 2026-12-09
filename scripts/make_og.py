#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Lifeboat 아이콘·공유 카드(og.png 1200×630)를 만든다. 화면과 같은 팔레트, Pillow 만 사용.

실행: python3 scripts/make_og.py
"""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"

FONT_SANS = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothic.ttf"]
FONT_SANS_B = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf"]
FONT_SERIF_B = ["/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumMyeongjoBold.ttf"]
FONT_MONO = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"]

PAPER = (238, 242, 243)
CARD = (251, 253, 253)
INK = (13, 27, 38)
INK2 = (30, 49, 64)
MUT = (64, 82, 95)
FAINT = (79, 92, 102)
RULE = (207, 218, 224)
NAVY = (14, 34, 51)
SIGNAL = (181, 67, 29)
GREEN = (20, 82, 63)
AMBER = (122, 85, 8)
TRACK = (226, 234, 238)


def _font(paths, size):
    for p in paths:
        if pathlib.Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                continue
    return ImageFont.load_default()


def sans(size):
    return _font(FONT_SANS, size)


def sans_b(size):
    return _font(FONT_SANS_B, size)


def serif_b(size):
    return _font(FONT_SERIF_B, size)


def mono(size):
    return _font(FONT_MONO, size)


def boat(d, s, ox=0, oy=0, hull=NAVY, box=(238, 242, 243), acc=SIGNAL, scale=1.0):
    """작은 배 — 선체와 기록 상자 세 개."""
    def X(v):
        return ox + v * s * scale

    def Y(v):
        return oy + v * s * scale

    d.polygon([(X(10), Y(36)), (X(54), Y(36)), (X(46), Y(51)), (X(18), Y(51))], fill=hull)
    for x, w in ((15, 10), (27, 8), (37, 12)):
        d.rectangle([X(x), Y(20), X(x + w), Y(34)], fill=box)
    d.rectangle([X(27), Y(12), X(35), Y(18)], fill=acc)


def icons() -> None:
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Lifeboat">\n'
        '<rect width="64" height="64" rx="13" fill="#0e2233"/>\n'
        '<path d="M10 37h44l-8 14H18z" fill="#eef2f3"/>\n'
        '<rect x="15" y="21" width="11" height="13" fill="#eef2f3"/>\n'
        '<rect x="28" y="25" width="8" height="9" fill="#b5431d"/>\n'
        '<rect x="38" y="19" width="12" height="15" fill="#eef2f3"/>\n'
        '<rect x="28" y="12" width="8" height="6" fill="#b5431d"/>\n'
        "</svg>\n"
    )
    (ASSETS / "favicon.svg").write_text(svg, encoding="utf-8")

    for size, name in [(32, "favicon-32.png"), (180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")]:
        img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 13 / 64), fill=NAVY)
        boat(d, size / 64, 0, 0, hull=(238, 242, 243), box=(238, 242, 243), acc=SIGNAL)
        # 선체는 밝게, 상자는 남색 위 흰색 — hull 색만 바꿔 다시 그린다
        img.save(ASSETS / name)


def og_card() -> None:
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    for x in range(0, W, 40):
        d.line([x, 0, x, H], fill=(230, 236, 238), width=1)
    for y in range(0, H, 40):
        d.line([0, y, W, y], fill=(230, 236, 238), width=1)
    d.rectangle([0, 0, W, 10], fill=NAVY)

    d.rounded_rectangle([64, 54, 118, 108], radius=12, fill=NAVY)
    boat(d, 54 / 64, 64, 54, hull=(238, 242, 243), box=(238, 242, 243), acc=SIGNAL)
    d.text((136, 50), "Lifeboat", font=serif_b(40), fill=INK)
    d.text((138, 106), "필수기록물 복구 판정 · vital records", font=sans(17), fill=MUT)

    d.text((64, 168), "재해가 와도", font=serif_b(56), fill=INK)
    d.text((64, 238), "남는 기록", font=serif_b(56), fill=INK)
    d.text((64, 330), "필수 지정·이중 보관·분리·복구 목표·점검·매체를", font=sans(23), fill=INK2)
    d.text((64, 366), "여덟 신호로 판정하고 복구 순서를 세웁니다.", font=sans(23), fill=INK2)

    d.rounded_rectangle([748, 126, 1140, 512], radius=18, fill=CARD, outline=RULE, width=2)
    d.text((776, 150), "표본 · 한빛기록원 성남분원", font=sans_b(19), fill=INK)
    d.rounded_rectangle([776, 186, 852, 264], radius=12, fill=(248, 229, 220), outline=SIGNAL, width=2)
    d.text((798, 204), "D", font=serif_b(40), fill=SIGNAL)
    d.text((872, 194), "66.6", font=serif_b(54), fill=NAVY)
    d.text((1012, 224), "/ 100", font=mono(22), fill=FAINT)

    # 복구 시간 축
    L, R = 800, 1108
    d.line([L, 330, R, 330], fill=RULE, width=2)
    for i, t in enumerate((0, 24, 48, 72, 96)):
        x = L + (R - L) * i / 4
        d.line([x, 322, x, 338], fill=FAINT, width=1)
        d.text((x - 8, 344), str(t), font=mono(13), fill=MUT)
    pts = [(0.06, 1), (0.13, 2), (0.25, 1), (0.25, 2), (0.30, 1), (0.5, 2), (0.5, 1), (0.75, 2), (0.75, 1), (0.98, 2)]
    for p, lane in pts:
        x = L + (R - L) * p
        y = 300 - (lane - 1) * 18
        col = GREEN if lane == 1 else SIGNAL
        d.ellipse([x - 6, y - 6, x + 6, y + 6], fill=col, outline=CARD, width=2)
    d.text((776, 392), "복제 없음 8 · 같은 곳 5 · 목표 없음 6", font=sans(17), fill=MUT)
    d.text((776, 434), "필수 21건 가운데 보호 5건", font=sans_b(18), fill=INK2)
    d.text((776, 470), "복구 1번 HB-003 · 등급 1 · 복제 없음", font=sans(16), fill=MUT)

    d.text((64, 536), "changgi.github.io/lifeboat · MIT · no server", font=mono(19), fill=MUT)
    img.save(ROOT / "og.png")


if __name__ == "__main__":
    icons()
    og_card()
    print("icons + og.png written")
