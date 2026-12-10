import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { CameraControls, ContactShadows, Environment, Lightformer, MeshReflectorMaterial, useGLTF } from '@react-three/drei'
import { Bloom, EffectComposer, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js'
import { ACCENTS, COATINGS, EXHAUSTS, FINISHES, HEADLIGHTS, RIMS, SEATS, STANCES, TINTS, WHEEL_SIZES, find } from '../lib/garage'
import { SHAPES } from '../lib/cars'
import { carbonTextures, glowTexture, makeLedBoard, makeScreen, stickerTexture } from './textures'

const MODEL = '/models/concept-car.glb'
const damp = THREE.MathUtils.damp

/* ============================================================
   One-time preparation of the model: wheels and doors on pivots,
   shared materials, and helpers that find the body surface.
   ============================================================ */
function prepare(scene) {
  if (scene.userData.prepared) return scene.userData.prepared
  scene.updateMatrixWorld(true)

  const meshes = []
  scene.traverse((o) => o.isMesh && meshes.push(o))
  const byMat = (re) => meshes.filter((m) => re.test(m.material?.name || ''))
  const bodyMeshes = meshes.filter((m) => /^(Body|Paint)/.test(m.name) || /^Paint/.test(m.material?.name || ''))

  /* ---- wheels: wrap each in a pivot at its centre so it can be scaled and spun ---- */
  const wheels = new THREE.Group()
  const wheelPivots = []
  ;['WheelFrontL', 'WheelFrontR', 'WheelRearL', 'WheelRearR'].forEach((name) => {
    const w = scene.getObjectByName(name)
    if (!w) return
    const box = new THREE.Box3().setFromObject(w, true)
    const c = box.getCenter(new THREE.Vector3())
    const size = box.getSize(new THREE.Vector3())
    const pivot = new THREE.Group()
    pivot.position.copy(c)
    pivot.userData = { base: c.clone(), side: Math.sign(c.x), half: size.x / 2, r: size.y / 2, front: c.z > 0 }
    wheels.add(pivot)
    wheels.updateMatrixWorld(true)
    pivot.attach(w)
    wheelPivots.push(pivot)
  })

  /* ---- doors: scissor doors hinged at the front edge ---- */
  const doorPivots = []
  ;['BodyDoorLColor1', 'BodyDoorRColor1'].forEach((name) => {
    const d = scene.getObjectByName(name)
    if (!d) return
    const box = new THREE.Box3().setFromObject(d, true)
    const pivot = new THREE.Group()
    pivot.position.set((box.min.x + box.max.x) / 2, 0.62, box.max.z - 0.1)
    scene.add(pivot)
    scene.updateMatrixWorld(true)
    pivot.attach(d)
    doorPivots.push(pivot)
  })
  scene.updateMatrixWorld(true)

  /* ---- shared materials ---- */
  const paintSrc = byMat(/^Paint 1/)[0]?.material
  const paint = paintSrc ? paintSrc.clone() : new THREE.MeshPhysicalMaterial()
  if (!paint.isMeshPhysicalMaterial) Object.setPrototypeOf(paint, THREE.MeshPhysicalMaterial.prototype)
  paint.name = 'paint'
  const flakes = paint.normalMap
  const carbon = carbonTextures()
  const accent = {
    black: new THREE.MeshPhysicalMaterial({ color: '#050506', roughness: 0.25, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03 }),
    carbon: new THREE.MeshPhysicalMaterial({ map: carbon.map, normalMap: carbon.normalMap, normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.35, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.02 }),
    chrome: new THREE.MeshPhysicalMaterial({ color: '#2b2e33', roughness: 0.08, metalness: 1, clearcoat: 0.6 }),
  }
  const paintMeshes = byMat(/^Paint 1/)
  const accentMeshes = byMat(/^Paint 2/)
  paintMeshes.forEach((m) => (m.material = paint))

  const one = (re, fallback) => {
    const list = byMat(re)
    const mat = list[0]?.material?.clone() || fallback || new THREE.MeshStandardMaterial()
    list.forEach((m) => (m.material = mat))
    return { mat, list }
  }
  const seats = one(/^Interior 3/)
  const trim = one(/^Interior 2$/)
  const floormat = one(/^Floormat/)
  const panelSides = one(/^Panel Sides/)
  const head = one(/^Headlight/)
  const brake = one(/^Brakelight/)
  const signal = one(/^Signallight/)
  const rim1 = one(/^Rim1/)
  const rim2 = one(/^Rim2/)
  const caliper = one(/^Brake$/)
  const tread = one(/^Tiretread/)
  const tireside = one(/^Tireside/)

  // glass: the windscreen stays clear, film goes on the side and rear glass
  const glassAll = byMat(/^Glass/)
  const glassSrc = glassAll[0]?.material
  const windscreen = glassAll.filter((m) => m.name === 'BodyWindshield')
  const tinted = glassAll.filter((m) => m.name !== 'BodyWindshield')
  const glass = glassSrc ? glassSrc.clone() : new THREE.MeshPhysicalMaterial({ transmission: 1 })
  const screenGlass = glass.clone()
  tinted.forEach((m) => (m.material = glass))
  windscreen.forEach((m) => (m.material = screenGlass))
  ;[glass, screenGlass].forEach((g) => {
    g.roughness = 0
    g.thickness = 0.01
    g.envMapIntensity = 1.4
  })

  /* ---- body surface lookups (scene space = body space) ---- */
  const ray = new THREE.Raycaster()
  // Answers in body space even when the body group is moved or scaled for another body type.
  const hit = (from, dir) => {
    const parent = scene.parent
    parent?.updateWorldMatrix(true, true)
    const m = parent ? parent.matrixWorld : new THREE.Matrix4()
    const inv = m.clone().invert()
    ray.set(from.clone().applyMatrix4(m), dir.clone().transformDirection(m))
    const h = ray.intersectObjects(bodyMeshes, false)[0]
    if (!h) return null
    const n = h.face.normal.clone().transformDirection(h.object.matrixWorld).transformDirection(inv)
    return { p: h.point.clone().applyMatrix4(inv), n }
  }
  const rear = (x, y) => hit(new THREE.Vector3(x, y, -5), new THREE.Vector3(0, 0, 1))
  const front = (x, y) => hit(new THREE.Vector3(x, y, 6), new THREE.Vector3(0, 0, -1))
  const top = (x, z) => hit(new THREE.Vector3(x, 4, z), new THREE.Vector3(0, -1, 0))

  const out = {
    scene,
    wheels,
    wheelPivots,
    doorPivots,
    paint,
    flakes,
    accent,
    paintMeshes,
    accentMeshes,
    seats: seats.mat,
    trim: trim.mat,
    floormat: floormat.mat,
    panelSides: panelSides.mat,
    head: head.mat,
    glowMeshes: [...head.list, ...brake.list, ...signal.list],
    brake: brake.mat,
    signal: signal.mat,
    rim1: rim1.mat,
    rim2: rim2.mat,
    caliper: caliper.mat,
    tread: tread.mat,
    tireside: tireside.mat,
    glass,
    screenGlass,
    carbon: accent.carbon,
    rear,
    front,
    top,
  }
  scene.userData.prepared = out
  if (import.meta.env.DEV) window.__car = out
  return out
}

/* ============================================================
   Paint, finish and ceramic coating
   ============================================================ */
function usePaint(car, b) {
  useEffect(() => {
    const m = car.paint
    const f = b.finish
    const coat = find(COATINGS, b.coating).gloss // 0..1
    m.color.set(b.paint)
    m.metalness = { gloss: 0.05, metallic: 0.55, pearl: 0.35, satin: 0.2, matte: 0.05 }[f]
    m.roughness = { gloss: 0.32, metallic: 0.38, pearl: 0.3, satin: 0.5, matte: 0.78 }[f]
    // ceramic coating = a harder, flatter, glassier top layer
    const flat = f === 'matte' || f === 'satin'
    m.clearcoat = flat ? (f === 'satin' ? 0.25 : 0) : 0.45 + coat * 0.55
    m.clearcoatRoughness = flat ? 0.4 : THREE.MathUtils.lerp(0.16, 0.012, coat)
    m.normalMap = f === 'metallic' || f === 'pearl' ? car.flakes : null
    m.normalScale?.set(0.35, 0.35)
    m.iridescence = f === 'pearl' ? 1 : 0
    m.iridescenceIOR = 1.6
    m.iridescenceThicknessMinimum = 180
    m.iridescenceThicknessMaximum = 520
    m.sheen = f === 'satin' ? 0.4 : 0
    m.envMapIntensity = 1.1 + coat * 0.5
    m.needsUpdate = true
  }, [car, b.paint, b.finish, b.coating])

  useEffect(() => {
    const mat = b.accent === 'body' ? car.paint : car.accent[b.accent]
    car.accentMeshes.forEach((m) => (m.material = mat))
  }, [car, b.accent])
}

/* ============================================================
   Stickers: decals projected onto the body panels
   ============================================================ */
const SIDE_TARGETS = (s) => [`BodyHood`, `BodyDoor${s}Color1`, `BodyDoor${s}Color2`, 'BodyRearPanelsColor1', 'BodyPanelsColor2']
const STICKER_LAYOUT = {
  stripes: [{ targets: ['BodyHood', 'BodyHoodTopgrill', 'BodyRoofPanel', 'BodyRearPanelsColor1'], pos: [0, 1.6, 0.25], rot: [-Math.PI / 2, 0, 0], size: [0.6, 4.7, 3.4], facing: [0, 1, 0] }],
  flames: [{ targets: ['BodyHood', 'BodyHoodTopgrill'], pos: [0, 1.6, 1.75], rot: [-Math.PI / 2, 0, 0], size: [1.9, 1.45, 3.4], facing: [0, 1, 0] }],
  side: [
    { targets: SIDE_TARGETS('L'), pos: [1.6, 0.52, 0.2], rot: [0, Math.PI / 2, 0], size: [4.3, 0.62, 1.7], facing: [1, 0, 0] },
    { targets: SIDE_TARGETS('R'), pos: [-1.6, 0.52, 0.2], rot: [0, -Math.PI / 2, 0], size: [4.3, 0.62, 1.7], facing: [-1, 0, 0], mirror: true },
  ],
  number: [
    { targets: ['BodyDoorLColor1', 'BodyDoorLColor2'], pos: [1.6, 0.64, -0.3], rot: [0, Math.PI / 2, 0], size: [0.48, 0.48, 1.7], facing: [1, 0, 0] },
    { targets: ['BodyDoorRColor1', 'BodyDoorRColor2'], pos: [-1.6, 0.64, -0.3], rot: [0, -Math.PI / 2, 0], size: [0.48, 0.48, 1.7], facing: [-1, 0, 0] },
  ],
  text: [
    { targets: SIDE_TARGETS('L'), pos: [1.6, 0.33, 0.15], rot: [0, Math.PI / 2, 0], size: [1.9, 0.24, 1.7], facing: [1, 0, 0] },
    { targets: SIDE_TARGETS('R'), pos: [-1.6, 0.33, 0.15], rot: [0, -Math.PI / 2, 0], size: [1.9, 0.24, 1.7], facing: [-1, 0, 0] },
  ],
}

// keep only the triangles that face the projector, so stickers don't smear down the sides
function keepFacing(geo, dir, min = 0.25) {
  const p = geo.attributes.position
  const n = geo.attributes.normal
  const uv = geo.attributes.uv
  const P = []
  const N = []
  const U = []
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i += 3) {
    v.set(0, 0, 0)
    for (let k = 0; k < 3; k++) v.x += n.getX(i + k), (v.y += n.getY(i + k)), (v.z += n.getZ(i + k))
    if (v.normalize().dot(dir) < min) continue
    for (let k = 0; k < 3; k++) {
      P.push(p.getX(i + k), p.getY(i + k), p.getZ(i + k))
      N.push(n.getX(i + k), n.getY(i + k), n.getZ(i + k))
      U.push(uv.getX(i + k), uv.getY(i + k))
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2))
  geo.dispose()
  return g
}

