import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import {
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  collection,
  doc,
  serverTimestamp,
  setLogLevel,
} from 'firebase/firestore'
setLogLevel('silent')
test('Kawalan akses wedding_events', async (t) => {
  const env = await initializeTestEnvironment({
    projectId: 'demo-wedding',
    firestore: { host: '127.0.0.1', port: 8787, rules: readFileSync('firestore.rules', 'utf8') },
  })
  t.after(() => env.cleanup())
  const guest = env.unauthenticatedContext().firestore()
  const login = (uid, verified = true) =>
    env.authenticatedContext(uid, { email_verified: verified }).firestore()
  const owner = login('ali'),
    other = login('budi'),
    unverified = login('ali', false)
  const eventId = 'hana-' + Date.now()
  const ref = (db, id = eventId) => doc(db, 'wedding_events', id)
  const data = {
    eventId,
    ownerUid: 'ali',
    coupleName: 'Ali & Hana',
    weddingDate: '2027-04-04',
    disposableEnabled: true,
    disposableLimit: 5,
    driveFolderUrl: '',
    driveWebhookUrl: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }
  await assertFails(setDoc(ref(guest), data))
  await assertFails(setDoc(ref(unverified), data))
  await assertFails(setDoc(ref(other), data))
  await assertFails(setDoc(ref(owner), { ...data, extra: true }))
  await assertSucceeds(setDoc(ref(owner), data))
  await assertSucceeds(getDoc(ref(guest)))
  await assertFails(getDoc(ref(guest, '!')))
  await assertFails(getDocs(collection(guest, 'wedding_events')))
  await assertFails(getDocs(collection(owner, 'wedding_events')))
  const list = (db) => getDocs(query(collection(db, 'wedding_events'), where('ownerUid', '==', 'ali')))
  await assertSucceeds(list(owner))
  await assertFails(list(other))
  await assertFails(list(unverified))
  for (const account of [other, guest, unverified]) {
    await assertFails(updateDoc(ref(account), { coupleName: 'B', updatedAt: serverTimestamp() }))
    await assertFails(deleteDoc(ref(account)))
  }
  for (const invalid of [
    { ownerUid: 'budi' },
    { createdAt: serverTimestamp() },
    { disposableLimit: 51 },
    { disposableLimit: 1.5 },
    { coupleName: '' },
    { driveWebhookUrl: 'http://localhost' },
    { unexpected: 1 },
  ]) {
    await assertFails(updateDoc(ref(owner), { ...invalid, updatedAt: serverTimestamp() }))
  }
  await assertSucceeds(
    updateDoc(ref(owner), { weddingDate: '2028-02-03', updatedAt: serverTimestamp() }),
  )
  await assertSucceeds(deleteDoc(ref(owner)))
  await assertFails(getDoc(doc(owner, 'other', 'any')))
})
