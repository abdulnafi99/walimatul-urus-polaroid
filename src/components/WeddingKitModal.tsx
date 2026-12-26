import { useEffect, useState } from 'react'
import {
  Download,
  Printer,
  LockKeyhole,
  Cloud,
  LogIn,
  RotateCcw,
  Save,
  ExternalLink,
  Send,
  CheckCircle2,
} from 'lucide-react'
import {
  driveFolderLink,
  folderId,
  guestLink,
  isDriveWebhook,
  message,
  quotaKey,
  validate,
  type Settings,
} from '../types/wedding'
import { download, tableCard, testDriveUpload } from '../utils/polaroidEngine'
import { BlobImage, CopyButton, Modal } from './Shared'
import Promo from './WeddingPromoVideoCard'
import script from '../Drive.gs?raw'
type Props = {
  settings: Settings
  id: string
  apply: (s: Settings, id: string, resetOnly?: boolean) => void
  close: () => void
}
function Card({ settings, id }: Props) {
  const url = guestLink(settings, id)
  const isPrivatePreview =
    /^ais-(dev|pre)-/.test(location.hostname) ||
    location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1'
  const [card, set] = useState<Blob>(),
    [err, fail] = useState('')
  useEffect(() => {
    tableCard(settings, url)
      .then(set)
      .catch((e) => fail(message(e)))
  }, [settings, url])
  return (
    <div className="card-tab">
      <div className="qr">
        {card ? <BlobImage blob={card} alt="Kad Meja QR" /> : <p>{err || 'Menjana kad…'}</p>}
      </div>
      <div>
        <h3>Kad untuk tetamu</h3>
        <p>
          Letakkan kad ini di meja makan. Tetamu boleh imbas kod QR untuk terus membuka kamera majlis.
        </p>
        {isPrivatePreview && (
          <p role="alert" className="note">
            Ini ialah pautan pratonton peribadi (tetamu akan disekat cookie/log masuk). Terbitkan
            (Publish) aplikasi dahulu, buka pautan awam yang telah diterbitkan, kemudian jana semula
            kad QR dari sana.
          </p>
        )}
        <label htmlFor="url">Pautan tetamu</label>
        <input id="url" readOnly value={url} onFocus={(e) => e.target.select()} />
        <div className="actions">
          <CopyButton value={url} label="Salin pautan" />
        </div>
        {card && (
          <div className="actions">
            <button className="btn" onClick={() => download(card, 'kad-meja.png')}>
              <Download />
              PNG
            </button>
            <button className="btn light" onClick={() => window.print()}>
              <Printer />
              Cetak / PDF
            </button>
          </div>
        )}
        <p className="note">Pastikan pautan boleh dibuka oleh tetamu sebelum mencetak.</p>
      </div>
    </div>
  )
}
function SettingsTab({ settings, id, apply }: Props) {
  const [s, set] = useState(settings),
    [code, update] = useState(id),
    [info, notify] = useState(''),
    [email, user] = useState(''),
    [busy, wait] = useState(false),
    [pin, input] = useState(''),
    [unlocked, unlock] = useState(false)
  useEffect(() => {
    if (unlocked)
      import('../firebase').then(async (m) => {
        try {
          const { auth } = m.services()
          await auth.authStateReady()
          user(auth.currentUser?.email || '')
        } catch (e) {
          notify(message(e))
        }
      })
  }, [unlocked])
  function field<K extends keyof Settings>(key: K, value: Settings[K]) {
    set({ ...s, [key]: value })
  }
  if (!unlocked)
    return (
      <form
        className="locked"
        onSubmit={(e) => {
          e.preventDefault()
          unlock(pin === '1234')
          notify(pin === '1234' ? '' : 'PIN tidak tepat.')
        }}
      >
        <LockKeyhole />
        <h3>Tetapan pemilik</h3>
        <label htmlFor="pin">Masukkan PIN empat digit</label>
        <input
          id="pin"
          autoComplete="off"
          type="password"
          inputMode="numeric"
          maxLength={4}
          required
          value={pin}
          onChange={(e) => input(e.target.value)}
        />
        <p role="alert">{info}</p>
        <button className="btn">Buka Tetapan</button>
      </form>
    )
  function save(cloud: string) {
    const valid = validate(s)
    localStorage.setItem('wedding', JSON.stringify(valid))
    if (cloud) localStorage.setItem('wedding-code', cloud)
    else localStorage.removeItem('wedding-code')
    apply(valid, cloud)
    notify(
      cloud
        ? 'Tetapan disimpan ke awan. Kad QR telah dikemas kini.'
        : 'Tetapan disimpan pada peranti ini. Semak kad QR baharu sebelum mencetak.',
    )
  }
  async function cloud(action: 'auth' | 'save') {
    wait(true)
    notify('')
    try {
      const fb = await import('../firebase')
      if (action === 'save') {
        await (await import('../utils/weddingCloud')).saveEvent(code, s)
        save(code)
      } else if (email) {
        await fb.logout()
        user('')
      } else user((await fb.login()).email || '')
    } catch (e) {
      notify((await import('../firebase')).handleFirestoreError(e))
    } finally {
      wait(false)
    }
  }
  const extractedFolderId = folderId(s.driveFolderUrl)
  const folderHref = driveFolderLink(s.driveFolderUrl)
  const driveReady = Boolean(extractedFolderId && isDriveWebhook(s.driveWebhookUrl))
  const template = script.replace('ID_FOLDER_ANDA', extractedFolderId || 'ID_FOLDER_ANDA')
  async function runDriveTest() {
    wait(true)
    notify('Menghantar foto ujian ke Google Drive…')
    try {
      const fileName = await testDriveUpload(s)
      notify(`Berjaya! Fail ujian (${fileName}) telah masuk ke Google Drive.`)
    } catch (e) {
      notify('Ujian gagal: ' + message(e))
    } finally {
      wait(false)
    }
  }
  return (
    <div className="settings">
      <h3>Butiran majlis</h3>
      <div className="pair">
        <label>
          Nama pengantin
          <input
            value={s.coupleName}
            maxLength={60}
            onChange={(e) => field('coupleName', e.target.value)}
          />
        </label>
        <label>
          Tarikh majlis
          <input
            type="date"
            value={s.weddingDate}
            onChange={(e) => field('weddingDate', e.target.value)}
          />
        </label>
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={s.disposableEnabled}
          onChange={(e) => field('disposableEnabled', e.target.checked)}
        />
        Mod Disposable
      </label>
      <div className="pair items-end">
        <label>
          Had foto per peranti
          <input
            type="number"
            min="1"
            max="50"
            value={s.disposableLimit || ''}
            onChange={(e) => field('disposableLimit', Number(e.target.value))}
          />
        </label>
        <button
          className="btn light"
          onClick={() => {
            localStorage.removeItem(quotaKey(settings))
            apply(settings, id, true)
            notify('Gulungan pada peranti ini telah direset.')
          }}
        >
          <RotateCcw />
          Reset Gulungan
        </button>
      </div>
      <h3>Google Drive</h3>
      <p className="note flex items-center gap-2">
        {driveReady && <CheckCircle2 className="text-[#5f7464] w-4 h-4" />}
        {driveReady
          ? 'Aktif · Setiap Polaroid yang disimpan oleh tetamu akan masuk automatik ke folder Google Drive anda.'
          : 'Belum disambungkan · Tetapkan folder Google Drive dan URL skrip supaya foto tetamu masuk automatik tanpa tetamu perlu log masuk.'}
      </p>
      <label>
        Link Folder Google Drive
        <input
          placeholder="https://drive.google.com/drive/folders/… atau ID folder"
          value={s.driveFolderUrl}
          maxLength={500}
          onChange={(e) => field('driveFolderUrl', e.target.value.trim())}
        />
      </label>
      {s.driveFolderUrl && (
        <p className="note">
          {extractedFolderId
            ? `ID folder dikesan: ${extractedFolderId}`
            : 'Pautan folder tidak sah. Tampal pautan folder Google Drive atau ID folder.'}
        </p>
      )}
      <label>
        URL Skrip Google Apps Script
        <input
          placeholder="https://script.google.com/macros/s/…/exec"
          value={s.driveWebhookUrl}
          maxLength={500}
          onChange={(e) => field('driveWebhookUrl', e.target.value.trim())}
        />
      </label>
      {(folderHref || driveReady) && (
        <div className="actions">
          {folderHref && (
            <a
              className="btn light"
              href={folderHref}
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink />
              Buka Folder Drive
            </a>
          )}
          {driveReady && (
            <button
              type="button"
              className="btn light"
              disabled={busy}
              onClick={runDriveTest}
            >
              <Send />
              Uji Muat Naik
            </button>
          )}
        </div>
      )}
      <details open={!driveReady}>
        <summary>Panduan muat naik automatik dan kod skrip</summary>
        <ol>
          <li>Cipta folder khas di Google Drive dan tampal pautannya di atas.</li>
          <li>
            Buka{' '}
            <a href="https://script.google.com" target="_blank" rel="noreferrer">
              Google Apps Script
            </a>{' '}
            dengan akaun pemilik, pilih New Project dan tampal skrip di bawah. Semak ID folder.
          </li>
          <li>
            Pilih Deploy → New deployment → Web app. Tetapkan Execute as kepada Me dan Who has access
            kepada Anyone.
          </li>
          <li>
            Benarkan akses, salin URL /exec dan tampal di atas. Tekan <strong>Uji Muat Naik</strong>{' '}
            dan semak fail ujian muncul dalam folder Google Drive anda.
          </li>
        </ol>
        <p>
          Tetamu tidak perlu log masuk Google. Pautan muat naik boleh digunakan oleh sesiapa yang
          memilikinya. Matikan deployment selepas majlis.
        </p>
        <pre>{template}</pre>
        <CopyButton value={template} label="Salin kod" />
      </details>
      <button
        className="btn light mt-4"
        onClick={() => {
          try {
            save('')
          } catch (e) {
            notify(message(e))
          }
        }}
      >
        <Save />
        Simpan pada peranti
      </button>
      <h3>Firebase Cloud Sync</h3>
      <p>
        Gunakan kod unik untuk pautan QR ringkas. Sesiapa yang tahu kod boleh membaca tetapan, termasuk
        pautan Drive dan skrip.
      </p>
      <label>
        Kod Majlis
        <input
          value={code}
          maxLength={64}
          placeholder="aiman-hana-2026"
          onChange={(e) => update(e.target.value.trim())}
        />
      </label>
      {email && <p>{email}</p>}
      <div className="actions">
        <button className="btn light" disabled={busy} onClick={() => cloud('auth')}>
          <LogIn />
          {email ? 'Log keluar' : 'Log Masuk Google'}
        </button>
        {email && (
          <button className="btn" disabled={busy} onClick={() => cloud('save')}>
            <Cloud />
            Simpan Tetapan ke Awan
          </button>
        )}
      </div>
      {info && <p role="status">{info}</p>}
    </div>
  )
}
export default function WeddingKitModal(props: Props) {
  const [tab, select] = useState(0)
  return (
    <Modal title="Kit Walimatul Urus" close={props.close} wide>
      <div className="tabs">
        {['Kad Meja QR', 'Tetapan & Disposable', 'Promosi RM49 & Mockup'].map((t, i) => (
          <button key={i} aria-pressed={tab === i} onClick={() => select(i)}>
            {t}
          </button>
        ))}
      </div>
      {tab === 0 ? (
        <Card {...props} />
      ) : tab === 1 ? (
        <SettingsTab {...props} />
      ) : (
        <Promo
          settings={props.settings}
          url={guestLink({ ...props.settings, driveFolderUrl: '', driveWebhookUrl: '' }, '')}
        />
      )}
    </Modal>
  )
}