function useStickers(car, body, b) {
  const key = `${b.stickers.join(',')}|${b.stickerText}|${b.raceNumber}`
  const made = useRef([])
  useEffect(() => {
    if (!body.current) return
    // project with the doors shut, then hang each piece on its panel so it moves with it
    const rots = car.doorPivots.map((p) => p.rotation.x)
    car.doorPivots.forEach((p) => (p.rotation.x = 0))
    body.current.updateWorldMatrix(true, true)
    const list = []
    b.stickers.forEach((kind) => {
      ;(STICKER_LAYOUT[kind] || []).forEach((L) => {
        const map = stickerTexture(kind, { text: b.stickerText || ' ', number: b.raceNumber, mirror: L.mirror })
        const mat = new THREE.MeshPhysicalMaterial({
          map,
          transparent: true,
          alphaTest: 0.05,
          roughness: 0.3,
          metalness: 0.05,
          clearcoat: 1,
          clearcoatRoughness: 0.05,
          polygonOffset: true,
          polygonOffsetFactor: -6,
          depthWrite: false,
        })
        mat.userData.sticker = true
        const pos = body.current.localToWorld(new THREE.Vector3(...L.pos))
        const rot = new THREE.Euler(...L.rot)
        const size = new THREE.Vector3(...L.size)
        L.targets.forEach((name) => {
          // a node with children keeps its own surface in a "<name>_1" mesh
          const node = car.scene.getObjectByName(`${name}_1`) || car.scene.getObjectByName(name)
          const target = node?.isMesh ? node : node?.children.find((c) => c.isMesh && c.material === car.paint)
          if (!target) return
          let geo = new DecalGeometry(target, pos, rot, size)
          geo = keepFacing(geo, new THREE.Vector3(...L.facing))
          if (!geo.attributes.position.count) return geo.dispose()
          const mesh = new THREE.Mesh(geo, mat)
          mesh.renderOrder = 2
          target.attach(mesh)
          list.push(mesh)
        })
      })
    })
    car.doorPivots.forEach((p, i) => (p.rotation.x = rots[i]))
    made.current = list
    return () => {
      list.forEach((m) => {
        m.removeFromParent()
        m.geometry.dispose()
      })
      new Set(list.map((m) => m.material)).forEach((m) => {
        m.map?.dispose()
        m.dispose()
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [car, key])
  useEffect(() => {
    made.current.forEach((m) => m.material.color.set(b.stickerColour))
  }, [b.stickerColour, key])
}

// Clamp an emissive mesh while a mirror (reflector) camera renders it: HDR values speckle in the floor reflection
function mirrorSafe(mesh, mainCam, max = 0.9) {
  if (!mesh) return
  mesh.onBeforeRender = (r, sc, cam, g, mat) => {
    if (cam === mainCam) return
    mat.userData.keep = mat.emissiveIntensity
    mat.emissiveIntensity = Math.min(mat.emissiveIntensity, max)
  }
  mesh.onAfterRender = (r, sc, cam, g, mat) => {
    if (mat.userData.keep != null) mat.emissiveIntensity = mat.userData.keep
    mat.userData.keep = null
  }
}

/* ============================================================
   Bolt-on parts
   ============================================================ */
function Wing({ car, mat }) {
  const geo = useMemo(() => {
    // cambered airfoil, extruded across the car
    const s = new THREE.Shape()
    s.moveTo(0, 0)
    s.bezierCurveTo(0.05, 0.05, 0.22, 0.05, 0.34, 0.012)
    s.lineTo(0.34, 0.0)
    s.bezierCurveTo(0.22, 0.018, 0.08, 0.012, 0, 0)
    const g = new THREE.ExtrudeGeometry(s, { depth: 1.7, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 3, curveSegments: 24 })
    g.scale(0.78, 1, 1)
    g.translate(0, 0, -0.85)
    g.rotateY(Math.PI / 2)
    return g
  }, [])
  const z = -1.5
  const deck = car.top(0.5, -1.62)?.p.y ?? 0.93
  const y = deck + 0.2
  return (
    <group>
      <mesh geometry={geo} material={mat} position={[0, y, z]} rotation={[0.12, 0, 0]} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh material={mat} position={[s * 0.48, (deck + y) / 2 + 0.01, z - 0.15]} rotation={[0.2, 0, 0]}>
            <boxGeometry args={[0.022, y - deck + 0.05, 0.11]} />
          </mesh>
          <mesh material={mat} position={[s * 0.86, y + 0.01, z - 0.12]}>
            <boxGeometry args={[0.01, 0.1, 0.32]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function Splitter({ car, mat }) {
  const f = car.front(0, 0.18)?.p.z ?? 2.38
  return (
    <group position={[0, 0.095, f - 0.12]}>
      <mesh material={mat}>
        <boxGeometry args={[1.86, 0.018, 0.36]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} material={mat} position={[s * 0.9, 0.05, 0.02]} rotation={[0, 0, s * 0.2]}>
          <boxGeometry args={[0.012, 0.1, 0.3]} />
        </mesh>
      ))}
    </group>
  )
}

function Diffuser({ car, mat }) {
  const r = car.rear(0, 0.22)?.p.z ?? -1.94
  return (
    <group position={[0, 0.16, r + 0.3]} rotation={[-0.14, 0, 0]}>
      <mesh material={mat}>
        <boxGeometry args={[1.5, 0.014, 0.46]} />
      </mesh>
      {[-0.6, -0.3, 0, 0.3, 0.6].map((x) => (
        <mesh key={x} material={mat} position={[x, -0.045, -0.04]}>
          <boxGeometry args={[0.012, 0.09, 0.38]} />
        </mesh>
      ))}
    </group>
  )
}

const rackMat = new THREE.MeshStandardMaterial({ color: '#141518', metalness: 0.7, roughness: 0.4 })
function Rack({ car }) {
  const y = (car.top(0, -0.1)?.p.y ?? 1.15) + 0.07
  return (
    <group>
      {[-0.32, 0.14].map((z) => (
        <group key={z}>
          <mesh material={rackMat} position={[0, y, z]} rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.014, 1.26, 4, 12]} />
          </mesh>
          {[-0.6, 0.6].map((x) => (
            <mesh key={x} material={rackMat} position={[x, y - 0.035, z]}>
              <boxGeometry args={[0.05, 0.07, 0.07]} />
            </mesh>
          ))}
        </group>
      ))}
      {[-0.58, 0.58].map((x) => (
        <mesh key={x} material={rackMat} position={[x, y + 0.03, -0.09]} rotation={[Math.PI / 2, 0, 0]}>
          <capsuleGeometry args={[0.012, 0.62, 4, 12]} />
        </mesh>
      ))}
    </group>
  )
}

function LightBar({ car, on }) {
  const mainCam = useThree((st) => st.camera)
  const y = (car.top(0, 0.1)?.p.y ?? 1.15) + 0.1
  const face = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#f4f8ff', emissiveIntensity: 0, toneMapped: false }), [])
  useFrame((_, dt) => (face.emissiveIntensity = damp(face.emissiveIntensity, on ? 7 : 0.3, 8, dt)))
  return (
    <group position={[0, y, 0.26]}>
      <mesh material={rackMat}>
        <boxGeometry args={[1.1, 0.06, 0.07]} />
      </mesh>
      <mesh material={face} position={[0, 0, 0.037]} ref={(m) => mirrorSafe(m, mainCam)}>
        <planeGeometry args={[1.05, 0.04]} />
      </mesh>
      {[-0.45, 0.45].map((x) => (
        <mesh key={x} material={rackMat} position={[x, -0.05, -0.02]}>
          <boxGeometry args={[0.03, 0.06, 0.04]} />
        </mesh>
      ))}
    </group>
  )
}

/* ---- silencer tips and flames ---- */
const TIP_LAYOUT = {
  dual: { r: 0.05, y: 0.35, xs: [-0.56, 0.56] },
  quad: { r: 0.043, y: 0.34, xs: [-0.64, -0.52, 0.52, 0.64] },
  titan: { r: 0.068, y: 0.36, xs: [-0.15, 0.15] },
}
function Exhaust({ car, kind, revving }) {
  const mats = useMemo(
    () => ({
      dual: new THREE.MeshPhysicalMaterial({ color: '#e9ecf0', metalness: 1, roughness: 0.06 }),
      quad: car.carbon,
      titan: new THREE.MeshPhysicalMaterial({ color: '#b8a48a', metalness: 1, roughness: 0.22, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessMinimum: 260, iridescenceThicknessMaximum: 760 }),
      inner: new THREE.MeshStandardMaterial({ color: '#050505', roughness: 1, side: THREE.DoubleSide }),
      ring: new THREE.MeshPhysicalMaterial({ color: '#c8ccd2', metalness: 1, roughness: 0.15 }),
      flame: new THREE.MeshBasicMaterial({ color: '#ff7a1a', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
      core: new THREE.MeshBasicMaterial({ color: '#4fb6ff', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    }),
    [car]
  )
  const flames = useRef([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    flames.current.forEach((f, i) => {
      if (!f) return
      const pop = revving && (kind === 'quad' || kind === 'titan') && Math.sin(t * 37 + i * 2.1) * Math.sin(t * 13 + i) > 0.15
      f.visible = pop
      if (pop) f.scale.set(1, 1, 0.6 + Math.random() * 0.9)
    })
  })
  if (kind === 'none') return null
  const L = TIP_LAYOUT[kind]
  return (
    <group>
      {L.xs.map((x, i) => {
        const h = car.rear(x, L.y)
        const z = (h?.p.z ?? -1.93) - 0.035
        return (
          <group key={x} position={[x, L.y, z]}>
            <mesh material={mats[kind]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[L.r, L.r * 0.92, 0.16, 40, 1, true]} />
            </mesh>
            <mesh material={mats[kind === 'quad' ? 'ring' : kind]} position={[0, 0, -0.08]}>
              <torusGeometry args={[L.r - 0.003, 0.004, 10, 40]} />
            </mesh>
            <mesh material={mats.inner} position={[0, 0, -0.03]} rotation={[0, Math.PI, 0]}>
              <circleGeometry args={[L.r * 0.94, 32]} />
            </mesh>
            <group ref={(el) => (flames.current[i] = el)} position={[0, 0, -0.08]} visible={false}>
              <mesh material={mats.flame} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -0.14]}>
                <coneGeometry args={[L.r * 0.9, 0.28, 16, 1, true]} />
              </mesh>
              <mesh material={mats.core} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -0.07]}>
                <coneGeometry args={[L.r * 0.5, 0.14, 12, 1, true]} />
              </mesh>
            </group>
          </group>
        )
      })}
      {revving && kind !== 'none' && <pointLight position={[0, L.y, -2.2]} color="#ff7a1a" intensity={kind === 'dual' ? 0 : 1.5} distance={1.5} />}
    </group>
  )
}

/* ---- rear LED message board ---- */
function LedBoard({ car, text, on }) {
  const board = useMemo(() => makeLedBoard(), [])
  const ref = useRef()
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: board.tex, toneMapped: false }), [board])
  useEffect(() => board.setText((text || ' ').trim() + '  •'), [board, text])
  const place = useMemo(() => {
    const h = car.rear(0, 0.6)
    if (!h) return { p: new THREE.Vector3(0, 0.6, -1.9), q: new THREE.Quaternion() }
    const n = h.n.clone()
    n.y = Math.max(-0.3, Math.min(0.6, n.y))
    n.normalize()
    // face outwards along the surface normal, text upright and reading left to right
    const x = new THREE.Vector3(0, 1, 0).cross(n).normalize()
    const y = n.clone().cross(x)
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, n))
    return { p: h.p.clone().addScaledVector(n, 0.006), q }
  }, [car])
  useFrame(({ clock }) => on && board.draw(clock.elapsedTime, '#ffb020'))
  if (!on) return null
  return (
    <group position={place.p} quaternion={place.q}>
      <mesh material={mat}>
        <planeGeometry args={[0.92, 0.115]} />
      </mesh>
    </group>
  )
}

