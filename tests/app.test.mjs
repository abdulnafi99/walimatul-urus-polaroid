import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { mkdirSync, readFileSync } from 'node:fs'
import jsQR from 'jsqr'
import { PNG } from 'pngjs'
const url = process.env.TEST_URL || 'http://localhost:3000'
mkdirSync('scratch', { recursive: true })
test('Aliran tetamu dan kit', async (t) => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
  })
  t.after(() => b.close())
  const p = await b.newPage({ viewport: { width: 390, height: 844 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(5000)
  const click = (name) => p.getByRole('button', { name, exact: true }).click()
  const save = async (name, out, timeout = 5000) => {
    const download = p.waitForEvent('download', { timeout })
    await click(name)
    const file = await download
    await file.saveAs('scratch/' + (out || file.suggestedFilename()))
  }
  await p.goto(url + '/kahwin', { waitUntil: 'networkidle' })
  assert.equal(await p.title(), 'Walimatul Urus · Kamera Polaroid')
  await p.screenshot({ path: 'scratch/mobile.jpg', fullPage: true })
  await p.fill('#name', 'Alya')
  await click('Bahagia selamanya')
  await click('Akad Gold')
  await click('Guna foto contoh')
  await click('Simpan Polaroid')
  await save('Muat turun PNG', 'photo.png')
  await click('Tutup')
  await click('Galeri')
  await click('Foto 1')
  p.once('dialog', (d) => d.accept())
  await click('Padam')
  await p.getByText(/Belum ada Polaroid/).waitFor()
  await click('Tutup')
  await click('Buka Kamera')
  await p.waitForFunction(() => document.querySelector('video')?.readyState >= 2)
  await p.locator('video').click()
  await click('Ambil Foto')
  await click('Ulang')
  await p.locator('input[type=file]').setInputFiles('public/kenangan.webp')
  await click('Simpan Polaroid')
  await click('Tutup')
  console.log('Camera, gallery, upload OK')
  await p.setViewportSize({ width: 1280, height: 780 })
  await click('Kit Majlis')
  await save('PNG', 'qr.png')
  const qr = PNG.sync.read(readFileSync('scratch/qr.png'))
  const decoded = jsQR(new Uint8ClampedArray(qr.data), qr.width, qr.height)
  assert.equal(new URL(decoded.data).searchParams.get('couple'), 'Aiman & Hana')
  const photo = PNG.sync.read(readFileSync('scratch/photo.png'))
  assert.deepEqual([photo.width, photo.height], [1080, 1380])
  await p.pdf({ path: 'scratch/table.pdf', preferCSSPageSize: true, printBackground: true })
  await p.screenshot({ path: 'scratch/qr.jpg' })
  await click('Tetapan & Disposable')
  await p.fill('#pin', '0000')
  await click('Buka Tetapan')
  await p.getByText('PIN tidak tepat.').waitFor()
  await p.fill('#pin', '1234')
  await click('Buka Tetapan')
  await p.getByLabel('Nama pengantin').fill('Adam & Siti')
  await p.getByLabel('Mod Disposable').check()
  await p.getByLabel('Had foto').fill('1')
  await click('Simpan pada peranti')
  await click('Tutup')
  await p.reload()
  await p.getByRole('heading', { level: 1, name: /Adam/ }).waitFor()
  await click('Guna foto contoh')
  await click('Simpan Polaroid')
  await click('Tutup')
  assert(await p.getByRole('button', { name: 'Buka Kamera' }).isDisabled())
  console.log('Settings OK')
  await click('Kit Majlis')
  await click('Promosi RM49 & Mockup')
  await save('Mockup PNG', 'mockup.png')
  await save('Jana & muat turun video', null, 30000)
  console.log('Promo OK')
  await click('Tutup')
  const endpoint = 'https://script.google.com/macros/s/test/exec'
  let uploaded
  await p.route(endpoint, async (route) => {
    uploaded = JSON.parse(route.request().postData())
    await route.fulfill({ json: { ok: true }, headers: { 'Access-Control-Allow-Origin': '*' } })
  })
  const query = new URLSearchParams({
    couple: 'Majlis',
    date: '2027-01-01',
    drive: 'testID',
    hook: endpoint,
  })
  await p.goto(url + '/kahwin/?' + query)
  await click('Guna foto contoh')
  assert.equal(uploaded, undefined)
  await click('Simpan Polaroid')
  await p.getByText('Dimuat naik ke Google Drive pengantin.').waitFor()
  assert.equal(uploaded.folderId, 'testID')
  assert(uploaded.imageBase64.startsWith('iVBORw0KGgo'))
  await click('Tutup')
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await p.context().setOffline(true)
  await p.goto(url + '/kahwin.html?couple=Hana&date=2026-11-02')
  await p.getByRole('heading', { level: 1, name: 'Hana' }).waitFor()
  await click('Kit Majlis')
  await p.getByText('Kad untuk tetamu').waitFor()
  assert.deepEqual(errors, [])
})
