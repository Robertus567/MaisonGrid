/** Video tutorial yang diunggah disimpan di IndexedDB perangkat ini (tidak dikirim ke server,
 *  agar sinkronisasi tetap ringan). Untuk dibagikan ke semua perangkat, pakai tautan video. */
const DB = "maisongrid-video", STORE = "v";

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
export async function putVideo(id: string, file: Blob) {
  const db = await open();
  await new Promise<void>((res, rej) => { const t = db.transaction(STORE, "readwrite"); t.objectStore(STORE).put(file, id); t.oncomplete = () => res(); t.onerror = () => rej(t.error); });
}
export async function getVideo(id: string): Promise<Blob | null> {
  try {
    const db = await open();
    return await new Promise((res) => { const q = db.transaction(STORE).objectStore(STORE).get(id); q.onsuccess = () => res((q.result as Blob) || null); q.onerror = () => res(null); });
  } catch { return null; }
}

/** Ubah tautan YouTube biasa menjadi alamat embed. */
export function youtubeEmbed(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
}
export function validVideoUrl(url: string) {
  return !!youtubeEmbed(url) || /^https:\/\/\S+\.(mp4|webm|mov)(\?\S*)?$/i.test(url) || /^https:\/\/(drive\.google\.com|vimeo\.com)\//.test(url);
}