/* ---- 12.3" infotainment screen ---- */
function Screen({ mode, accent }) {
  const scr = useMemo(() => makeScreen(), [])
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: scr.tex, toneMapped: false }), [scr])
  const bezel = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#08090b', roughness: 0.15, metalness: 0.3, clearcoat: 1 }), [])
  const last = useRef(-1)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (t - last.current < 1 / 20) return
    last.current = t
    scr.draw(mode, t, accent)
  })
  return (
    <group position={[0, 0.875, 1.14]} rotation={[-0.32, Math.PI, 0]}>
      <mesh material={bezel} position={[0, 0, -0.006]}>
        <boxGeometry args={[0.4, 0.155, 0.01]} />
      </mesh>
      <mesh material={mat}>
        <planeGeometry args={[0.38, 0.1425]} />
      </mesh>
    </group>
  )
}

/* ---- tyre sidewall line (red line / white wall) ---- */
// The sidewall UVs are a flat disc (centre 0.5, 0.5), so a red line or white wall is just a circle
// painted into the sidewall colour map: it follows the tyre exactly, steering included.
function useSidewallLines(car, tyre) {
  useEffect(() => {
    const m = car.tireside
    const c = document.createElement('canvas')
    c.width = c.height = 1024
    const g = c.getContext('2d')
    g.fillStyle = '#1e1e1e'
    g.fillRect(0, 0, 1024, 1024)
    if (tyre === 'redline' || tyre === 'whitewall') {
      g.strokeStyle = tyre === 'redline' ? '#c8141c' : '#ecebe6'
      g.lineWidth = tyre === 'redline' ? 12 : 46
      g.beginPath()
      g.arc(512, 512, tyre === 'redline' ? 456 : 448, 0, Math.PI * 2)
      g.stroke()
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.flipY = false
    t.anisotropy = 8
    m.map = t
    m.color.set('#ffffff')
    m.needsUpdate = true
    return () => t.dispose()
  }, [car, tyre])
}

/* ============================================================
   The car
   ============================================================ */
// Where the body sits for a body type: scaled about the floor, arches kept over the (scaled) wheels.
export function shapeOf(body) {
  const sh = SHAPES[body] || SHAPES.c
  const [sx, sy, sz] = sh.s
  return { sx, sy, sz, ws: sh.wheel, dy: 0.385 * sh.wheel + sh.lift - 0.385 * sy }
}

function Car({ build: b, doors, revving, dark }) {
  const { scene } = useGLTF(MODEL)
  const car = useMemo(() => prepare(scene), [scene])
  const body = useRef()
  const glow = useMemo(() => glowTexture(), [])

  usePaint(car, b)

  // The floor reflection can't take HDR light: very bright lamps turn into speckle and black streaks.
  // While the reflector's mirror camera renders, lamps are clamped to a normal brightness.
  const { camera: mainCam } = useThree()
  useEffect(() => {
    car.glowMeshes.forEach((m) => mirrorSafe(m, mainCam))
  }, [car, mainCam])
  useSidewallLines(car, b.tyre)
  useStickers(car, body, b)

  // interior, wheels, glass: plain material settings
  useEffect(() => {
    const seat = find(SEATS, b.seats)
    car.seats.color.set(seat.hex)
    car.trim.color.set(b.seats === 'ivory' ? '#3a3632' : '#0e0f11')
    car.floormat.color.set(b.mats ? '#5b4630' : '#060606')
    const rim = find(RIMS, b.rims)
    car.rim1.color.set(rim.hex)
    car.rim1.metalness = rim.metal
    car.rim1.roughness = rim.rough
    car.rim2.color.set(rim.hex).multiplyScalar(0.55)
    car.rim2.metalness = rim.metal
    car.rim2.roughness = rim.rough + 0.1
    car.caliper.color.set(b.caliper)
    car.tread.normalScale?.setScalar(b.tyre === 'sport' ? 0.15 : 1)
    car.tread.roughness = b.tyre === 'sport' ? 0.55 : 0.9
    const tint = [
      ['#ffffff', 0.98],
      ['#b9bec4', 0.75],
      ['#6f757c', 0.5],
      ['#24272b', 0.18],
    ][find(TINTS, b.tint).id]
    car.glass.color.set(tint[0])
    car.glass.transmission = tint[1]
    car.glass.roughness = 0
    ;[car.rim1, car.rim2, car.caliper, car.tread, car.glass, car.seats, car.trim, car.floormat].forEach((m) => (m.needsUpdate = true))
  }, [car, b.seats, b.mats, b.rims, b.caliper, b.tyre, b.tint])

  const headHex = find(HEADLIGHTS, b.headColour).hex
  const stance = find(STANCES, b.stance).drop
  const wheelScale = find(WHEEL_SIZES, b.wheelSize).scale
  const target = shapeOf(b.car?.body)
  const state = useRef({ door: 0, drop: 0, scale: wheelScale, head: 0, glow: 0, amb: 0, ...target })

  useFrame(({ clock }, dt) => {
    const s = state.current
    s.door = damp(s.door, doors ? 1 : 0, 3.2, dt)
    s.drop = damp(s.drop, stance, 5, dt)
    s.scale = damp(s.scale, wheelScale, 6, dt)
    s.head = damp(s.head, b.headlights ? 1 : 0, 9, dt)
    s.glow = damp(s.glow, b.underglow ? 1 : 0, 6, dt)
    s.amb = damp(s.amb, b.ambient ? 1 : 0, 6, dt)
    for (const k of ['sx', 'sy', 'sz', 'ws', 'dy']) s[k] = damp(s[k], target[k], 4, dt)
    car.doorPivots.forEach((p) => (p.rotation.x = s.door * 1.15))
    if (body.current) {
      const shake = revving ? Math.sin(clock.elapsedTime * 70) * 0.0025 : 0
      body.current.scale.set(s.sx, s.sy, s.sz)
      body.current.position.y = s.dy - s.drop + Math.abs(shake)
      body.current.rotation.z = shake * 0.6
    }
    car.wheelPivots.forEach((p) => {
      const base = p.userData.base
      p.scale.setScalar(s.scale * s.ws)
      p.position.set(base.x * s.sx, base.y * s.scale * s.ws, base.z * s.sz)
    })
    car.head.emissive.set(headHex)
    car.head.emissiveIntensity = 0.4 + s.head * 4
    car.brake.emissive.set('#ff0a0a')
    car.brake.emissiveIntensity = (b.smokedTail ? 0.6 : 1) * (0.3 + s.head * (revving ? 9 : 4))
    car.brake.color.set(b.smokedTail ? '#050505' : '#2a0202')
    car.signal.emissive.set('#ffae00')
    car.signal.emissiveIntensity = revving ? 3 : 0.3
    ambMat.emissive.set(b.ambientColour)
    ambMat.emissiveIntensity = s.amb * 6
    if (glowRef.current) {
      glowRef.current.material.opacity = s.glow
      glowRef.current.visible = s.glow > 0.01
    }
    if (glowRef.current) glowRef.current.scale.set(s.sx, s.sz, 1)
    if (beams.current) {
      beams.current.position.z = 3.9 * s.sz
      beams.current.material.opacity = s.head * (dark ? 0.22 : 0.1)
      beams.current.visible = s.head > 0.01
    }
  })
  const glowRef = useRef()
  const beams = useRef()
  const ambMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', toneMapped: false }), [])
  const carbonOrBlack = car.carbon

  return (
    <group>
      <group ref={body}>
        <primitive object={car.scene} />
        {b.fittings.includes('wing') && <Wing car={car} mat={carbonOrBlack} />}
        {b.fittings.includes('splitter') && <Splitter car={car} mat={carbonOrBlack} />}
        {b.fittings.includes('diffuser') && <Diffuser car={car} mat={carbonOrBlack} />}
        {b.fittings.includes('rack') && <Rack car={car} />}
        {b.lightbar && <LightBar car={car} on={b.headlights} />}
        <Exhaust car={car} kind={b.exhaust} revving={revving} />
        <LedBoard car={car} text={b.ledText} on={b.led} />
        <Screen mode={b.screen} accent={b.ambient ? b.ambientColour : '#2f9bff'} />
        {/* ambient light strips: across the dash and along both door cards */}
        <mesh material={ambMat} position={[0, 0.84, 1.24]} ref={(m) => mirrorSafe(m, mainCam)}>
          <boxGeometry args={[1.25, 0.006, 0.006]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} material={ambMat} position={[s * 0.86, 0.8, 0.15]} ref={(m) => mirrorSafe(m, mainCam)}>
            <boxGeometry args={[0.006, 0.006, 1.0]} />
          </mesh>
        ))}
        {/* cabin light so the interior reads */}
        <pointLight position={[0, 0.95, 0.2]} intensity={0.35 + (b.ambient ? 0.5 : 0)} distance={2.2} color={b.ambient ? b.ambientColour : '#fff4e6'} />
      </group>
      <primitive object={car.wheels} />
      {/* headlight beams: a soft pool of light on the floor ahead of the car (no real spot lights:
          they blow out on the reflective floor) */}
      <mesh ref={beams} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 3.9]} renderOrder={1}>
        <planeGeometry args={[2.2, 3.2]} />
        <meshBasicMaterial map={glow} color={headHex} transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* underglow: a soft pool of light on the floor plus two lamps under the sills */}
      <mesh ref={glowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0.24]} renderOrder={1}>
        <planeGeometry args={[3.2, 5.6]} />
        <meshBasicMaterial map={glow} color={b.glowColour} transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      {b.underglow && [-1, 1].map((s) => <pointLight key={s} position={[s * 0.7 * target.sx, 0.08, 0.2]} color={b.glowColour} intensity={3} distance={2.6} />)}
    </group>
  )
}

