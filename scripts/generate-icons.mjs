#!/usr/bin/env node
/**
 * Generates the PWA PNG icons (192, 512, maskable 512 and apple-touch-icon)
 * with a tiny SDF rasterizer and a dependency-free PNG encoder, so the repo
 * does not need native image tooling to refresh its icons.
 *
 * Usage: node scripts/generate-icons.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const PUBLIC_DIR = join(ROOT, 'public')

function hex(value) {
  const clean = value.replace('#', '')
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ]
}

function mix(a, b, t) {
  const k = Math.min(1, Math.max(0, t))
  return [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
  ]
}

function blend(base, color, alpha) {
  return mix(base, color, alpha)
}

const BG_A = hex('#ffc7e0')
const BG_B = hex('#dccbff')
const BG_GLOW = hex('#fff4ed')
const SHADOW = hex('#57364e')
const LILAC_FILL = hex('#e7dbff')
const LILAC_LINE = hex('#8c54bd')
const WHITE_FILL = hex('#fffaf6')
const ROSE_LINE = hex('#f48eaa')
const HEART = hex('#f48eaa')
const DOT = hex('#ffffff')

const backCard = { cx: 0.405, cy: 0.555, hw: 0.13, hh: 0.185, r: 0.045, angle: -14 * (Math.PI / 180) }
const frontCard = { cx: 0.59, cy: 0.495, hw: 0.145, hh: 0.2, r: 0.05, angle: 9 * (Math.PI / 180) }

function toLocal(x, y, card) {
  const px = x - card.cx
  const py = y - card.cy
  const c = Math.cos(card.angle)
  const s = Math.sin(card.angle)
  return [px * c + py * s, -px * s + py * c]
}

function roundRectSdf(x, y, card) {
  const [u, v] = toLocal(x, y, card)
  const qx = Math.abs(u) - card.hw + card.r
  const qy = Math.abs(v) - card.hh + card.r
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0))
  return outside + Math.min(Math.max(qx, qy), 0) - card.r
}

function heartSdf(x, y, card, size) {
  const [u, v] = toLocal(x, y, card)
  // Heart implicit curve with y pointing up, slightly above the card center.
  const hx = u / size
  const hy = -(v + 0.018) / size
  const a = hx * hx + hy * hy - 1
  return a * a * a - hx * hx * hy * hy * hy
}

function backgroundColor(x, y) {
  let color = mix(BG_A, BG_B, (x + y) * 0.5)
  const glow = Math.max(0, 1 - Math.hypot(x - 0.2, y - 0.1) / 0.55)
  color = blend(color, BG_GLOW, glow * 0.55)
  return color
}

function dot(x, y, cx, cy, r) {
  return Math.hypot(x - cx, y - cy) <= r
}

/**
 * Returns the RGB color at a normalized point. `scale` shrinks the artwork
 * towards the center for maskable safe zones.
 */
function sample(x, y, scale) {
  let color = backgroundColor(x, y)

  // Soft pastel polka dots on the backdrop.
  const dots = [
    [0.14, 0.22, 0.028],
    [0.86, 0.18, 0.022],
    [0.88, 0.8, 0.03],
    [0.12, 0.82, 0.022],
    [0.5, 0.08, 0.018],
  ]
  for (const [cx, cy, r] of dots) {
    if (dot(x, y, cx, cy, r)) color = blend(color, DOT, 0.55)
  }

  // Scale artwork around the center.
  const sx = (x - 0.5) / scale + 0.5
  const sy = (y - 0.5) / scale + 0.5

  const drawCard = (card, fill, line, stroke) => {
    // Drop shadow, drawn before the card itself.
    const shadowSdf = roundRectSdf(sx - 0.012, sy - 0.018, card)
    if (shadowSdf < 0.012) {
      const feather = Math.min(1, Math.max(0, (0.012 - shadowSdf) / 0.012))
      color = blend(color, SHADOW, feather * 0.16)
    }
    const sdf = roundRectSdf(sx, sy, card)
    if (sdf > 0) return false
    color = sdf > -stroke ? line : fill
    return true
  }

  // Back card: lilac with purple border and playful white dots.
  const backStroke = 0.019
  if (drawCard(backCard, LILAC_FILL, LILAC_LINE, backStroke)) {
    const [u, v] = toLocal(sx, sy, backCard)
    const d = 0.022
    if (Math.hypot(u - 0.045, v + 0.06) < d * 0.62 || Math.hypot(u - 0.045, v) < d * 0.62) {
      color = WHITE_FILL
    }
    if (Math.hypot(u + 0.03, v - 0.05) < d * 0.62) color = WHITE_FILL
  }

  // Front card: white with a pink border and a heart.
  const frontStroke = 0.02
  if (drawCard(frontCard, WHITE_FILL, ROSE_LINE, frontStroke)) {
    if (heartSdf(sx, sy, frontCard, 0.105) <= 0) color = HEART
  }

  return color
}

function render(size, scale) {
  const pixels = Buffer.alloc(size * size * 4)
  const ss = 3
  const inv = 1 / (ss * ss)
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0
      let g = 0
      let b = 0
      for (let sy = 0; sy < ss; sy += 1) {
        for (let sx = 0; sx < ss; sx += 1) {
          const px = (x + (sx + 0.5) / ss) / size
          const py = (y + (sy + 0.5) / ss) / size
          const [cr, cg, cb] = sample(px, py, scale)
          r += cr
          g += cg
          b += cb
        }
      }
      const i = (y * size + x) * 4
      pixels[i] = Math.round(r * inv)
      pixels[i + 1] = Math.round(g * inv)
      pixels[i + 2] = Math.round(b * inv)
      pixels[i + 3] = 255
    }
  }
  return pixels
}

// --- Minimal PNG encoder ---------------------------------------------------

const CRC_TABLE = new Uint32Array(256)
for (let n = 0; n < 256; n += 1) {
  let c = n
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  CRC_TABLE[n] = c >>> 0
}

function crc32(buffer) {
  let crc = 0xffffffff
  for (let i = 0; i < buffer.length; i += 1) {
    crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length, 0)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body), 0)
  return Buffer.concat([length, body, crc])
}

function encodePng(size, rgba) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  const stride = size * 4
  const raw = Buffer.alloc((stride + 1) * size)
  for (let y = 0; y < size; y += 1) {
    const rowStart = y * (stride + 1)
    raw[rowStart] = 0 // filter: none
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride)
  }

  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function writeIcon(relativePath, size, scale) {
  const pixels = render(size, scale)
  const png = encodePng(size, pixels)
  const target = join(PUBLIC_DIR, relativePath)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, png)
  console.log(`  ${relativePath} (${size}x${size}, ${(png.length / 1024).toFixed(1)} kB)`)
}

console.log('Generating Anto Cards icons…')
writeIcon('icons/icon-192.png', 192, 0.96)
writeIcon('icons/icon-512.png', 512, 0.96)
// Maskable icons keep the artwork inside the central safe zone.
writeIcon('icons/icon-maskable-512.png', 512, 0.76)
writeIcon('apple-touch-icon.png', 180, 0.88)
console.log('Done.')
