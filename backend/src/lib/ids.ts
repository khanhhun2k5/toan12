// ID ngẫu nhiên 16 ký tự base36 từ crypto.getRandomValues (rejection sampling để không lệch phân phối).
const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz';

export function newId(length = 16): string {
  let out = '';
  while (out.length < length) {
    const buf = new Uint8Array(length * 2);
    crypto.getRandomValues(buf);
    for (const b of buf) {
      if (b >= 252) continue; // 252 = 36 * 7
      out += ALPHABET[b % 36];
      if (out.length === length) break;
    }
  }
  return out;
}
