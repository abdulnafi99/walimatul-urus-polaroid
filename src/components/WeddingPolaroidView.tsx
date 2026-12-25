import { useEffect, useRef, useState, type MouseEvent } from 'react'
import {
  Camera,
  SwitchCamera,
  Zap,
  ZapOff,
  Maximize2,
  ImagePlus,
  UserRound,
  Check,
  Sparkles,
  Images,
  RefreshCw,
  Heart,
  ChevronRight,
} from 'lucide-react'
import { filters, message, polaroidFileId, quotaKey, type Settings } from '../types/wedding'
import { loadImage, png, polaroid, square, surface, upload } from '../utils/polaroidEngine'
import { addPhoto, pendingPhotos, updatePhoto, type Photo } from '../utils/galleryDb'
import { BlobImage, Modal, PhotoActions } from './Shared'

const example = '/kenangan.webp'
const wishes = ['Selamat Pengantin Baru!', 'Bahagia selamanya', 'Till Jannah']
export default function WeddingPolaroidView({ settings: s }: { settings: Settings }) {
  const key = quotaKey(s)
  const [filter, choose] = useState(0),
    [name, sign] = useState(''),
    [wish, write] = useState(''),
    [photo, setPhoto] = useState(example)
  const [stream, setStream] = useState<MediaStream>(),
    [front, face] = useState(false),
    [torch, flash] = useState(false),
    [focus, mark] = useState<{ x: number; y: number }>()
  const [busy, wait] = useState(false),
    [error, fail] = useState(''),
    [preview, show] = useState<Blob>(),
    [saved, result] = useState<Photo>(),
    [status, report] = useState(''),
    [used, count] = useState(() => Number(localStorage.getItem(key) || 0))
  const mounted = useRef(true),
    video = useRef<HTMLVideoElement>(null),
    file = useRef<HTMLInputElement>(null),
    current = useRef<MediaStream | undefined>(undefined),
    focusTimer = useRef(0)
  const demo = !stream && photo === example,
    full = s.disposableEnabled && used >= s.disposableLimit
  function stop() {
    current.current?.getTracks().forEach((t) => t.stop())
    current.current = undefined
    setStream(undefined)
    flash(false)
  }
  useEffect(
    () => () => {
      mounted.current = false
      current.current?.getTracks().forEach((t) => t.stop())
      clearTimeout(focusTimer.current)
    },
    [],
  )
  useEffect(() => {
    if (stream && video.current) video.current.srcObject = stream
  }, [stream])
  useEffect(
    () => () => {
      if (photo !== example) URL.revokeObjectURL(photo)
    },
    [photo],
  )
  useEffect(() => {
    if (!s.driveWebhookUrl) return
    let active = true
    const syncPending = async () => {
      if (!navigator.onLine) return
      try {
        const list = await pendingPhotos(key)
        for (const item of list) {
          if (!active) break
          try {
            await upload(s, item.image, item.id, {
              guestName: item.guestName,
              wish: item.wish,
            })
            await updatePhoto({ ...item, uploaded: true })
          } catch {
            break
          }
        }
      } catch {
        // Ignore background sync errors; user can retry from gallery.
      }
    }
    syncPending()
    window.addEventListener('online', syncPending)
    return () => {
      active = false
      window.removeEventListener('online', syncPending)
    }
  }, [key, s])
  async function act(fn: () => Promise<void>) {
    wait(true)
    fail('')
    try {
      await fn()
    } catch (e) {
      fail(message(e))
    } finally {
      wait(false)
    }
  }
  function start(selfie: boolean) {
    act(async () => {
      stop()
      try {
        const media = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: selfie ? 'user' : 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1920 },
          },
        })
        if (!mounted.current) {
          media.getTracks().forEach((t) => t.stop())
          return
        }
        current.current = media
        face(
          media.getVideoTracks()[0].getSettings().facingMode === 'user' ||
            (!media.getVideoTracks()[0].getSettings().facingMode && selfie),
        )
        setStream(media)
      } catch {
        throw Error('Kamera tidak dapat dibuka. Benarkan akses kamera atau muat naik foto.')
      }
    })
  }
  async function touch(e: MouseEvent<HTMLVideoElement>) {
    const v = e.currentTarget,
      r = v.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width,
      y = (e.clientY - r.top) / r.height
    mark({ x, y })
    clearTimeout(focusTimer.current)
    focusTimer.current = window.setTimeout(() => mark(undefined), 1150)
    const track = stream!.getVideoTracks()[0],
      side = Math.min(v.videoWidth, v.videoHeight)
    const point = {
      x: 0.5 + (((front ? 1 - x : x) - 0.5) * side) / v.videoWidth,
      y: 0.5 + ((y - 0.5) * side) / v.videoHeight,
    }
    try {
      const caps = track.getCapabilities() as { focusMode?: string[]; pointsOfInterest?: unknown }
      if (!caps.pointsOfInterest && !caps.focusMode) throw Error()
      const mode = caps.focusMode?.includes('single-shot') ? 'single-shot' : 'continuous'
      await track.applyConstraints({
        advanced: [{ pointsOfInterest: [point], focusMode: mode } as MediaTrackConstraintSet],
      })
      fail('')
    } catch {
      fail('Fokus sentuh tidak disokong pada kamera ini.')
    }
  }
  function toggleFlash() {
    act(async () => {
      const t = stream!.getVideoTracks()[0]
      if (!(t.getCapabilities?.() as { torch?: boolean })?.torch)
        throw Error('Kilat tidak disokong pada kamera ini.')
      await t.applyConstraints({ advanced: [{ torch: !torch } as MediaTrackConstraintSet] })
      flash(!torch)
    })
  }
  async function prepare(input: HTMLVideoElement | HTMLImageElement) {
    const ctx = surface(1080, 1080)
    square(ctx, input, 0, 0, 1080, input instanceof HTMLVideoElement && front)
    setPhoto(URL.createObjectURL(await png(ctx.canvas)))
    stop()
  }
  const render = () => polaroid(s, photo, filter, name, wish)
  async function send(p: Photo) {
    report('Memuat naik ke Google Drive…')
    try {
      await upload(s, p.image, p.id, { guestName: p.guestName, wish: p.wish })
      await updatePhoto({ ...p, uploaded: true })
      result((prev) => (prev?.id === p.id ? { ...prev, uploaded: true } : prev))
      report('Dimuat naik ke Google Drive pengantin.')
    } catch (e) {
      const reason = message(e)
      report(
        'Muat naik tidak dapat disahkan. ' +
          (reason ? reason + ' ' : '') +
          'Foto kekal dalam galeri tempatan dan akan cuba dihantar semula apabila ada internet.',
      )
    }
  }
  async function save() {
    const image = await render(),
      p: Photo = {
        image,
        id: polaroidFileId(name),
        saved: Date.now(),
        event: key,
        uploaded: false,
        guestName: name.trim() || undefined,
        wish: wish.trim() || undefined,
      }
    async function store() {
      const before = Number(localStorage.getItem(key) || 0)
      if (s.disposableEnabled && before >= s.disposableLimit) {
        count(before)
        throw Error('Gulungan sudah habis.')
      }
      await addPhoto(p)
      if (s.disposableEnabled) {
        localStorage.setItem(key, String(before + 1))
        count(before + 1)
      }
    }
    if (navigator.locks) await navigator.locks.request(key, store)
    else await store()
    result(p)
    report('')
    if (s.driveWebhookUrl) await send(p)
  }
  function reset() {
    stop()
    setPhoto(example)
    fail('')
    result(undefined)
    write('')
    report('')
  }
  return (
    <section className="studio">
      <div className="print">
        <div className="tape" />
        <div className="lens">
          {stream ? (
            <video
              ref={video}
              muted
              playsInline
              autoPlay
              style={{ filter: filters[filter].css, transform: front ? 'scaleX(-1)' : '' }}
              onClick={touch}
            />
          ) : (
            <img
              className="shot"
              src={photo}
              style={{ filter: filters[filter].css }}
              alt={demo ? 'Contoh foto pengantin' : 'Foto pilihan anda'}
            />
          )}
          {focus && (
            <span className="focus" style={{ left: focus.x * 100 + '%', top: focus.y * 100 + '%' }} />
          )}
          {demo ? (
            <span className="badge">
              <span />
              Mod Contoh
            </span>
          ) : (
            <button className="badge" disabled={busy} onClick={reset}>
              <RefreshCw /> Mula semula
            </button>
          )}
          <div className="tools">
            {stream ? (
              <>
                <button title="Kilat" aria-label="Kilat" onClick={toggleFlash}>
                  {torch ? <Zap /> : <ZapOff />}
                </button>
                <button disabled={busy} aria-label="Tukar kamera" onClick={() => start(!front)}>
                  <SwitchCamera />
                </button>
              </>
            ) : (
              <button
                aria-label="Pratonton Polaroid"
                onClick={() => act(async () => show(await render()))}
              >
                <Maximize2 />
              </button>
            )}
          </div>
          {stream && (
            <button
              className="shutter"
              aria-label="Rakam"
              disabled={busy || full}
              onClick={() => act(() => prepare(video.current!))}
            />
          )}
        </div>
        <div className={'hand ' + (wish.length > 32 ? 'small' : '')}>
          <div>
            {wish || wishes[0]}
            {name && <small>— {name}</small>}
          </div>
          <svg viewBox="0 0 52 46" aria-hidden>
            <path
              d="M23 39C18 28 0 15 7 7C13 1 23 13 25 20C34 4 52 2 46 16C42 26 30 31 22 41M24 36Q8 16 9 11"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        </div>
      </div>
      <div className={demo || stream ? 'controls capture' : 'controls'}>
        <h2>
          <Sparkles />
          Penapis Foto
        </h2>
        <div className="filters">
          {filters.map((f, i) => (
            <button key={f.name} aria-pressed={i === filter} onClick={() => choose(i)}>
              <div>
                <img src={stream ? example : photo} alt="" style={{ filter: f.css }} />
                {i === filter && (
                  <span>
                    <Check />
                  </span>
                )}
              </div>
              {f.name}
            </button>
          ))}
        </div>
        <div className="field">
          <label htmlFor="name">Nama Tetamu</label>
          <div className="input">
            <UserRound />
            <input
              id="name"
              value={name}
              onChange={(e) => sign(e.target.value)}
              maxLength={35}
              placeholder="Nama anda"
            />
          </div>
        </div>
        <div className="field">
          <label htmlFor="wish">Ucapan Pengantin</label>
          <div className="input wish">
            <textarea
              id="wish"
              value={wish}
              onChange={(e) => write(e.target.value.replace(/\s*\n\s*/g, ' '))}
              placeholder="Tulis ucapan buat pengantin…"
              maxLength={100}
            />
            <span>{wish.length}/100</span>
          </div>
        </div>
        <div className="chips">
          {wishes.map((w) => (
            <button key={w} aria-pressed={wish === w} onClick={() => write(w)}>
              {w}
            </button>
          ))}
        </div>
        {s.disposableEnabled && (
          <p className="note">
            {full
              ? 'Gulungan sudah habis.'
              : 'Baki gulungan · ' + (s.disposableLimit - used) + ' / ' + s.disposableLimit}
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        {s.driveWebhookUrl && !stream && !demo && (
          <p className="note">
            Foto, nama dan ucapan akan dihantar automatik ke Google Drive pengantin apabila
            disimpan.
          </p>
        )}
        <input
          hidden
          type="file"
          accept="image/*"
          ref={file}
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f)
              act(async () => {
                const u = URL.createObjectURL(f)
                try {
                  await prepare(await loadImage(u))
                } finally {
                  URL.revokeObjectURL(u)
                }
              })
          }}
        />
        <div className="actions">
          <button
            className="btn"
            disabled={busy || full}
            onClick={() => (demo ? start(true) : act(() => (stream ? prepare(video.current!) : save())))}
          >
            {demo || stream ? <Camera /> : <Heart />}
            {demo ? 'Buka Kamera' : stream ? 'Ambil Foto' : 'Simpan Polaroid'}
          </button>
          {demo || stream ? (
            <button disabled={busy || full} className="btn light" onClick={() => file.current?.click()}>
              <ImagePlus />
              Muat Naik
            </button>
          ) : (
            <button className="btn light" disabled={busy} onClick={reset}>
              <RefreshCw />
              Ulang
            </button>
          )}
        </div>
        {demo && (
          <button
            className="use"
            disabled={busy || full}
            onClick={() => act(async () => prepare(await loadImage(example)))}
          >
            <Images />
            Guna foto contoh
            <ChevronRight />
          </button>
        )}
      </div>
      {preview && (
        <Modal title="Pratonton Polaroid" close={() => show(undefined)}>
          <div className="result">
            <BlobImage blob={preview} alt="Pratonton" />
          </div>
        </Modal>
      )}
      {saved && (
        <Modal title="Polaroid disimpan" close={reset}>
          <div className="result">
            <BlobImage blob={saved.image} alt="Polaroid disimpan" />
            <p role="status">{status || 'Tersimpan dalam Galeri Saya.'}</p>
            {status.includes('tidak') && (
              <button onClick={() => send(saved)}>Cuba muat naik lagi</button>
            )}
            <PhotoActions photo={saved} />
            <button onClick={reset}>
              <Camera />
              Kembali ke kamera
            </button>
          </div>
        </Modal>
      )}
    </section>
  )
}
