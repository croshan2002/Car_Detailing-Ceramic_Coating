import * as THREE from 'three'

const canvas = (w, h) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}
const tex = (c, { srgb = true, repeat } = {}) => {
  const t = new THREE.CanvasTexture(c)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(repeat, repeat)
  }
  return t
}

/* 2x2 twill carbon weave */
export function carbonTextures() {
  const [c, g] = canvas(256, 256)
  const [n, gn] = canvas(256, 256)
  const s = 32
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      const along = (x + y) % 4 < 2
      const grd = along ? g.createLinearGradient(x * s, 0, x * s + s, 0) : g.createLinearGradient(0, y * s, 0, y * s + s)
      grd.addColorStop(0, '#0b0c0e')
      grd.addColorStop(0.5, '#2a2d33')
      grd.addColorStop(1, '#0b0c0e')
      g.fillStyle = grd
      g.fillRect(x * s, y * s, s, s)
      // normal: tilt across the weave direction
      gn.fillStyle = along ? 'rgb(100,128,250)' : 'rgb(128,100,250)'
      gn.fillRect(x * s, y * s, s / 2, s)
      gn.fillStyle = along ? 'rgb(156,128,250)' : 'rgb(128,156,250)'
      gn.fillRect(x * s + s / 2, y * s, s / 2, s)
    }
  return { map: tex(c, { repeat: 6 }), normalMap: tex(n, { srgb: false, repeat: 6 }) }
}

/* soft rounded glow for the underglow kit */
export function glowTexture() {
  const [c, g] = canvas(256, 512)
  g.filter = 'blur(28px)'
  g.fillStyle = '#fff'
  g.beginPath()
  g.roundRect(56, 70, 144, 372, 60)
  g.fill()
  return tex(c)
}

/* ---------------- stickers: drawn white, tinted by the material colour ---------------- */
export function stickerTexture(kind, { text = '', number = '', mirror = false } = {}) {
  if (kind === 'stripes') {
    const [c, g] = canvas(256, 1024)
    g.fillStyle = '#fff'
    g.fillRect(36, 0, 74, 1024)
    g.fillRect(146, 0, 74, 1024)
    return tex(c)
  }
  if (kind === 'side') {
    const [c, g] = canvas(2048, 320)
    g.fillStyle = '#fff'
    if (mirror) g.setTransform(-1, 0, 0, 1, c.width, 0)
    // a sweep that starts thick at the front and tapers to the rear, with speed slashes
    g.beginPath()
    g.moveTo(60, 230)
    g.bezierCurveTo(500, 120, 1200, 140, 1990, 150)
    g.lineTo(1990, 172)
    g.bezierCurveTo(1200, 175, 560, 190, 120, 290)
    g.closePath()
    g.fill()
    for (let i = 0; i < 4; i++) {
      g.beginPath()
      g.moveTo(1500 + i * 70, 200)
      g.lineTo(1540 + i * 70, 200)
      g.lineTo(1500 + i * 70, 270)
      g.lineTo(1460 + i * 70, 270)
      g.fill()
    }
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.font = '800 58px "Geist Variable", system-ui, sans-serif'
    g.letterSpacing = '8px'
    g.fillText('SHEEN LAB', mirror ? 1060 : 650, 112)
    return tex(c)
  }
  if (kind === 'number') {
    const [c, g] = canvas(512, 512)
    g.fillStyle = '#fff'
    g.beginPath()
    g.arc(256, 256, 236, 0, Math.PI * 2)
    g.fill()
    g.globalCompositeOperation = 'destination-out'
    g.lineWidth = 14
    g.beginPath()
    g.arc(256, 256, 206, 0, Math.PI * 2)
    g.stroke()
    g.font = `900 ${number.length > 2 ? 190 : 260}px "Geist Variable", system-ui, sans-serif`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(number || '0', 256, 272)
    return tex(c)
  }
  if (kind === 'text') {
    const [c, g] = canvas(2048, 256)
    g.fillStyle = '#fff'
    let size = 170
    g.font = `800 italic ${size}px "Geist Variable", system-ui, sans-serif`
    while (g.measureText(text).width > 1950 && size > 40) {
      size -= 6
      g.font = `800 italic ${size}px "Geist Variable", system-ui, sans-serif`
    }
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.fillText(text, 1024, 136)
    return tex(c)
  }
  if (kind === 'flames') {
    const [c, g] = canvas(1024, 1024)
    g.fillStyle = '#fff'
    // tongues of flame licking from the nose (bottom of the texture) towards the windscreen
    const tongues = [
      [512, 980, 760, 110],
      [380, 990, 640, 120],
      [644, 990, 640, 120],
      [250, 1000, 520, 110],
      [774, 1000, 520, 110],
      [140, 1010, 380, 90],
      [884, 1010, 380, 90],
    ]
    tongues.forEach(([x, base, len, w], i) => {
      const dir = i % 2 ? 1 : -1
      g.beginPath()
      g.moveTo(x - w, base)
      g.bezierCurveTo(x - w * 1.1, base - len * 0.45, x + dir * w * 0.9, base - len * 0.55, x + dir * w * 0.3, base - len)
      g.bezierCurveTo(x + dir * w * 0.2, base - len * 0.6, x + w * 1.1, base - len * 0.4, x + w, base)
      g.closePath()
      g.fill()
    })
    g.globalCompositeOperation = 'destination-out'
    tongues.forEach(([x, base, len, w]) => {
      g.beginPath()
      g.ellipse(x, base - len * 0.28, w * 0.34, len * 0.2, 0, 0, Math.PI * 2)
      g.fill()
    })
    return tex(c)
  }
  return null
}

