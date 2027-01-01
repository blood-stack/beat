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
    assert snapshot['start'] == '2026-12-24' and len(month) == 8 and sum(month) == 1552
    assert month.index(max(month)) == 4 and max(month) == 278
    assert snapshot['organization'] == 'blood-stack' and snapshot['author'] == 'Kevin-Mok'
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
media = {} if stack else {'poster': '../web/example.mp4'}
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
    block('ground', 0, 0, 180, [0, 0, 1920, 1080], ink)
    layer('brand', 'logo', 9, 0, 180, [690, 64, 540, 134])
    title('author', '@Kevin-Mok   /   GITHUB', 16, 180, 944, 40, white, 10)
else:
    # Travel along the actual calendar strip behind the opening type.
    layer('scan', 'poster', 0, 0, 180, scale_x=5, scale_y=5,
          tx=keys((0, -2940), (179, -3190)), ty=-1245)
    block('shade', 1, 0, 180, [0, 0, 1920, 1080], '#141118CB')

    title('login', '@Kevin-Mok   /   GITHUB', 0, 180, 140, 44, white)
title('days', str(active), 4, 180, 454, 420, white, 11 if stack else 6)
title('label', 'ACTIVE DAYS', 15, 180, 792, 82, red, 12 if stack else 7)

# Each column is a December day. Zero counts have no bar.
block('scarlet', 0, 180, 390, [0, 0, 1920, 1080], red)

if stack:
    title('ranking', 'TOP PUBLIC REPOS BY COMMITS', 180, 390, 160, 60, ink)
    title('org', 'BLOOD-STACK / ORG', 182, 390, 268, 40, ink, 4)
    for i, (repo, count) in enumerate(snapshot['topRepos']):
        title(f'repo{i}', f'{repo:<12}{count:>3}', 186+8*i, 390, 380+220*i,
              136, white if i == 0 else ink, 6+i)
else:
    title('month', 'DECEMBER 2026', 180, 390, 120, 54, ink)
    title('sum', f'{sum(month):,}', 185, 390, 354, 314, white, 6)
    title('unit', 'CONTRIBUTIONS', 196, 390, 576, 54, ink, 7)


def chart(start, end, bars, highlight):
    block(f'axis{start}', 1, start, end, [122, 954, 1676, 4], bars)
    for i, count in enumerate(month):
        if not count:
            continue
        height = max(4, round(154*count/max(month))*2)
        x = 152+210*i if stack else 132+54*i
        at = start+16+(6 if stack else 3)*i
        color = highlight if count == max(month) else bars
        block(f'dec{start}_{i}', 10+i, at, end,
              [x, 954-height, 144 if stack else 36, height], color,
              anchor_y=954, scale_y=keys((0, .01), (28, 1)))
        if stack:
            for key, value, y, size, tint, track in (
                ('day', 24+i, 1004, 40, bars, 20+i),
                ('count', count, 908-height, 52, color, 30+i)):
                name = f'{key}{start}_{i}'
                media[name] = dict(type='text', text=str(value), font='Hack-Bold.ttf', size=size, color=tint)
                layer(name, name, track, at+18, end, [x-24, y-size, 192, size*2],
                      opacity=keys((0, 0), (10, 1)))


if not stack:
    chart(180, 390, ink, white)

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
if stack:
    block('summary', 0, 600, 840, [0, 0, 1920, 1080], ink)
    layer('summaryLogo', 'logo', 2, 600, 840, [690, 64, 540, 134])
    title('total', f'{sum(month):,} COMMITS', 600, 840, 336, 142, white)
    title('range', 'DEC 24 - 31   /   2026', 606, 840, 490, 46, white, 6)
    chart(600, 840, red, white)
else:
    zoom = keys((0, 1.045), (90, 1))
    layer('reveal', 'poster', 0, 600, 840, scale_x=zoom, scale_y=zoom,
          ty=keys((0, 14), (90, 0)))
project = dict(version=1, rate='60', size=[1920, 1080], media=media, clips=clips,
               markers=dict(active=0, december=180, peak=390, reveal=600))
assert max(c['at']+c['duration'] for c in clips) == 840
if stack:
    assert all(n % 2 == 0 for clip in clips for n in clip.get("rect", []))
    labels = [media[c['src']]['text'] for c in clips if c['id'].startswith('count')]
    assert labels == list(map(str, month))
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

    # Keep the short edit intact. Insert gameplay after the repo ranking.
    for clip in project['clips']:
        if clip['at'] >= 390:
            clip['at'] += 780
    for clip in clips:
        clip['at'] += 1620
        if clip['id'] == 'ground':
            clip['id'] = clip['src'] = 'outro'
    media['outro'] = media.pop('ground')
    project['clips'].extend(clips)
    project['media'].update(media)
    clips, media = project['clips'], project['media']
    project['markers'] = dict(active=0, ranking=180, brightwick=390, bullet=810,
                              peak=1170, reveal=1380, visit=1620)
    for game, start, end, commit, feature in [
        ('brightwick', 390, 810, '4802508', 'Family dance'),
        ('bullet', 810, 1170, 'c926387', 'Bullet chase + ricochet'),
    ]:
        media[game] = game+'.mp4'
        layer(game, game, 0, start, end)
        # Let the label clear before the action fills the screen.
        stop = start+162
        fade = keys((0, 0), (12, 1), (140, 1), (162, 0))
        block(game+'Plate', 1, start, stop, [64, 64, 660, 144], '#0A080AE8', opacity=fade)
        block(game+'Edge', 2, start, stop, [64, 64, 10, 144], red, opacity=fade)
        for line, text, size, y in [(0, game.upper()+'  /  '+commit, 36, 104),
                                    (1, feature, 40, 164)]:
            name = game+str(line)
            media[name] = dict(type='text', text=text, font='Hack-Bold.ttf', size=size,
                               color=white if line else '#FF6478')
            layer(name, name, 3+line, start, stop, [84, y-size, 620, size*2],
                  opacity=fade, tx=keys((0, -20), (14, 0)))
    assert max(c['at']+c['duration'] for c in clips) == 1800
    # Repository creation dates come from the same snapshot the activity page
    # reads, so the film cannot claim a count the page would disagree with.
    repos = json.loads(Path('assets/blood-stack-repos.json').read_text())
    assert repos['owner'] == 'blood-stack'
    first, last = snapshot['start'], '2026-12-31'
    created = sum(1 for repo in repos['repos'] if first <= repo['iso'] <= last)
    assert created == 34, f'{first}..{last} created {created} repositories'
    media['newRepos'] = dict(type='text', text=f'+{created} NEW REPOSITORIES',
                             font='Hack-Bold.ttf', size=40, color=red)
    layer('newRepos', 'newRepos', 4, 1380, 1620, [64, 176-40, 620, 80],
          opacity=keys((0, 0), (12, 1)), tx=keys((0, -24), (16, 0)))
    (root/'feature.json').write_text(json.dumps(project, indent=2))
