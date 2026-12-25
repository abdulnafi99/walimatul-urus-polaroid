import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Download, Share2, Trash2, X, Copy, Check, CloudUpload } from 'lucide-react'
import { message, type Settings } from '../types/wedding'
import { download, share, upload } from '../utils/polaroidEngine'
import { photos, removePhoto, updatePhoto, type Photo } from '../utils/galleryDb'
export function Modal({
  title,
  children,
  close,
  wide = false,
}: {
  title: string
  children: ReactNode
  close: () => void
  wide?: boolean
}) {
  const dlg = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = dlg.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={dlg}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      aria-label={title}
      className={wide ? 'wide' : ''}
      onClick={(e) => {
        if (e.target === dlg.current) close()
      }}
    >
      <div className="modal-body">
        <header className="flex justify-between items-center gap-3">
          <h2>{title}</h2>
          <button className="circle" aria-label="Tutup" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
export function BlobImage({ blob, alt }: { blob: Blob; alt: string }) {
  const [url, set] = useState('')
  useEffect(() => {
    const u = URL.createObjectURL(blob)
    set(u)
    return () => URL.revokeObjectURL(u)
  }, [blob])
  return <img src={url || undefined} alt={alt} />
}
export function CopyButton({ value, label = 'Salin' }: { value: string; label?: string }) {
  const [status, set] = useState('')
  return (
    <button
      type="button"
      className="btn light"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          set('Disalin')
        } catch {
          set('Salin secara manual')
        }
        setTimeout(() => set(''), 2300)
      }}
    >
      {status === 'Disalin' ? <Check /> : <Copy />}
      {status || label}
    </button>
  )
}
export function PhotoActions({ photo }: { photo: Photo }) {
  const [info, set] = useState('')
  return (
    <>
      <div className="actions">
        <button className="btn" onClick={() => download(photo.image, photo.id + '.png')}>
          <Download />
          Muat turun PNG
        </button>
        <button
          className="btn light"
          onClick={async () => {
            try {
              set((await share(photo.image, photo.id)) || '')
            } catch (e) {
              if ((e as Error).name !== 'AbortError') set(message(e))
            }
          }}
        >
          <Share2 />
          Kongsi
        </button>
      </div>
      {info && <p role="status">{info}</p>}
    </>
  )
}
export function Gallery({
  event,
  settings,
  close,
}: {
  event: string
  settings?: Settings
  close: () => void
}) {
  const [items, set] = useState<Photo[]>(),
    [item, select] = useState<Photo>(),
    [error, fail] = useState(''),
    [syncNote, setSyncNote] = useState(''),
    [sending, setSending] = useState(false)
  useEffect(() => {
    photos(event)
      .then(set)
      .catch((e) => fail(message(e)))
  }, [event])
  const hasDrive = Boolean(settings?.driveWebhookUrl)
  async function retryUpload(photo: Photo) {
    if (!settings?.driveWebhookUrl) return
    setSending(true)
    setSyncNote('Memuat naik ke Google Drive…')
    try {
      await upload(settings, photo.image, photo.id, {
        guestName: photo.guestName,
        wish: photo.wish,
      })
      const updated = { ...photo, uploaded: true }
      await updatePhoto(updated)
      set((prev) => prev?.map((i) => (i.id === photo.id ? updated : i)))
      select(updated)
      setSyncNote('Dimuat naik ke Google Drive pengantin.')
    } catch (e) {
      setSyncNote(message(e))
    } finally {
      setSending(false)
    }
  }
  return (
    <Modal title="Galeri Saya" close={close}>
      {error && <p>{error}</p>}
      {item ? (
        <div className="result">
          <BlobImage blob={item.image} alt="Polaroid" />
          {hasDrive && (
            <p role="status" className="note">
              {syncNote ||
                (item.uploaded
                  ? 'Sudah dihantar ke Google Drive pengantin.'
                  : 'Belum dihantar ke Google Drive pengantin.')}
            </p>
          )}
          {hasDrive && !item.uploaded && (
            <div className="actions">
              <button
                className="btn light"
                disabled={sending}
                onClick={() => retryUpload(item)}
              >
                <CloudUpload />
                Hantar ke Drive
              </button>
            </div>
          )}
          <PhotoActions photo={item} />
          <div className="actions">
            <button
              onClick={() => {
                setSyncNote('')
                select(undefined)
              }}
            >
              Kembali
            </button>
            <button
              onClick={async () => {
                if (confirm('Padam foto ini daripada peranti anda?'))
                  try {
                    await removePhoto(item.id)
                    set(items!.filter((i) => i !== item))
                    setSyncNote('')
                    select(undefined)
                  } catch (e) {
                    fail(message(e))
                  }
              }}
            >
              <Trash2 />
              Padam
            </button>
          </div>
        </div>
      ) : (
        <>
          <p>
            {items?.length === 0
              ? 'Belum ada Polaroid untuk majlis ini.'
              : hasDrive
                ? 'Polaroid disimpan pada peranti ini dan dihantar automatik ke Google Drive pengantin.'
                : 'Polaroid majlis ini disimpan pada peranti ini sahaja.'}
          </p>
          <div className="grid grid-cols-2 gap-4 mt-4">
            {items?.map((i, n) => (
              <button
                key={i.id}
                onClick={() => {
                  setSyncNote('')
                  select(i)
                }}
                className="shadow-md relative flex-col p-0 overflow-hidden"
              >
                <BlobImage blob={i.image} alt={'Foto ' + (n + 1)} />
                {hasDrive && (
                  <span
                    className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-black/65 text-white absolute bottom-2 right-2"
                    aria-hidden
                  >
                    {i.uploaded ? 'Drive ✓' : 'Belum hantar'}
                  </span>
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </Modal>
  )
}
