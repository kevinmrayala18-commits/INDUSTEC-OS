#!/usr/bin/env python3
"""Prepare the updated one-page INDUSTEC A4 stationery in the Android build.
The source PNG is an earlier render. Remove its obsolete blue drop/line and
outer gray frame, then align to the latest user-reviewed clean DOCX layout.
This does not change technical report records or the DOCX export engine.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

path = Path("www/assets/plantilla-informe.png")
if not path.exists():
    raise SystemExit("Falta el archivo de plantilla "+str(path))
img = Image.open(path).convert("RGB")
w, h = img.size
# Existing source has a decorative gray frame; the approved template is full bleed.
crop = (
    round(w * 0.057),
    round(h * 0.026),
    round(w * 0.922),
    round(h * 0.982),
)
# The unwanted blue dangling drop is between the header and the document body.
# Clear only the old decoration, not the company logo or the watermark.
drawer = ImageDraw.Draw(img)
drawer.rectangle(
    (round(w*.124), round(h*.187), round(w*.227), round(h*.294)),
    fill=(255, 255, 255),
)
img = img.crop(crop)
img = img.resize((1240, 1754), Image.Resampling.LANCZOS)
img = img.filter(ImageFilter.UnsharpMask(radius=.65, percent=75, threshold=3))
img.save(path, "PNG", optimize=True)
print("Plantilla institucional A4 actualizada:", img.size)
