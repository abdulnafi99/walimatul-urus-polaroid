import { dateLabel, type Settings } from '../types/wedding'
import { fonts, loadImage, makeQR, line, surface } from './polaroidEngine'

const scenes = [
  ['Kisah cinta kalian', 'Rakam kenangan bersama tetamu'],
  ['Imbas & rakam', 'Tanpa pemasangan aplikasi'],
  ['Sekeping Polaroid', '4 penapis romantik dan ucapan tetamu'],
  ['Kenangan terkumpul', 'Auto-upload terus ke Google Drive'],
  ['Pakej per majlis', 'Sekali bayar untuk hari bahagia anda'],
]
export async function artwork(s: Settings, url: string) {
  const [photo, qr, leaves] = await Promise.all([
    loadImage('/kenangan.webp'),
    makeQR(url, 490),
    loadImage('/sage.svg'),
    fonts(),
  ])
  function paint(c: CanvasRenderingContext2D, scene: number, poster = false) {
    c.fillStyle = '#faf6ee'
    c.fillRect(0, 0, 720, 1280)
    c.save()
    c.globalAlpha = 0.48
    c.drawImage(leaves, -80, -43, 340, 406)
    c.translate(720, 1280)
    c.rotate(Math.PI)
    c.drawImage(leaves, -80, -43, 340, 406)
    c.restore()
    c.strokeStyle = '#c8a45d'
    c.lineWidth = 2
    c.strokeRect(29, 29, 662, 1222)
    line(c, 'W A L I M A T U L   U R U S', 139, '600 24px Jakarta', '#8e6d34')

    c.save()

    line(c, scene === 0 ? s.coupleName : scenes[scene][0], 270, '400 66px Fraunces', '#374f40', 610)
    line(
      c,
      scene === 0 ? dateLabel(s.weddingDate).toUpperCase() : scenes[scene][1],
      343,
      scene === 0 ? '400 30px Mono' : '500 31px Jakarta',
      '#5f7464',
      605,
    )
    c.save()
    c.translate(360, 690)
    const motion = poster ? 0 : 1
    c.rotate(scene === 1 ? 0 : -0.063 + 0.038 * motion)
    c.scale(1 + motion * 0.035, 1 + motion * 0.035)
    if (scene === 3) {
      for (let i = 2; i > 0; i--) {
        c.save()
        c.rotate(0.11 * i * motion)
        c.fillStyle = '#fff'
        c.shadowColor = '#58422852'
        c.shadowBlur = 18
        c.fillRect(-250, -280, 500, 570)
        c.restore()
      }
    }
    c.shadowColor = '#614d2d40'
    c.shadowOffsetY = 13
    c.shadowBlur = 31
    c.fillStyle = 'white'
    c.fillRect(-250, -280, 500, 570)
    c.shadowColor = 'transparent'
    if (scene === 1) {
      c.drawImage(qr, -245, -275, 490, 490)
    } else if (scene === 4) {
      c.fillStyle = '#425947'
      c.fillRect(-230, -260, 460, 460)
      c.translate(-360, 0)
      line(c, 'Bermula', -120, '400 40px Fraunces', '#faf6ee')
      line(c, 'RM49', 39, '500 132px Fraunces', '#f7e7bc')
      line(c, '♡', 147, '68px serif', '#f7e7bc')
      c.translate(360, 0)
    } else {
      c.drawImage(photo, -230, -260, 460, 460)
    }
    c.translate(-360, 0)
    line(
      c,
      [
        'Selamat Pengantin Baru!',
        'Scan & Snap Kenangan Kami!',
        'Bahagia hingga ke syurga',
        'Mod Disposable · 5 foto',
        'Tempah sekarang',
      ][scene],
      261,
      '500 43px Caveat',
      '#4c5d4c',
      455,
    )
    c.restore()
    line(
      c,
      [
        'QR Wedding Polaroid',
        'Kamera terus dibuka',
        'Abadikan setiap senyuman',
        'Tetamu tanpa log masuk',
        'QR Wedding Polaroid',
      ][scene],
      1090,
      '450 43px Fraunces',
      '#374f40',
      596,
    )
    line(
      c,
      poster
        ? 'Dari RM49  ·  Sekali bayar'
        : scene === 4
          ? 'Hubungi kami untuk tempahan'
          : '✦   ' + (scene + 1) + ' / 5   ✦',
      1150,
      '600 27px Jakarta',
      '#947438',
    )
    c.restore()
  }
  // Compose once. Recording only needs a single bitmap draw for each frame.
  const frames = scenes.map((_, i) => {
    const layer = surface(720, 1280)
    paint(layer, i)
    return layer.canvas
  })
  return (c: CanvasRenderingContext2D, time: number, poster = false) => {
    if (poster) {
      paint(c, 0, true)
      return
    }
    const t = time % 15,
      i = Math.floor(t / 3),
      phase = t % 3
    const fade = Math.min(1, phase / 0.32, (3 - phase) / 0.32)
    c.fillStyle = '#faf6ee'
    c.fillRect(0, 0, 720, 1280)
    c.save()
    c.globalAlpha = (i === 4 && phase > 2.5) || (i === 0 && phase < 0.32) ? 1 : fade
    const zoom = 1 + 0.028 * (i % 2 ? 1 - phase / 3 : phase / 3)
    c.translate(360, 640)
    c.scale(zoom, zoom)
    c.drawImage(frames[i], -360, -640)
    if (i === 1) {
      c.fillStyle = '#c8a45dbb'
      c.fillRect(-217, -175 + (390 * phase) / 3, 434, 4)
    }
    c.restore()
  }
}
type Draw = Awaited<ReturnType<typeof artwork>>
function chimes(ac: AudioContext, dest: MediaStreamAudioDestinationNode) {
  const notes = [
    523.25, 659.25, 783.99, 987.77, 880, 659.25, 587.33, 783.99, 1046.5, 987.77, 783.99, 659.25, 523.25,
    783.99, 880, 659.25, 587.33, 659.25, 523.25,
  ]
  notes.forEach((hz, i) => {
    const at = ac.currentTime + i * 0.72
    for (const factor of [1, 0.5]) {
      const tone = ac.createOscillator(),
        gain = ac.createGain()
      tone.frequency.value = hz * factor
      gain.gain.setValueAtTime(0, at)
      gain.gain.linearRampToValueAtTime(0.08, at + 0.045)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.94)
      tone.connect(gain).connect(dest)
      tone.start(at)
      tone.stop(at + 2)
    }
  })
}
export async function record(
  draw: Draw,
  music: boolean,
  progress: (n: number) => void,
  signal: AbortSignal,
) {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
    throw Error('Eksport video tidak disokong. Cuba Chrome atau Safari terkini.')
  const mime = [
    'video/mp4;codecs=avc1.42E01F' + (music ? ',mp4a.40.2' : ''),
    'video/webm;codecs=vp8' + (music ? ',opus' : ''),
    'video/mp4',
    'video/webm',
  ].find((m) => MediaRecorder.isTypeSupported(m))
  if (!mime) throw Error('Pelayar tidak menyokong format MP4 atau WebM.')
  const canvas = document.createElement('canvas')
  canvas.width = 720
  canvas.height = 1280
  const ctx = canvas.getContext('2d', { alpha: false })!,
    stream = canvas.captureStream(30)
  const ac = music ? new AudioContext() : undefined
  let frame = 0
  try {
    let dest
    if (ac) {
      await ac.resume()
      dest = ac.createMediaStreamDestination()
      stream.addTrack(dest.stream.getAudioTracks()[0])
    }
    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2800000 })
    const parts: Blob[] = []
    const complete = new Promise<Blob>((resolve, reject) => {
      recorder.ondataavailable = (e) => {
        if (e.data.size) parts.push(e.data)
      }
      recorder.onstop = () =>
        parts.length
          ? resolve(new Blob(parts, { type: mime.split(';')[0] }))
          : reject(Error('Tiada video dirakam.'))
      recorder.onerror = () => reject(Error('Rakaman gagal. Cuba pelayar lain.'))
    })
    const halt = () => {
      if (recorder.state === 'recording') recorder.stop()
    }
    signal.addEventListener('abort', halt, { once: true })
    draw(ctx, 0)
    recorder.start()
    if (ac && dest) chimes(ac, dest)
    const start = performance.now()
    let last = -100
    function tick() {
      const elapsed = (performance.now() - start) / 1000
      if (elapsed >= 15 || signal.aborted || document.hidden) {
        halt()
        return
      }
      if (elapsed - last >= 0.032) {
        draw(ctx, elapsed)
        progress(Math.ceil(elapsed))
        last = elapsed
      }
      frame = requestAnimationFrame(tick)
    }
    tick()
    const blob = await complete
    if (document.hidden || signal.aborted)
      throw Error('Rakaman terhenti. Kekalkan tab ini terbuka sepanjang rakaman.')
    return blob
  } finally {
    cancelAnimationFrame(frame)
    stream.getTracks().forEach((t) => t.stop())
    await ac?.close()
  }
}
