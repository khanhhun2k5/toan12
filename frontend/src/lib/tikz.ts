// Render mã TikZ thành SVG ngay trên trình duyệt bằng TikZJax (tikzjax.com/v1).
//
// Đã kiểm chứng bằng Chrome thật (11/2026):
//  - TikZJax v1 chỉ quét các <script type="text/tikz"> MỘT LẦN lúc window.onload,
//    nên chèn script vào trang đang chạy sẽ không bao giờ được render.
//  - Nó tải lõi TeX (WASM) từ https://s3.us-east-2.amazonaws.com/tikzjax.com/ → CSP connect-src phải cho phép.
// Vì vậy mỗi hình được render trong một iframe ẩn mới (srcdoc, cùng origin): script tikz có sẵn
// trước khi tikzjax.js chạy, onload kích hoạt render, ta đọc <svg> rồi bỏ iframe.
// Lần đầu ~5 s (tải WASM), các lần sau nhanh hơn nhờ cache HTTP của trình duyệt.
// Dự phòng khi CDN lỗi: ô "Dán SVG" trong trang soạn câu hỏi.
import { t } from '@toan12/shared';

const BASE = 'https://tikzjax.com/v1';
const TIMEOUT_MS = 60_000;

export class TikzError extends Error {}

let fontsLinked = false;
/**
 * Chỉ nạp CSS font của TikZJax (không nạp script). SVG đã render dùng các font này,
 * nên trang học sinh cũng gọi hàm này khi hiển thị hình.
 */
export function ensureTikzFonts() {
  if (fontsLinked || typeof document === 'undefined') return;
  fontsLinked = true;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `${BASE}/fonts.css`;
  document.head.appendChild(link);
}

/** Thoát mã TikZ để đặt an toàn trong <script type="text/tikz"> (chặn chuỗi đóng thẻ). */
function escapeForScript(code: string): string {
  return code.trim().replace(/<\/script/gi, '<\\/script');
}

function renderOne(code: string): Promise<string> {
  ensureTikzFonts();
  return new Promise<string>((resolve, reject) => {
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:800px;height:600px;border:0;visibility:hidden;';
    frame.srcdoc =
      '<!doctype html><html><head><meta charset="utf-8">' +
      `<link rel="stylesheet" href="${BASE}/fonts.css"></head><body>` +
      `<script type="text/tikz">${escapeForScript(code)}</script>` +
      `<script src="${BASE}/tikzjax.js"></script></body></html>`;

    let done = false;
    let poll = 0;
    const finish = (fn: () => void) => {
      if (done) return;
      done = true;
      window.clearInterval(poll);
      window.clearTimeout(timer);
      frame.remove();
      fn();
    };
    const timer = window.setTimeout(
      () => finish(() => reject(new TikzError(t('Render hình quá lâu (60 giây). Kiểm tra mã TikZ hoặc dùng "Dán SVG".')))),
      TIMEOUT_MS,
    );
    // Dò SVG trong iframe; TikZJax thay thẻ script bằng <svg> khi xong.
    poll = window.setInterval(() => {
      const doc = frame.contentDocument;
      const svg = doc?.querySelector('svg');
      if (svg && svg.querySelector('*')) {
        // Bỏ định vị tuyệt đối TikZJax gắn vào, để SVG nằm đúng dòng chảy văn bản.
        svg.removeAttribute('style');
        finish(() => resolve(svg.outerHTML));
      }
    }, 150);
    frame.onerror = () => finish(() => reject(new TikzError(t('Không tải được TikZJax. Kiểm tra mạng hoặc dùng "Dán SVG".'))));
    document.body.appendChild(frame);
  });
}

// Hàng đợi tuần tự: mỗi lần một iframe để không chiếm nhiều bộ nhớ.
let chain: Promise<unknown> = Promise.resolve();

export function renderTikz(code: string): Promise<string> {
  const run = chain.then(() => renderOne(code));
  chain = run.catch(() => undefined);
  return run;
}
