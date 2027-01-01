# /// script
# requires-python = ">=3.12"
# dependencies = ["fonttools[woff]", "manifold3d", "numpy"]
# ///
"""Makes Tiny Tarmac's 3D prints, and the drawings of them: uv run scripts/prints.py [kit…]
source/models/prints/           each part as an STL, each kit as a 3MF, and kits.json, which says how they go together
source/img/tiny-tarmac/prints/  each kit, together and apart, as line drawings
resources/images/prints/        its three views, with dimensions, for the page to include

Everything is in millimetres at Big Red's scale, 1:50, so a metre in the games is 20 mm here. Most sizes are the games' own.
x goes right, y goes back and z goes up. Big Red is from ../games/tiny/tiny-tarmac/print/big-red. It stops if a part isn't solid, is
too big for a small printer, has a piece that starts in mid-air, or runs into another when they're put together."""
import json, math, random, re, sys, xml.etree.ElementTree as ET, zipfile
from concurrent.futures import ProcessPoolExecutor
from itertools import combinations
from pathlib import Path

import numpy as np
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from manifold3d import CrossSection, Error, JoinType, Manifold, Mesh, OpType

SITE = Path(__file__).resolve().parent.parent
BIG_RED = SITE.parent / 'games/tiny/tiny-tarmac/print/big-red'
MODELS, PICTURES, VIEWS = SITE / 'source/models/prints', SITE / 'source/img/tiny-tarmac/prints', SITE / 'resources/images/prints'

FIT = 0.2  # the gap on each side of anything that goes into something else: raise it if a printer's parts are tight
BED = 180  # the smallest printer that everything fits on
TILE, BASE = 176, 6  # each diorama's width and depth, and how thick its ground is
PAINT = 0.6  # how far lines and lettering stand up, in a second colour
COLOURS = {'red': '#df3b30', 'charcoal': '#50535f', 'cream': '#f3ead6', 'tan': '#b98a57', 'amber': '#ffbe3d', 'grass': '#87964f', 'green': '#5f7440',
           'brown': '#7d5d43', 'stone': '#c4bbae', 'slate': '#5d6b74', 'blue': '#4b6fa5', 'orange': '#e07b2f'}


# Shapes. Boxes and the like are centred on x and y, and z is the bottom, as in the games' Shapes.ts.
def box(w, d, h, x=0, y=0, z=0):
    return Manifold.cube((w, d, h), True).translate((x, y, z + h / 2))


def taper(w, d, h, tw, td, x=0, y=0, z=0):
    return Manifold.hull_points([(x + sx * a / 2, y + sy * b / 2, z + k) for a, b, k in ((w, d, 0), (tw, td, h)) for sx in (-1, 1) for sy in (-1, 1)])


def ring(r, n, turn=None):
    turn = math.pi / n if turn is None else turn
    return CrossSection([[(r * math.sin(turn + i * math.tau / n), -r * math.cos(turn + i * math.tau / n)) for i in range(n)]])


def prism(r, h, n=8, x=0, y=0, z=0, top=None):
    points = [(x + px * k, y + py * k, z + h * (k != 1 or up)) for up, k in ((0, 1), (1, (r if top is None else top) / r)) for px, py in ring(r, n).to_polygons()[0]]
    return Manifold.hull_points(points)


def outline(*points):
    """A shape from its corners, whichever way round they are."""
    way = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(points, points[1:] + points[:1]))
    return CrossSection([list(points if way > 0 else points[::-1])])


def flat(points, h, z=0):
    return outline(*points).extrude(h).translate((0, 0, z))


def bar(ax, ay, bx, by, w, h, z=0):
    """A straight line from a to b, w wide."""
    return box(math.hypot(bx - ax, by - ay), w, h).rotate((0, 0, math.degrees(math.atan2(by - ay, bx - ax)))).translate(((ax + bx) / 2, (ay + by) / 2, z))


def union(*shapes):
    return Manifold.batch_boolean(shapes, OpType.Add)


FONT = TTFont(SITE / 'resources/fonts/barlow-latin-900-italic.woff2')


def lettering(words):
    glyphs, cmap, lines, at = FONT.getGlyphSet(), FONT.getBestCmap(), [], 0
    for char in words:
        pen = DecomposingRecordingPen(glyphs)
        glyphs[cmap[ord(char)]].draw(pen)
        for name, points in pen.value:
            points = [(x + at, y) for x, y in points]
            if name == 'moveTo':
                lines.append(points)
            elif name == 'lineTo':
                lines[-1] += points
            elif name == 'qCurveTo':  # three straight lines to each curve
                corners = points[:-1]
                for c, e in zip(corners, [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for a, b in zip(corners, corners[1:])] + points[-1:]):
                    s = lines[-1][-1]
                    lines[-1] += [tuple((1 - t) ** 2 * s[i] + 2 * t * (1 - t) * c[i] + t * t * e[i] for i in (0, 1)) for t in (1 / 3, 2 / 3, 1)]
        at += glyphs[cmap[ord(char)]].width
    return CrossSection([line[::-1] for line in lines])  # a font's outlines go the other way round


def text(words, width, h, x=0, y=0, z=0):
    shape = lettering(words)
    x0, y0, x1, y1 = shape.bounds()
    k = width / (x1 - x0)
    return shape.translate((-(x0 + x1) / 2, -(y0 + y1) / 2)).scale((k, k)).simplify(0.02).extrude(h).translate((x, y, z))


# Where things go.
def place(x=0, y=0, z=0, turn=0, lean=0):
    a, b = math.radians(turn), math.radians(lean)
    m = np.eye(4)
    m[:3, :3] = np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]) @ np.array([[1, 0, 0], [0, math.cos(b), -math.sin(b)], [0, math.sin(b), math.cos(b)]])
    m[:3, 3] = x, y, z
    return m


def onto(axis, degrees):
    c, s, m = math.cos(math.radians(degrees)), math.sin(math.radians(degrees)), np.eye(4)
    i, j = {'x': (1, 2), 'y': (2, 0), 'z': (0, 1)}[axis]
    m[i, i] = m[j, j] = c
    m[i, j], m[j, i] = -s, s
    return m


def triangles(solid):
    mesh = solid.to_mesh()
    return np.asarray(mesh.vert_properties, float)[:, :3], np.asarray(mesh.tri_verts, int)


class Part:
    """One thing to print, in one colour. `solid` is as it lies on the bed, and `back` puts it back where it was drawn.
    `change` is a second colour, and how high up it starts: a pause to change the filament, not a second nozzle.
    `paint` is every colour it has in the game, as how many of its faces are each one, in the order they're in its STL."""
    every = {}
    paint = None

    def __init__(self, name, title, colour, drawn, lay=None, change=None):
        turned = np.eye(4) if lay is None else lay
        solid = drawn.transform(turned[:3])
        x0, y0, z0, x1, y1, z1 = solid.bounding_box()
        down = place(-(x0 + x1) / 2, -(y0 + y1) / 2, -z0)
        self.name, self.title, self.colour, self.change = name, title, colour, change
        self.solid, self.back = solid.transform(down[:3]), np.linalg.inv(down @ turned)
        self.size = [round(v, 1) for v in (x1 - x0, y1 - y0, z1 - z0)]
        Part.every[name] = self

    # Two cones are one thing to print, twice.
    __hash__ = lambda self: hash(self.name)
    __eq__ = lambda self, other: self.name == other.name


class Piece:
    """A part where it goes. `lift` is how far it moves when the kit comes apart, and a guest belongs to another kit."""
    def __init__(self, part, at=None, lift=(0, 0, 0), guest=False):
        self.part, self.at, self.lift, self.guest = part, (np.eye(4) if at is None else at) @ part.back, np.array(lift, float), guest

    def solid(self, apart=0):
        m = self.at.copy()
        m[:3, 3] += self.lift * apart
        return self.part.solid.transform(m[:3])


