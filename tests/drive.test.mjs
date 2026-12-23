import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
test('Skrip menghadkan folder, jenis fail dan salinan berganda', () => {
  const saved = new Map()
  const ctx = vm.createContext({
    Utilities: {
      base64Decode: (s) => Buffer.from(s, 'base64'),
      newBlob: (bytes, mime, name) => ({ bytes, mime, name }),
    },
    DriveApp: {
      getFolderById: (id) => {
        assert.equal(id, 'ID_FOLDER_ANDA')
        return {
          getFilesByName: (name) => ({ hasNext: () => saved.has(name) }),
          createFile: (b) => {
            assert(!saved.has(b.name))
            saved.set(b.name, b)
          },
        }
      },
    },
    ContentService: {
      MimeType: { JSON: 'json' },
      createTextOutput: (raw) => ({ setMimeType: () => JSON.parse(raw) }),
    },
  })
  vm.runInContext(readFileSync('src/Drive.gs', 'utf8'), ctx)
  const data = {
    folderId: 'ID_FOLDER_ANDA',
    imageBase64: readFileSync('public/wedding-192.png').toString('base64'),
    mimeType: 'image/png',
    fileName: 'polaroid-123.png',
  }
  const send = (fields = {}) => {
    const contents = JSON.stringify({ ...data, ...fields })
    return ctx.doPost({ postData: { contents, length: contents.length } }).ok
  }
  assert.equal(send({ folderId: 'other' }), false)
  assert.equal(send({ mimeType: 'text/plain' }), false)
  assert.equal(send({ imageBase64: 'abc' }), false)
  assert.equal(send(), true)
  assert.equal(send(), true)
  assert.equal(saved.size, 1)
})
