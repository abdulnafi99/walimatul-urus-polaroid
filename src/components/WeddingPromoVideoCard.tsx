import { useRef, useEffect, useState } from 'react'
import { Download, Film, Pause, Play } from 'lucide-react'
import { type Settings, message } from '../types/wedding'
import { artwork, record } from '../utils/promo'
import { download, png, surface } from '../utils/polaroidEngine'
import { CopyButton } from './Shared'
const scripts = [
  [
    'WhatsApp / DM',
    'Salam bakal pengantin! Nak kumpul gambar dan ucapan tetamu tanpa kejar seorang demi seorang? Tetamu cuma imbas QR di meja, ambil Polaroid dan tulis ucapan. Foto terus masuk ke Google Drive anda selepas disimpan. Kad meja sedia cetak dan Mod Disposable 5 foto pun ada. Sekali bayar dari RM49 untuk satu majlis. Nak cuba demo?',
  ],
  [
    'TikTok / Instagram Reels',
    'POV bila setiap meja ada kamera Polaroid 📸 Imbas QR, pilih 1 daripada 4 penapis, tangkap gambar dan titipkan ucapan. Tak perlu pasang app! Semua kenangan terkumpul dalam Google Drive pengantin. Dari RM49 satu majlis. DM untuk tempahan. #WalimatulUrus #KahwinMalaysia',
  ],
  [
    'Poster / Halaman Jualan',
    'QR Wedding Polaroid Camera\nSatu imbasan, sekeping kenangan.\n\nKad meja QR sedia cetak • 4 penapis romantik • Ucapan peribadi • Simpan automatik ke Google Drive • Mod Disposable dengan had 5 foto setiap peranti\n\nBermula RM49 sekali bayar untuk satu majlis. Tempah untuk tarikh anda hari ini!',
  ],
]
export default function Promo({ settings, url }: { settings: Settings; url: string }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    [paint, set] = useState<Awaited<ReturnType<typeof artwork>>>(),
    [music, sound] = useState(true),
    [progress, update] = useState<number | null>(null),
    [error, fail] = useState(''),
    [play, toggle] = useState(false),
    ctrl = useRef(new AbortController()),
    [video, ready] = useState<Blob>()
  useEffect(() => {
    artwork(settings, url)
      .then((fn) => set(() => fn))
      .catch((e) => fail(message(e)))
    return () => ctrl.current.abort()
  }, [settings, url])
  useEffect(() => {
    if (!paint) return
    let frame = 0
    const start = performance.now()
    function tick() {
      paint!(canvas.current!.getContext('2d')!, (performance.now() - start) / 1000, !play)
      if (play) frame = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(frame)
  }, [paint, play])
  async function generate() {
    update(0)
    fail('')
    toggle(false)
    ready(undefined)
    try {
      const blob = await record(paint!, music, update, ctrl.current.signal)
      ready(blob)
      save(blob)
    } catch (e) {
      fail(message(e))
    } finally {
      update(null)
      toggle(false)
    }
  }
  function save(b: Blob) {
    download(b, 'promosi-rm49.' + b.type.split('/')[1])
  }
  return (
    <>
      <div className="promo">
        <canvas width="720" height="1280" ref={canvas} />
        <div>
          <h3>Pakej Polaroid RM49</h3>
          <p>
            Video 9:16 untuk Reels, TikTok dan Status WhatsApp. Kekalkan tab ini terbuka selama 15 saat
            ketika menjana video.
          </p>
          <label className="check">
            <input
              type="checkbox"
              checked={music}
              disabled={progress !== null}
              onChange={(e) => sound(e.target.checked)}
            />
            Muzik lembut dalam eksport
          </label>
          <button
            className="btn light"
            disabled={!paint || progress !== null}
            onClick={() => toggle(!play)}
          >
            {play ? <Pause /> : <Play />}
            {play ? 'Hentikan pratonton' : 'Pratonton video'}
          </button>
          <button className="btn" disabled={!paint || progress !== null} onClick={generate}>
            <Film />
            {progress === null ? 'Jana & muat turun video' : 'Menjana ' + progress + ' / 15 s'}
          </button>
          {video && (
            <button className="btn light" onClick={() => save(video)}>
              Muat turun video semula
            </button>
          )}
          <button
            className="btn light"
            disabled={!paint}
            onClick={async () => {
              const c = surface(720, 1280)
              paint!(c, 0, true)
              download(await png(c.canvas), 'mockup.png')
            }}
          >
            <Download />
            Mockup PNG
          </button>
          {error && <p role="alert">{error}</p>}
        </div>
      </div>
      {scripts.map(([name, text]) => (
        <details key={name}>
          <summary>{name}</summary>
          <p className="whitespace-pre-line">{text}</p>
          <CopyButton value={text} label="Salin teks" />
        </details>
      ))}
    </>
  )
}
