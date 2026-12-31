"""Set the commit unit and site wordmark on Beat's organization poster."""
import sys
from PIL import Image, ImageDraw, ImageFont

poster = Image.open(sys.stdin.buffer).convert('RGBA')
draw = ImageDraw.Draw(poster)
draw.rectangle((610, 532, 1310, 637), fill='#0a0a0a')
font = ImageFont.truetype('.blood/stack/Hack-Bold.ttf', 44)
draw.text((960, 581), 'C O M M I T S', '#fff5ee', font, anchor='mm')
logo = Image.open('.blood/stack/logo.png').convert('RGBA')
logo.thumbnail((310, 80))
poster.alpha_composite(logo, (805, 925))
poster.save('.blood/stack/poster.png')
poster.save(sys.stdout.buffer, format='PNG')