/* ---------------- infotainment screen ---------------- */
export function makeScreen() {
  const [c, g] = canvas(1024, 384)
  const t = tex(c)
  const draw = (mode, time, accent) => {
    g.fillStyle = '#05070a'
    g.fillRect(0, 0, 1024, 384)
    if (mode === 'off') {
      g.fillStyle = '#0d1014'
      g.fillRect(0, 0, 1024, 384)
      g.fillStyle = 'rgba(255,255,255,.06)'
      g.font = '600 28px "Geist Variable", system-ui'
      g.fillText('Stock head unit', 40, 60)
      t.needsUpdate = true
      return
    }
    // status bar
    g.fillStyle = 'rgba(255,255,255,.55)'
    g.font = '500 22px "Geist Mono Variable", ui-monospace, monospace'
    g.fillText('10:42', 30, 38)
    g.fillText('28°C  HSR Layout', 820, 38)
    if (mode === 'nav') {
      // map: streets and a route
      g.strokeStyle = '#1a2230'
      g.lineWidth = 16
      for (let i = 0; i < 9; i++) {
        g.beginPath()
        g.moveTo(-50 + i * 140 - ((time * 30) % 140), 60)
        g.lineTo(60 + i * 140 - ((time * 30) % 140), 384)
        g.stroke()
      }
      for (let i = 0; i < 4; i++) {
        g.beginPath()
        g.moveTo(0, 90 + i * 90)
        g.lineTo(1024, 70 + i * 95)
        g.stroke()
      }
      g.strokeStyle = accent
      g.lineWidth = 10
      g.lineCap = 'round'
      g.beginPath()
      g.moveTo(520, 384)
      g.bezierCurveTo(520, 250, 650, 230, 760, 120)
      g.stroke()
      g.fillStyle = '#fff'
      g.beginPath()
      g.moveTo(520, 330)
      g.lineTo(540, 370)
      g.lineTo(520, 360)
      g.lineTo(500, 370)
      g.closePath()
      g.fill()
      g.fillStyle = 'rgba(8,10,14,.85)'
      g.beginPath()
      g.roundRect(28, 70, 330, 128, 18)
      g.fill()
      g.fillStyle = '#fff'
      g.font = '700 46px "Geist Variable", system-ui'
      g.fillText('400 m', 52, 128)
      g.font = '500 24px "Geist Variable", system-ui'
      g.fillStyle = 'rgba(255,255,255,.7)'
      g.fillText('Turn right, 27th Main Rd', 52, 170)
    } else if (mode === 'music') {
      const grd = g.createLinearGradient(40, 70, 300, 330)
      grd.addColorStop(0, accent)
      grd.addColorStop(1, '#151b26')
      g.fillStyle = grd
      g.beginPath()
      g.roundRect(40, 66, 270, 270, 22)
      g.fill()
      g.fillStyle = '#fff'
      g.font = '700 44px "Geist Variable", system-ui'
      g.fillText('Night Drive', 350, 130)
      g.font = '500 26px "Geist Variable", system-ui'
      g.fillStyle = 'rgba(255,255,255,.65)'
      g.fillText('Sheen Lab Sessions · Vol. 2', 350, 172)
      // equaliser
      for (let i = 0; i < 34; i++) {
        const h = 20 + Math.abs(Math.sin(time * 3 + i * 0.7) * Math.cos(time * 1.7 + i * 0.3)) * 90
        g.fillStyle = accent
        g.fillRect(350 + i * 18, 300 - h, 10, h)
      }
      g.fillStyle = 'rgba(255,255,255,.2)'
      g.fillRect(350, 318, 620, 6)
      g.fillStyle = '#fff'
      g.fillRect(350, 318, 620 * ((time * 0.02) % 1), 6)
    } else if (mode === 'drive') {
      const rpm = 0.35 + Math.sin(time * 0.8) * 0.08
      const cx = 220
      const cy = 230
      g.lineWidth = 18
      g.lineCap = 'round'
      g.strokeStyle = '#1a2230'
      g.beginPath()
      g.arc(cx, cy, 130, Math.PI * 0.75, Math.PI * 2.25)
      g.stroke()
      g.strokeStyle = accent
      g.beginPath()
      g.arc(cx, cy, 130, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * rpm))
      g.stroke()
      g.fillStyle = '#fff'
      g.textAlign = 'center'
      g.font = '800 84px "Geist Variable", system-ui'
      g.fillText(String(Math.round(rpm * 160)), cx, cy + 20)
      g.font = '500 22px "Geist Mono Variable", ui-monospace'
      g.fillStyle = 'rgba(255,255,255,.6)'
      g.fillText('KM/H', cx, cy + 58)
      g.textAlign = 'left'
      const stats = [
        ['Coating', '9H · 5 yr'],
        ['Tyre pressure', '36 psi'],
        ['Range', '412 km'],
        ['Cabin', '22°C'],
      ]
      stats.forEach(([k, v], i) => {
        g.fillStyle = 'rgba(255,255,255,.55)'
        g.font = '500 22px "Geist Mono Variable", ui-monospace'
        g.fillText(k.toUpperCase(), 450 + (i % 2) * 280, 120 + Math.floor(i / 2) * 120)
        g.fillStyle = '#fff'
        g.font = '700 46px "Geist Variable", system-ui'
        g.fillText(v, 450 + (i % 2) * 280, 168 + Math.floor(i / 2) * 120)
      })
    }
    t.needsUpdate = true
  }
  return { tex: t, draw }
}

