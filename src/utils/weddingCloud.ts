import { doc, getDocFromServer, runTransaction, serverTimestamp } from 'firebase/firestore'
import { services } from '../firebase'
import { validate, validId, type Settings } from '../types/wedding'
function ref(id: string) {
  if (!validId(id)) throw Error('Gunakan 2–64 huruf, nombor, _ atau - untuk kod majlis.')
  return doc(services().db, 'wedding_events', id)
}
export async function readEvent(id: string) {
  const data = (await getDocFromServer(ref(id))).data()
  if (!data) throw Error('Kod majlis tidak ditemui.')
  const {
    coupleName,
    weddingDate,
    disposableEnabled,
    disposableLimit,
    driveFolderUrl,
    driveWebhookUrl,
  } = data
  return validate({
    coupleName,
    weddingDate,
    disposableEnabled,
    disposableLimit,
    driveFolderUrl,
    driveWebhookUrl,
  })
}
export async function saveEvent(id: string, settings: Settings) {
  const { auth, db } = services(),
    owner = auth.currentUser,
    location = ref(id)
  if (!owner?.emailVerified) throw Error('Log masuk dengan akaun Google yang disahkan.')
  await runTransaction(db, async (tx) => {
    const existing = await tx.get(location)
    if (existing.exists() && existing.data().ownerUid !== owner.uid)
      throw Error('Kod majlis sudah digunakan. Pilih kod lain.')
    tx.set(location, {
      ...validate(settings),
      eventId: id,
      ownerUid: owner.uid,
      createdAt: existing.data()?.createdAt ?? serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  })
}
