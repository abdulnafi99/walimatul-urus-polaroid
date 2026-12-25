import { useEffect, useState, lazy, Suspense } from 'react'
import { Images, QrCode, Download } from 'lucide-react'
import { dateLabel, defaults, localSettings, quotaKey, message, type Settings } from './types/wedding'
import { Gallery, Modal } from './components/Shared'
import WeddingPolaroidView from './components/WeddingPolaroidView'
const Kit = lazy(() => import('./components/WeddingKitModal'))
const params = new URLSearchParams(location.search)
type InstallEvent = Event & { prompt: () => Promise<void> }
function Brand() {
  return (
    <a className="brand" href={location.href} aria-label="Walimatul Urus">
      <svg
        viewBox="0 0 48 44"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M9 12h6l3-5h12l3 5h6q5 0 5 5v18q0 5-5 5H9q-5 0-5-5V17q0-5 5-5Z" />
        <path
          d="M24 33C20 30 15 26 15 22a5 5 0 019-3 5 5 0 019 3c0 4-5 8-9 11Z"
          fill="#c8a45d"
          stroke="none"
        />
        <circle cx="38" cy="18" r="1" />
        <path stroke="#b49452" strokeWidth="1.5" d="M40 1v8m-4-4h8M6 3v6M3 6h6" />
      </svg>
      Walimatul Urus
    </a>
  )
}
export default function WeddingApp() {
  const [event, set] = useState<Settings>(defaults),
    [id, code] = useState(''),
    [loading, wait] = useState(true),
    [error, fail] = useState(''),
    [modal, open] = useState(''),
    [online, net] = useState(navigator.onLine),
    [install, promptInstall] = useState<InstallEvent>(),
    [version, bump] = useState(0)
  function apply(s: Settings, id: string, resetOnly = false) {
    set(s)
    code(id)
    bump((v) => v + 1)
    if (!resetOnly) history.replaceState(null, '', location.pathname + (id ? '?event=' + id : ''))
  }
  useEffect(() => {
    async function init() {
      const eventId = params.get('event')
      try {
        if (eventId !== null) {
          const { readEvent } = await import('./utils/weddingCloud')
          set(await readEvent(eventId))
          code(eventId)
        } else {
          set(localSettings(params))
          if (!params.has('couple')) code(localStorage.getItem('wedding-code') || '')
        }
      } catch (e) {
        fail(message(e))
      } finally {
        wait(false)
      }
    }
    init()
    const update = () => net(navigator.onLine),
      capture = (e: Event) => {
        e.preventDefault()
        promptInstall(e as InstallEvent)
      }
    window.addEventListener('beforeinstallprompt', capture)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('beforeinstallprompt', capture)
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  if (error)
    return (
      <div className="p-12 text-center">
        <h2>Majlis gagal dimuatkan</h2>
        <p>{error}</p>
        <button className="btn" onClick={() => location.reload()}>
          Cuba lagi
        </button>{' '}
        <a href="/kahwin.html">Buka kamera tempatan</a>
      </div>
    )
  if (loading) return <p className="text-center p-12">Memuatkan majlis…</p>
  return (
    <>
      <div className="foliage" aria-hidden>
        <i />
        <i />
      </div>
      <header className="top">
        <nav>
          <Brand />
          <div className="flex items-center gap-2 sm:gap-5">
            {install && (
              <button
                className="install"
                aria-label="Pasang aplikasi"
                title="Pasang aplikasi"
                onClick={() => {
                  install.prompt()
                  promptInstall(undefined)
                }}
              >
                <Download />
              </button>
            )}
            <button className="gallery" aria-label="Galeri" onClick={() => open('gallery')}>
              <Images />
              Galeri
            </button>
            <button className="kit" onClick={() => open('kit')}>
              <QrCode />
              Kit Majlis
            </button>
          </div>
        </nav>
      </header>
      {!online && <p className="text-center">Luar talian · Foto boleh disimpan pada peranti ini.</p>}
      <main>
        <div className="names">
          <h1>
            {event.coupleName.split('&').map((part, i) => (
              <span key={i}>
                {i > 0 && <em>&amp;</em>}
                {part.trim()}
              </span>
            ))}
          </h1>
          <div className="date">
            <i />
            {dateLabel(event.weddingDate)}
            <i />
          </div>
        </div>
        <WeddingPolaroidView key={version} settings={event} />
      </main>
      {modal === 'gallery' && (
        <Gallery event={quotaKey(event)} settings={event} close={() => open('')} />
      )}
      {modal === 'kit' && (
        <Suspense
          fallback={
            <Modal title="Memuatkan kit…" close={() => open('')}>
              {null}
            </Modal>
          }
        >
          <Kit settings={event} id={id} apply={apply} close={() => open('')} />
        </Suspense>
      )}
    </>
  )
}
