import {
  BufferAttribute, Color, DirectionalLight, EdgesGeometry, Group, HemisphereLight, Matrix4, Mesh, MeshLambertMaterial, OrthographicCamera, Scene, Vector3, WebGLRenderer
} from 'three'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js'
import { STLLoader } from 'three/addons/loaders/STLLoader.js'

const ink = '#26272d'
const paper = '#fff6e4'
const above = Math.PI / 6 // how far up you look down from
const rise = Math.cos(above)
const run = Math.sin(above)

// The outline of a part on the page, anticlockwise from the left: its corners' convex hull.
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
const outline = corners => {
  const inOrder = corners.toSorted((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = list => list.reduce((line, corner) => {
    while (line.length > 1 && cross(line.at(-2), line.at(-1), corner) <= 0) {
      line.pop()
    }

    line.push(corner)
    return line
  }, []).slice(0, -1)

  return [...half(inOrder), ...half(inOrder.reverse())]
}

const inside = (shape, corner) => shape.length > 2 && shape.every((from, i) => cross(from, shape[(i + 1) % shape.length], corner) > 0.5)

// How far it sticks out to one side (1 is right) between two heights.
const reach = (shape, top, bottom, side) => shape.reduce((most, a, i) => {
  const b = shape[(i + 1) % shape.length]
  const [from, to] = [Math.max(top, Math.min(a[1], b[1])), Math.min(bottom, Math.max(a[1], b[1]))]

  return from > to ? most : Math.max(most, ...[from, to].map(y => (a[1] === b[1] ? Math.max(a[0] * side, b[0] * side) : (a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])) * side)))
}, -Infinity)

