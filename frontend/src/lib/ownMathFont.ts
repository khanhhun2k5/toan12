// Font công thức của riêng người dùng (vd: MTPro2 đã có giấy phép). Tệp chỉ lưu trong trình duyệt này
// (IndexedDB), không gửi lên máy chủ: giấy phép MTPro2 cho nhúng vào PDF nhưng cấm phát tán tệp font.
import { t } from '@toan12/shared';
export const OWN_MATH_FAMILY = 'Print Own Math';
const MAX_BYTES = 20 * 1024 * 1024;

interface Saved {
  name: string;
  data: ArrayBuffer;
}

function store<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('toan12-fonts', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('fonts');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('fonts', mode);
      const req = run(tx.objectStore('fonts'));
      tx.oncomplete = () => {
        db.close();
        resolve(req.result);
      };
      tx.onabort = tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}

/** Tên các bảng trong tệp OTF/TTF; rỗng nếu không phải font loại này */
function tables(data: ArrayBuffer): string[] {
  const v = new DataView(data);
  if (v.byteLength < 12 || ![0x00010000, 0x4f54544f, 0x74727565].includes(v.getUint32(0))) return [];
  const n = v.getUint16(4);
  if (v.byteLength < 12 + n * 16) return [];
  return Array.from({ length: n }, (_, i) => String.fromCharCode(...new Uint8Array(data, 12 + i * 16, 4)));
}

let current: FontFace | null = null;
async function activate(data: ArrayBuffer) {
  const face = new FontFace(OWN_MATH_FAMILY, data);
  await face.load();
  if (current) document.fonts.delete(current);
  document.fonts.add(face);
  current = face;
}

/** Nạp lại font đã chọn lần trước; trả về tên tệp hoặc null */
export async function restoreOwnFont(): Promise<string | null> {
  const saved = await store<Saved | undefined>('readonly', (s) => s.get('math'));
  if (!saved) return null;
  await activate(saved.data);
  return saved.name;
}

/** Kiểm tra, dùng và ghi nhớ tệp font; báo lỗi bằng câu để hiện cho người dùng */
export async function chooseOwnFont(file: File): Promise<string> {
  if (file.size > MAX_BYTES) throw new Error(t('Tệp font quá lớn (tối đa 20 MB).'));
  const data = await file.arrayBuffer();
  const found = tables(data);
  if (!found.length) throw new Error(t('Đây không phải tệp font .otf hoặc .ttf.'));
  if (!found.includes('MATH')) throw new Error(t('Font này không dùng được cho công thức (thiếu bảng MATH).'));
  try {
    await activate(data);
  } catch {
    throw new Error(t('Trình duyệt không đọc được tệp font này.'));
  }
  try {
    await store('readwrite', (s) => s.put({ name: file.name, data } satisfies Saved, 'math'));
  } catch {
    /* trình duyệt chặn lưu: vẫn dùng được cho lần in này */
  }
  return file.name;
}