/* ============================================================
   An exact model of a specific car (see lib/carModels.js)
   Supports colour, finish, coating, window film, rims, lights, stance and underglow.
   ============================================================ */
const FILM_TINT = ['#9aa3ab', '#6d747b', '#3e4348', '#16181a']

function ModelCar({ build: b, spec, revving, dark }) {
  const gltf = useGLTF(spec.file)
  const glow = useMemo(() => glowTexture(), [])
  const { camera: mainCam } = useThree()
  const m = useMemo(() => {
    const root = gltf.scene.clone(true)
    const byName = {}
    const own = (mesh) => {
      // one material per name, private to this clone
      const old = mesh.material
      byName[old.name] ||= old.clone()
      mesh.material = byName[old.name]
    }
    const rimMats = []
    const headMeshes = []
    const tailMeshes = []
    root.traverse((o) => {
      if (!o.isMesh) return
      own(o)
      if (spec.rimNodes?.test(o.name) || spec.rimNodes?.test(o.parent?.name || '')) {
        o.material = o.material.clone()
        rimMats.push(o.material)
      }
      if (spec.head.includes(o.material.name)) headMeshes.push(o)
      if (spec.tail.includes(o.material.name)) tailMeshes.push(o)
    })
    // face +Z whatever way the file was authored, then fit to the studio's scale and put it on the floor
    root.updateMatrixWorld(true)
    const hb = new THREE.Box3()
    headMeshes.forEach((h) => hb.expandByObject(h))
    const frontZ = hb.isEmpty() ? spec.forward : Math.sign(hb.getCenter(new THREE.Vector3()).z) || 1
    const holder = new THREE.Group()
    holder.add(root)
    if (frontZ < 0) holder.rotation.y = Math.PI
    holder.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(holder, true)
    const sz = box.getSize(new THREE.Vector3())
    const k = 4.36 / sz.z
    const c = box.getCenter(new THREE.Vector3())
    const outer = new THREE.Group()
    outer.add(holder)
    holder.scale.setScalar(k)
    holder.position.set(-c.x * k, -box.min.y * k, -c.z * k)
    const get = (names) => names.map((n) => byName[n]).filter(Boolean)
    return { outer, paint: get(spec.paint), glass: get(spec.glass), head: get(spec.head), tail: get(spec.tail), rimMats, headMeshes, tailMeshes, k }
  }, [gltf, spec])

  useEffect(() => {
    ;[...m.headMeshes, ...m.tailMeshes].forEach((x) => mirrorSafe(x, mainCam))
  }, [m, mainCam])

  useEffect(() => {
    const f = b.finish
    const coat = find(COATINGS, b.coating).gloss
    const flat = f === 'matte' || f === 'satin'
    m.paint.forEach((p) => {
      p.color.set(b.paint)
      p.metalness = { gloss: 0.05, metallic: 0.55, pearl: 0.35, satin: 0.2, matte: 0.05 }[f]
      p.roughness = { gloss: 0.32, metallic: 0.38, pearl: 0.3, satin: 0.5, matte: 0.78 }[f]
      if ('clearcoat' in p) {
        p.clearcoat = flat ? (f === 'satin' ? 0.25 : 0) : 0.45 + coat * 0.55
        p.clearcoatRoughness = flat ? 0.4 : THREE.MathUtils.lerp(0.16, 0.012, coat)
      }
      p.envMapIntensity = 1.1 + coat * 0.5
      p.needsUpdate = true
    })
    const rim = find(RIMS, b.rims)
    m.rimMats.forEach((r) => {
      r.color.set(rim.hex)
      r.metalness = rim.metal
      r.roughness = rim.rough
    })
    const tint = FILM_TINT[find(TINTS, b.tint).id]
    m.glass.forEach((g) => {
      g.color.set(tint)
      g.needsUpdate = true
    })
  }, [m, b.paint, b.finish, b.coating, b.rims, b.tint])

  const headHex = find(HEADLIGHTS, b.headColour).hex
  const stance = find(STANCES, b.stance).drop
  const st = useRef({ drop: 0, head: 0, glow: 0 })
  const glowRef = useRef()
  const beams = useRef()
  useFrame(({ clock }, dt) => {
    const s = st.current
    s.drop = damp(s.drop, stance, 5, dt)
    s.head = damp(s.head, b.headlights ? 1 : 0, 9, dt)
    s.glow = damp(s.glow, b.underglow ? 1 : 0, 6, dt)
    const shake = revving ? Math.sin(clock.elapsedTime * 70) * 0.0025 : 0
    m.outer.position.y = -s.drop + Math.abs(shake)
    m.head.forEach((h) => {
      h.emissive.set(headHex)
      h.emissiveIntensity = 0.4 + s.head * 4
    })
    m.tail.forEach((t) => {
      t.emissive.set('#ff0a0a')
      t.emissiveIntensity = 0.3 + s.head * (revving ? 9 : 4)
    })
    if (glowRef.current) {
      glowRef.current.material.opacity = s.glow
      glowRef.current.visible = s.glow > 0.01
    }
    if (beams.current) {
      beams.current.material.opacity = s.head * (dark ? 0.22 : 0.1)
      beams.current.visible = s.head > 0.01
    }
  })
  return (
    <group>
      <primitive object={m.outer} />
      <mesh ref={beams} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 3.9]} renderOrder={1}>
        <planeGeometry args={[2.2, 3.2]} />
        <meshBasicMaterial map={glow} color={headHex} transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={glowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0.24]} renderOrder={1}>
        <planeGeometry args={[3.2, 5.6]} />
        <meshBasicMaterial map={glow} color={b.glowColour} transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  )
}