def move(pieces, at, lift=(0, 0, 0), scale=1, guest=None):
    moved = []
    for p in pieces:
        q = Piece(p.part, None, at[:3, :3] @ p.lift * scale + np.array(lift, float), p.guest if guest is None else guest)
        q.at = at @ p.at
        moved.append(q)
    return moved


# Big Red, as it is in the game's own folder.
FILAMENTS = {'red': '4', 'charcoal': '8', 'tan': '0C', 'cream': '1C'}  # the four-colour truck's, in order, and what Bambu Studio calls each one on a face
PLATES = [('charcoal', place(z=24.8) @ onto('x', 180)), ('red', place(z=24.8)), ('tan', place(z=29.56))]  # the kit's: the chassis is wheels up


def meshes(file):
    """What's in a 3MF: each object's corners and faces, and the paint on each face."""
    space = {'m': 'http://schemas.microsoft.com/3dmanufacturing/core/2015/02'}
    for o in ET.fromstring(zipfile.ZipFile(BIG_RED / file).read('3D/3dmodel.model')).findall('.//m:object', space):
        faces = o.findall('.//m:triangle', space)
        yield (np.array([[float(v.get(k)) for k in 'xyz'] for v in o.findall('.//m:vertex', space)]),
               np.array([[int(t.get(k)) for k in ('v1', 'v2', 'v3')] for t in faces]), [t.get('paint_color', '4') for t in faces])


def normals(corners):
    n = np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0])
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def painted(points, faces, at, colour):
    """Each face's colour, from the same place on the four-colour truck. The ones inside it, where the parts meet, are the part's own colour."""
    (v, f, codes), = meshes('Big-Red-A1-AMS.3mf')
    truck, names = v[f], {code: name for name, code in FILAMENTS.items()}
    ways, sides = normals(truck), np.roll(truck, -1, 1) - truck
    corners, out = (points @ at[:3, :3].T + at[:3, 3])[faces], []
    for middle, way in zip(corners.mean(1), normals(corners)):
        near = np.flatnonzero((ways @ way > 0.999) & (np.abs(((middle - truck[:, 0]) * ways).sum(1)) < 0.02))
        inside = (np.cross(sides[near], middle - truck[near]) @ way > -0.005).all(1)
        out.append(names[codes[near[inside][0]]] if inside.any() else colour)
    return out


def big_red():
    chassis, body, parcels = (Manifold(Mesh(v.astype(np.float32), f.astype(np.uint32))) for v, f, _ in meshes('Big-Red-A1-Kit.3mf'))
    (charcoal, over), (red, low), (tan, high) = PLATES
    pieces = [Piece(Part('big-red-chassis', 'Chassis', charcoal, chassis.transform(over[:3]), onto('x', 180))),
              Piece(Part('big-red-body', 'Cab and flatbed', red, body), low, (0, 0, 42)),
              Piece(Part('big-red-parcels', 'Parcels and deck', tan, parcels), high, (0, 0, 88))]
    for p in pieces:
        p.part.paint = painted(*triangles(p.part.solid), p.at, p.part.colour)
    return pieces


def big_red_in_colour():
    """The kit's three plates, with the four-colour truck's paint and filaments, as a project for Bambu Studio."""
    kit, truck = (zipfile.ZipFile(BIG_RED / f'Big-Red-A1-{name}.3mf') for name in ('Kit', 'AMS'))
    files = {name: kit.read(name) for name in kit.namelist() if not name.endswith('.png')}  # its pictures are of the plain ones
    model, plates = files['3D/3dmodel.model'].decode(), files['Metadata/model_settings.config'].decode()
    paint = (FILAMENTS[c] for (v, f, _), (colour, at) in zip(meshes('Big-Red-A1-Kit.3mf'), PLATES) for c in painted(v, f, at, colour))
    model = re.sub(r'(<triangle [^>]*?)/>', lambda t: f'{t[1]} paint_color="{next(paint)}"/>', model)
    model = model.replace('Three plates', 'Three plates, four colours').replace('One colour per plate.', 'Four colours, in the order red, charcoal, tan and cream.')
    order = list(FILAMENTS)
    plates = re.sub(r'(value="\w+ - (\w+)"/>\s*<metadata key="extruder" value=")\d', lambda m: f'{m[1]}{order.index(m[2]) + 1}', plates)
    model, plates = (re.sub(r'(Chassis|Body|Parcels) - \w+', r'\1', words) for words in (model, plates))
    plates = re.sub(r'\s*<metadata key="thumbnail_file"[^>]*>', '', plates)
    plain, settings = (json.loads(z.read('Metadata/project_settings.config')) for z in (kit, truck))
    # The truck's filaments, without the supports that only the whole of it needs.
    settings |= {key: plain[key] for key in ('enable_support', 'support_threshold_angle')}
    settings['different_settings_to_system'][0] = plain['different_settings_to_system'][0]
    settings |= {key: settings[key] * 3 for key in ('wipe_tower_x', 'wipe_tower_y')}
    files |= {'3D/3dmodel.model': model.encode(), 'Metadata/model_settings.config': plates.encode(), 'Metadata/project_settings.config': json.dumps(settings, indent=4).encode()}
    files['_rels/.rels'] = re.sub(rb'\s*<Relationship [^>]*thumbnail"/>', b'', files['_rels/.rels'])
    return files


# The lamppost. The post lies on its side to print, so nothing on it is thicker than it is.
POST = CrossSection([[(-1.5, -2.5), (1.5, -2.5), (2.5, -1.5), (2.5, 1.5), (1.5, 2.5), (-1.5, 2.5), (-2.5, 1.5), (-2.5, -1.5)]])
SUNK = 5  # how far posts and trunks go into the ground


def hole(shape, depth, x=0, y=0, z=0):
    """What to take out of something for `shape` to go into, from z down."""
    return shape.offset(FIT, JoinType.Miter).extrude(depth + 1).translate((x, y, z - depth))


def lamppost():
    post = union(POST.extrude(104 + SUNK).translate((0, 0, -SUNK)), box(5, 34.5, 4, 0, -14.75, 100),
                 Manifold.hull_points([(x, y, z) for x in (-2.5, 2.5) for y, z in ((-2, 88), (-2, 101), (-15, 101))]))
    foot = union(prism(7, 5, top=5.6), prism(5.6, 6, z=4), prism(5.3, 8, z=10)) - hole(POST, 40, z=30)
    hood = taper(13, 23, 8.5, 8, 17, 0, -30, 97.5) - box(10 + 2 * FIT, 18 + 2 * FIT, 2.2, 0, -30, 96.5) - box(5 + 2 * FIT, 30, 4 + 2 * FIT, 0, -32 - FIT + 15, 100 - FIT)
    return [Piece(Part('lamppost-foot', 'Foot', 'charcoal', foot, change=(10, 'cream')), None, (0, 0, 14)),
            Piece(Part('lamppost-post', 'Post', 'charcoal', post, onto('y', 90)), None, (0, 0, 44)),
            Piece(Part('lamppost-hood', 'Hood', 'charcoal', hood), None, (0, -26, 44)),
            Piece(Part('lamppost-light', 'Light', 'amber', box(10, 18, 2.2, 0, -30, 96.5)), None, (0, -26, 24))]


def pavement(w, d, h):
    """Paving slabs, with a kerb along the front."""
    slab = taper(w, d, h, w, d) - Manifold.hull_points([(x, -d / 2 + a, h + b) for x in (-w, w) for a, b in ((-1, 0.01), (-1, -1.2), (1.2, 0.01))])
    lines = [box(w + 2, 0.7, 1, 0, -d / 2 + 5, h - 0.6)] + [box(0.7, d - 5, 1, x, 2.5, h - 0.6) for x in np.arange(-w / 2 + 20, w / 2 - 5, 20)]
    return slab - union(*lines)


