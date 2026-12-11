// Intro de la portada: un vídeo con efectos de televisión antigua.
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { BadTVShader, FilmShader, RGBShiftShader, StaticShader } from './shaders'

/** Monta la animación dentro de `container` y devuelve una función para desmontarla. */
export function createIntro(container: HTMLElement): () => void {
  const video = document.createElement('video')
  // versión pequeña en móviles, pantallas estrechas y con ahorro de datos
  const light = window.matchMedia('(max-width: 640px)').matches || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData
  video.src = `/static/video/introhome-${light ? 640 : 1280}.mp4`
  video.preload = 'auto'
  // al empezar a verse, el vídeo aparece en fundido sobre el póster
  video.addEventListener('playing', () => container.classList.add('ready'), { once: true })
  video.loop = true
  video.muted = true
  video.playsInline = true
  video.play().catch(() => {}) // si el navegador bloquea el autoplay, se queda en negro

  const texture = new THREE.VideoTexture(video)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(55, 16 / 9, 20, 3000)
  camera.position.z = 1000

  const geometry = new THREE.PlaneGeometry(1080, 620)
  const material = new THREE.MeshBasicMaterial({ map: texture })
  const plane = new THREE.Mesh(geometry, material)
  plane.scale.setScalar(1.88)
  scene.add(plane)

  const renderer = new THREE.WebGLRenderer()
  container.appendChild(renderer.domElement)

  const film = new ShaderPass(FilmShader)
  const badTV = new ShaderPass(BadTVShader)
  const rgbShift = new ShaderPass(RGBShiftShader)
  const noise = new ShaderPass(StaticShader)
  const set = (pass: ShaderPass, values: Record<string, number>) => {
    for (const [key, value] of Object.entries(values)) pass.uniforms[key]!.value = value
  }
  set(film, { grayscale: 0, sCount: 2000, sIntensity: 0.9, nIntensity: 0.4 })
  set(badTV, { distortion: 0.5, distortion2: 1, speed: 0.3, rollSpeed: 0 })
  set(rgbShift, { amount: 0.005, angle: 0 })
  set(noise, { amount: 0.1, size: 1 })

  const composer = new EffectComposer(renderer)
  for (const pass of [new RenderPass(scene, camera), film, badTV, rgbShift, noise]) {
    composer.addPass(pass)
  }

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = container
    renderer.setSize(width, height)
    composer.setSize(width, height)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }
  window.addEventListener('resize', resize)
  resize()

  let time = 0
  renderer.setAnimationLoop(() => {
    time += 0.04
    for (const pass of [film, badTV, noise]) set(pass, { time })
    composer.render()
  })

  return () => {
    window.removeEventListener('resize', resize)
    renderer.setAnimationLoop(null)
    video.pause()
    for (const item of [composer, texture, geometry, material, renderer]) item.dispose()
    renderer.domElement.remove()
  }
}