/* ============================================================
   Studio, floor, camera
   ============================================================ */
function Studio({ theme }) {
  const dark = theme === 'dark'
  return (
    <Environment resolution={512} frames={1} background={false}>
      <color attach="background" args={[dark ? '#050608' : '#2a2d32']} />
      {/* big overhead softbox: the long reflection along the bonnet and roof */}
      <Lightformer form="rect" intensity={dark ? 2.2 : 3} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[4, 10, 1]} />
      {/* strip lights either side */}
      {[-1, 1].map((s) =>
        [-3, 0, 3].map((z) => <Lightformer key={`${s}${z}`} form="rect" intensity={dark ? 4 : 3} position={[s * 6, 2.4, z]} rotation-y={(-s * Math.PI) / 2} scale={[2.4, 0.18, 1]} />)
      )}
      <Lightformer form="rect" intensity={dark ? 1.2 : 2.5} position={[0, 1.5, 9]} scale={[14, 3, 1]} color="#eef3ff" />
      <Lightformer form="rect" intensity={dark ? 1 : 2.5} position={[0, 1.5, -9]} rotation-y={Math.PI} scale={[14, 3, 1]} />
      <Lightformer form="ring" intensity={dark ? 3 : 2} color="#d6f5ec" position={[-5, 4, 6]} scale={2.5} target={[0, 0, 0]} />
    </Environment>
  )
}

