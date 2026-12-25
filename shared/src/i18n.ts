// Đa ngôn ngữ. Khoá chính là câu tiếng Việt viết trong mã nguồn: t('Lưu đề') trả về nguyên câu khi dùng tiếng Việt,
// hoặc bản dịch trong locales/en.ts. Phía backend không nạp từ điển nên luôn trả tiếng Việt, giao diện dịch lại bằng tMsg.
export type Lang = 'vi' | 'en';

export interface Dictionary {
  /** Câu trong giao diện và trong shared */
  ui: Record<string, string>;
  /** Thông báo do backend trả về */
  server: Record<string, string>;
}

let current: Lang = 'vi';
let dict: Dictionary = { ui: {}, server: {} };
let patterns: { re: RegExp; key: string }[] = [];

/** Phải gọi trước khi nạp các module khác, vì nhiều nhãn được tạo ngay lúc nạp. */
export function setLanguage(lang: Lang, d: Dictionary = { ui: {}, server: {} }): void {
  current = lang;
  dict = d;
  patterns = Object.keys(d.server)
    .filter((k) => /\{\d\}/.test(k))
    .sort((a, b) => b.length - a.length)
    .map((key) => ({ key, re: new RegExp('^' + key.split(/\{\d\}/).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([\\s\\S]*?)') + '$') }));
}

export const getLang = (): Lang => current;
/** Mã vùng để viết số và ngày */
export const locale = (): string => (current === 'en' ? 'en-GB' : 'vi-VN');

type Arg = string | number | null | undefined;

/** Điền {0}, {1}... Trong bản dịch, "(s)" và "(es)" là đuôi số nhiều theo số đứng gần nhất phía trước. */
function fill(text: string, args: Arg[]): string {
  let last: Arg;
  return text.replace(/\{(\d)\}|\((e?s)\)/g, (_, i: string | undefined, plural: string | undefined) => {
    if (plural) return String(last) === '1' ? '' : plural;
    last = args[Number(i)];
    return String(last ?? '');
  });
}

/** Dịch một câu. Khoảng trắng ở hai đầu được giữ nguyên. */
export function t(key: string, ...args: Arg[]): string {
  if (current === 'vi') return args.length ? key.replace(/\{(\d)\}/g, (_, i: string) => String(args[Number(i)] ?? '')) : key;
  const core = key.trim();
  const hit = dict.ui[core] ?? dict.server[core];
  if (hit === undefined) return args.length ? fill(key, args) : key;
  const at = key.indexOf(core);
  return key.slice(0, at) + (args.length ? fill(hit, args) : hit) + key.slice(at + core.length);
}

/** Tên mục chỉ nhiều người hoặc nhiều thứ: tiếng Việt viết như nhau, tiếng Anh dùng dạng số nhiều. */
export function tMany(key: string): string {
  return (current !== 'vi' && dict.ui[key + '#nhiều']) || t(key);
}

/** Dịch thông báo đã ghép sẵn số liệu do backend gửi về. Câu lạ thì giữ nguyên. */
export function tMsg(message: string): string {
  if (current === 'vi' || !message) return message;
  const exact = t(message);
  if (exact !== message) return exact;
  for (const { re, key } of patterns) {
    const m = re.exec(message);
    if (m) return t(key, ...m.slice(1).map(tMsg));
  }
  return message;
}
