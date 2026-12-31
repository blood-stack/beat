"""Rebuild the glyph coverage atlas from the bundled Hack Bold webfont."""
from io import BytesIO
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

font = TTFont("web/hack-bold.woff2")
font.flavor = None
data = BytesIO()
font.save(data)
atlas = Image.new("L", (3040, 544))
draw = ImageDraw.Draw(atlas)
for chars, size, cell, baseline in [
    ("0123456789,", 448, 272, 360),
    ("".join(map(chr, range(32, 127))), 48, 32, 526),
]:
    data.seek(0)
    face = ImageFont.truetype(data, size)
    for i, char in enumerate(chars):
        draw.text((cell*i + cell//2, baseline), char, font=face, anchor="ms", fill=255)
atlas.save("web/hack.png")
