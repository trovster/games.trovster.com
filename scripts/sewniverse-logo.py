"""The Sewniverse's logo, and the lettering for its button: the stuffed felt letters from its games, with their yarn, thread and a button.
blender -b --factory-startup --python-exit-code 1 -P scripts/sewniverse-logo.py -- <Grandstander 700 as a .ttf> 1600 -> source/img/sewniverse/{logo,lettering}.webp
The felt, the letters, the stitches and the lamps are Button Fling's, from ../games/button-fling/scripts/logo.py. Its docs/artwork.md says how to make the .ttf."""
import subprocess
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
__file__ = str(SITE.parent / 'games/button-fling/scripts/logo.py')  # where that code looks for its fabrics
source = Path(__file__).read_text()
exec(source[:source.index('\ndef letter(')])

PINK, GOLD, TEAL, ORANGE, GREEN, BLUE, RED = '#f0316f', '#ffb81c', '#27a99c', '#ff6b2c', '#6cc648', '#3f86d8', '#e8323f'


def letter(char, size, x, y, spin, color):
    at = Vector((x, y, 0))
    # Most of these have corners too sharp for Blender to grow, so the backing is many of them in a ring.
    for k in range(24):
        a = k * math.tau / 24
        text(char, size, 0, 0.05, 0.07, spin, at + Vector((0.14 * math.cos(a), 0.14 * math.sin(a), -0.16 - k * 0.0004)), backing)
    text(char, size, 0, 0.1, 0.07, spin, at + Vector((0, 0, 0.12)), felt(color))
    line = text(char, size, 0, 0, 0, spin, at)
    points = inset(outline(line), 0.06); n = len(points); bpy.data.objects.remove(line)
    # Each side is sewn by itself, so that no stitches cross in a corner.
    corners = [i for i in range(n) if (points[i] - points[i - 1]).angle(points[(i + 1) % n] - points[i], 0) > 0.6]
    for a, b in zip(corners, corners[1:] + [corners[0] + n]):
        side = [points[i % n] for i in range(a, b + 1)]
        if sum((q - p).length for p, q in zip(side, side[1:])) > 0.2:
            stitches(side, 0.3, 0.14, 0.1, 0.024, False)


def width(char, size):
    o = text(char, size); bpy.context.view_layer.update(); w = o.dimensions.x; bpy.data.objects.remove(o)
    return w


def row(name, size, y, colors, gap, bend):
    """Sets a word, middle at x = 0, along a gentle arch."""
    wide = [width(c, size) for c in name]
    x = -(sum(wide) + gap * (len(name) - 1)) / 2
    for i, (c, w) in enumerate(zip(name, wide)):
        at = x + w / 2
        letter(c, size, at, y - bend * at * at, -2 * bend * at + (0.03 if i % 2 else -0.03), colors[i])
        x += w + gap


def disc(r, z, deep, material, x, y):
    ball((x, y, z), (r, r, deep), material)


def wire(points, r, material):
    d = bpy.data.curves.new('wire', 'CURVE'); d.dimensions, d.bevel_depth, d.bevel_resolution, d.use_fill_caps = '3D', r, 8, True
    s = d.splines.new('POLY'); s.points.add(len(points) - 1)
    for p, at in zip(s.points, points):
        p.co = (*at, 1)
    d.materials.append(material); scene.collection.objects.link(bpy.data.objects.new('wire', d))


def smooth(points, n=16):
    """A Catmull-Rom curve through some points."""
    pts = [Vector(p) for p in (points[0], *points, points[-1])]
    return [0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
            for a, b, c, d in zip(pts, pts[1:], pts[2:], pts[3:]) for t in (i / n for i in range(n))] + [pts[-1]]


def button(x, y, k, color):
    disc(0.72 * k, -0.2, 0.09, backing, x, y)
    disc(0.56 * k, 0.0, 0.12, shiny(color, 0.35), x, y)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.47 * k, minor_radius=0.085 * k, major_segments=96, minor_segments=28, location=(x, y, 0.1))
    bpy.context.object.data.materials.append(shiny(color, 0.35)); bpy.ops.object.shade_smooth()
    for dx in (-0.14 * k, 0.14 * k):
        for dy in (-0.14 * k, 0.14 * k):
            disc(0.065 * k, 0.1, 0.05, shiny('#33203f', 0.6), x + dx, y + dy)
    for t in (-1, 1):
        ball((x, y, 0.15 + t * 0.01), (0.22 * k, 0.032, 0.03), thread, t * math.pi / 4)


def yarn(x, y, r, color, z=0.0):
    """A ball of wool: a few layers of it, each wound a different way."""
    wool, at = felt(color, 1.4, bump=1.2), Vector((x, y, z))
    disc(r + 0.2, z - 0.3, 0.1, backing, x, y)
    ball(at, (r * 0.93,) * 3, wool)
    for layer, (turn, tilt, reach) in enumerate(((0.5, 1.35, 0.95), (-0.75, 1.2, 0.62), (1.75, 1.0, 0.42))):
        way = Matrix.Rotation(turn, 3, 'Z') @ Matrix.Rotation(tilt, 3, 'X')
        for i in range(n := round(reach * 2 * r / 0.13) + 1):
            d = (i / (n - 1) * 2 - 1) * reach * r
            across = math.sqrt(max(0.01, (r * (0.95 + layer * 0.035)) ** 2 - d * d))
            wire([at + way @ Vector((across * math.cos(a), across * math.sin(a), d)) for a in (k * math.tau / 72 for k in range(73))], 0.075, wool)


exec(source[source.index('# One warm lamp'):source.index('bpy.ops.render.render')])
scene.camera.data.ortho_scale, scene.camera.location = 20, (0, 1, 20)
scene.render.resolution_y = WIDTH // 2


def render(name, wide):
    png = Path(bpy.app.tempdir) / f'{name}.png'
    scene.render.filepath = str(png)
    bpy.ops.render.render(write_still=True)
    subprocess.run(['magick', png, '-trim', '+repage', '-resize', f'{wide}x>', '-quality', '88', '-define', 'webp:alpha-quality=90', SITE / f'source/img/sewniverse/{name}.webp'], check=True)


# The button has only the one word. The rest goes above it for the logo, where the white edges of the wool and of THE touch the ones round its letters.
row('SEWNIVERSE', 3.4, -1.0, [PINK, GOLD, TEAL, ORANGE, BLUE, GREEN, PINK, TEAL, GOLD, ORANGE], 0.26, 0.0075)
render('lettering', 800)

row('THE', 2.0, 1.22, [RED, GOLD, TEAL], 0.3, 0.02)
yarn(-5.35, 2.05, 1.12, GOLD, -0.5)
yarn(-3.65, 1.95, 0.82, PINK, -0.3)
button(3.0, 2.0, 0.95, BLUE)

# The thread, from the wool, behind THE and the button, to a loose end.
strand = smooth([(-3.0, 1.9, -0.35), (-2.2, 1.85, -0.4), (0, 1.95, -0.42), (3.0, 1.95, -0.4), (4.3, 1.75, -0.1), (5.3, 2.05, 0), (5.45, 2.7, 0.1), (4.95, 3.0, 0.15), (4.45, 2.65, 0.2), (4.65, 1.95, 0.2), (5.6, 1.6, 0.15), (6.5, 1.95, 0.1), (7.0, 2.5, 0.1)])
wire(strand, 0.1, felt(PINK, 1.4, bump=1.2))
wire([(p.x, p.y, -0.74) for p in strand], 0.22, backing)

render('logo', 1200)
