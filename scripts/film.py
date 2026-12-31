"""Author the 14-second Bloodshot timeline from Beat's dated sample."""
import json
import sys
from pathlib import Path
from fontTools.ttLib import TTFont

stack = '--bloodstack' in sys.argv
root = Path('.blood/stack' if stack else '.blood')
if stack:
    snapshot = json.loads(Path('assets/bloodstack-commits.json').read_text())
    month = snapshot['commits']
    assert snapshot['start'] == '2026-12-24' and len(month) == 8 and sum(month) == 1548
    assert month.index(max(month)) == 4 and max(month) == 278
    active = len(month)
else:
    days = json.loads(Path('assets/kevin-mok.json').read_text())['contributions']
    month = [day['count'] for day in days if day['date'].startswith('2026-12')]
    active = sum(day['count'] > 0 for day in days)
    assert len(month) == 31 and sum(day['count'] for day in days) == 5662
    assert max(days, key=lambda day: day['count'])['date'] == '2026-12-28'
root.mkdir(exist_ok=True)
font = TTFont('web/hack-bold.woff2')
font.flavor = None
font.save(root / 'Hack-Bold.ttf')
media = {'poster': 'poster.mp4' if stack else '../web/example.mp4'}
clips = []
red, ink, white = '#FF304B', '#0A080A', '#FFF5EE'


def keys(*values):
    return [dict(at=at, value=value, ease='smooth') for at, value in values]


def layer(name, src, track, start, end, rect=None, **motion):
    clip = dict(id=name, src=src, track=track, at=start, duration=end-start,
                transform=motion, audio=False)
    clip["in"] = 0
    if rect:
        clip['rect'] = rect
    clips.append(clip)


def block(name, track, start, end, rect, color, **motion):
    media[name] = dict(type='solid', color=color)
    layer(name, name, track, start, end, rect, **motion)


def title(name, text, start, end, y, size, color, track=5, **motion):
    media[name] = dict(type='text', text=text, font='Hack-Bold.ttf', size=size, color=color)
    if size > 100:
        media[name]["animator"] = dict(ty=28, opacity=0, selector=dict(shape="smooth",start=0,end=0.5,offset=keys((0,0),(24,1))))
    layer(name, name, track, start, end, [40, y-size, 1840, size*2],
          ty=keys((0, 44), (22, 0)), opacity=keys((0, 0), (12, 1)), **motion)


if stack:
    media['logo'] = 'logo.png'
    layer('scan', 'poster', 0, 0, 180, scale_x=5, scale_y=5,
          tx=keys((0, -3570), (179, -3800)), ty=-1245)
    block('shade', 1, 0, 180, [0, 0, 1920, 1080], '#0A080AC0')
    layer('brand', 'logo', 2, 0, 180, [690, 64, 540, 134])
    title('author', '@Kevin-Mok   /   GITHUB', 16, 180, 944, 40, white)
else:
    # Travel along the actual calendar strip behind the opening type.
    layer('scan', 'poster', 0, 0, 180, scale_x=5, scale_y=5,
          tx=keys((0, -2940), (179, -3190)), ty=-1245)
    block('shade', 1, 0, 180, [0, 0, 1920, 1080], '#141118CB')

    title('login', '@Kevin-Mok   /   GITHUB', 0, 180, 140, 44, white)
title('days', str(active), 4, 180, 454, 420, white, 6)
title('label', 'ACTIVE DAYS', 15, 180, 792, 82, red, 7)

# Each column is a December day. Zero counts have no bar.
block('scarlet', 0, 180, 390, [0, 0, 1920, 1080], red)
title('month', 'DEC 24 - 31   /   2026' if stack else 'DECEMBER 2026', 180, 390, 120, 54, ink)
title('sum', f'{sum(month):,}', 185, 390, 354, 314, white, 6)
title('unit', 'COMMITS' if stack else 'CONTRIBUTIONS', 196, 390, 576, 54, ink, 7)
block('axis', 1, 180, 390, [122, 954, 1676, 4], ink)
for i, count in enumerate(month):
    if count:
        height = max(4, round(154*count/max(month))*2)
        block(f'dec{i+1}', 10+i, 196+(10 if stack else 3)*i, 390,
              [152+210*i, 954-height, 144, height] if stack else [132+54*i, 954-height, 36, height],
              white if count == max(month) else ink,
              anchor_y=954, scale_y=keys((0, 0.01), (28, 1)))

# Lift sparks behind the brightest day.
block('night', 0, 390, 600, [0, 0, 1920, 1080], ink)
media['embers'] = dict(type='particles', seed=31, burst=155, rate=65,
    life_ms=2300, life_random=0.32, shape='box', origin=[0.5, 0.96],
    extent=[940, 320], angle=-82, spread=38, speed=280, speed_random=0.7,
    gravity=[-12, -30], drag=0.2, color=red, mid_color='#FF553A',
    end_color='#A00426', size=[2, 5, 1], fade=[0, 0.88, 0], fade_at=0.25,
    streak_ms=19, blend='add')
layer('sparks', 'embers', 1, 390, 600)
title('date', 'DEC 28   /   2026', 390, 600, 156, 56, white)
title('record', str(max(month)), 395, 600, 502, 446, red, 6)
title('peak', 'COMMITS IN ONE DAY' if stack else 'CONTRIBUTIONS IN ONE DAY', 410, 600, 870, 60, white, 7)
for i, count in enumerate(month if stack else month[21:30]):
    side = 36 if count == max(month) else 20
    block(f'light{i}', 10+i, 402+4*i, 600, [704+i*64-side//2, 756-side//2, side, side],
          white if count == max(month) else red, opacity=keys((0, 0), (12, 1)))
zoom = keys((0, 1.045), (90, 1))
layer('reveal', 'poster', 0, 600, 840, scale_x=zoom, scale_y=zoom,
      ty=keys((0, 14), (90, 0)))
project = dict(version=1, rate='60', size=[1920, 1080], media=media, clips=clips,
               markers=dict(active=0, december=180, peak=390, reveal=600))
assert max(c['at']+c['duration'] for c in clips) == 840
(root/'beat.json').write_text(json.dumps(project, indent=2))

# Keep the invitation at normal speed in both cuts.
if stack:
    clips = []
    media = {'logo': 'logo.png', 'embers': media['embers']}
    block('ground', 0, 0, 180, [0, 0, 1920, 1080], '#0A0A0A')
    layer('dust', 'embers', 1, 0, 180)
    zoom = keys((0, .92), (40, 1))
    layer('wordmark', 'logo', 2, 0, 180, [370, 264, 1180, 294],
          scale_x=zoom, scale_y=zoom)
    block('stamp', 3, 5, 180, [408, 650, 1104, 134], '#FF4258',
          scale_x=keys((0, .01), (15, 1)))
    title('visit', 'Explore bloodstack.dev', 13, 180, 716, 74, ink)
    (root/'visit.json').write_text(json.dumps(dict(version=1, rate='60',
        size=[1920, 1080], media=media, clips=clips), indent=2))
