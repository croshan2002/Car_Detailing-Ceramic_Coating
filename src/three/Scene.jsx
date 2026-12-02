import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { prefersReducedMotion } from '../lib/store'

/* The car side is one high-res plane. A 2D canvas draws its silhouette (body, glass, cut-out wheel
   arches) as the colour map; a GPU render target holds the "clean" mask you paint with the pointer.
   The paint shader mixes dirt in wherever the mask is still empty. */

const W = 8 // car length in world units
const H = 2.6
const GRID_X = 80
const GRID_Y = 26

/* ---------------- silhouette (colour + alpha) ---------------- */
function drawSide(paint) {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 666
  const g = c.getContext('2d')
  const X = (u) => u * c.width
  const Y = (v) => (1 - v) * c.height
  g.clearRect(0, 0, c.width, c.height)
  // body
  g.fillStyle = paint
  g.beginPath()
  g.moveTo(X(0.02), Y(0.3))
  g.bezierCurveTo(X(0.0), Y(0.42), X(0.01), Y(0.55), X(0.06), Y(0.6))
  g.lineTo(X(0.3), Y(0.64))
  g.bezierCurveTo(X(0.36), Y(0.66), X(0.4), Y(0.93), X(0.52), Y(0.95))
  g.lineTo(X(0.7), Y(0.95))
  g.bezierCurveTo(X(0.78), Y(0.94), X(0.84), Y(0.72), X(0.9), Y(0.68))
  g.bezierCurveTo(X(0.97), Y(0.64), X(0.995), Y(0.55), X(0.99), Y(0.42))
  g.lineTo(X(0.985), Y(0.28))
  g.lineTo(X(0.02), Y(0.3))
  g.closePath()
  g.fill()
  // wheel arches (cut out)
  g.globalCompositeOperation = 'destination-out'
  ;[0.2, 0.8].forEach((u) => {
    g.beginPath()
    g.arc(X(u), Y(0.22), c.height * 0.26, 0, Math.PI * 2)
    g.fill()
  })
  g.fillRect(0, Y(0.16), c.width, c.height)
  g.globalCompositeOperation = 'source-over'
  // glass (dark, marked with alpha 0.99 so the shader knows it is glass)
  const glass = new Path2D()
  glass.moveTo(X(0.36), Y(0.66))
  glass.bezierCurveTo(X(0.41), Y(0.88), X(0.46), Y(0.9), X(0.53), Y(0.9))
  glass.lineTo(X(0.69), Y(0.9))
  glass.bezierCurveTo(X(0.75), Y(0.89), X(0.8), Y(0.76), X(0.84), Y(0.69))
  glass.closePath()
  g.globalCompositeOperation = 'destination-out'
  g.fill(glass)
  g.globalCompositeOperation = 'source-over'
  g.fillStyle = 'rgba(14,18,22,0.99)'
  g.fill(glass)
  // door shut lines, handle, character line
  g.strokeStyle = 'rgba(0,0,0,0.55)'
  g.lineWidth = 3
  ;[0.37, 0.6, 0.83].forEach((u) => {
    g.beginPath()
    g.moveTo(X(u), Y(0.66))
    g.lineTo(X(u - 0.01), Y(0.25))
    g.stroke()
  })
  g.fillStyle = 'rgba(0,0,0,0.5)'
  g.fillRect(X(0.52), Y(0.56), X(0.045), 10)
  g.fillRect(X(0.74), Y(0.56), X(0.045), 10)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return { tex: t, canvas: c }
}

/* ---------------- paint material with dirt ---------------- */
function usePaint(paint, maskTex) {
  return useMemo(() => {
    const { tex, canvas } = drawSide(paint)
    const m = new THREE.MeshPhysicalMaterial({
      map: tex,
      alphaTest: 0.5,
      metalness: 0.35,
      roughness: 0.18,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      side: THREE.DoubleSide,
    })
    m.userData.uniforms = { uMask: { value: maskTex }, uReveal: { value: 0 } }
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, m.userData.uniforms)
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform sampler2D uMask; uniform float uReveal; float gDirt;
          float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
          float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
            return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
          float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*vn(p); p*=2.1; a*=.5; } return v; }`
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          {
            vec2 uv = vMapUv;
            float clean = max(texture2D(uMask, uv).r, uReveal);
            float n = fbm(uv*vec2(26., 9.));
            // road grime collects low on the car and in streaks down the panels
            float low = smoothstep(.62, .2, uv.y);
            float streak = smoothstep(.55, .9, fbm(vec2(uv.x*70., uv.y*4.)));
            float spots = smoothstep(.72, .8, fbm(uv*vec2(90., 30.)));
            float dirt = clamp(.55 + .35*n + .3*low + .2*streak, 0., 1.);
            gDirt = dirt * (1. - clean) * step(.995, diffuseColor.a);
            vec3 grime = mix(vec3(.46,.40,.33), vec3(.62,.57,.49), n) * (1. - .25*spots);
            diffuseColor.rgb = mix(diffuseColor.rgb, grime, gDirt * .92);
          }`
        )
        .replace(
          '#include <lights_physical_fragment>',
          `#include <lights_physical_fragment>
          material.roughness = mix(material.roughness, .92, gDirt);
          material.clearcoat *= (1. - gDirt);`
        )
    }
    return { mat: m, canvas }
  }, [paint, maskTex])
}

