<!--
  Portada genérica para proyectos sin imagen. Se dibuja a partir del id,
  así cada proyecto tiene siempre la misma y no hay dos iguales.
-->
<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ seed: string }>()

const RED = ['#7a251a', '#a93223', '#c83d2a', '#e25a45']
const STEEL = ['#223540', '#34505f', '#456374', '#6c8fa3']

type Shape = { d: string; fill?: string; stroke?: string; opacity?: number }

/** Números pseudoaleatorios repetibles a partir de un texto. */
function random(text: string) {
  let state = 2166136261
  for (const char of text) state = Math.imul(state ^ char.charCodeAt(0), 16777619)
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Random = () => number
const pick = (r: Random, list: string[]) => list[Math.floor(r() * list.length)]!
const poly = (...points: number[][]) => `M${points.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')}Z`
const dot = (x: number, y: number, s: number) => poly([x, y - s], [x + s, y], [x, y + s], [x - s, y])

/** Malla de triángulos, como el caballo del logo. */
function lowPoly(r: Random): Shape[] {
  const grid = Array.from({ length: 6 }, (_, j) =>
    Array.from({ length: 8 }, (_, i) => [i * 26 - 11 + (r() - 0.5) * 18, j * 24 - 10 + (r() - 0.5) * 16]),
  )
  const split = 50 + r() * 60
  const shapes: Shape[] = []
  for (let j = 0; j < 5; j++) {
    for (let i = 0; i < 7; i++) {
      const [a, b, c, d] = [grid[j]![i]!, grid[j]![i + 1]!, grid[j + 1]![i + 1]!, grid[j + 1]![i]!]
      for (const t of [[a, b, c], [a, c, d]]) {
        const x = (t[0]![0]! + t[1]![0]! + t[2]![0]!) / 3
        const fill = pick(r, x < split ? RED : STEEL)
        // más intenso en el centro, se apaga hacia los bordes
        shapes.push({ d: poly(...t), fill, stroke: fill, opacity: Math.max(0.12, 0.95 - Math.abs(x - split) / 90) })
      }
    }
  }
  return shapes
}

/** Cubos isométricos apilados. */
function cubes(r: Random): Shape[] {
  const shapes: Shape[] = []
  const s = 14
  const w = s * 0.866
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 8; col++) {
      if (r() < 0.55) continue
      const x = col * w * 2 + (row % 2) * w
      const y = row * s * 1.5
      const colors = r() < 0.4 ? RED : STEEL
      shapes.push(
        { d: poly([x, y - s], [x + w, y - s / 2], [x, y], [x - w, y - s / 2]), fill: colors[3] },
        { d: poly([x - w, y - s / 2], [x, y], [x, y + s], [x - w, y + s / 2]), fill: colors[2] },
        { d: poly([x + w, y - s / 2], [x, y], [x, y + s], [x + w, y + s / 2]), fill: colors[0] },
      )
    }
  }
  return shapes
}

/** Relieve de puntos, como una nube de puntos escaneada. */
function pointCloud(r: Random): Shape[] {
  const shapes: Shape[] = []
  const [p1, p2, f] = [r() * 6, r() * 6, 0.25 + r() * 0.2]
  for (let j = 0; j < 16; j++) {
    const depth = j / 15
    for (let i = 0; i < 34; i++) {
      const height = (Math.sin(i * f + p1) + Math.cos(j * 0.45 + i * 0.12 + p2)) * 11 * (0.4 + depth)
      const x = 80 + (i - 16.5) * (3.6 + depth * 3.4)
      const y = 24 + depth * 66 - height
      const colors = height > 3 ? RED : STEEL
      shapes.push({ d: dot(x, y, 0.5 + depth * 0.9), fill: colors[height > 10 || height < -8 ? 3 : 2], opacity: 0.35 + depth * 0.65 })
    }
  }
  return shapes
}

/** Túnel de polígonos girando, un guiño al agujero de gusano. */
function tunnel(r: Random): Shape[] {
  const sides = 3 + Math.floor(r() * 4)
  const twist = (r() - 0.5) * 0.5
  const [cx, cy] = [55 + r() * 50, 38 + r() * 24]
  const start = r() * 6
  return Array.from({ length: 14 }, (_, n) => {
    const radius = 4 * 1.28 ** n
    const points = Array.from({ length: sides }, (_, k) => {
      const angle = start + n * twist + (k * Math.PI * 2) / sides
      return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]
    })
    return { d: poly(...points), stroke: n % 2 ? RED[2]! : STEEL[3]!, opacity: 0.35 + n / 22 }
  })
}

/** Órbitas con nodos. */
function orbits(r: Random): Shape[] {
  const shapes: Shape[] = []
  const [cx, cy] = [80, 50]
  const ellipse = (rx: number, ry: number, tilt: number, a: number) => [
    cx + Math.cos(a) * rx * Math.cos(tilt) - Math.sin(a) * ry * Math.sin(tilt),
    cy + Math.cos(a) * rx * Math.sin(tilt) + Math.sin(a) * ry * Math.cos(tilt),
  ]
  for (let n = 0; n < 7; n++) {
    const [rx, ry, tilt] = [30 + r() * 45, 8 + r() * 28, r() * Math.PI]
    shapes.push({ d: poly(...Array.from({ length: 48 }, (_, k) => ellipse(rx, ry, tilt, (k / 48) * Math.PI * 2))), stroke: STEEL[2], opacity: 0.8 })
    const [x, y] = ellipse(rx, ry, tilt, r() * 6.28)
    shapes.push({ d: dot(x!, y!, 2 + r() * 3), fill: pick(r, RED) })
  }
  shapes.push({ d: dot(cx, cy, 9), fill: RED[2] })
  return shapes
}

const MOTIFS = [lowPoly, cubes, pointCloud, tunnel, orbits]

const shapes = computed(() => {
  const r = random(props.seed)
  return MOTIFS[Math.floor(r() * MOTIFS.length)]!(r)
})
</script>

<template>
  <svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path
      v-for="(shape, i) in shapes"
      :key="i"
      :d="shape.d"
      :fill="shape.fill ?? 'none'"
      :stroke="shape.stroke ?? 'none'"
      :opacity="shape.opacity"
      stroke-width="0.6"
    />
  </svg>
</template>