/* ---------------- rear LED message board: dot matrix, scrolling ---------------- */
export function makeLedBoard() {
  const cols = 96
  const rows = 12
  const [src, gs] = canvas(1, rows)
  const [c, g] = canvas(cols * 8, rows * 8)
  const t = tex(c)
  t.minFilter = THREE.LinearFilter
  let msg = ''
  let bits = null
  let width = 0
  const setText = (text) => {
    if (text === msg && bits) return
    msg = text
    gs.font = `700 ${rows}px monospace`
    // the message tiles with a short gap, so the board is never blank
    width = Math.ceil(gs.measureText(text).width) + 20
    src.width = width
    gs.fillStyle = '#000'
    gs.fillRect(0, 0, width, rows)
    gs.fillStyle = '#fff'
    gs.font = `700 ${rows - 1}px monospace`
    gs.textBaseline = 'top'
    gs.fillText(text, 0, 1)
    const d = gs.getImageData(0, 0, width, rows).data
    bits = new Uint8Array(width * rows)
    for (let i = 0; i < width * rows; i++) bits[i] = d[i * 4] > 110 ? 1 : 0
  }
  const draw = (time, colour) => {
    if (!bits) return
    const off = Math.floor(time * 14) % width
    g.fillStyle = '#020203'
    g.fillRect(0, 0, c.width, c.height)
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const on = bits[y * width + ((x + off) % width)]
        g.fillStyle = on ? colour : '#16110c'
        g.beginPath()
        g.arc(x * 8 + 4, y * 8 + 4, 3, 0, Math.PI * 2)
        g.fill()
      }
    t.needsUpdate = true
  }
  return { tex: t, setText, draw }
}
