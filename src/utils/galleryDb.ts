export interface Photo {
  id: string
  event: string
  image: Blob
  saved: number
  uploaded?: boolean
  guestName?: string
  wish?: string
}
async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('walimatul-urus', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('polaroids', { keyPath: 'id' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(Error('Galeri tidak dapat dibuka. Semak kebenaran storan.'))
  })
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('polaroids', mode),
        result = action(tx.objectStore('polaroids'))
      tx.oncomplete = () => resolve(result.result)
      tx.onabort = () => reject(Error('Gagal mengakses galeri. Semak ruang storan.'))
    })
  } finally {
    db.close()
  }
}
export const addPhoto = (p: Photo) => run('readwrite', (s) => s.add(p))
export const updatePhoto = (p: Photo) => run('readwrite', (s) => s.put(p))
export const removePhoto = (id: string) => run('readwrite', (s) => s.delete(id))
export async function photos(event: string) {
  const all: Photo[] = await run('readonly', (s) => s.getAll())
  return all.filter((p) => p.event === event).sort((a, b) => b.saved - a.saved)
}
export async function pendingPhotos(event: string) {
  const list = await photos(event)
  return list.filter((p) => !p.uploaded)
}