// One renderer draws them all, a kit at a time, and each picture is copied to that kit's own canvas, as in characters-stage.js.
export const createStage = async folder => {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true })
  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, 4000)
  const sun = new DirectionalLight('#ffffff', 2.1)
  camera.position.set(0, 2000 * run, 2000 * rise)
  camera.lookAt(0, 0, 0)
  sun.position.set(-3, 6, 4)
  scene.add(sun, new HemisphereLight('#ffffff', '#cfc6b4', 1.9))

  const { colours, kits } = await fetch(`${folder}/kits.json`).then(response => response.json())
  const loader = new STLLoader()
  const shapes = new Map()
  const line = new LineMaterial({ color: ink, linewidth: 2.4 })
  const faint = new LineMaterial({ color: '#b9ad97', linewidth: 1.6 })
  const axis = new LineMaterial({ color: '#4b6fa5', linewidth: 2, dashed: true, dashSize: 3, gapSize: 2 })

  // Each file is loaded once, however many kits it's in.
  const shape = part => {
    if (!shapes.has(part.name)) {
      shapes.set(part.name, loader.loadAsync(`${folder}/${part.name}.stl`).then(geometry => {
        const { position } = geometry.attributes
        const shades = new Float32Array(position.count * 3)
        const [first, second] = [part.colour, part.change?.[1] ?? part.colour].map(name => new Color(colours[name]))
        const painted = Object.entries(part.paint ?? {}).flatMap(([name, faces]) => Array(faces * 3).fill(new Color(colours[name]))) // Big Red, whose file has its faces in this order
        const spots = new Map()

        for (let i = 0; i < position.count; i++) {
          const corner = i - i % 3
          const middle = (position.getZ(corner) + position.getZ(corner + 1) + position.getZ(corner + 2)) / 3
          ;(painted[i] ?? (middle > (part.change?.[0] ?? Infinity) + 0.05 ? second : first)).toArray(shades, i * 3)
          const spot = new Vector3().fromBufferAttribute(position, i)
          spots.set(spot.toArray().map(Math.round).join(), spot)
        }

        geometry.setAttribute('color', new BufferAttribute(shades, 3))

        return { geometry, edges: new LineSegmentsGeometry().fromEdgesGeometry(new EdgesGeometry(geometry, 10)), spots: [...spots.values()] }
      }))
    }

    return shapes.get(part.name)
  }

  const material = () => new MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })

  const load = async name => {
    const { parts, pieces: places } = kits[name]
    const made = await Promise.all(parts.map(shape))
    const looks = parts.map(material)
    const turn = new Group()
    const upright = new Matrix4().makeRotationX(-Math.PI / 2) // the files have z going up, and three.js has y

    const pieces = places.map(({ part, at, lift }) => {
      const { geometry, edges, spots } = made[part]
      const [a, b, c, d, e, f, g, h, i, x, y, z] = at
      const matrix = upright.clone().multiply(new Matrix4().set(a, d, g, x, b, e, h, y, c, f, i, z, 0, 0, 0, 1))
      const body = new Group()
      const mesh = new Mesh(geometry, looks[part])
      const lines = new LineSegments2(edges, line)
      const far = new Vector3(...lift).transformDirection(upright).multiplyScalar(Math.hypot(...lift))
      const corners = spots.map(spot => spot.clone().applyMatrix4(matrix))
      const step = Math.max(1, Math.floor(corners.length / 200))

      body.matrixAutoUpdate = false
      body.add(mesh, lines)
      turn.add(body)

      // The line it came along, from the end that goes in: straight up, and then out.
      const track = far.length() && parts[part].count && name !== 'town' ? new LineSegments2(new LineSegmentsGeometry().setPositions([0, 0, 0, 0, far.y, 0, 0, far.y, 0, ...far.toArray()]), axis) : null

      if (track) {
        const way = far.y ? new Vector3(0, Math.sign(far.y), 0) : far.clone().normalize()
        const near = Math.min(...corners.map(corner => corner.dot(way)))
        const end = corners.filter(corner => corner.dot(way) < near + 0.6)
        end.forEach(corner => track.position.addScaledVector(corner, 1 / end.length))
        track.computeLineDistances()
        turn.add(track)
      }

      return { part, body, lines, track, matrix, far, spots: corners.filter((_, i) => i % step === 0) }
    })

    // How much room it takes, together and apart, whichever way it's turned.
    const all = pieces.flatMap(({ spots }) => spots)
    const [low, high] = ['min', 'max'].map(end => ['x', 'z'].map(way => all.reduce((most, spot) => Math[end](most, spot[way]), end === 'min' ? Infinity : -Infinity)))
    const pivot = new Vector3((low[0] + high[0]) / 2, 0, (low[1] + high[1]) / 2)
    const room = [0, 1].map(apart => {
      const size = { wide: 0, top: -Infinity, bottom: Infinity }
      const there = pieces.filter(({ part }) => !apart || parts[part].count) // Big Red has gone by then
      there.forEach(({ spots, far }) => spots.forEach(spot => {
        const [x, y, z] = [spot.x + far.x * apart - pivot.x, spot.y + far.y * apart, spot.z + far.z * apart - pivot.z]
        const reach = Math.hypot(x, z)
        size.wide = Math.max(size.wide, reach)
        size.top = Math.max(size.top, y * rise + reach * run)
        size.bottom = Math.min(size.bottom, y * rise - reach * run)
      }))

      return size
    })

    turn.children.forEach(child => child.position.sub(pivot))
    const holder = new Group()
    holder.add(turn)

    return { parts, pieces, holder, turn, looks, pivot, room }
  }

  // Numbers beside the drawing, on whichever side each part is nearest, with a line to a corner of it that can be seen.
  const number = ({ kit, context, yaw, parts, pick, density }, scale, middle) => {
    const { width, height } = context.canvas
    const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)]
    const size = 11.5 * density
    const found = []

    const seen = kit.pieces.map(({ part, far, spots }, i) => {
      if (!kit.parts[part].count) {
        return { corners: [], shape: [], near: -Infinity }
      }

      const corners = spots.map(spot => {
        const [x, y, z] = [spot.x + far.x * parts[i].at - kit.pivot.x, spot.y + far.y * parts[i].at, spot.z + far.z * parts[i].at - kit.pivot.z]
        const back = z * cos - x * sin
        return [width / 2 + (x * cos + z * sin) * scale, height / 2 - (y * rise - back * run - middle) * scale, y * run + back * rise]
      })

      return { corners, shape: outline(corners), near: corners.reduce((sum, [, , near]) => sum + near, 0) / corners.length }
    })

    kit.pieces.forEach(({ part }, i) => {
      if (kit.parts[part].count === 0 || found.some(spot => spot.part === part)) {
        return
      }

      const { corners } = seen[i]
      const lean = corners.reduce((sum, [x]) => sum + x, 0) / corners.length - width / 2
      const side = Math.abs(lean) > width * 0.04 ? Math.sign(lean) : found.length % 2 ? 1 : -1
      const inOrder = corners.toSorted((a, b) => (b[0] - a[0]) * side)
      const [x, y] = inOrder.find(corner => !seen.some((other, j) => j !== i && other.near > corner[2] && inside(other.shape, corner))) ?? inOrder[0]
      found.push({ part, side, x, y, at: parts[i].at })
    })

    context.font = `700 ${size * 1.15}px Barlow, sans-serif`
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.lineCap = 'round'

    ;[-1, 1].forEach(side => {
      const column = found.filter(spot => spot.side === side).sort((a, b) => a.y - b.y)
      const gap = size * 2.35
      column.forEach((spot, i) => { spot.to = Math.max(size * 1.5, spot.y - size, i ? column[i - 1].to + gap : 0) })
      column.reverse().forEach((spot, i) => { spot.to = Math.min(height - size * 1.5, spot.to, i ? column[i - 1].to - gap : Infinity) })

      column.forEach(({ part, x, y, at, to }) => {
        // Just clear of everything at that height.
        const clear = seen.reduce((most, { shape }) => Math.max(most, reach(shape, to - size * 1.3, to + size * 1.3, side)), x * side) + size * 2
        const line = Math.max(size * 1.3, Math.min(width - size * 1.3, clear * side))
        const colour = pick === part ? '#c22a22' : ink
        context.globalAlpha = Math.max(0, Math.min(1, at * 2.5 - 1)) * (pick === null || pick === part ? 1 : 0.25)
        context.fillStyle = colour

        // On a strip of paper, or it's lost on the darker parts.
        ;[[paper, 3.5], [colour, 1.2]].forEach(([shade, wide]) => {
          context.strokeStyle = shade
          context.lineWidth = wide * density
          context.beginPath()
          context.moveTo(x, y)
          context.lineTo(line, to)
          context.stroke()
        })
        context.beginPath()
        context.arc(x, y, 2.2 * density, 0, 7)
        context.fill()
        context.beginPath()
        context.arc(line, to, size, 0, 7)
        context.fill()
        context.fillStyle = paper
        context.fillText(part + 1, line, to + size * 0.08)
      })
    })
    context.globalAlpha = 1
  }

  const draw = sheet => {
    const { kit, context, yaw, parts, pick, density } = sheet
    const { width, height } = context.canvas
    const spread = Math.max(0, Math.min(1.15, parts.reduce((sum, { at }) => sum + at, 0) / parts.length))
    const [edge, top] = [44 * density, 22 * density]
    const [together, apart] = kit.room.map(({ wide, top: high, bottom }) => ({ scale: Math.min((width / 2 - edge) / wide, (height - 2 * top) / (high - bottom)), middle: (high + bottom) / 2 }))
    const scale = together.scale + (apart.scale - together.scale) * spread
    const middle = together.middle + (apart.middle - together.middle) * spread

    kit.turn.rotation.y = yaw
    kit.pieces.forEach(({ part, body, lines, track, matrix, far }, i) => {
      const { at } = parts[i]
      body.matrix.makeTranslation(far.x * at - kit.pivot.x, far.y * at, far.z * at - kit.pivot.z).multiply(matrix)
      lines.material = pick === null || pick === part ? line : faint

      if (track) {
        track.visible = at > 0.05
        track.scale.setScalar(Math.max(0.001, at))
      }
    })
    kit.looks.forEach((look, part) => {
      const pale = pick !== null && pick !== part
      look.color.setScalar(pale ? 0.12 : 1)
      look.emissive.set(paper).multiplyScalar(pale ? 0.82 : 0)
    })

    if (renderer.domElement.width !== width || renderer.domElement.height !== height) {
      renderer.setSize(width, height, false)
    }

    Object.assign(camera, { left: -width / 2 / scale, right: width / 2 / scale, top: height / 2 / scale + middle, bottom: -height / 2 / scale + middle })
    camera.updateProjectionMatrix()
    line.linewidth = 1.2 * density
    faint.linewidth = 0.8 * density
    axis.linewidth = density
    axis.dashSize = 5 * density / scale
    axis.gapSize = 3.5 * density / scale

    scene.add(kit.holder)
    renderer.render(scene, camera)
    scene.remove(kit.holder)
    context.clearRect(0, 0, width, height)
    context.drawImage(renderer.domElement, 0, 0)

    if (sheet.element.dataset.print !== 'town') { // it has far too many
      number(sheet, scale, middle)
    }
  }

  return { load, draw }
}