function Floor({ theme }) {
  const dark = theme === 'dark'
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
      <planeGeometry args={[60, 60]} />
      <MeshReflectorMaterial
        resolution={1024}
        blur={[400, 100]}
        mixBlur={1}
        mixStrength={dark ? 18 : 6}
        mirror={0.6}
        depthScale={1.1}
        minDepthThreshold={0.4}
        maxDepthThreshold={1.3}
        roughness={0.85}
        metalness={0.5}
        color={dark ? '#0b0c0f' : '#c9cdd3'}
      />
    </mesh>
  )
}

export const VIEWS = {
  front: { pos: [4.6, 1.45, 5.4], target: [0, 0.5, 0.15] },
  side: { pos: [6.4, 0.95, 0.25], target: [0, 0.5, 0.25] },
  rear: { pos: [-3.6, 1.2, -5.4], target: [0, 0.45, -0.4] },
  top: { pos: [0.01, 8.5, 0.3], target: [0, 0, 0.3] },
  wheel: { pos: [3.1, 0.55, 2.7], target: [0.9, 0.38, 1.45] },
  exhaust: { pos: [-1.3, 0.45, -3.6], target: [0, 0.32, -1.8] },
  lights: { pos: [2.3, 0.75, 5.4], target: [0, 0.45, 1.8] },
  interior: { pos: [0, 1.0, 0.3], target: [0, 0.82, 1.3], inside: true },
}

