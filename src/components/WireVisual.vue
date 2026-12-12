<script setup lang="ts">
// Adorno de la cabecera de Studio: un icosaedro de líneas con una nube de puntos y un barrido de escaneo.
// three.js se carga bajo demanda, con fondo transparente. Se pausa fuera de pantalla y no se anima
// si el sistema pide menos movimiento.
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'

const canvas = useTemplateRef('canvas')
let stop = () => {}
let gone = false

onMounted(async () => {
  const el = canvas.value!
  const {
    WebGLRenderer, Scene, PerspectiveCamera, Group, Color, IcosahedronGeometry, EdgesGeometry, BufferGeometry,
    Float32BufferAttribute, LineSegments, LineBasicMaterial, Points, PointsMaterial, RingGeometry, Mesh, MeshBasicMaterial,
    DoubleSide,
  } = await import('three')
  if (gone) return

  const css = getComputedStyle(el)
  const steel = new Color(css.getPropertyValue('--steel').trim() || '#4b6a7d')
  const red = new Color(css.getPropertyValue('--red').trim() || '#c8402b')

  const size = el.clientWidth
  const renderer = new WebGLRenderer({ canvas: el, alpha: true, antialias: true })
  renderer.setClearColor(0x000000, 0)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setSize(size, size, false)

  const scene = new Scene()
  const camera = new PerspectiveCamera(32, 1, 0.1, 20)
  camera.position.z = 5.4

  const shape = new Group()
  scene.add(shape)
  const disposables: { dispose(): void }[] = [renderer]
  const own = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x)

  // Aristas: las normales en acero y tres en rojo
  const ico = own(new IcosahedronGeometry(1, 0))
  const edges = own(new EdgesGeometry(ico))
  const pos = edges.getAttribute('position')
  const hotIdx = new Set([3, 11, 20])
  const calm: number[] = []
  const hot: number[] = []
  for (let e = 0; e < pos.count / 2; e++) {
    const target = hotIdx.has(e) ? hot : calm
    for (const v of [e * 2, e * 2 + 1]) target.push(pos.getX(v), pos.getY(v), pos.getZ(v))
  }
  const lines = (points: number[], color: InstanceType<typeof Color>, opacity: number) => {
    const g = own(new BufferGeometry())
    g.setAttribute('position', new Float32BufferAttribute(points, 3))
    const m = own(new LineBasicMaterial({ color, transparent: true, opacity, depthTest: false }))
    const l = new LineSegments(g, m)
    shape.add(l)
    return m
  }
  lines(calm, steel, 0.75)
  const hotMat = lines(hot, red, 0.95)

  // Vértices como puntos cuadrados
  const vertices = own(new BufferGeometry())
  const vp: number[] = []
  const unique = new Set<string>()
  for (let v = 0; v < pos.count; v++) {
    const k = `${pos.getX(v).toFixed(3)},${pos.getY(v).toFixed(3)},${pos.getZ(v).toFixed(3)}`
    if (!unique.has(k)) {
      unique.add(k)
      vp.push(pos.getX(v), pos.getY(v), pos.getZ(v))
    }
  }
  vertices.setAttribute('position', new Float32BufferAttribute(vp, 3))
  shape.add(new Points(vertices, own(new PointsMaterial({ color: steel, size: 4, sizeAttenuation: false, transparent: true, depthTest: false }))))

  // Nube de puntos (siempre la misma, sin azar entre cargas) que gira al revés
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const cloudPts: number[] = []
  for (let i = 0; i < 90; i++) {
    const u = rnd() * 2 - 1
    const a = rnd() * Math.PI * 2
    const r = 1.35 + rnd() * 0.6
    const s = Math.sqrt(1 - u * u)
    cloudPts.push(r * s * Math.cos(a), r * u, r * s * Math.sin(a))
  }
  const cloudGeo = own(new BufferGeometry())
  cloudGeo.setAttribute('position', new Float32BufferAttribute(cloudPts, 3))
  const cloud = new Points(cloudGeo, own(new PointsMaterial({ color: steel, size: 2, sizeAttenuation: false, transparent: true, opacity: 0.55, depthTest: false })))
  scene.add(cloud)

  // Barrido de escaneo: un anillo rojo que sube y baja por la figura
  const ringGeo = own(new RingGeometry(1.5, 1.515, 64))
  const ringMat = own(new MeshBasicMaterial({ color: red, transparent: true, opacity: 0.5, side: DoubleSide, depthTest: false }))
  const ring = new Mesh(ringGeo, ringMat)
  ring.rotation.x = Math.PI / 2
  scene.add(ring)

  // El poliedro se inclina un poco hacia el ratón
  const pointer = { x: 0, y: 0 }
  const onMove = (e: PointerEvent) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1
  }
  window.addEventListener('pointermove', onMove, { passive: true })

  let tilt = { x: 0, y: 0 }
  const render = (time: number) => {
    const s = time / 1000
    tilt = { x: tilt.x + (pointer.x * 0.35 - tilt.x) * 0.04, y: tilt.y + (pointer.y * 0.25 - tilt.y) * 0.04 }
    shape.rotation.y = 0.6 + s * 0.22 + tilt.x
    shape.rotation.x = 0.45 + Math.sin(s * 0.5) * 0.08 + tilt.y
    shape.position.y = Math.sin(s * 0.9) * 0.05
    shape.scale.setScalar(1 + Math.sin(s * 1.3) * 0.025)
    cloud.rotation.y = -s * 0.07
    cloud.rotation.x = 0.3
    ring.position.y = Math.sin(s * 0.55) * 1.15
    ringMat.opacity = 0.15 + 0.45 * (1 - Math.abs(Math.sin(s * 0.55)))
    hotMat.opacity = 0.65 + 0.3 * Math.sin(s * 2.2)
    renderer.render(scene, camera)
  }

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let frame = 0
  const t0 = performance.now()
  const loop = (now: number) => {
    render(now - t0)
    frame = requestAnimationFrame(loop)
  }
  render(1200)
  let observer: IntersectionObserver | undefined
  if (!still) {
    observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      if (entry?.isIntersecting) frame = requestAnimationFrame(loop)
    })
    observer.observe(el)
  }

  stop = () => {
    cancelAnimationFrame(frame)
    observer?.disconnect()
    window.removeEventListener('pointermove', onMove)
    disposables.forEach((d) => d.dispose())
  }
})

onBeforeUnmount(() => {
  gone = true
  stop()
})
</script>

<template>
  <canvas ref="canvas" class="wire" aria-hidden="true"></canvas>
</template>

<style scoped>
.wire {
  position: absolute;
  top: -34px;
  right: 0;
  width: clamp(170px, 18vw, 230px);
  aspect-ratio: 1;
  pointer-events: none;
}
@media (max-width: 760px) {
  .wire {
    display: none;
  }
}
@media print {
  .wire {
    display: none;
  }
}
</style>
