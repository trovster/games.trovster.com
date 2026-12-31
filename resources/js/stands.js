import {
  BoxGeometry, CanvasTexture, CircleGeometry, Color, Float32BufferAttribute, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, SRGBColorSpace, Vector2
} from 'three'

// What each game's vehicles are shown on. The top is at 0, and nothing reaches further than 1.2 from the middle, or it would leave its picture as it turns.
const radius = 1.16
const tau = Math.PI * 2

export const paint = (width, height, draw) => {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'))

  return new CanvasTexture(canvas)
}

const shadow = new MeshBasicMaterial({
  map: paint(128, 128, context => {
    const spread = context.createRadialGradient(64, 64, 0, 64, 64, 64)
    Object.entries({ 0: 0.45, 0.4: 0.26, 0.7: 0.08, 1: 0 }).forEach(([at, dark]) => spread.addColorStop(at, `rgb(0 0 0 / ${dark})`))
    context.fillStyle = spread
    context.fillRect(0, 0, 128, 128)
  }),
  transparent: true,
  depthWrite: false,
  toneMapped: false
})

// A soft shadow, where something meets the ground.
export const blot = (x, z, y, material = shadow) => {
  const mesh = new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material)
  mesh.scale.set(x, 1, z)
  mesh.position.y = y
  mesh.renderOrder = -1

  return mesh
}

const solid = (geometry, material) => {
  const mesh = new Mesh(geometry, material)
  mesh.castShadow = mesh.receiveShadow = true

  return mesh
}

const matt = options => new MeshStandardMaterial({ roughness: 0.8, toneMapped: false, ...options })

// Something round, from its profile: from the middle of the top, over the edge. `colour` is given which part of the profile it is, and how far round.
const round = (profile, slices, colour) => {
  const geometry = new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)).reverse(), slices).toNonIndexed()
  const parts = profile.length - 1
  const colours = Array.from({ length: geometry.attributes.position.count }, (_, corner) => {
    const side = Math.floor(corner / 6)

    return new Color(colour(parts - 1 - side % parts, Math.floor(side / parts))).toArray()
  })
  geometry.setAttribute('color', new Float32BufferAttribute(colours.flat(), 3))

  return solid(geometry, matt({ vertexColors: true, flatShading: true }))
}

// A straight piece of something. `draw` has its middle at 0,0, with the front of the vehicle at the bottom, in the scene's own units.
const slab = (width, length, deep, draw, side, Material = matt) => {
  const scale = 1024 / length
  const sheet = (across, down, painter) => {
    const map = paint(Math.round(across * scale), Math.round(down * scale), context => {
      context.scale(scale, scale)
      context.translate(across / 2, down / 2)
      painter(context, across, down)
    })
    map.colorSpace = SRGBColorSpace
    map.anisotropy = 8

    return Material({ map })
  }
  const edges = typeof side === 'function' ? [sheet(length, deep, side), sheet(width, deep, side)] : [side, side].map(color => Material({ color }))
  const mesh = solid(new BoxGeometry(width, deep, length).translate(0, -deep / 2, 0), [edges[0], edges[0], sheet(width, length, draw), edges[1], edges[1], edges[1]])

  return new Group().add(mesh, blot(width * 1.5, length * 1.2, -deep - 0.004))
}

const bar = (context, colour, x, z, width, length) => {
  context.fillStyle = colour
  context.fillRect(x - width / 2, z - length / 2, width, length)
}

// Evenly spaced along something, from its middle.
const along = (length, gap, each) => {
  const count = Math.floor(length / gap)
  Array.from({ length: count }, (_, i) => each((i - (count - 1) / 2) * gap, i))
}

const standing = (disc, deep) => new Group().add(disc, blot(radius * 2.3, radius * 2.3, -deep - 0.004))

// Tiny Tarmac's: a grey top, and a striped edge that shows it turning.
const turntable = () => {
  const deep = 0.12
  const [top, dark, pale] = ['#70727e', '#2b2c33', '#f3ead6']
  const profile = [[0, 0], [radius - 0.15, 0], [radius - 0.13, 0], [radius - 0.015, 0], [radius, -0.015], [radius, 0.03 - deep], [radius - 0.05, 0.03 - deep], [radius - 0.05, -deep]]
  const stripes = slice => Math.floor(slice / 3) % 2 ? pale : dark

  return { stand: standing(round(profile, 96, (part, slice) => [top, pale][part] ?? (part < 5 ? stripes(slice) : dark)), deep) }
}

// Turbo Poly Rally's: a plain disc, from its own showroom.
const disc = () => {
  const deep = 0.09

  return { stand: standing(round([[0, 0], [radius, 0], [radius, -deep]], 36, part => part ? '#c79a8d' : '#e8c3b4'), deep) }
}

