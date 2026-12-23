import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import type config from '../firebase-applet-config.example.json'
const configFile = Object.values(
  import.meta.glob<typeof config>('../firebase-applet-config.json', { eager: true, import: 'default' }),
)[0]
export function services() {
  const data: typeof config = import.meta.env.VITE_FIREBASE_CONFIG
    ? JSON.parse(import.meta.env.VITE_FIREBASE_CONFIG)
    : configFile
  if (!data?.apiKey || !data.firestoreDatabaseId || data.firestoreDatabaseId === '(default)')
    throw Error(
      'Cloud Sync belum disediakan. Lengkapkan firebase-applet-config.json dengan ID pangkalan data khusus.',
    )
  const app = initializeApp(data)
  return { auth: getAuth(app), db: getFirestore(app, data.firestoreDatabaseId) }
}
export async function login() {
  return (await signInWithPopup(services().auth, new GoogleAuthProvider())).user
}
export function logout() {
  return signOut(services().auth)
}
export function handleFirestoreError(e: unknown) {
  const errors: Record<string, string> = {
    'auth/unauthorized-domain': 'Tambah domain ini dalam Authorized domains Firebase.',
    'auth/popup-blocked': 'Benarkan pop-up dan buka melalui Chrome atau Safari.',
    'auth/operation-not-allowed': 'Aktifkan log masuk Google dalam Firebase Authentication.',
    'auth/network-request-failed': 'Semak sambungan internet anda.',
    'permission-denied': 'Akses ditolak. Semak pemilik kod dan pengesahan e-mel.',
    unavailable: 'Tidak dapat menyambung ke awan. Semak internet anda.',
  }
  return errors[(e as { code: string }).code] || (e as Error).message
}
