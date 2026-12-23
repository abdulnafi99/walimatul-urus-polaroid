// Tetapkan ID folder milik anda sebelum deploy.
const FOLDER = 'ID_FOLDER_ANDA'
function doPost(e) {
  function reply(ok) {
    return ContentService.createTextOutput(JSON.stringify({ ok: ok })).setMimeType(
      ContentService.MimeType.JSON,
    )
  }
  try {
    if (e.postData.length > 10000000) return reply(false)
    const data = JSON.parse(e.postData.contents)
    if (
      data.folderId !== FOLDER ||
      data.mimeType !== 'image/png' ||
      !/^polaroid-[a-z0-9-]+[.]png$/.test(data.fileName) ||
      !data.imageBase64.startsWith('iVBORw0KGgo')
    )
      return reply(false)
    const bytes = Utilities.base64Decode(data.imageBase64)
    const folder = DriveApp.getFolderById(FOLDER)
    if (!folder.getFilesByName(data.fileName).hasNext()) {
      folder.createFile(Utilities.newBlob(bytes, 'image/png', data.fileName))
    }
    return reply(true)
  } catch (err) {
    return reply(false)
  }
}
