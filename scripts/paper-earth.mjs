import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const rings = JSON.parse(readFileSync(join(root, 'lib/land-rings.json'), 'utf8'))
const W = 1024
const H = 512
const OCEAN = [31, 111, 120]
const LANDS = [
  [107, 124, 58],
  [138, 154, 98],
  [196, 162, 74],
  [62, 143, 134],
]
const CREAM = [243, 233, 210]
const buf = new Uint8Array(W * H * 3)
for (let i = 0; i < W * H; i++) {
  buf[i * 3] = OCEAN[0]
  buf[i * 3 + 1] = OCEAN[1]
  buf[i * 3 + 2] = OCEAN[2]
}

function set(x, y, color) {
  if (x < 0 || y < 0 || x >= W || y >= H) return
  const i = (y * W + x) * 3
  buf[i] = color[0]
  buf[i + 1] = color[1]
  buf[i + 2] = color[2]
}

function fill(points, color) {
  if (points.length < 3) return
  let minY = H
  let maxY = 0
  for (const point of points) {
    if (point.y < minY) minY = point.y
    if (point.y > maxY) maxY = point.y
  }
  minY = Math.max(0, Math.floor(minY))
  maxY = Math.min(H - 1, Math.ceil(maxY))
  for (let y = minY; y <= maxY; y++) {
    const xs = []
    for (let i = 0; i < points.length; i++) {
      const a = points[i]
      const b = points[(i + 1) % points.length]
      if (Math.abs(a.x - b.x) > W * 0.5) continue
      if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y)) {
        const t = (y - a.y) / (b.y - a.y)
        xs.push(a.x + t * (b.x - a.x))
      }
    }
    xs.sort((a, b) => a - b)
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const x0 = Math.max(0, Math.floor(xs[i]))
      const x1 = Math.min(W - 1, Math.ceil(xs[i + 1]))
      for (let x = x0; x <= x1; x++) set(x, y, color)
    }
  }
}

function project(ring) {
  const step = ring.length > 400 ? 3 : ring.length > 120 ? 2 : 1
  const points = []
  for (let i = 0; i < ring.length; i += step) {
    const [lon, lat] = ring[i]
    points.push({
      x: ((lon + 180) / 360) * (W - 1),
      y: ((90 - lat) / 180) * (H - 1),
    })
  }
  return points
}

function ellipse(cx, cy, rx, ry, color) {
  const points = []
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2
    points.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry })
  }
  fill(points, color)
}

rings.forEach((ring, index) => fill(project(ring), LANDS[index % LANDS.length]))
raggedCoast()

function raggedCoast() {
  const copy = buf.slice()
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = (y * W + x) * 3
      const left = i - 3
      const up = i - W * 3
      const edge = buf[i] !== buf[left] || buf[i + 1] !== buf[left + 1] || buf[i] !== buf[up]
      if (!edge) continue
      const n = (x * 47 + y * 13) % 9
      if (n > 3) continue
      const src = n % 2 === 0 ? left : up
      copy[i] = buf[src]
      copy[i + 1] = buf[src + 1]
      copy[i + 2] = buf[src + 2]
    }
  }
  buf.set(copy)
}

const clouds = [
  [180, 160, 70, 22],
  [260, 150, 46, 16],
  [420, 190, 80, 24],
  [560, 140, 54, 18],
  [700, 210, 64, 20],
  [820, 170, 40, 14],
  [300, 280, 50, 16],
  [640, 300, 72, 18],
]
for (const [x, y, rx, ry] of clouds) ellipse(x, y, rx, ry, CREAM)

for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const n = (x * 13 + y * 29) % 11
    if (n > 1) continue
    const i = (y * W + x) * 3
    const bump = n === 0 ? 14 : -10
    buf[i] = Math.max(0, Math.min(255, buf[i] + bump))
    buf[i + 1] = Math.max(0, Math.min(255, buf[i + 1] + bump))
    buf[i + 2] = Math.max(0, Math.min(255, buf[i + 2] + bump))
  }
}