def lamppost_stand():
    slab = pavement(44, 44, 8) - hole(POST, SUNK, 8, 8, 8)
    return Part('lamppost-stand', 'Pavement', 'stone', slab - POST.offset(FIT, JoinType.Miter).extrude(20).translate((0, 0, -SUNK)).rotate((0, -26, 0)).translate((-9, 8, 8)))


# Trees. Their trunks are one plain length, from the ground to inside the leaves.
TRUNK = ring(3.6, 6)
GOLD = (1 + 5 ** 0.5) / 2
CORNERS = [np.array(p) / math.hypot(1, GOLD) for a in (-1, 1) for b in (-GOLD, GOLD) for p in ((0, a, b), (a, b, 0), (b, 0, a))]
BALL = CORNERS + [(a + b) / np.linalg.norm(a + b) for a, b in combinations(CORNERS, 2) if np.linalg.norm(a - b) < 1.1]


def blob(r, x, y, z, tall=1.0, turn=0.0, foot=None):
    """The games' twenty-sided ball, cut once. With a foot, it runs down to a point there, so that it prints without supports."""
    c, s = math.cos(turn), math.sin(turn)
    points = [(x + r * (p[0] * c - p[1] * s), y + r * (p[0] * s + p[1] * c), z + r * tall * p[2]) for p in BALL]
    return Manifold.hull_points(points + ([foot] if foot else []))


def crown(r, seed):
    rand, middle = random.Random(seed), 0.2 * r
    shapes, a = [blob(r, 0, 0, middle, 0.75, rand.random() * 6)], rand.random() * 6
    for _ in range(5):
        q, z = r * (0.44 + rand.random() * 0.14), middle + r * (0.16 + rand.random() * 0.3)
        x, y = math.cos(a) * r * 0.6, math.sin(a) * r * 0.6
        shapes.append(blob(q, x, y, z, 0.9, rand.random() * 6, (x * 0.6, y * 0.6, z - 1.5 * q)))
        a += 1.26 + (rand.random() - 0.5) * 0.3
    shapes.append(blob(r * 0.52, -0.1 * r, 0.1 * r, middle + 0.62 * r, 0.85, rand.random() * 6))
    return union(*shapes).trim_by_plane((0, 0, 1), 0) - TRUNK.offset(FIT, JoinType.Miter).extrude(16).translate((0, 0, -2))


def tree(size):
    r, high, title, colour, seed = {'big': (34, 32, 'Big tree', 'orange', 5), 'small': (22, 26, 'Small tree', 'grass', 11)}[size]
    return [Piece(Part(f'tree-{size}-trunk', f'{title}: trunk', 'brown', TRUNK.extrude(SUNK + high + 13.5).translate((0, 0, -SUNK))), None, (0, 0, 16)),
            Piece(Part(f'tree-{size}-leaves', f'{title}: leaves', colour, crown(r, seed)), place(z=high), (0, 0, 40))]


def pine():
    pole, tiers, z = TRUNK.extrude(SUNK + 12 + 3 * 18 + 12).translate((0, 0, -SUNK)), [], 12
    for i, r in enumerate((30, 24.5, 19, 14)):
        cone = prism(r, 28 if i == 3 else 18, 9, top=0.8 if i == 3 else r * 0.42).rotate((0, 0, i * 20)) - TRUNK.offset(FIT, JoinType.Miter).extrude(14.5 if i == 3 else 30).translate((0, 0, -2))
        tiers.append(Piece(Part(f'pine-tier-{i + 1}', f'Pine: tier {i + 1}', 'green', cone), place(z=z), (0, 0, 26 + i * 13)))
        z += 18
    return [Piece(Part('pine-trunk', 'Pine: trunk', 'brown', pole), None, (0, 0, 14)), *tiers]


def stand():
    return Part('tree-stand', 'Stand', 'grass', prism(18, 7, 9, top=16) - hole(TRUNK, SUNK, z=7))


# Odds and ends.
def parcel(size):
    s, title = {'medium': (33, 'Medium'), 'small': (27, 'Small')}[size]
    h, t, core = round(s * 0.55, 1), round(s * 0.17, 1), box(s - 2.6, s - 2.6, round(s * 0.55, 1) - 1.3)
    cross = lambda w: union(box(w, s + 9, h + 9, z=-4), box(s + 9, w, h + 9, z=-4))
    card = union(box(s, s, h) - (cross(t + 2 * FIT) - core), box(s * 0.2, s * 0.13, 0.5, s * 0.3, -s * 0.32, h))
    tape = (cross(t) ^ box(s + 0.6, s + 0.6, h + 0.3)) - box(s - 2.6 + 2 * FIT, s - 2.6 + 2 * FIT, h - 1.3, z=0) - box(s - 2.6 + 2 * FIT, s - 2.6 + 2 * FIT, 2, z=-1)
    return [Piece(Part(f'parcel-{size}', f'{title} parcel', 'tan', card)), Piece(Part(f'tape-{size}', f'{title} parcel: tape', 'amber', tape, onto('x', 180)), None, (0, 0, 28))]


def cone():
    body = union(taper(16, 16, 2, 15, 15), prism(5.8, 19, z=2, top=1.6))
    slope = lambda z, more: 5.8 - (z - 2) * 4.2 / 19 + more
    band = prism(slope(8, 1.3), 5, z=8, top=slope(13, 1.3)) - prism(slope(7, FIT * 1.3), 7, z=7, top=slope(14, FIT * 1.3))
    return [Piece(Part('cone', 'Traffic cone', 'orange', body)), Piece(Part('cone-band', 'Traffic cone: band', 'cream', band), None, (0, 0, 22))]


def bench():
    ends = [box(2.4, 10, 11, x, 0) for x in (-15.8, 15.8)]
    return Piece(Part('bench', 'Bench', 'brown', union(box(34, 2.2, 18, 0, 3.9), box(34, 10, 2.4, z=7), *ends) - box(40, 1, 0.8, 0, 3.2, 13.6), onto('x', -90)))


def bin():
    return Piece(Part('wheelie-bin', 'Wheelie bin', 'green', union(taper(9, 9, 16, 11.4, 11.4), taper(11.4, 11.4, 1, 12.8, 13.4, z=16), taper(12.8, 13.4, 2.4, 10.5, 11, z=17)), change=(17, 'charcoal')))


def pillar_box():
    red = union(prism(5.3, 4), prism(4.8, 24), prism(4.8, 1, z=22, top=5.8), prism(5.8, 1.8, z=23), prism(5.8, 2, z=24.8, top=3)) - box(5, 1.4, 1.4, 0, -4.4, 18)
    return Piece(Part('pillar-box', 'Pillar box', 'charcoal', red, change=(4, 'red')))


# A parcel that opens, as big as the biggest on the truck, and the same one wrapped for Christmas.
def spare_lamppost():
    return Part('spare-lamppost', 'One lamppost (spare)', 'slate', union(box(9, 4, 2.4, 0, -14), box(2.4, 30, 2.4), box(12, 2.4, 2.4, 4.8, 13.8), box(5, 5, 3.2, 9.5, 11.5)))


def toy_truck():
    load = union(box(9, 9, 6, -9.5, 0, 6), box(7, 8, 5, -1, 0, 6), box(6.5, 6.5, 5, -6, 0, 11.5))
    truck = union(box(20, 13, 6, -5, 0), box(20, 13, 3, -5, 0, 6) - box(18, 11, 4, -5, 0, 6), box(10, 13, 9, 10, 0), taper(10, 13, 6, 6, 10.4, 10, 0, 9), box(2, 11, 3, 15.4, 0), load)
    wheels = [prism(3.2, 15, 10).translate((0, 0, -7.5)).rotate((90, 0, 0)).translate((x, 0, 3.05)) for x in (-10, 9.5)]
    return Part('toy-truck', 'One truck (what else?)', 'red', union(truck, *wheels).trim_by_plane((0, 0, 1), 0))


