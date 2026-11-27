// Chuẩn hoá tiếng Việt cho tìm kiếm: bỏ dấu, đ -> d, chữ thường, gộp khoảng trắng.
// Dùng cho cả dữ liệu đưa vào chỉ mục FTS5 và chuỗi người dùng gõ.

export function searchNormalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Chuyển chuỗi người dùng gõ thành biểu thức MATCH an toàn cho FTS5:
 * mỗi từ được đặt trong ngoặc kép và thêm * để khớp tiền tố ("dao ha" khớp "dao ham").
 * Trả về null nếu không còn từ nào.
 */
export function toFtsQuery(input: string): string | null {
  const words = searchNormalize(input).split(' ').filter(Boolean).slice(0, 8);
  if (!words.length) return null;
  return words.map((w) => `"${w}"*`).join(' ');
}

/** Lọc danh sách ở client (học sinh, đề...) không phân biệt dấu. */
export function matchesSearch(haystack: string, query: string): boolean {
  const q = searchNormalize(query);
  if (!q) return true;
  const h = searchNormalize(haystack);
  return q.split(' ').every((w) => h.includes(w));
}