function Rig({ view, viewTick, autoRotate, theme, body }) {
  const ref = useRef()
  const { size, camera } = useThree()
  const idle = useRef(0)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const v = VIEWS[view] || VIEWS.front
    // pull back on narrow stages so the whole car stays in frame
    const fit = THREE.MathUtils.clamp(1.45 / (size.width / size.height), 1, 1.8)
    let pos = new THREE.Vector3(...v.pos)
    const tgt = new THREE.Vector3(...v.target)
    // the body is scaled for other body types: keep the cabin camera in the driver's seat
    const sh = shapeOf(body)
    if (v.inside) [pos, tgt].forEach((p) => p.set(p.x * sh.sx, p.y * sh.sy + sh.dy, p.z * sh.sz))
    if (v.inside) {
      // look around from the driver's seat: orbit a point a few cm ahead of the eyes
      const dir = tgt.clone().sub(pos).normalize()
      tgt.copy(pos).addScaledVector(dir, 0.05)
      c.minDistance = 0.01
      c.maxDistance = 0.06
      c.minPolarAngle = 0.6
      c.maxPolarAngle = 2.3
      c.dollyToCursor = false
    } else {
      pos = tgt.clone().add(pos.sub(tgt).multiplyScalar(fit))
      c.minDistance = 1.6
      c.maxDistance = 14
      c.minPolarAngle = 0.05
      c.maxPolarAngle = Math.PI / 2 - 0.04
    }
    camera.fov = v.inside ? 64 : 32
    camera.updateProjectionMatrix()
    c.setLookAt(pos.x, pos.y, pos.z, tgt.x, tgt.y, tgt.z, true)
    idle.current = 0
  }, [view, viewTick, size.width, size.height, VIEWS[view]?.inside && body])
  useFrame((_, dt) => {
    const c = ref.current
    if (!c) return
    idle.current += dt
    if (autoRotate && !VIEWS[view]?.inside && idle.current > 5) c.azimuthAngle += dt * 0.1
  })
  return (
    <CameraControls
      ref={ref}
      makeDefault
      smoothTime={0.45}
      draggingSmoothTime={0.08}
      onStart={() => (idle.current = 0)}
      onEnd={() => (idle.current = 0)}
      onChange={() => {}}
      key={theme}
    />
  )
}

