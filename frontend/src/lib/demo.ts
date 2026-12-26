/** Bản dùng thử công khai (`vite build --mode demo`). Ở bản thật giá trị này là false nên mã trong src/demo không được đóng gói. */
export const IS_DEMO = import.meta.env.MODE === 'demo';
