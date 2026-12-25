import QRCode from 'qrcode'
import { dateLabel, filters, folderId, type Settings } from '../types/wedding'

export function surface(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  return ctx
}
export function square(
  ctx: CanvasRenderingContext2D,
  input: HTMLImageElement | HTMLVideoElement,
  x: number,
  y: number,
  size: number,
  mirror = false,
) {
  const w = input instanceof HTMLImageElement ? input.naturalWidth : input.videoWidth,
    h = input instanceof HTMLImageElement ? input.naturalHeight : input.videoHeight
  if (!w || !h) throw Error('Foto belum tersedia. Sila cuba lagi.')
  const side = Math.min(w, h)
  ctx.save()
  ctx.translate(x + (mirror ? size : 0), y)
  if (mirror) ctx.scale(-1, 1)
  ctx.drawImage(input, (w - side) / 2, (h - side) / 2, side, side, 0, 0, size, size)
  ctx.restore()
}
export async function loadImage(url: string) {
  const img = new Image()
  img.src = url
  try {
    await img.decode()
  } catch {
    throw Error('Foto gagal dibuka. Pilih fail JPEG, PNG atau WebP.')
  }
  return img
}
export function png(c: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(Error('Gagal menghasilkan PNG.'))), 'image/png'),
  )
}
export function download(b: Blob, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(b)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
}
export async function share(b: Blob, id: string) {
  const files = [new File([b], id + '.png', { type: 'image/png' })]
  if (navigator.canShare?.({ files })) {
    await navigator.share({ files, title: 'Walimatul Urus' })
  } else {
    download(b, id + '.png')
    return 'Perkongsian tidak disokong. PNG dimuat turun untuk dikongsi.'
  }
}
type Context = CanvasRenderingContext2D
export function line(
  ctx: Context,
  text: string,
  y: number,
  font: string,
  color = '#415745',
  max = ctx.canvas.width * 0.9,
) {
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.font = font
  ctx.fillText(text, ctx.canvas.width / 2, y, max)
}
function frame(ctx: Context) {
  const { width: w, height: h } = ctx.canvas
  ctx.fillStyle = '#fdfbf6'
  ctx.fillRect(0, 0, w, h)
  ctx.lineWidth = 2
  ctx.strokeStyle = '#c8a45d'
  ctx.strokeRect(22, 22, w - 44, h - 44)
  line(ctx, 'W A L I M A T U L    U R U S', 73, '600 21px Jakarta', '#967331')
}
function filtered(ctx: Context, img: HTMLImageElement, index: number) {
  if ('filter' in ctx) {
    ctx.filter = filters[index].css
    square(ctx, img, 60, 198, 960)
    ctx.filter = 'none'
  } else {
    // Older WebKit does not support CanvasRenderingContext2D.filter.
    const c = ctx as Context
    square(c, img, 60, 198, 960)
    const data = c.getImageData(60, 198, 960, 960),
      p = data.data
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i],
        g = p[i + 1],
        b = p[i + 2],
        l = 0.213 * r + 0.715 * g + 0.072 * b
      const rgb = [
        [0.86 * r + 0.13 * l + 9, 0.86 * g + 0.13 * l + 9, 0.86 * b + 0.13 * l + 9],
        [1.15 * r + 8, g * 1.04, b * 0.85],
        [0.52 * r + 0.31 * l + 14, 0.59 * g + 0.29 * l + 22, 0.54 * b + 0.3 * l + 19],
        [l, l, l],
      ][index]
      p.set(rgb, i)
    }
    c.putImageData(data, 60, 198)
  }
}
export async function fonts() {
  await Promise.all(
    ['400 40px Fraunces', '600 24px Jakarta', '400 20px Mono', '500 48px Caveat'].map((f) =>
      document.fonts.load(f),
    ),
  )
}
export async function polaroid(s: Settings, url: string, index: number, name: string, wish: string) {
  const [img] = await Promise.all([loadImage(url), fonts()])
  const ctx = surface(1080, 1380)
  frame(ctx)
  line(ctx, s.coupleName, 139, '400 62px Fraunces')
  line(ctx, dateLabel(s.weddingDate).toUpperCase(), 174, '400 23px Mono')
  filtered(ctx, img, index)
  const chars = Array.from(wish.trim() || 'Selamat Pengantin Baru!')
  const rows = Math.ceil(chars.length / 38)
  for (let i = 0; i < rows; i++) {
    const target = Math.ceil(chars.length / (rows - i))
    let cut = target
    if (i < rows - 1) {
      for (let delta = 0; delta <= 9; delta++) {
        const space = [target + delta, target - delta].find((at) => chars[at] === ' ')
        if (space !== undefined) {
          cut = space + 1
          break
        }
      }
    }
    line(
      ctx,
      chars.splice(0, cut).join('').trim(),
      1248 + (i - (rows - 1) / 2) * 43,
      '500 47px Caveat',
      '#39372f',
      935,
    )
  }
  if (name.trim()) line(ctx, '—  ' + name.trim(), 1333, '400 29px Fraunces', '#776745')
  return png(ctx.canvas)
}
export async function makeQR(url: string, size = 800) {
  return loadImage(
    await QRCode.toDataURL(url, {
      width: size,
      margin: 4,
      errorCorrectionLevel: 'M',
      color: { dark: '#253a2d', light: '#ffffff' },
    }),
  )
}
export async function tableCard(s: Settings, url: string) {
  const [qr] = await Promise.all([makeQR(url), fonts()])
  const c = surface(1200, 1680)
  frame(c)
  c.drawImage(qr, 200, 520)
  line(c, s.coupleName, 238, '400 94px Fraunces')
  line(c, dateLabel(s.weddingDate).toUpperCase(), 314, '400 34px Mono')
  line(c, 'Scan & Snap Kenangan Kami!', 449, '500 76px Caveat', '#977635')
  line(c, 'Imbas kod QR dengan kamera telefon.', 1424, '600 40px Jakarta')
  line(c, 'Ambil foto dan tinggalkan ucapan buat kami.', 1490, '400 38px Jakarta')
  line(c, '♡', 1600, '52px serif', '#bc9347')
  return png(c.canvas)
}
export async function upload(
  s: Settings,
  blob: Blob,
  id: string,
  meta?: { guestName?: string; wish?: string },
) {
  const targetFolder = folderId(s.driveFolderUrl)
  if (!targetFolder || !s.driveWebhookUrl.trim())
    throw Error('Lengkapkan pautan folder dan URL skrip Google Drive dahulu.')
  const imageBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
  const response = await fetch(s.driveWebhookUrl.trim(), {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    credentials: 'omit',
    signal: AbortSignal.timeout(45000),
    body: JSON.stringify({
      folderId: targetFolder,
      imageBase64,
      mimeType: 'image/png',
      fileName: id + '.png',
      ...(meta?.guestName?.trim() ? { guestName: meta.guestName.trim().slice(0, 60) } : {}),
      ...(meta?.wish?.trim() ? { wish: meta.wish.trim().slice(0, 160) } : {}),
    }),
  })
  let result: { ok?: boolean; error?: string }
  try {
    result = await response.json()
  } catch {
    throw Error('Respons skrip tidak sah. Semak deployment Web App (Who has access: Anyone).')
  }
  if (!response.ok || !result?.ok)
    throw Error(result?.error || 'Muat naik tidak disahkan oleh Google Drive.')
}
export async function testDriveUpload(s: Settings) {
  await fonts()
  const ctx = surface(640, 400)
  ctx.fillStyle = '#fdfbf6'
  ctx.fillRect(0, 0, 640, 400)
  ctx.strokeStyle = '#c8a45d'
  ctx.lineWidth = 4
  ctx.strokeRect(20, 20, 600, 360)
  line(ctx, 'UJIAN SAMBUNGAN GOOGLE DRIVE', 155, '600 22px Jakarta', '#967331')
  line(ctx, s.coupleName, 225, '400 44px Fraunces', '#374f40')
  line(ctx, 'Foto tetamu sedia masuk secara automatik.', 290, '400 20px Jakarta', '#5f7464')
  const blob = await png(ctx.canvas)
  const id = 'polaroid-ujian-' + Date.now()
  await upload(s, blob, id, { guestName: 'Ujian Sistem', wish: 'Sambungan Drive berjaya!' })
  return id + '.png'
}
