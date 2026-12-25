# SPDX-License-Identifier: GPL-3.0-or-later
"""Render the actual CheckboxButton PNG8 animation frames and row colors.

This is a design resource preview, not native emulator timing.
"""
import json
import math
import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parent.parent
library = root / "packages/vela-wear-m3"
devices = json.loads((library / "tools/devices.json").read_text(encoding="utf-8"))
assets = json.loads((library / "assets/animations.json").read_text(encoding="utf-8"))
output = root / "docs/screenshots/checkbox-2026-12-22/previews"
output.mkdir(parents=True, exist_ok=True)
font_path = Path(os.environ.get("VELA_PREVIEW_FONT", str(Path.home() / ".vela/sdk/qa/font/MiSansW_Normal.ttf")))
if not font_path.is_file():
    font_path = Path("C:/Windows/Fonts/msyh.ttc")

for device in ("round", "band10"):
    d = devices[device]
    k = d["k"]
    px = lambda value: int(value * k + 0.5)
    pill = d["shape"] == "pill"
    w = d["W"] - 2 * px(math.ceil(d["W"] / k * .052))
    h, pad = px(52), px(10 if pill else 14)
    font = ImageFont.truetype(str(font_path), px(13 if pill else 15))
    checkbox = assets[device]["checkbox"]
    frames, durations = [], []
    for direction in ("off", "on"):
        for i, frame in enumerate(checkbox[direction]):
            image = Image.new("RGBA", (w, h), "#000000")
            draw = ImageDraw.Draw(image)
            draw.rounded_rectangle((0, 0, w - 1, h - 1), radius=px(26), fill=frame["bg"])
            draw.text((pad, h / 2), "蓝牙", font=font, fill="#F6EDFF", anchor="lm")
            sprite = Image.open(library / "assets" / device / Path(frame["src"]).name).convert("RGBA")
            image.alpha_composite(sprite, (w - pad - sprite.width, (h - sprite.height) // 2))
            frames.append(image.convert("RGB"))
            durations.append(550 if i in (0, len(checkbox[direction]) - 1) else checkbox["ms"])
    frames[0].save(output / f"{device}_checkbox-motion.gif", save_all=True,
                   append_images=frames[1:], duration=durations, loop=0, optimize=True)