// Hairpin Heroes': the one in its garage, lit in the colour of the car.
const podium = async ({ gltf, models, colour }) => {
  const { scene } = await gltf.loadAsync(`${models}/podium.glb`)
  scene.scale.set(radius / 3.6, 0.46, radius / 3.6)
  scene.traverse(mesh => {
    if (mesh.isMesh) {
      mesh.castShadow = mesh.receiveShadow = true
      mesh.material.toneMapped = false
      mesh.material.metalness = 0

      if (mesh.material.name === 'cyan') {
        mesh.material = new MeshBasicMaterial({ color: colour, toneMapped: false })
      }
    }
  })

  return { stand: standing(scene, 0.23), y: -0.45 }
}

// Tiny Tide's: a pool with the red and white edge of its boathouse. The boat turns in it, and the water stays where it is.
const pool = ({ x, z }) => {
  const inner = radius - 0.15
  const water = paint(1024, 1024, context => {
    context.translate(512, 512)
    context.scale(512, 512)
    const depth = context.createRadialGradient(0, 0, 0.2, 0, 0, 1)
    Object.entries({ 0: '#147a9e', 0.7: '#2596b0', 0.93: '#4fcfcf', 1: '#8fe3dc' }).forEach(([at, tone]) => depth.addColorStop(at, tone))
    context.fillStyle = depth
    context.fillRect(-1, -1, 2, 2)
    context.lineCap = 'round'
    // Ripples: short, wandering strokes.
    Array.from({ length: 70 }, (_, i) => {
      const [from, out, long] = [i * 2.4, 0.2 + 0.74 * Math.sqrt((i + 0.5) / 70), 0.09 + (i % 5) * 0.025]
      const [left, top] = [Math.cos(from) * out, Math.sin(from) * out]
      context.strokeStyle = `rgb(255 255 255 / ${0.16 + (i % 4) * 0.07})`
      context.lineWidth = 0.008 + (i % 3) * 0.003
      context.beginPath()
      context.moveTo(left - long, top)
      context.bezierCurveTo(left - long / 3, top - 0.035, left + long / 3, top + 0.035, left + long, top)
      context.stroke()
    })
  })
  water.colorSpace = SRGBColorSpace
  water.anisotropy = 8

  const ring = Array.from({ length: 13 }, (_, i) => [radius - 0.075 - Math.cos(i / 12 * Math.PI) * 0.075, Math.sin(i / 12 * Math.PI) * 0.06])
  const rim = round([...ring, [radius, -0.14]], 96, (_, slice) => Math.floor(slice / 6) % 2 ? '#fffdf2' : '#df3b30')
  const surface = new Mesh(new CircleGeometry(inner + 0.02, 64).rotateX(-Math.PI / 2), matt({ map: water, roughness: 0.35 }))
  surface.receiveShadow = true

  // Foam round the hull, which goes with the boat.
  const foam = new MeshBasicMaterial({
    map: paint(256, 256, context => {
      context.translate(128, 128)
      context.lineCap = 'round'
      ;[[88, 9, 0.75], [103, 5, 0.45], [118, 3, 0.25]].forEach(([out, wide, strong], ripple) => {
        context.strokeStyle = `rgb(255 255 255 / ${strong})`
        context.lineWidth = wide
        Array.from({ length: 9 }, (_, i) => {
          context.beginPath()
          context.arc(0, 0, out, i * tau / 9 + ripple, i * tau / 9 + ripple + 0.5)
          context.stroke()
        })
      })
    }),
    transparent: true,
    depthWrite: false,
    toneMapped: false
  })

  return { still: standing(new Group().add(rim, surface), 0.14), stand: blot(x * 1.72, z * 1.29, 0.004, foam) }
}

// Tiny Turbulence's: its mown strip, with dashes down both sides and lines along the middle.
const runway = () => {
  const [width, length, white] = [1.06, 2.08, '#fffdf2']
  const stand = slab(width, length, 0.12, context => {
    bar(context, '#86aa4e', 0, 0, width, length)
    along(length, length / 8, (z, i) => bar(context, i % 2 ? '#b4d673' : '#a2c763', 0, z, width - 0.12, length / 8 + 0.002))
    along(length, 0.3, z => bar(context, white, 0, z, 0.035, 0.17))
  }, (context, across, down) => {
    bar(context, '#7a5d3f', 0, 0, across, down)
    bar(context, '#6f9440', 0, -down / 2, across, down * 0.6)
  })
  along(length, 0.26, z => [-1, 1].forEach(side => stand.add(solid(new BoxGeometry(0.035, 0.022, 0.14).translate(side * (width / 2 - 0.045), 0.011, z), matt({ color: white })))))

  return { stand }
}

