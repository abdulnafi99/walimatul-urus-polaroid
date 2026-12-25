export type Settings = {
  coupleName: string
  weddingDate: string
  disposableEnabled: boolean
  disposableLimit: number
  driveFolderUrl: string
  driveWebhookUrl: string
}
export const defaults: Settings = {
  coupleName: 'Aiman & Hana',
  weddingDate: '2026-12-17',
  disposableEnabled: false,
  disposableLimit: 5,
  driveFolderUrl: '',
  driveWebhookUrl: '',
}
export const filters = [
  { name: 'Ivory Soft', css: 'brightness(1.06) saturate(.87) contrast(.93)' },
  { name: 'Akad Gold', css: 'sepia(.32) saturate(1.55) contrast(1.05) brightness(1.05)' },
  { name: 'Sage Nostalgia', css: 'saturate(.68) hue-rotate(32deg) contrast(.84)' },
  { name: 'Timeless B&W', css: 'grayscale(1) contrast(1.14)' },
]
export const dateLabel = (s: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s))
    ? new Date(s + 'T12:00:00Z').toLocaleDateString('ms-MY', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : s
export const validId = (id: string) => /^[a-zA-Z0-9_-]{2,64}$/.test(id)
export function folderId(url: string) {
  const clean = url.trim()
  return (
    clean.match(
      /^https:\/\/drive\.google\.com\/drive\/(?:(?:mobile|u\/\d+)\/)*folders\/([a-zA-Z0-9_-]+)/,
    )?.[1] ||
    clean.match(/^https:\/\/drive\.google\.com\/open\?(?:.*&)?id=([a-zA-Z0-9_-]+)/)?.[1] ||
    (/^[a-zA-Z0-9_-]+$/.test(clean) ? clean : '')
  )
}
export function driveFolderLink(url: string) {
  const id = folderId(url)
  return id ? `https://drive.google.com/drive/folders/${id}` : ''
}
export function polaroidFileId(guestName = '') {
  const slug = guestName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 20)
  return `polaroid-${slug ? slug + '-' : ''}${crypto.randomUUID()}`
}
export const isDriveWebhook = (url: string) =>
  /^https:\/\/script\.google\.com\/(?:a\/macros\/[^/]+\/|macros\/)s\/[\w-]+\/exec$/.test(
    url.trim(),
  )
export function validate(s: Settings) {
  if (
    !s.coupleName.trim() ||
    s.coupleName.length > 60 ||
    !s.weddingDate.trim() ||
    s.weddingDate.length > 32
  )
    throw Error('Semak nama pengantin dan tarikh majlis.')
  if (!Number.isInteger(s.disposableLimit) || s.disposableLimit < 1 || s.disposableLimit > 50)
    throw Error('Had mestilah 1 hingga 50 keping.')
  if (s.driveFolderUrl || s.driveWebhookUrl) {
    if (!folderId(s.driveFolderUrl) || s.driveFolderUrl.length > 500)
      throw Error('Semak pautan atau ID folder Google Drive.')
    if (!isDriveWebhook(s.driveWebhookUrl) || s.driveWebhookUrl.length > 500)
      throw Error('Masukkan URL Google Apps Script yang berakhir dengan /exec.')
  }
  return s
}
export const quotaKey = (s: Settings) => 'roll:' + JSON.stringify([s.coupleName, s.weddingDate])
export function guestLink(s: Settings, id: string) {
  const url = new URL('/kahwin.html', location.origin)
  url.search = new URLSearchParams(
    id
      ? { event: id }
      : {
          couple: s.coupleName,
          date: s.weddingDate,
          ...(s.disposableEnabled ? { disposable: '1', limit: String(s.disposableLimit) } : {}),
          ...(s.driveFolderUrl ? { drive: s.driveFolderUrl, hook: s.driveWebhookUrl } : {}),
        },
  ).toString()
  return url.href
}
export function localSettings(query: URLSearchParams) {
  if (query.has('couple'))
    return validate({
      ...defaults,
      coupleName: query.get('couple')!,
      weddingDate: query.get('date') || defaults.weddingDate,
      disposableEnabled: query.get('disposable') === '1',
      disposableLimit: Number(query.get('limit') || 5),
      driveFolderUrl: query.get('drive') || '',
      driveWebhookUrl: query.get('hook') || '',
    })
  try {
    return validate(JSON.parse(localStorage.getItem('wedding') || 'null'))
  } catch {
    return defaults
  }
}
export const message = (e: unknown) => (e instanceof Error ? e.message : 'Sila cuba lagi.')