def wrapped(christmas=False):
    s, h, wall, deep = 43, 24, 2.4, 1.1
    name, card, band = ('christmas', 'green', 'red') if christmas else ('parcel', 'tan', 'amber')
    t, inside = 5.2 if christmas else 7.3, s - 2 * wall
    cross = lambda w: union(box(w, s + 9, h + 9, z=-4), box(s + 9, w, h + 9, z=-4))
    core = lambda gap: box(s - 2 * deep + gap, s - 2 * deep + gap, h - deep + gap / 2 + 5, z=-5)
    whole = box(s, s, h) - (cross(t + 2 * FIT) - core(0))
    split = h - wall
    carton = whole.trim_by_plane((0, 0, -1), -split) - box(inside, inside, h, z=wall)
    lid = union(whole.trim_by_plane((0, 0, 1), split), box(inside - 2 * FIT, inside - 2 * FIT, 2, z=split - 2) - box(inside - 5, inside - 5, 4, z=split - 3))
    tape = (cross(t) ^ box(s + 0.6, s + 0.6, h + 0.3)) - core(2 * FIT)
    out = [Piece(Part(f'{name}-box', 'Box', card, carton)), Piece(Part(f'{name}-lid', 'Lid', card, lid, onto('x', 180)), None, (0, 0, 50)),
           Piece(Part(f'{name}-tape', 'Ribbon' if christmas else 'Tape', band, tape, onto('x', 180)), None, (0, 0, 84))]
    if christmas:
        loops = [Manifold.hull_points([(k * x, y, z) for x, y, top in ((1, 1.8, 5), (9, 5, 10), (16, 6.4, 9), (17.5, 4, 6)) for y in (-y, y) for z in (0, top)]) for k in (-1, 1)]
        tails = [box(5, 17, 1.6).rotate((0, 0, k * 28)).translate((k * 5.5, -9, 0)) for k in (-1, 1)]
        out += [Piece(Part('christmas-bow', 'Bow', 'red', union(*loops, *tails, prism(4, 7, top=2.6))), place(z=h + 0.3), (0, 0, 104)),
                Piece(toy_truck(), place(0, 0, wall, 32), (0, 0, 27))]
    else:
        label = union(box(13, 9, 0.8), *(box(w, 0.9, 0.5, (w - 10.4) / 2, y, 0.8) for w, y in ((10.4, 2.4), (8, 0), (5.5, -2.4))))
        out += [Piece(Part('parcel-label', 'Label', 'cream', label, change=(0.8, 'charcoal')), place(12.5, -12.5, h), (14, -20, 62)),
                Piece(spare_lamppost(), place(-2, 0, wall, 48), (0, 0, 27))]
    return out


# The clock from the market square.
def clock():
    plinth = union(prism(34, 7), prism(27, 7, z=7)) - box(28 + 2 * FIT, 28 + 2 * FIT, 9, z=9)
    recess = [box(20 + 2 * FIT, 3, 20 + 2 * FIT, 0, -14, 86 - FIT).rotate((0, 0, a)) for a in (0, 90, 180, 270)]
    tower = box(28, 28, 109, z=9) - union(*recess, box(10, 2, 20, 0, -14, 14))
    cornice = union(taper(30, 30, 2, 34, 34, z=116), box(34, 34, 3, z=118)) - box(28 + 2 * FIT, 28 + 2 * FIT, 3, z=115)
    marks = [box(1.4 if i % 3 else 2, 2.6, 0.8, 0, 7.4, 2).rotate((0, 0, i * 30)) for i in range(0, 12, 3)]
    hands = [bar(0, 0, 5.2 * math.sin(a), 5.2 * math.cos(a), 1.6, 0.8, 2) if k else bar(0, 0, 7 * math.sin(a), 7 * math.cos(a), 1.2, 0.8, 2) for k, a in enumerate((math.radians(60), math.radians(305)))]
    face = Part('clock-face', 'Clock face', 'cream', union(box(20, 20, 2), prism(1.4, 0.8, z=2), *marks, *hands), change=(2, 'charcoal'))
    return [Piece(Part('clock-plinth', 'Plinth', 'slate', plinth)), Piece(Part('clock-tower', 'Tower', 'stone', tower), None, (0, 0, 22)),
            *(Piece(face, onto('z', a) @ place(0, -12.5, 96) @ onto('x', 90), (math.sin(math.radians(a)) * 22, -math.cos(math.radians(a)) * 22, 22)) for a in (0, 90, 180, 270)),
            Piece(Part('clock-cornice', 'Cornice', 'slate', cornice, onto('x', 180)), None, (0, 0, 44)), Piece(Part('clock-roof', 'Roof', 'slate', taper(34, 34, 36, 3, 3, z=121)), None, (0, 0, 62))]


