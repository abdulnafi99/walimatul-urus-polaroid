// Tetapkan ID folder milik anda sebelum deploy.
const FOLDER = 'ID_FOLDER_ANDA'
function doPost(e) {
  function reply(ok, error) {
    const payload = error ? { ok: ok, error: error } : { ok: ok }
    return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
      ContentService.MimeType.JSON,
    )
  }
  try {
    if (!e || !e.postData || !e.postData.contents) return reply(false, 'Tiada data diterima.')
    if (e.postData.length > 10000000) return reply(false, 'Saiz fail terlalu besar.')
    const data = JSON.parse(e.postData.contents)
    if (data.folderId !== FOLDER) return reply(false, 'ID folder tidak sepadan dengan skrip.')
    if (data.mimeType !== 'image/png') return reply(false, 'Format fail mesti PNG.')
    if (!/^polaroid-[a-z0-9-]+[.]png$/.test(String(data.fileName || '')))
      return reply(false, 'Nama fail tidak sah.')
    if (typeof data.imageBase64 !== 'string' || !data.imageBase64.startsWith('iVBORw0KGgo'))
      return reply(false, 'Data imej PNG tidak sah.')
    const bytes = Utilities.base64Decode(data.imageBase64)
    const folder = DriveApp.getFolderById(FOLDER)
    if (!folder.getFilesByName(data.fileName).hasNext()) {
      const file = folder.createFile(Utilities.newBlob(bytes, 'image/png', data.fileName))
      const notes = []
      if (data.guestName) notes.push('Tetamu: ' + String(data.guestName).slice(0, 60))
      if (data.wish) notes.push('Ucapan: ' + String(data.wish).slice(0, 160))
      if (notes.length && file && typeof file.setDescription === 'function') {
        file.setDescription(notes.join('\n'))
      }
    }
    return reply(true)
  } catch (err) {
    return reply(false, err && err.message ? err.message : 'Ralat menyimpan ke Google Drive.')
  }
}
