// Nơi giữ database của bản dùng thử: IndexedDB trong trình duyệt của khách.
const NAME = 'toan12-demo';

export interface Saved {
  bytes: Uint8Array;
  /** Đổi mỗi lần lưu, để tab khác biết phải nạp lại */
  version: string;
  seededAt: number;
  /** Bản dữ liệu mẫu; khác thì tạo lại */
  schema: string;
}

const done = <T>(r: IDBRequest<T>) =>
  new Promise<T>((ok, fail) => {
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });

async function table(mode: IDBTransactionMode): Promise<IDBObjectStore> {
  const open = indexedDB.open(NAME, 1);
  open.onupgradeneeded = () => open.result.createObjectStore('db');
  const db = await done(open);
  const tx = db.transaction('db', mode);
  tx.oncomplete = tx.onabort = () => db.close();
  return tx.objectStore('db');
}

export const readSaved = async (): Promise<Saved | undefined> => done((await table('readonly')).get('main'));
export const writeSaved = async (s: Saved): Promise<void> => void (await done((await table('readwrite')).put(s, 'main')));
export const clearSaved = async (): Promise<void> => void (await done((await table('readwrite')).delete('main')));