# The logo, from the game's src/ui/logo.ts, in the same units until `cut` turns them into millimetres. Everything drops into a shallow tray.
def logo():
    k = 0.17
    shift = lambda points, x, y, scale=1: outline(*((x + a * scale, -(y + b * scale)) for a, b in points))
    block = lambda x, y, w, h: outline((x, -y), (x + w, -y), (x + w, -y - h), (x, -y - h))
    cut = lambda shape, h, z=0: shape.translate((-500, 250)).scale((k, k)).rotate(3).simplify(0.01).extrude(h).translate((0, 0, z))
    fit = lambda shape, by=1: shape.offset(by * FIT / k, JoinType.Miter)

    def fill(words, x, y, wide, size):
        shape = lettering(words).scale(size / 1000)
        x0, _, x1, _ = shape.bounds()
        return shape.translate((-x0, 0)).scale((wide / (x1 - x0), 1)).translate((x, -y))

    whole = lambda shape: max((CrossSection([c]) for c in shape.to_polygons()), key=lambda c: c.area())  # the biggest piece, without its holes
    joined = lambda *shapes: CrossSection.batch_boolean(shapes, OpType.Add)

    tarmac = shift([(52, 200), (974, 200), (940, 424), (18, 424)], 0, 0)
    tiny = shift([(78, 66), (510, 66), (488, 212), (56, 212)], 0, 0) - fit(tarmac, 2)
    turned = lambda shape: shape.translate((-80, 100)).rotate(7).translate((80 + 562, -100 - 26))
    boxes = [turned(block(*b)) for b in ((18, 72, 62, 48), (82, 72, 62, 48), (30, 28, 52, 44), (84, 32, 46, 40), (56, -8, 42, 36))]
    tapes = [turned(block(*b)) for b in ((44, 73, 11, 46), (108, 73, 11, 46), (51, 29, 10, 42), (102, 33, 9, 38), (73, -7, 9, 34))]
    body = shift([(4, 112), (152, 112), (152, 52), (156, 43), (164, 40), (202, 40), (213, 43), (220, 50), (242, 90), (246, 100), (246, 148), (4, 148)], 562, 26)
    window = shift([(172, 58), (198, 58), (208, 64), (222, 90), (172, 90)], 562, 26)
    wheels = [ring(24, 12).translate((562 + x, -26 - 148)) for x in (48, 196)]
    body = body - fit(joined(*wheels))
    load = whole(joined(*(b.offset(1, JoinType.Miter) for b in boxes)) - fit(body))
    curve = [(0, 0), (-3, -36), (0, -64), (5, -86), (14, -104), (26, -121), (44, -131), (66, -134), (92, -130)]
    lamp = shift([(76, -104), (88, -138), (128, -124), (116, -90)], 872, 196, 0.9)
    pole = [ring(8, 8).translate((872 + 0.9 * x, -196 - 0.9 * y)) for x, y in curve]
    post = whole(joined(*(joined(a, b).hull() for a, b in zip(pole, pole[1:]))) - fit(tarmac) - fit(lamp))
    shapes = [tarmac, tiny, load, body, *wheels, post, lamp]
    edge = whole(joined(*shapes).offset(32, JoinType.Round, 2, 12).offset(-15, JoinType.Round, 2, 12))
    tray, thick = 3, 1
    # Two legs, down to the road it stands on.
    foot = -47
    legs = [outline((x - 9, foot), (x + 9, foot), (x + 9, -20), (x - 9, -20)).extrude(tray) for x in (-52, 52)]
    sign = union(cut(edge, tray), *legs) - union(*(cut(fit(s), 5, tray - thick) for s in shapes))
    z = tray - thick
    grooves = [cut(b.offset(5, JoinType.Miter), 5, z + 2.4) - cut(b, 9, z) for b in boxes]
    parcels = cut(load, 4.4, z)
    for i, b in enumerate(boxes):  # each one in front of the ones before it
        parcels = parcels - (grooves[i] - union(*(cut(c, 9, z) for c in boxes[i + 1:]))) if i < 4 else parcels - grooves[i]
    front = [(t ^ boxes[i]) - joined(*(b.offset(5, JoinType.Miter) for b in boxes[i + 1:]), fit(body, 2)) for i, t in enumerate(tapes)]
    parcels = union(parcels, *(cut(t, PAINT, z + 4.4) for t in front))
    dashes = [shift([(x, 392), (x + 70, 392), (x + 68, 404), (x - 2, 404)], 0, 0) for x in range(66, 800, 120)]
    parts = [
        (Part('logo-tarmac', 'TARMAC', 'charcoal', union(cut(tarmac, 3, z), cut(fill('TARMAC', 62, 364, 864, 216), 1, z + 3), *(cut(d, 1, z + 3) for d in dashes)), change=(3, 'cream')), 34),
        (Part('logo-tiny', 'TINY', 'charcoal', union(cut(tiny, 3, z), cut(fill('TINY', 94, 188, 368, 156), 1, z + 3)), change=(3, 'amber')), 50),
        (Part('logo-parcels', 'Too many parcels', 'tan', parcels, change=(4.4, 'amber')), 32),
        (Part('logo-truck', 'Truck', 'red', union(cut(body, 5.4, z), cut(shift([(8, 129), (150, 129), (150, 135), (8, 135)], 562, 26) - fit(joined(*wheels), 2), PAINT, z + 5.4), cut(shift([(232, 108), (244, 108), (244, 124), (232, 124)], 562, 26), PAINT, z + 5.4)) - cut(fit(window), 9, z + 3.4), change=(5.4, 'cream')), 58),
        (Part('logo-window', 'Windscreen', 'slate', cut(window, 2.2, z + 3.4)), 84),
        (Part('logo-post', 'Lamppost (after)', 'slate', cut(post, 4, z)), 40),
        (Part('logo-lamp', 'Lamp', 'amber', cut(lamp, 5, z)), 62)]
    wheel = Part('logo-wheel', 'Wheel', 'charcoal', union(cut(wheels[0], 6.4, z), cut(ring(9, 8).translate((562 + 48, -26 - 148)), PAINT, z + 6.4)), change=(6.4, 'cream'))
    road = taper(150, 44, 7, 146, 40) - union(*(box(18 + 2 * FIT, tray + 2 * FIT, 9, x, 10, 3) for x in (-52, 52)))
    road = union(road, text('MIND THE LAMPPOST', 128, PAINT, 0, -8, 7))
    up = place(0, 10 + tray / 2, 3 - foot) @ onto('x', 90)
    second = onto('z', 0)
    second[:3, 3] = np.array([148 * k * math.cos(math.radians(3)), 148 * k * math.sin(math.radians(3)), 0])
    return [Piece(Part('logo-road', 'Road', 'charcoal', road, change=(7, 'cream'))), Piece(Part('logo-sign', 'Backing', 'cream', sign), up, (0, 0, 26)),
            *(Piece(p, up, (0, -out, 26)) for p, out in parts), Piece(wheel, up, (0, -80, 26)), Piece(wheel, up @ second, (0, -80, 26))]


# The dioramas: squares of the town, which go side by side.
AWAY = 420  # Big Red drives off the paper, rather than sit on what's being taken apart


def ground(name, title, colour, over, second, *cuts):
    return Piece(Part(name, title, colour, union(box(TILE, TILE, BASE), *over) - union(*cuts), change=(BASE, second)))


def street():
    top, back = BASE + 4, 64  # the pavement, on the back 48 mm of the road
    lamp, wood = (-46, 60), (26, 64)
    dashes = [box(38, 3.2, PAINT, x, -26, BASE) for x in (-58.7, 0, 58.7)]
    drain = union(*(box(1.2, 7, 1, 70 + i * 2.6, 35, BASE - 0.8) for i in range(5)))
    road = ground('street-road', 'Road', 'charcoal', [*dashes, text('MIND THE LAMPPOST', 156, PAINT, 0, -62, BASE)], 'cream', drain,
                  hole(POST, 1.4, *lamp, BASE), hole(TRUNK, 1.4, *wood, BASE))
    path = pavement(TILE, 48, 4).translate((0, back, BASE)) - hole(POST, 9, *lamp, top) - hole(TRUNK, 9, *wood, top)
    hedge = union(taper(70, 9, 19, 68.6, 7.6), *(taper(12, 10.4, 21, 10, 8, x) for x in (-24, 4, 27)))
    return [road, Piece(Part('street-pavement', 'Pavement', 'stone', path), None, (0, 0, 24)),
            Piece(Part('street-hedge', 'Hedge', 'green', hedge), place(-4, 81, top), (0, 14, 52)),
            *move(lamppost(), place(*lamp, top), (0, 0, 44)), *move(tree('small'), place(*wood, top), (0, 0, 40)),
            *move([bench()], place(-8, 62, top), (0, 0, 44)), *move([pillar_box()], place(74, 50, top), (0, 0, 40)), *move([bin()], place(-76, 72, top), (0, 0, 40)),
            *move(cone(), place(74, -4, BASE), (0, 0, 24)),
            *move(big_red(), place(-6, 7, BASE), (AWAY, 0, 0), 0, True)]