// Tailhook's: a piece of the carrier's deck, with its lines and two of its wires.
const deck = () => {
  const [width, length, white] = [1.3, 1.94, '#eeeada']

  return {
    stand: slab(width, length, 0.13, context => {
      bar(context, '#414d57', 0, 0, width, length)
      along(length, 0.216, z => bar(context, '#36424c', 0, z, width, 0.006))
      ;[-1, 1].forEach(side => {
        bar(context, white, side * 0.46, 0, 0.022, length)
        along(length, 0.12, z => bar(context, white, side * 0.41, z, 0.018, 0.07))
        along(length, 0.1, z => bar(context, '#e65335', side * 0.57, z, 0.04, 0.05))
      })
      bar(context, '#ffba32', 0, 0, 0.022, length)
      along(length, 0.3, z => bar(context, white, 0, z, 0.045, 0.16))
      ;[-0.62, -0.3].forEach(z => {
        bar(context, '#1b242c', 0, z + 0.012, width, 0.014)
        bar(context, '#b9c4c9', 0, z, width, 0.012)
      })
    }, (context, across, down) => {
      bar(context, '#617384', 0, 0, across, down)
      bar(context, '#9cabb4', 0, -down / 2, across, down * 0.3)
      along(across, 0.16, x => bar(context, '#4b5b69', x, down * 0.12, 0.012, down * 0.75))
    })
  }
}

// Rough Draft's: a straight road, drawn in ink on paper, with a hatched shadow.
const road = ({ x, z }) => {
  const [width, length, ink, paper] = [1.1, 2.04, '#1d1d1d', '#f6f3ea']
  // The same wobbles every time, so that the picture and the model match.
  let seed = 7
  const wobble = by => ((seed = seed * 16807 % 2147483647) / 2147483647 - 0.5) * 2 * by
  const pen = (context, points, thick, by = 0.004) => {
    context.strokeStyle = ink
    context.lineWidth = thick
    context.lineCap = context.lineJoin = 'round'
    context.beginPath()
    points.forEach(([fromX, fromZ], i) => {
      const [toX, toZ] = points[i + 1] ?? []
      const steps = Math.ceil(Math.hypot(toX - fromX, toZ - fromZ) / 0.07) || 0
      Array.from({ length: steps + 1 }, (_, n) => context.lineTo(fromX + (toX - fromX || 0) * n / (steps || 1) + wobble(by), fromZ + (toZ - fromZ || 0) * n / (steps || 1) + wobble(by)))
    })
    context.stroke()
  }

  const stand = slab(width, length, 0.1, context => {
    const [half, end] = [0.4, length / 2]
    bar(context, paper, 0, 0, width, length)
    bar(context, '#e2dfd5', 0, 0, half * 2, length)
    ;[-1, 1].forEach(side => {
      pen(context, [[side * half, -end], [side * half, end]], 0.014)
      pen(context, [[side * (half - 0.03), -end], [side * (half - 0.03), end]], 0.006)
      // Tufts of grass on the verge.
      along(length, 0.23, at => {
        const [foot, near] = [side * (half + 0.085 + wobble(0.025)), at + wobble(0.06)]
        ;[-0.022, 0, 0.022].forEach(lean => pen(context, [[foot + lean * 0.3, near], [foot + lean, near - 0.05]], 0.01, 0.002))
      })
    })
    along(length, 0.34, at => pen(context, [[-0.018, at - 0.09], [0.018, at - 0.09], [0.018, at + 0.09], [-0.018, at + 0.09], [-0.018, at - 0.09]], 0.01, 0.002))
    // The shadow falls to one side, in two layers of strokes.
    context.save()
    context.beginPath()
    context.roundRect(-x * 0.42, -z * 0.49, x * 1.17, z * 0.96, 0.08)
    context.clip()
    ;[[0.9, 0.032], [-0.6, 0.05]].forEach(([slope, gap]) => along(length * 1.6, gap, at => pen(context, [[-width / 2, at - slope * width / 2], [width / 2, at + slope * width / 2]], 0.006)))
    context.restore()
    pen(context, [[-width / 2 + 0.006, -end + 0.006], [width / 2 - 0.006, -end + 0.006], [width / 2 - 0.006, end - 0.006], [-width / 2 + 0.006, end - 0.006], [-width / 2 + 0.006, -end + 0.006]], 0.012, 0.002)
  }, (context, across, down) => {
    bar(context, paper, 0, 0, across, down)
    along(across, 0.1, at => pen(context, [[at + 0.02, -down / 2], [at - 0.01, down * wobble(0.4)]], 0.006, 0.002))
    bar(context, ink, 0, down / 2, across, 0.018)
  }, options => new MeshBasicMaterial({ toneMapped: false, ...options }))

  return { stand }
}

// `room` is how far from the middle the vehicle can reach.
export const stands = {
  turntable: { make: turntable, room: 1.08 },
  disc: { make: disc, room: 1.08 },
  podium: { make: podium, room: 1.08 },
  deck: { make: deck, room: 1.08 },
  runway: { make: runway, room: 0.98 },
  pool: { make: pool, room: 0.94 },
  road: { make: road, room: 0.86 }
}
