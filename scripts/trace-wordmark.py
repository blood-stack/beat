"""Trace the Beat wordmark from assets/beat-logo-site.jpeg into SVG path data.

Fully automated: threshold the letters, take contours with holes, simplify to
polygons, and emit one evenodd path in lockup units (752 px tile height).
Usage: python3 scripts/trace-wordmark.py
"""
import sys
import numpy as np
import cv2
from PIL import Image

SRC = 'assets/beat-logo-site.jpeg'
# Wordmark crop and lockup origin measured from the source image.
X0, X1 = 1200, 2460
Y0, Y1 = 520, 1000
LOCK_X, LOCK_Y = 272, 379   # tile top-left in the source
TILE = 752                  # tile side in the source

img = np.array(Image.open(SRC).convert('RGB')).astype(np.int16)
crop = img[Y0:Y1, X0:X1]
mask = (crop[:, :, 0] > 60).astype(np.uint8) * 255
mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))

contours, hierarchy = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
parts, kept = [], 0
for c, h in zip(contours, hierarchy[0]):
    if cv2.contourArea(c) < 400:
        continue
    approx = cv2.approxPolyDP(c, 2.5, True)
    pts = approx[:, 0, :].astype(float)
    pts[:, 0] = (pts[:, 0] + X0 - LOCK_X) / TILE * 100
    pts[:, 1] = (pts[:, 1] + Y0 - LOCK_Y) / TILE * 100
    d = 'M' + ' '.join(f'{x:.1f},{y:.1f}' for x, y in pts) + 'Z'
    parts.append(d)
    kept += 1

if not kept:
    sys.exit('no contours found')

print(f'<!-- {kept} contours, {sum(len(p) for p in parts)} chars -->')
print('<path fill-rule="evenodd" d="' + ' '.join(parts) + '"/>')