def loading_bay():
    lines = [box(156, 4, PAINT, 0, y, BASE) for y in (-54, 26)] + [box(4, 84, PAINT, x, -14, BASE) for x in (-76, 76)]
    yard = ground('depot-yard', 'Yard', 'charcoal', [*lines, text('DEPOT', 74, PAINT, 0, -72, BASE)], 'amber', box(TILE + 2, 5 + 2 * FIT, 3, 0, 85.5, BASE - 2))
    dock = box(TILE, 46, 18, 0, 60, BASE) - union(*(box(10.5 if i < 3 else 20, 50, 20, 53 + i * 10 + (i == 3) * 4.75, 60, BASE + 18 - i * 4.5) for i in range(1, 4))) - box(126 + 2 * FIT, 2, 7 + 2 * FIT, -23, 37, BASE + 10 - FIT)
    slants = [flat([(x - 8, -3.5), (x, -3.5), (x + 7, 3.5), (x - 1, 3.5)], PAINT, 1.6) for x in range(-58, 74, 16)]
    strip = Part('depot-strip', 'Warning strip', 'charcoal', box(126, 7, 1.6) + (union(*slants) ^ box(126, 7, 9)), change=(1.6, 'amber'))
    # Drawn lying down, with the saw-tooth roof at the back, and stood up on the yard.
    teeth = [(-88, 0), (88, 0), (88, 92), *(p for i in range(3, -1, -1) for p in ((-88 + 44 * i, 110), (-88 + 44 * i, 92)))][:-1]
    door = [box(64, 2.4, PAINT, -34, 22.5 + i * 7.3, 5) for i in range(7)] + [box(3, 46.2, PAINT, x, 44.4, 5) for x in (-67.5, -0.5)]
    wall = union(flat(teeth, 5), *door, text('PARCELS', 88, PAINT, -30, 87, 5)) - union(*(box(4 + 2 * FIT, 12 + 2 * FIT, 9, x, 66, -2) for x in (-74, 14)))
    # The brackets go through the wall, and the canopy rests on them.
    bracket = flat([(0, 0), (6, 0), (6, 0), (36, 8), (36, 12), (6, 12), (0, 12)], 4)
    canopy = box(112, 40, 3) - union(*(box(4 + 2 * FIT, 60, 1.2, x, 8, -0.2) for x in (-44, 44)))
    upright = place(0, 88, BASE - 2) @ onto('x', 90)
    side = onto('z', -90) @ onto('x', 90)
    bracket_part = Part('depot-bracket', 'Canopy bracket', 'charcoal', bracket)
    hang = [Piece(bracket_part, place(x + 2, 88, BASE - 2 + 60) @ side, (0, -26, 34)) for x in (-74, 14)]
    load = [*move([p for p in wrapped() if p.part.name != 'spare-lamppost'], place(34, 59, 24, 4), (0, 0, 40), 0.6), *move(parcel('medium'), place(-62, 60, 24, -12), (0, 0, 40)), *move(parcel('small'), place(-22, 62, 24, 20), (0, 0, 40))]
    return [yard, Piece(Part('depot-dock', 'Loading dock', 'stone', dock), None, (0, 0, 22)),
            Piece(strip, place(-23, 38, BASE + 13.5) @ onto('x', 90), (0, -24, 22)),
            Piece(Part('depot-wall', 'Warehouse', 'blue', wall, change=(5, 'cream')), upright, (0, 30, 34)), *hang,
            Piece(Part('depot-canopy', 'Canopy', 'slate', canopy), place(-30, 63, BASE - 2 + 71), (0, -26, 58)), *load,
            *move(big_red(), place(0, -14, BASE, 180), (-AWAY, 0, 0), 0, True)]


def cottage():
    hx, hy, wood = 8, 20, (-55, -55)
    lawn = ground('cottage-garden', 'Garden', 'grass', [box(24, 62, PAINT, hx, -57, BASE), box(98 - 0.6, 86 - 0.6, PAINT, hx, hy, BASE)], 'tan', hole(TRUNK, SUNK, *wood, BASE))
    lengths = [(172, 10, 0, 81), (10, 172, -81, 0), (10, 172, 81, 0), (76, 10, -48, -81), (60, 10, 56, -81)]
    hedge = union(*(taper(w, d, 20, w - 2, d - 2, x, y) for w, d, x, y in lengths), *(taper(13, 13, 22, 10, 10, x, y) for x, y in ((-79.5, 79.5), (79.5, 79.5), (-79.5, -79.5), (79.5, -79.5), (-16.5, -79.5), (32.5, -79.5))))
    faces = [(0, -32, -46), (0, 32, -46), (180, -28, -46), (180, 28, -46), (90, 0, -52), (270, 0, -52)]  # which way each window faces, and where it is on that wall
    pane = 22 + 2 * FIT
    walls = box(104, 92, 67) - box(98, 86, 80, z=-5) - union(*(box(pane, 2.8, pane, x, y, 23 - FIT).rotate((0, 0, a)) for a, x, y in faces), box(20 + 2 * FIT, 2.8, 44, 0, -46, -1))
    window = Part('cottage-window', 'Window', 'slate', union(box(22, 22, 2), box(22, 22, 0.8, z=2) - box(17.6, 17.6, 2, z=1), box(22, 1.8, 0.8, z=2), box(1.8, 22, 0.8, z=2)), change=(2, 'cream'))
    door = Part('cottage-door', 'Door', 'red', union(box(20, 42, 2), *(box(6.4, h, 0.6, x, y, 2) for x in (-4.4, 4.4) for h, y in ((12, -11), (17, 7))), box(1.6, 3, 0.8, 7.6, -2.6, 2)), change=(2, 'cream'))
    tiles = lambda more: union(box(120 + more, 108 + more, 4), taper(120 + more, 108 + more, 42, 44 + more, 5 + more, z=4))
    courses = union(*(box(200, 200, 1.4, z=4 + 42 * k) for k in (0.22, 0.44, 0.66)))
    roof = union(tiles(0), tiles(1.6) ^ courses, box(47, 7, 2.5, z=44.5)) - (box(104 + 2 * FIT, 92 + 2 * FIT, 4, z=-1) - box(98 - 2 * FIT, 86 - 2 * FIT, 9, z=-3)) - box(14 + 2 * FIT, 14 + 2 * FIT, 60, 34, 14, 14)
    chimney = union(box(14, 14, 42), taper(14, 14, 1.8, 17.6, 17.6, z=40.2), box(17.6, 17.6, 2, z=42), prism(3.8, 7, z=44))
    house = place(hx, hy, BASE)
    return [lawn, Piece(Part('cottage-hedge', 'Hedge', 'green', hedge), place(z=BASE), (0, 0, 24)), Piece(Part('cottage-walls', 'Walls', 'cream', walls), house, (0, 0, 40)),
            *(Piece(window, house @ onto('z', a) @ place(x, y + 1.4, 34) @ onto('x', 90), onto('z', a)[:3, :3] @ (0, -24, 0) + (0, 0, 40)) for a, x, y in faces),
            Piece(door, house @ place(0, -44.6, 21.8) @ onto('x', 90), (0, -24, 40)),
            Piece(Part('cottage-roof', 'Roof', 'slate', roof), house @ place(z=64), (0, 0, 74)), Piece(Part('cottage-chimney', 'Chimney', 'stone', chimney, change=(44, 'orange')), house @ place(34, 14, 78), (0, 0, 104)),
            *move(tree('small'), place(*wood, BASE), (0, 0, 30))]


def lamppost_kit():
    return [Piece(lamppost_stand()), *move(lamppost(), place(8, 8, 8))]


def trees():
    foot = stand()
    return [q for x, y, wood in ((-62, 0, tree('big')), (4, -4, tree('small')), (62, 2, pine())) for q in (Piece(foot, place(x, y)), *move(wood, place(x, y, 7)))]


def odds():
    return [*move(parcel('medium'), place(-34, 18, 0, 14)), *move(parcel('small'), place(12, 20, 0, -10)), *move([bin()], place(44, 16, 0, -12)),
            *move(cone(), place(-46, -18)), *move(cone(), place(-24, -24)), *move([bench()], place(10, -18)), *move([pillar_box()], place(44, -18))]


def town():
    """The three dioramas side by side, with the clock and two of the trees in the corner that's left."""
    corner = lambda pieces, x, y: move(pieces, place(x, y), (26, 26, 0), 0.7)
    free = lambda wood, x, y: corner([Piece(stand()), *move(wood, place(z=7))], x, y)
    pieces = [*move(street(), np.eye(4), (0, 0, 0), 0.7), *move(cottage(), place(0, TILE), (0, 26, 0), 0.7), *move([p for p in loading_bay() if not p.guest], place(TILE, 0), (26, 0, 0), 0.7),  # one Big Red is enough
              *corner(clock(), 172, 176), *free(tree('big'), 232, 126), *free(pine(), 226, 214)]
    for p in pieces:
        if p.guest:
            p.lift = np.array([0, -30, 50])  # or it would drive through the loading bay
    return pieces


KITS = {'town': town, 'big-red': big_red, 'logo': logo, 'parcel': wrapped, 'christmas-parcel': lambda: wrapped(True), 'lamppost': lamppost_kit, 'trees': trees, 'odds-and-ends': odds, 'town-clock': clock, 'street': street, 'loading-bay': loading_bay, 'cottage': cottage}


# The drawings: each edge of the low-poly shapes, cut off where something is in front of it.
def look(turn, high):
    a, e = math.radians(turn), math.radians(high)
    right, to = np.array([math.cos(a), math.sin(a), 0]), np.array([math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)])
    return np.array([right, np.cross(to, right), to])