function png32(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height)
  for (let y = 0; y < height; y++) {
    const row = y * (width * 4 + 1)
    raw[row] = 0
    for (let x = 0; x < width; x++) {
      const s = (y * width + x) * 4
      const d = row + 1 + x * 4
      raw[d] = rgba[s]
      raw[d + 1] = rgba[s + 1]
      raw[d + 2] = rgba[s + 2]
      raw[d + 3] = rgba[s + 3]
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data])
    const size = Buffer.alloc(4)
    size.writeUInt32BE(data.length)
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(body))
    return Buffer.concat([size, body, crc])
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function png(width, height, rgb) {
  const raw = Buffer.alloc((width * 3 + 1) * height)
  for (let y = 0; y < height; y++) {
    const row = y * (width * 3 + 1)
    raw[row] = 0
    for (let x = 0; x < width; x++) {
      const s = (y * width + x) * 3
      const d = row + 1 + x * 3
      raw[d] = rgb[s]
      raw[d + 1] = rgb[s + 1]
      raw[d + 2] = rgb[s + 2]
    }
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data])
    const size = Buffer.alloc(4)
    size.writeUInt32BE(data.length)
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(body))
    return Buffer.concat([size, body, crc])
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = 2
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const table = new Uint32Array(256)
for (let n = 0; n < 256; n++) {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  table[n] = c
}
function crc32(buffer) {
  let c = 0xffffffff
  for (const byte of buffer) c = table[(c ^ byte) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function sample(lon, lat) {
  const x = Math.round((((lon + 180) % 360) / 360) * (W - 1))
  const y = Math.round(((90 - lat) / 180) * (H - 1))
  const i = (Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))) * 3
  return [buf[i], buf[i + 1], buf[i + 2]]
}

function still(size, lat0, lon0) {
  const rgb = new Uint8Array(size * size * 3)
  const la0 = (lat0 * Math.PI) / 180
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x / (size - 1)) * 2 - 1
      const dy = 1 - (y / (size - 1)) * 2
      const rho = Math.hypot(dx, dy)
      const i = (y * size + x) * 3
      if (rho > 1) {
        rgb[i] = 243
        rgb[i + 1] = 233
        rgb[i + 2] = 210
        continue
      }
      const c = Math.asin(Math.min(1, rho))
      const lat = rho === 0 ? lat0 : (Math.asin(Math.cos(c) * Math.sin(la0) + (dy * Math.sin(c) * Math.cos(la0)) / rho) * 180) / Math.PI
      const lon = rho === 0 ? lon0 : lon0 + (Math.atan2(dx * Math.sin(c), rho * Math.cos(la0) * Math.cos(c) - dy * Math.sin(la0) * Math.sin(c)) * 180) / Math.PI
      const color = sample(lon, lat)
      rgb[i] = color[0]
      rgb[i + 1] = color[1]
      rgb[i + 2] = color[2]
    }
  }
  return png(size, size, rgb)
}

const grain = new Uint8Array(128 * 128 * 4)
for (let y = 0; y < 128; y++) {
  for (let x = 0; x < 128; x++) {
    const n = (x * 73 + y * 179 + (x * y) % 31) % 47
    if (n > 2) continue
    const i = (y * 128 + x) * 4
    const v = 40 + ((x * 3 + y) % 40)
    grain[i] = v
    grain[i + 1] = v
    grain[i + 2] = v - 8
    grain[i + 3] = 28
  }
}

const out = join(root, 'public/earth')
mkdirSync(out, { recursive: true })
mkdirSync(join(root, 'public/textures'), { recursive: true })
writeFileSync(join(out, 'paper-earth.png'), png(W, H, buf))
writeFileSync(join(out, 'paper-earth-still.png'), still(640, 28, -95))
writeFileSync(join(root, 'public/textures/paper-grain.png'), png32(128, 128, grain))
console.log('paper earth written')