/* ---------------- brush into the mask render target ---------------- */
function useMask() {
  const { gl } = useThree()
  return useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(1024, 333, { depthBuffer: false })
    const scene = new THREE.Scene()
    const cam = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1)
    const brushMat = new THREE.ShaderMaterial({
      transparent: true,
      blending: THREE.CustomBlending,
      blendEquation: THREE.MaxEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      depthTest: false,
      uniforms: {},
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 vUv; void main(){ float d = length(vUv-.5)*2.; float a = smoothstep(1., .45, d); gl_FragColor = vec4(vec3(a), 1.); }`,
    })
    const brush = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), brushMat)
    scene.add(brush)
    const clear = () => {
      gl.setRenderTarget(rt)
      gl.setClearColor(0x000000, 1)
      gl.clear()
      gl.setRenderTarget(null)
    }
    clear()
    // r = brush radius in uv-y units; the aspect keeps it round on the panel
    const stamp = (u, v, r) => {
      brush.position.set(u, v, 0)
      brush.scale.set((r * 2 * H) / W, r * 2, 1)
      const ac = gl.autoClear
      gl.autoClear = false
      gl.setRenderTarget(rt)
      gl.render(scene, cam)
      gl.setRenderTarget(null)
      gl.autoClear = ac
    }
    return { rt, stamp, clear }
  }, [gl])
}

/* ---------------- water beads ---------------- */
function Beads({ on }) {
  const N = 260
  const ref = useRef()
  const data = useMemo(
    () =>
      Array.from({ length: N }, () => {
        const u = 0.05 + Math.random() * 0.9
        const v = 0.24 + Math.random() * 0.4
        return { u, v, r: 0.025 + Math.random() * 0.05, sp: 0.02 + Math.random() * 0.06, delay: Math.random() * 0.8 }
      }),
    []
  )
  const mat = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: '#eaf6ff', roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0, transparent: true, opacity: 0.55, envMapIntensity: 2.5 }),
    []
  )
  const t = useRef(0)
  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const s = useMemo(() => new THREE.Vector3(), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  useEffect(() => {
    t.current = 0
  }, [on])
  useFrame((_, dt) => {
    if (!ref.current) return
    ref.current.visible = on
    if (!on) return
    t.current += dt
    data.forEach((d, i) => {
      const life = Math.max(0, t.current - d.delay)
      const grow = Math.min(1, life * 4)
      // coated paint: beads stay round and roll down, faster when bigger
      const fall = prefersReducedMotion ? 0 : life * d.sp * (0.3 + d.r * 12)
      // beads roll down and new ones form at the top: wrap within the door band
      const v = 0.24 + ((((d.v - 0.24 - fall) % 0.4) + 0.4) % 0.4)
      const vis = 1
      p.set((d.u - 0.5) * W, (v - 0.5) * H, 0.05 + d.r * 0.3)
      s.set(d.r, d.r, d.r * 0.55).multiplyScalar(grow * vis)
      m.compose(p, q, s)
      ref.current.setMatrixAt(i, m)
    })
    ref.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[null, mat, N]} frustumCulled={false} visible={false}>
      <sphereGeometry args={[1, 16, 12]} />
    </instancedMesh>
  )
}

/* ---------------- the car side ---------------- */
function CarSide({ theme, onProgress, wiping, reveal, autoTick, resetTick, beads }) {
  const mask = useMask()
  const paint = theme === 'dark' ? '#27476e' : '#1f3d63'
  const { mat, canvas } = usePaint(paint, mask.rt.texture)
  const grid = useRef(new Uint8Array(GRID_X * GRID_Y))
  const valid = useMemo(() => {
    // which grid cells are painted body (not glass, not cut-out) — for the "% clean" count
    const g = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
    const out = new Uint8Array(GRID_X * GRID_Y)
    let n = 0
    for (let y = 0; y < GRID_Y; y++)
      for (let x = 0; x < GRID_X; x++) {
        const px = Math.floor(((x + 0.5) / GRID_X) * canvas.width)
        const py = Math.floor((1 - (y + 0.5) / GRID_Y) * canvas.height)
        const a = g[(py * canvas.width + px) * 4 + 3]
        if (a > 253) {
          out[y * GRID_X + x] = 1
          n++
        }
      }
    out.total = n
    return out
  }, [canvas])
  const last = useRef(null)
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(W, H, 160, 52)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / (W / 2)
      const y = p.getY(i) / (H / 2)
      // tumblehome: the panel curves away at the top and bottom, and a crease line runs along it
      const z = -0.22 * y * y - 0.08 * x * x + 0.035 * Math.exp(-Math.pow((y - 0.05) * 9, 2))
      p.setZ(i, z)
    }
    g.computeVertexNormals()
    return g
  }, [])

  const count = () => {
    let c = 0
    for (let i = 0; i < grid.current.length; i++) if (grid.current[i] && valid[i]) c++
    onProgress(c / valid.total)
  }
  const mark = (u, v, r) => {
    const rx = Math.ceil(((r * H) / W) * GRID_X) + 1
    const ry = Math.ceil(r * GRID_Y) + 1
    const cx = Math.floor(u * GRID_X)
    const cy = Math.floor(v * GRID_Y)
    for (let y = cy - ry; y <= cy + ry; y++)
      for (let x = cx - rx; x <= cx + rx; x++) {
        if (x < 0 || y < 0 || x >= GRID_X || y >= GRID_Y) continue
        const du = ((x + 0.5) / GRID_X - u) * (W / H)
        const dv = (y + 0.5) / GRID_Y - v
        if (du * du + dv * dv < r * r * 0.7) grid.current[y * GRID_X + x] = 1
      }
  }
  const wipe = (uv, r = 0.085) => {
    const prev = last.current
    const steps = prev ? Math.max(1, Math.ceil(Math.hypot((uv.x - prev.x) * (W / H), uv.y - prev.y) / (r * 0.35))) : 1
    for (let i = 1; i <= steps; i++) {
      const u = prev ? prev.x + ((uv.x - prev.x) * i) / steps : uv.x
      const v = prev ? prev.y + ((uv.y - prev.y) * i) / steps : uv.y
      mask.stamp(u, v, r)
      mark(u, v, r)
    }
    last.current = { x: uv.x, y: uv.y }
    count()
  }

  // reset
  useEffect(() => {
    if (!resetTick) return
    mask.clear()
    grid.current.fill(0)
    last.current = null
    onProgress(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetTick])

  // "wipe it for me": a zig-zag pass of the cloth across the panel
  const auto = useRef(null)
  useEffect(() => {
    if (autoTick) auto.current = { t: 0 }
  }, [autoTick])
  useFrame((_, dt) => {
    mat.userData.uniforms.uReveal.value = THREE.MathUtils.damp(mat.userData.uniforms.uReveal.value, reveal ? 1 : 0, reveal ? 2.5 : 30, dt)
    const a = auto.current
    if (!a) return
    a.t += dt * (prefersReducedMotion ? 6 : 0.55)
    const rows = 6
    const row = Math.floor(a.t)
    if (row >= rows) {
      auto.current = null
      last.current = null
      onProgress(1) // the cloth pass finishes the job
      return
    }
    const f = a.t - row
    const u = row % 2 ? 1 - f : f
    const v = 0.2 + (row / (rows - 1)) * 0.5
    if (f < 0.02) last.current = null
    wipe({ x: 0.04 + u * 0.92, y: v }, 0.1)
  })

  return (
    <group position={[0, 1.3, 0]}>
      <mesh
        geometry={geo}
        material={mat}
        onPointerDown={(e) => {
          e.stopPropagation()
          e.target.setPointerCapture?.(e.pointerId)
          wiping.current = true
          last.current = null
          if (e.uv) wipe(e.uv)
        }}
        onPointerMove={(e) => {
          if (!wiping.current || !e.uv) return
          wipe(e.uv)
        }}
        onPointerUp={() => {
          wiping.current = false
          last.current = null
        }}
        onPointerOver={() => (document.body.style.cursor = 'crosshair')}
        onPointerOut={() => (document.body.style.cursor = '')}
      />
      {/* wheels sit behind the arches */}
      {[0.2, 0.8].map((u) => (
        <group key={u} position={[(u - 0.5) * W, (0.22 - 0.5) * H, -0.35]}>
          <mesh>
            <torusGeometry args={[0.5, 0.17, 16, 48]} />
            <meshStandardMaterial color="#121315" roughness={0.85} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.05]}>
            <cylinderGeometry args={[0.42, 0.42, 0.06, 40]} />
            <meshStandardMaterial color="#9aa0a7" metalness={1} roughness={0.25} />
          </mesh>
          {Array.from({ length: 10 }, (_, i) => (
            <mesh key={i} rotation={[0, 0, (i / 10) * Math.PI * 2]} position={[0, 0, 0.1]}>
              <boxGeometry args={[0.05, 0.72, 0.03]} />
              <meshStandardMaterial color="#2a2d31" metalness={0.8} roughness={0.3} />
            </mesh>
          ))}
        </group>
      ))}
      <Beads on={beads} />
    </group>
  )
}

/* ---------------- camera: tight on the door, pulls back to the whole car when it is clean ---------------- */
function Dolly({ wide }) {
  const { camera, size } = useThree()
  const aspect = size.width / size.height
  useFrame((_, dt) => {
    const fit = aspect < 1 ? 1.6 / aspect : 1
    const far = Math.max(9.5, 9.5 * fit)
    const near = Math.max(4.6, 4.6 * Math.min(fit, 1.6))
    const z = wide ? far : near
    const target = new THREE.Vector3(wide ? 0 : 0.55, wide ? 1.3 : 1.25, z)
    const k = prefersReducedMotion ? 1 : 1 - Math.exp(-dt * (wide ? 1.4 : 4))
    camera.position.lerp(target, k)
    camera.lookAt(camera.position.x, wide ? 1.15 : 1.2, 0)
  })
  return null
}

function Studio({ theme }) {
  // hex LED ceiling + strip lights: the reflection detailers inspect paint under
  const hexes = useMemo(() => {
    const out = []
    for (let r = -2; r <= 2; r++)
      for (let c = -4; c <= 4; c++) out.push([c * 1.7 + (r % 2 ? 0.85 : 0), r * 1.5])
    return out
  }, [])
  return (
    <Environment resolution={256} background={false}>
      {hexes.map(([x, z], i) => (
        <Lightformer key={i} form="ring" intensity={theme === 'dark' ? 3 : 2} position={[x, 4.5, z + 4]} rotation-x={Math.PI / 2} scale={0.6} />
      ))}
      {/* softbox wall in front of the car, with bright strips: what the clean paint mirrors */}
      <Lightformer form="rect" intensity={theme === 'dark' ? 0.7 : 1.2} position={[0, 1.4, 7]} scale={[18, 4, 1]} color="#dfe8ef" />
      <Lightformer form="rect" intensity={6} position={[0, 3.2, 6]} scale={[16, 0.25, 1]} />
      <Lightformer form="rect" intensity={4} position={[0, 1.9, 7]} scale={[16, 0.12, 1]} />
      <Lightformer form="rect" intensity={3} position={[0, 0.3, 7]} scale={[16, 0.1, 1]} color="#bfe9dd" />
      {[-5, -2.5, 0, 2.5, 5].map((x) => (
        <Lightformer key={x} form="rect" intensity={3} position={[x, 2.2, 6]} scale={[0.15, 5, 1]} />
      ))}
    </Environment>
  )
}

export default function Scene({ theme, onProgress, reveal, wide, autoTick, resetTick, beads, active }) {
  const wiping = useRef(false)
  return (
    <Canvas
      className="bay__canvas"
      dpr={[1, 1.75]}
      camera={{ position: [0.55, 1.25, 3.4], fov: 30, near: 0.1, far: 60 }}
      gl={{ alpha: true, antialias: true }}
      frameloop={active ? 'always' : 'never'}
      onPointerUp={() => (wiping.current = false)}
    >
      <ambientLight intensity={theme === 'dark' ? 0.15 : 0.5} />
      <directionalLight position={[3, 6, 6]} intensity={theme === 'dark' ? 0.8 : 1.4} />
      <Studio theme={theme} />
      <CarSide theme={theme} onProgress={onProgress} wiping={wiping} reveal={reveal} autoTick={autoTick} resetTick={resetTick} beads={beads} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[40, 20]} />
        <meshStandardMaterial color={theme === 'dark' ? '#0c0f13' : '#dfe3e6'} metalness={0.5} roughness={0.35} />
      </mesh>
      <Dolly wide={wide} />
    </Canvas>
  )
}