def draw(solids, view, dots=5):
    """The lines that can be seen, as x0, y0, x1, y1 in mm, with y going up."""
    meshes = [(v @ view.T, f) for v, f in map(triangles, solids)]
    low, high = np.min([v.min(0) for v, _ in meshes], 0), np.max([v.max(0) for v, _ in meshes], 0)
    dots = min(dots, 1800 / max(high[:2] - low[:2]))
    w, h = np.ceil((high[:2] - low[:2]) * dots).astype(int) + 5
    depth, step, seen = np.full((h, w), -np.inf), 1 / dots, []
    for v, f in meshes:
        p = v.copy()
        p[:, :2] = (p[:, :2] - low[:2]) * dots + 2
        for a, b, c in p[f]:
            area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
            if area < 1e-6:
                continue  # it faces away, and something solid always has a front as well
            x0, x1 = max(0, math.ceil(min(a[0], b[0], c[0]))), min(w - 1, math.floor(max(a[0], b[0], c[0])))
            y0, y1 = max(0, math.ceil(min(a[1], b[1], c[1]))), min(h - 1, math.floor(max(a[1], b[1], c[1])))
            if x0 > x1 or y0 > y1:
                continue
            x, y = np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)[:, None]
            i = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / area
            j = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / area
            z, spot = i * a[2] + j * b[2] + (1 - i - j) * c[2], depth[y0:y1 + 1, x0:x1 + 1]
            np.copyto(spot, z, where=(i >= -1e-9) & (j >= -1e-9) & (i + j <= 1 + 1e-9) & (z > spot))
    near = np.full((h, w), np.inf)  # the furthest of each dot and its neighbours, so that an edge isn't hidden by its own faces
    pad = np.pad(depth, 1, constant_values=-np.inf)
    for i in range(3):
        for j in range(3):
            near = np.minimum(near, pad[i:i + h, j:j + w])
    for v, f in meshes:
        n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
        sides = {}
        for k, (a, b, c) in enumerate(f):
            for e in ((a, b), (b, c), (c, a)):
                sides.setdefault((min(e), max(e)), []).append(k)
        for (a, b), faces in sides.items():
            if len(faces) == 2 and (n[faces[0]] @ n[faces[1]] > 0.985 or max(n[faces[0]][2], n[faces[1]][2]) < -1e-6):
                continue
            p, q = v[a], v[b]
            count = max(2, int(np.linalg.norm(q[:2] - p[:2]) * dots / 2))
            t = (np.arange(count) + 0.5) / count
            at = p + (q - p) * t[:, None]
            x, y = ((at[:, :2] - low[:2]) * dots + 2).round().astype(int).T
            shown = np.concatenate([[False], at[:, 2] > near[y, x] - 0.35, [False]])
            for s, e in zip(*[np.flatnonzero(shown[1:] != shown[:-1])[i::2] for i in (0, 1)]):
                one, two = p + (q - p) * s / count, p + (q - p) * e / count
                if np.linalg.norm(two[:2] - one[:2]) > 0.05:
                    seen.append((*one[:2], *two[:2]))
    return join(seen)


def join(lines):
    """Puts lines that carry on from each other together, and drops the ones on top of each other."""
    rows = {}
    for x0, y0, x1, y1 in lines:
        a = math.atan2(y1 - y0, x1 - x0) % math.pi
        a = 0 if math.pi - a < 0.002 else a
        c, s = math.cos(a), math.sin(a)
        rows.setdefault((round(a, 2), round((y0 * c - x0 * s) * 5)), []).append((*sorted((x0 * c + y0 * s, x1 * c + y1 * s)), c, s, y0 * c - x0 * s))
    joined = []
    for spans in rows.values():
        spans.sort()
        now = list(spans[0])
        for span in spans[1:]:
            if span[0] <= now[1] + 0.3:
                now[1] = max(now[1], span[1])
            else:
                joined.append(now)
                now = list(span)
        joined.append(now)
    return [(u * c - o * s, u * s + o * c, v * c - o * s, v * s + o * c) for u, v, c, s, o in joined]


def path(lines, x0, y1):
    n = lambda v: f'{v:.1f}'.removesuffix('.0').replace('-0.', '-.').removeprefix('0') or '0'
    return ''.join(f'M{n(a - x0)} {n(y1 - b)}L{n(c - x0)} {n(y1 - d)}' for a, b, c, d in lines)


def extent(lines):
    p = np.array(lines).reshape(-1, 2)
    return *p.min(0), *p.max(0)


def picture(pieces, apart):
    """A drawing of a whole kit from above one corner, as a file of its own."""
    lines = draw([p.solid(apart) for p in pieces if not (apart and p.guest)], look(32, 30), 4)
    x0, y0, x1, y1 = extent(lines)
    m = 2
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {x1 - x0 + 2 * m:.0f} {y1 - y0 + 2 * m:.0f}" fill="none" stroke="#26272d" stroke-linecap="round"><path vector-effect="non-scaling-stroke" d="{path(lines, x0 - m, y1 + m)}"/></svg>\n'


def views(pieces, names=('Front', 'Side', 'Top')):
    """From the front, the right-hand side and above, all to the same scale, and measured."""
    solids = [p.solid() for p in pieces if not p.guest]
    sides = [(names[0], np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]]), True, True), (names[1], np.array([[0, 1, 0], [0, 0, 1], [1, 0, 0]]), True, False), (names[2], np.eye(3), False, False)]
    drawn = [(name, draw(solids, view.astype(float)), across, up) for name, view, across, up in sides]
    boxes = [extent(lines) for _, lines, _, _ in drawn]
    wide, tall = [x1 - x0 for x0, _, x1, _ in boxes], max(y1 - y0 for _, y0, _, y1 in boxes)
    # How much of the page a millimetre takes. A sheet has room for about 1000 by 340 pixels, and a phone for 290 across, one above the other.
    size = max(sum(wide) / 52, tall / 21)  # the lettering, about the same on the page whatever the kit
    sheet, phone = min(100 / (sum(wide) + 8.6 * size), 34 / tall), min(100 / (max(wide) + 4.4 * size), 117 / tall)
    out, r = [], lambda v: round(v, 1)
    for name, lines, across, up in drawn:
        x0, y0, x1, y1 = extent(lines)
        w, h, left, under = x1 - x0, y1 - y0, size * (3.4 if up else 1), size * (3.4 if across else 0.6)
        marks, g, k = [], size * 1.7, size * 0.55
        if across:
            y = h + g
            marks.append(f'<path d="M{r(left)} {r(h + size * 0.4)}V{r(y + k)}M{r(left + w)} {r(h + size * 0.4)}V{r(y + k)}M{r(left)} {r(y)}H{r(left + w)}M{r(left + k)} {r(y - k / 2)}L{r(left)} {r(y)}l{r(k)} {r(k / 2)}M{r(left + w - k)} {r(y - k / 2)}L{r(left + w)} {r(y)}l{r(-k)} {r(k / 2)}"/><text x="{r(left + w / 2)}" y="{r(y + size * 1.25)}">{w:.0f}</text>')
        if up:
            x = left - g
            marks.append(f'<path d="M{r(left - size * 0.4)} 0H{r(x - k)}M{r(left - size * 0.4)} {r(h)}H{r(x - k)}M{r(x)} 0V{r(h)}M{r(x - k / 2)} {r(k)}L{r(x)} 0l{r(k / 2)} {r(k)}M{r(x - k / 2)} {r(h - k)}L{r(x)} {r(h)}l{r(k / 2)} {r(-k)}"/><text transform="translate({r(x - size * 0.4)} {r(h / 2)})rotate(-90)">{h:.0f}</text>')
        whole = left + w + size
        out.append(f'<figure style="--sheet:{whole * sheet:.1f}%;--phone:{whole * phone:.1f}%"><svg viewBox="0 {r(-size)} {r(whole)} {r(h + under + size)}" font-size="{r(size)}" role="img" aria-label="{name} view, {w:.0f} by {h:.0f} mm"><path d="{path(lines, x0 - left, y1)}"/><g>{"".join(marks)}</g></svg><figcaption>{name}</figcaption></figure>')
    return '\n'.join(out) + '\n'