export default function Garage({ build, view, viewTick, doors, revving, theme, active, autoRotate, model }) {
  const dark = theme === 'dark'
  return (
    <Canvas
      className="studio__canvas"
      dpr={[1, 1.75]}
      camera={{ position: [5.6, 1.6, 6.6], fov: 32, near: 0.02, far: 80 }}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      frameloop={active ? 'always' : 'never'}
    >
      <color attach="background" args={[dark ? '#07080a' : '#e7eaee']} />
      <fog attach="fog" args={[dark ? '#07080a' : '#e7eaee', 24, 50]} />
      <ambientLight intensity={dark ? 0.08 : 0.12} />
      <Studio theme={theme} />
      <Suspense fallback={null}>
        {model ? <ModelCar key={model.file} build={build} spec={model} revving={revving} dark={dark} /> : <Car build={build} doors={doors} revving={revving} dark={dark} />}
      </Suspense>
      <ContactShadows position={[0, 0.002, 0.24]} scale={[5, 7]} opacity={dark ? 0.85 : 0.6} blur={2.4} far={1.6} resolution={512} color="#000" />
      <Floor theme={theme} />
      <Rig view={view} viewTick={viewTick} autoRotate={autoRotate} theme={theme} body={model ? 'c' : build.car?.body} />
      <EffectComposer multisampling={4}>
        <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.55} />
        <ToneMapping mode={ToneMappingMode.AGX} />
      </EffectComposer>
    </Canvas>
  )
}

useGLTF.preload(MODEL)
