<script setup lang="ts">
// Adorno de cabecera: una figura de líneas con una nube de puntos y un barrido de escaneo.
//   horse       → la cabeza del caballo del logo (malla sacada de las facetas del logo, ver horse-wire.json)
//   icosahedron → un icosaedro
//   cube        → un cubo
//   envelope    → un sobre
// three.js se carga bajo demanda, con fondo transparente. Se pausa fuera de pantalla y no se anima
// si el sistema pide menos movimiento.
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import horse from '../assets/horse-wire.json'

const props = withDefaults(defineProps<{ shape?: 'horse' | 'icosahedron' | 'cube' | 'envelope' }>(), { shape: 'horse' })
// las figuras que se ven de frente se balancean; las demás giran
const sways = props.shape === 'horse' || props.shape === 'envelope'
const canvas = useTemplateRef('canvas')
let stop = () => {}
let gone = false

onMounted(async () => {
  const el = canvas.value!
  const {
    WebGLRenderer, Scene, PerspectiveCamera, Group, Color, IcosahedronGeometry, BoxGeometry, EdgesGeometry, BufferGeometry,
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
  camera.position.z = props.shape === 'horse' ? 4.5 : props.shape === 'envelope' ? 4.8 : 5.4

  const shape = new Group()
  scene.add(shape)
  const disposables: { dispose(): void }[] = [renderer]
  const own = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x)

  const lines = (points: number[], color: InstanceType<typeof Color>, opacity: number) => {
    const g = own(new BufferGeometry())
    g.setAttribute('position', new Float32BufferAttribute(points, 3))
    const m = own(new LineBasicMaterial({ color, transparent: true, opacity, depthTest: false }))
    shape.add(new LineSegments(g, m))
    return m
  }
  const calm: number[] = [] // aristas en acero
  const hot: number[] = [] // aristas en rojo
  const vp: number[] = [] // vértices

  if (props.shape === 'horse') {
    // Cada arista se dibuja en una cara y en su espejo en z: un sólido cerrado con el contorno plano
    for (const [a, b, red] of horse.e) {
      const [pa, pb] = [horse.v[a!]!, horse.v[b!]!]
      for (const sign of [1, -1]) (red ? hot : calm).push(pa[0]!, pa[1]!, pa[2]! * sign, pb[0]!, pb[1]!, pb[2]! * sign)
    }
    for (const v of horse.v) {
      vp.push(v[0]!, v[1]!, v[2]!)
      if (v[2]! > 0.001) vp.push(v[0]!, v[1]!, -v[2]!)
    }
  } else if (props.shape === 'envelope') {
    // Un sobre fino: contorno delante y detrás, y las solapas en rojo por delante
    const [w, h, d] = [1, 0.66, 0.07]
    const corner = (x: number, y: number, z: number) => [x * w, y * h, z * d]
    const box = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const
    for (const z of [1, -1]) {
      for (let i = 0; i < 4; i++) calm.push(...corner(box[i]![0], box[i]![1], z), ...corner(box[(i + 1) % 4]![0], box[(i + 1) % 4]![1], z))
    }
    for (const [x, y] of box) calm.push(...corner(x, y, 1), ...corner(x, y, -1))
    hot.push(...corner(-1, 1, 1), ...corner(0, 0.05, 1), ...corner(0, 0.05, 1), ...corner(1, 1, 1))
    calm.push(...corner(-1, -1, 1), ...corner(-0.2, -0.05, 1), ...corner(1, -1, 1), ...corner(0.2, -0.05, 1))
    for (const [x, y, z] of [...box.map(([bx, by]) => [bx, by, 1]), ...box.map(([bx, by]) => [bx, by, -1]), [0, 0.05, 1]] as const) vp.push(...corner(x, y, z))
  } else {
    const solid = props.shape === 'cube' ? new BoxGeometry(1.25, 1.25, 1.25) : new IcosahedronGeometry(1, 0)
    const ico = own(solid)
    const edges = own(new EdgesGeometry(ico))
    const pos = edges.getAttribute('position')
    const hotIdx = new Set([3, 11, 20])
    for (let e = 0; e < pos.count / 2; e++) {
      const target = hotIdx.has(e) ? hot : calm
      for (const v of [e * 2, e * 2 + 1]) target.push(pos.getX(v), pos.getY(v), pos.getZ(v))
    }
    const unique = new Set<string>()
    for (let v = 0; v < pos.count; v++) {
      const k = `${pos.getX(v).toFixed(3)},${pos.getY(v).toFixed(3)},${pos.getZ(v).toFixed(3)}`
      if (!unique.has(k)) {
        unique.add(k)
        vp.push(pos.getX(v), pos.getY(v), pos.getZ(v))
      }
    }
  }
  lines(calm, steel, 0.75)
  const hotMat = lines(hot, red, sways ? 0.8 : 0.95)

  // Vértices como puntos cuadrados
  const vertices = own(new BufferGeometry())
  vertices.setAttribute('position', new Float32BufferAttribute(vp, 3))
  shape.add(new Points(vertices, own(new PointsMaterial({ color: steel, size: 3, sizeAttenuation: false, transparent: true, depthTest: false }))))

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
    if (props.shape === 'envelope') {
      shape.rotation.y = Math.sin(s * 0.4) * 0.55 + tilt.x
      shape.rotation.x = -0.15 + Math.sin(s * 0.5) * 0.06 + tilt.y
    } else if (props.shape === 'horse') {
      // De perfil, como el logo, con un vaivén lento a un lado y a otro
      shape.rotation.y = -0.1 + Math.sin(s * 0.38) * 0.55 + tilt.x
      shape.rotation.x = 0.1 + Math.sin(s * 0.5) * 0.05 + tilt.y
    } else {
      shape.rotation.y = 0.6 + s * 0.22 + tilt.x
      shape.rotation.x = 0.45 + Math.sin(s * 0.5) * 0.08 + tilt.y
    }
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
  render(sways ? 1000 : 1200)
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