def save(file, data):
    """Only if it's different, as the development site is built again for each file that changes."""
    if not file.exists() or file.read_bytes() != data:
        file.write_bytes(data)


# The files to print.
def stl(part):
    v, f = triangles(part.solid)
    if part.paint:
        f = f[np.argsort([list(COLOURS).index(c) for c in part.paint], kind='stable')]
    corners = v[f].astype('<f4')
    n = np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0])
    data = np.zeros(len(f), np.dtype([('n', '<f4', 3), ('v', '<f4', (3, 3)), ('a', '<u2')]))
    data['n'], data['v'] = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12), corners
    return b'Tiny Tarmac, 1:50, millimetres'.ljust(80) + np.uint32(len(f)).tobytes() + data.tobytes()


def three_mf(title, counts):
    """All of a kit's parts, laid out in rows. Only the standard parts of the format, so that any slicer opens it."""
    colours, objects, items, x, y, deep = sorted({p.colour for p in counts}), [], [], 0, 0, 0
    for i, (p, count) in enumerate(sorted(counts.items(), key=lambda c: -c[0].size[1]), 2):
        v, f = triangles(p.solid)
        points, faces = ''.join(f'<vertex x="{a:.4f}" y="{b:.4f}" z="{c:.4f}"/>' for a, b, c in v), ''.join(f'<triangle v1="{a}" v2="{b}" v3="{c}"/>' for a, b, c in f)
        objects.append(f'<object id="{i}" type="model" name="{p.title}" pid="1" pindex="{colours.index(p.colour)}"><mesh><vertices>{points}</vertices><triangles>{faces}</triangles></mesh></object>')
        for _ in range(count):
            if x and x + p.size[0] > 250:
                x, y, deep = 0, y + deep + 5, 0
            items.append(f'<item objectid="{i}" transform="1 0 0 0 1 0 0 0 1 {x + p.size[0] / 2:.3f} {y + p.size[1] / 2:.3f} 0"/>')
            x, deep = x + p.size[0] + 5, max(deep, p.size[1])
    bases = ''.join(f'<base name="{c.title()}" displaycolor="{COLOURS[c]}"/>' for c in colours)
    return {'[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>',
            '_rels/.rels': '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>',
            '3D/3dmodel.model': f'<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Title">{title}</metadata><resources><basematerials id="1">{bases}</basematerials>{"".join(objects)}</resources><build>{"".join(items)}</build></model>'}


def zipped(file, files):
    with zipfile.ZipFile(file, 'w', zipfile.ZIP_DEFLATED) as z:
        for name, words in files.items():
            z.writestr(zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0)), words, zipfile.ZIP_DEFLATED)  # the same date, so that the same kit is the same file


def check(name, pieces):
    problems = []
    for p in {p.part for p in pieces}:
        if p.solid.status() != Error.NoError or p.solid.volume() <= 0:
            problems.append(f'{p.name} is not solid: {p.solid.status()}')
        if len(p.solid.decompose()) != 1:
            problems.append(f'{p.name} is in {len(p.solid.decompose())} pieces')
        if max(p.size) > BED:
            problems.append(f'{p.name} is too big: {p.size}')
        under = p.solid.slice(0.1)
        for z in np.arange(0.5, p.size[2], 0.4):
            over = p.solid.slice(z)
            if loose := [c for c in over.decompose() if c.area() > 0.05 and (c ^ under).is_empty()]:
                problems.append(f'{p.name} starts in mid-air at {z:.1f} mm, {sum(c.area() for c in loose):.1f} mm²')
            under = over
        v, f = triangles(p.solid)
        n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
        area = np.linalg.norm(n, axis=1) / 2
        steep, bed = (n[:, 2] / np.maximum(2 * area, 1e-12) < -0.75) & (v[f][:, :, 2].max(1) > 0.05), v[f][:, :, 2].max(1) < 0.01
        if '--overhangs' in sys.argv:
            print(f'{name:14} {p.name:22} {str(p.size):22} on the bed {area[bed].sum():7.0f} mm²  overhanging {area[steep].sum():6.0f} mm²  {len(f)} triangles')
    placed = [(p, p.solid()) for p in pieces]
    for (a, one), (b, two) in combinations(placed, 2):
        i, j = one.bounding_box(), two.bounding_box()
        if all(i[k] < j[k + 3] and j[k] < i[k + 3] for k in range(3)) and (shared := (one ^ two).volume()) > 2:
            problems.append(f'{a.part.name} runs into {b.part.name}: {shared:.0f} mm³')
    return problems


def make(name):
    pieces = KITS[name]()
    if problems := check(name, pieces):
        return name, None, problems
    parts = list(dict.fromkeys(p.part for p in pieces))
    own = [p for p in pieces if not p.guest]
    (PICTURES / f'{name}.svg').write_text(picture(pieces, 0))
    if name != 'town':
        (PICTURES / f'{name}-apart.svg').write_text(picture(pieces, 1))
        (VIEWS / f'{name}.html').write_text(views(pieces, ('Side', 'Front', 'Top') if name == 'big-red' else ('Front', 'Side', 'Top')))
    counts = {part: sum(p.part == part for p in own) for part in parts}
    for part in parts:
        save(MODELS / f'{part.name}.stl', stl(part))
    if name not in ('town', 'big-red'):
        zipped(MODELS / f'{name}.3mf', three_mf(f'Tiny Tarmac: {name.replace("-", " ")}', {p: n for p, n in counts.items() if n}))
    elif name == 'big-red':
        zipped(MODELS / 'Big-Red-A1-AMS-Kit.3mf', big_red_in_colour())
    boxes = np.array([p.solid().bounding_box() for p in own])
    return name, {
        'size': [round(float(v)) for v in boxes[:, 3:].max(0) - boxes[:, :3].min(0)],
        'parts': [{'name': p.name, 'title': p.title, 'colour': p.colour, 'count': counts[p], 'size': p.size, **({'change': [p.change[0], p.change[1]]} if p.change else {}), **({'paint': {c: p.paint.count(c) for c in COLOURS if c in p.paint}} if p.paint else {})} for p in parts],
        'pieces': [{'part': parts.index(p.part), 'at': [round(float(v), 4) for v in p.at[:3].T.flatten()], 'lift': [round(float(v), 1) for v in p.lift]} for p in pieces],
    }, []


if __name__ == '__main__':
    names = [n for n in sys.argv[1:] if not n.startswith('-')] or list(KITS)
    for folder in (MODELS, PICTURES, VIEWS):
        folder.mkdir(parents=True, exist_ok=True)
    for file in ('Big-Red-A1-Kit.3mf', 'Big-Red-A1.3mf', 'Big-Red-A1-AMS.3mf', 'Big-Red.stl'):
        save(MODELS / file, (BIG_RED / file).read_bytes())
    index = MODELS / 'kits.json'
    done = json.loads(index.read_text())['kits'] if index.exists() else {}
    with ProcessPoolExecutor(6) as pool:
        results = list(pool.map(make, names))
    if wrong := [f'{name}: {p}' for name, _, problems in results for p in problems]:
        sys.exit('\n'.join(wrong))
    done |= {name: kit for name, kit, _ in results}
    index.write_text(json.dumps({'colours': COLOURS, 'kits': {n: done[n] for n in KITS if n in done}}, separators=(',', ':')) + '\n')
    print(', '.join(f'{name} ({len(kit["pieces"])} pieces, {" × ".join(map(str, kit["size"]))} mm)' for name, kit, _ in results))
