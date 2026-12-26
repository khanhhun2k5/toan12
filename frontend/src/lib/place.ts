// Nhớ trang vừa xem (kèm bộ lọc) để nút quay lại ở trang Kết quả đưa về đúng chỗ, không về danh sách mặc định.
let last: string | null = null;

export function rememberPlace(url: string) {
  if (!/^\/[a-z]\/result\//.test(url)) last = url;
}
/** `home` là gốc của vai trò (/t, /s, /p): trang nhớ từ tài khoản khác thì bỏ qua */
export const lastPlace = (home: string): string | null => (last && (last === home || last.startsWith(home + '/') || last.startsWith(home + '?')) ? last : null);
