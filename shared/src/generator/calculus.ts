// Lớp 11 và 12: đạo hàm, ứng dụng đạo hàm, nguyên hàm và tích phân, giới hạn.
import { deriv, frac, integral, join, mcq, mcqNum, near, num, par, poly, retryIf, scan, short, sum, tf, topic, type Rng } from './core';

const T = String.raw;
const at = (c: number[], x: number) => c.reduce((s, k) => s * x + k, 0);

// ==================== Ứng dụng đạo hàm ====================
const A = topic('Ứng dụng đạo hàm');
/** Hàm bậc ba có hai điểm cực trị nguyên p < q */
const cubic = (r: Rng) => {
  const p = r.int(-3, 2);
  const q = p + 2 * r.int(1, 2);
  const a = r.pick([1, 1, -1, 2]);
  const d = r.int(-5, 5);
  const c = [a, (-3 * a * (p + q)) / 2, 3 * a * p * q, d];
  const f = (x: number) => at(c, x);
  return { p, q, a, c, f, hi: Math.max(f(p), f(q)), lo: Math.min(f(p), f(q)) };
};
const D1 = (c: number[]) => c.slice(0, -1).map((k, i) => k * (c.length - 1 - i));

A.add('Tính đơn điệu', 'mcq', 1, (r) => {
  const { p, q, a, c, f } = cubic(r);
  const inner = a > 0 ? 'nghịch biến' : 'đồng biến';
  return mcq(r, T`Hàm số $y=${poly(c)}$ ${inner} trên khoảng nào dưới đây?`, `(${p}; ${q})`, [T`(-\infty; ${p})`, T`(${q}; +\infty)`, `(${p - 1}; ${q})`, `(${p}; ${q + 2})`, T`(-\infty; ${q})`], T`Ta có $y'=${poly(D1(c))}$, $y'=0$ khi $x=${p}$ hoặc $x=${q}$. Xét dấu $y'$, hàm số ${inner} trên $(${p}; ${q})$.`, near(deriv(f, p), 0, 1e-4) && near(deriv(f, q), 0, 1e-4) && (f(q) - f(p)) * a < 0);
});
A.add('Tính đơn điệu', 'mcq', 2, (r) => {
  const [a, b, c] = r.distinct(3, -4, 5).sort((x, y) => x - y) as [number, number, number];
  const g = (x: number) => (x - a) * (x - b) ** 2 * (x - c);
  return mcq(r, T`Cho hàm số $y=f(x)$ có đạo hàm $f'(x)=${[a, b, c].map((v, i) => (v ? `(${sum([[1, 'x'], [-v, '']])})` : 'x') + (i === 1 ? '^2' : '')).join('')}$ với mọi $x\in\mathbb{R}$. Hàm số đã cho nghịch biến trên khoảng nào?`, `(${a}; ${c})`, [T`(${c}; +\infty)`, T`(-\infty; ${a})`, T`(-\infty; ${b})`, T`(${b}; +\infty)`], T`Nhân tử bình phương không đổi dấu nên dấu của $f'(x)$ là dấu của $(x-a)(x-c)$ với hai nghiệm $${a}$ và $${c}$. Do đó $f'(x)\le 0$ trên $(${a}; ${c})$.`, g((a + b) / 2) < 0 && g((b + c) / 2) < 0);
});
A.add('Tính đơn điệu', 'short', 3, (r) => {
  const k = r.int(2, 9);
  return short(T`Có bao nhiêu giá trị nguyên của tham số $m$ để hàm số $y=\dfrac{1}{3}x^3-mx^2+${num(k * k)}x+${r.int(1, 9)}$ đồng biến trên $\mathbb{R}$?`, 2 * k + 1, T`$y'=x^2-2mx+${k * k}$. Hàm số đồng biến trên $\mathbb{R}$ khi $\Delta'=m^2-${k * k}\le 0$, tức $-${k}\le m\le ${k}$. Có $2\cdot ${k}+1$ giá trị nguyên.`, Array.from({ length: 61 }, (_, i) => i - 30).filter((m) => m * m - k * k <= 0).length === 2 * k + 1);
});
A.add('Cực trị', 'mcq', 1, (r) => {
  const { p, q, a, c, f } = cubic(r);
  const [x, y] = a > 0 ? [p, q] : [q, p];
  return mcqNum(r, T`Giá trị cực đại của hàm số $y=${poly(c)}$ bằng`, f(x), [f(y), x, y, f(0)], T`$y'=0$ khi $x=${p}$ hoặc $x=${q}$. Hàm số đạt cực đại tại $x=${x}$, giá trị cực đại là $${num(f(x))}$.`, f(x) > f(x - 0.1) && f(x) > f(x + 0.1));
});
A.add('Cực trị', 'mcq', 2, (r) => {
  const roots = r.distinct(3, -4, 5);
  const e = [r.int(1, 3), r.int(1, 3), r.int(1, 4)];
  const n = e.filter((k) => k % 2).length;
  return mcqNum(r, T`Cho hàm số $y=f(x)$ liên tục trên $\mathbb{R}$ và có $f'(x)=${roots.map((v, i) => (v ? `(${sum([[1, 'x'], [-v, '']])})` : 'x') + (e[i]! > 1 ? `^{${e[i]}}` : '')).join('')}$. Số điểm cực trị của hàm số là`, n, [0, 1, 2, 3], T`$f'(x)$ chỉ đổi dấu qua nghiệm bội lẻ. Có ${n} nghiệm bội lẻ nên hàm số có ${n} điểm cực trị.`);
});
A.add('Cực trị', 'short', 4, (r) => {
  const { p, q, c, f, hi, lo } = cubic(r);
  retryIf(hi - lo < 4);
  let n = 0;
  for (let m = lo - 2; m <= hi + 2; m++) {
    // đếm lại số nghiệm bằng cách đếm số lần đổi dấu
    let k = 0;
    for (let x = p - 12.0037; x < q + 12; x += 0.01) if ((f(x) - m) * (f(x + 0.01) - m) < 0) k++;
    if (k === 3) n++;
  }
  return short(T`Có bao nhiêu giá trị nguyên của tham số $m$ để phương trình $${poly(c)}=m$ có ba nghiệm phân biệt?`, hi - lo - 1, T`Xét $f(x)=${poly(c)}$, có hai cực trị $f(${p})=${num(f(p))}$ và $f(${q})=${num(f(q))}$. Phương trình có ba nghiệm phân biệt khi $${num(lo)}<m<${num(hi)}$.`, n === hi - lo - 1);
});
A.add('Giá trị lớn nhất, nhỏ nhất', 'mcq', 2, (r) => {
  const { p, q, c, f } = cubic(r);
  const [u, v] = [p - r.int(0, 1), q + r.int(0, 2)];
  const vals = [u, p, q, v].map(f);
  const big = r.pick([true, false]);
  const ans = big ? Math.max(...vals) : Math.min(...vals);
  const s = scan(f, u, v);
  return mcqNum(r, T`Giá trị ${big ? 'lớn' : 'nhỏ'} nhất của hàm số $f(x)=${poly(c)}$ trên đoạn $[${u}; ${v}]$ bằng`, ans, [...vals, u, v], T`$f'(x)=0$ khi $x=${p}$ hoặc $x=${q}$. So sánh ${[...new Set([u, p, q, v])].map((x) => `$f(${x})=${num(f(x))}$`).join(', ')}.`, near(big ? s.max : s.min, ans, 1e-3));
});
A.add('Giá trị lớn nhất, nhỏ nhất', 'short', 3, (r) => {
  const k = r.pick([1, 2, 3, 4, 5]);
  const a = 6 * k;
  return short(T`Từ một tấm tôn hình vuông cạnh $${a}$ dm, người ta cắt ở bốn góc bốn hình vuông bằng nhau rồi gập lại thành một chiếc thùng không nắp dạng hình hộp chữ nhật. Thể tích lớn nhất của thùng là bao nhiêu đề-xi-mét khối?`, 16 * k ** 3, T`Gọi $x$ (dm) là cạnh hình vuông cắt đi, $0<x<${a / 2}$. Thể tích $V(x)=x(${a}-2x)^2$, $V'(x)=(${a}-2x)(${a}-6x)$. $V'(x)=0$ tại $x=${k}$ nên $V_{\max}=V(${k})=${num(16 * k ** 3)}$.`, near(scan((x) => x * (a - 2 * x) ** 2, 0, a / 2).max, 16 * k ** 3, 1e-4));
});
A.add('Bài toán thực tế', 'short', 3, (r) => {
  const b = 3 * r.int(1, 6);
  const c = r.int(2, 30);
  const [t, v] = [b / 3, c + (b * b) / 3];
  return short(T`Một vật chuyển động theo quy luật $s(t)=-t^3+${b}t^2+${c}t$ với $t$ (giây) là thời gian tính từ lúc bắt đầu chuyển động và $s$ (mét) là quãng đường đi được. Vận tốc lớn nhất của vật là bao nhiêu mét trên giây?`, v, T`$v(t)=s'(t)=-3t^2+${2 * b}t+${c}$ đạt giá trị lớn nhất tại $t=${t}$, $v(${t})=${num(v)}$.`, near(scan((x) => -3 * x * x + 2 * b * x + c, 0, b).max, v, 1e-4));
});
A.add('Bài toán thực tế', 'short', 4, (r) => {
  // Lợi nhuận: giá bán p = a - bx, chi phí C = cx + d; x tối ưu nguyên
  const b = r.pick([1, 2, 4, 5]);
  const x0 = 5 * r.int(4, 16);
  const c = 10 * r.int(2, 12);
  const a = c + 2 * b * x0;
  return short(T`Một xưởng sản xuất $x$ sản phẩm mỗi ngày ($0<x<${Math.floor(a / b)}$). Giá bán mỗi sản phẩm là $${num(a)}-${b === 1 ? '' : b}x$ (nghìn đồng), tổng chi phí là $${c}x+${10 * r.int(5, 40)}$ (nghìn đồng). Xưởng cần sản xuất bao nhiêu sản phẩm mỗi ngày để lợi nhuận lớn nhất?`, x0, T`Lợi nhuận $L(x)=x(${num(a)}-${b === 1 ? '' : b}x)-${c}x-\text{hằng số}$, $L'(x)=${num(a - c)}-${2 * b}x$. $L'(x)=0$ khi $x=${x0}$ và $L$ đạt giá trị lớn nhất tại đó.`, near(deriv((x) => x * (a - b * x) - c * x, x0), 0, 1e-3));
});
A.add('Bài toán thực tế', 'mcq', 3, (r) => {
  const b = r.int(2, 6);
  const a = r.int(2, 9);
  return mcqNum(r, T`Nồng độ thuốc trong máu sau khi tiêm $t$ giờ là $C(t)=\dfrac{${a}t}{t^2+${b * b}}$ (mg/l), $t>0$. Nồng độ thuốc cao nhất tại thời điểm $t$ bằng`, b, [b * b, a, b + a, 2 * b], T`$C'(t)=\dfrac{${a}(${b * b}-t^2)}{(t^2+${b * b})^2}$, $C'(t)=0$ khi $t=${b}$ và $C'$ đổi dấu từ dương sang âm.`, near(deriv((t) => (a * t) / (t * t + b * b), b), 0, 1e-4), (v) => `${v}\\text{ giờ}`);
});
A.add('Tiệm cận', 'mcq', 1, (r) => {
  const [a, b, c, d] = [r.nz(-4, 5), r.nz(-6, 6), r.pick([1, 1, 2]), r.nz(-4, 4)];
  retryIf(a * d - b * c === 0);
  const ver = r.pick([true, false]);
  const [x0, y0] = [frac(-d, c), frac(a, c)];
  return mcq(r, T`Tiệm cận ${ver ? 'đứng' : 'ngang'} của đồ thị hàm số $y=\dfrac{${poly([a, b])}}{${poly([c, d])}}$ là đường thẳng`, ver ? `x=${x0}` : `y=${y0}`, ver ? [`x=${frac(d, c)}`, `x=${y0}`, `y=${x0}`, `x=${frac(-b, a)}`, `y=${y0}`] : [`y=${frac(-a, c)}`, `y=${x0}`, `x=${y0}`, `y=${frac(b, d)}`, `x=${x0}`], ver ? T`Mẫu bằng 0 khi $x=${x0}$ và tử khác 0 tại đó.` : T`$\lim\limits_{x\to\pm\infty}y=${y0}$.`, near((a * 1e9 + b) / (c * 1e9 + d), a / c, 1e-6));
});
A.add('Tiệm cận', 'mcq', 2, (r) => {
  const [a, b, d] = [r.nz(-3, 3), r.int(-5, 5), r.nz(-4, 4)];
  const k = r.nz(-6, 6);
  // y = ax + b + k/(x+d)
  const c = [a, b + a * d, b * d + k];
  retryIf(c[1] === 0 || c[2] === 0);
  return mcq(r, T`Tiệm cận xiên của đồ thị hàm số $y=\dfrac{${poly(c)}}{${poly([1, d])}}$ là đường thẳng`, `y=${poly([a, b])}`, [poly([a, c[1]!]), poly([a, -b]), poly([-a, b]), poly([a, b + 1]), poly([a, d])].map((x) => `y=${x}`), T`Chia tử cho mẫu: $y=${poly([a, b])}+\dfrac{${k}}{${poly([1, d])}}$. Phần dư tiến tới 0 khi $x\to\pm\infty$.`, near(at(c, 1e6) / (1e6 + d) - a * 1e6, b, 1e-3));
});
A.add('Khảo sát hàm số', 'tf', 2, (r) => {
  const { p, q, a, c, f, hi, lo } = cubic(r);
  const [ma, mi] = a > 0 ? [p, q] : [q, p];
  const m = r.int(Math.ceil(lo) + 1, Math.max(Math.ceil(lo) + 1, Math.floor(hi) - 1));
  retryIf(!(m > lo && m < hi));
  return tf(r, T`Cho hàm số $f(x)=${poly(c)}$.`, [
    [T`$f'(x)=${poly(D1(c))}$.`, T`$f'(x)=${poly([3 * a, -3 * a * (p + q) || 3, 3 * a * p * q + 3])}$.`, T`$f'(x)=${poly(D1(c))}$.`],
    [T`Hàm số ${a > 0 ? 'nghịch' : 'đồng'} biến trên khoảng $(${p}; ${q})$.`, T`Hàm số ${a > 0 ? 'đồng' : 'nghịch'} biến trên khoảng $(${p}; ${q})$.`, T`$f'(x)$ có hai nghiệm $${p}$, $${q}$ và ${a > 0 ? 'âm' : 'dương'} giữa hai nghiệm.`],
    [T`Hàm số đạt cực đại tại $x=${ma}$.`, T`Hàm số đạt cực đại tại $x=${mi}$.`, T`$f'(x)$ đổi dấu từ dương sang âm khi qua $x=${ma}$.`],
    [T`Phương trình $f(x)=${m}$ có ba nghiệm phân biệt.`, T`Phương trình $f(x)=${m}$ có đúng một nghiệm.`, T`Giá trị cực đại là $${num(hi)}$, cực tiểu là $${num(lo)}$ và $${num(lo)}<${m}<${num(hi)}$.`],
  ], f(ma) > f(ma + 0.1) && f(ma) > f(ma - 0.1));
});
A.add('Khảo sát hàm số', 'tf', 3, (r) => {
  const [a, d] = [r.pick([1, 1, 2]), r.nz(-3, 3)];
  const s = r.int(1, 3);
  const b = r.int(-4, 4);
  const k = a * s * s; // cực trị tại x = -d ± s
  const c = [a, b + a * d, b * d + k];
  const f = (x: number) => at(c, x) / (x + d);
  return tf(r, T`Cho hàm số $y=f(x)=\dfrac{${poly(c)}}{${poly([1, d])}}$.`, [
    [T`Đồ thị hàm số có tiệm cận đứng $x=${-d}$.`, T`Đồ thị hàm số có tiệm cận đứng $x=${d}$.`, T`Mẫu bằng 0 tại $x=${-d}$, khi đó tử bằng $${k}\ne 0$.`],
    [T`Đồ thị hàm số có tiệm cận xiên $y=${poly([a, b])}$.`, T`Đồ thị hàm số có tiệm cận xiên $y=${poly([a, b + 1])}$.`, T`$f(x)=${poly([a, b])}+\dfrac{${k}}{${poly([1, d])}}$.`],
    [T`Hàm số có hai điểm cực trị $x=${-d - s}$ và $x=${-d + s}$.`, T`Hàm số không có cực trị.`, T`$f'(x)=${a}-\dfrac{${k}}{(${poly([1, d])})^2}=0$ khi $x=${-d - s}$ hoặc $x=${-d + s}$.`],
    [T`Trên khoảng $(${-d}; +\infty)$, giá trị nhỏ nhất của hàm số là $${num(f(-d + s))}$.`, T`Trên khoảng $(${-d}; +\infty)$, giá trị nhỏ nhất của hàm số là $${num(f(-d + s) + 1)}$.`, T`Trên khoảng này hàm số đạt cực tiểu duy nhất tại $x=${-d + s}$, $f(${-d + s})=${num(f(-d + s))}$.`],
  ], near(scan(f, -d + 0.01, -d + 20).min, f(-d + s), 1e-3));
});

// ==================== Nguyên hàm và tích phân ====================
const I = topic('Nguyên hàm và tích phân');
I.add('Nguyên hàm', 'mcq', 1, (r) => {
  const [a, b, c] = [r.nz(-5, 5), r.nz(-6, 6), r.nz(-7, 7)];
  const F = (p: string[]) => join(p) + '+C';
  return mcq(r, T`Họ nguyên hàm của hàm số $f(x)=${poly([3 * a, 2 * b, c])}$ là`, F([poly([a, b, c, 0])]), [F([poly([6 * a, 2 * b])]), F([poly([3 * a, 2 * b, c, 0])]), F([poly([a, b, 0, c])]), F([poly([a, 2 * b, c, 0])])], T`Dùng $\int x^n\,dx=\dfrac{x^{n+1}}{n+1}+C$.`, near(deriv((x) => at([a, b, c, 0], x), 1.3), at([3 * a, 2 * b, c], 1.3)));
});
I.add('Nguyên hàm', 'mcq', 1, (r) => {
  const k = r.int(2, 6);
  const kind = r.pick(['e', 's', 'c', 'x'] as const);
  const m = r.int(2, 7);
  const Q: Record<typeof kind, [string, string, string[]]> = {
    e: [`e^{${k}x}`, T`\dfrac{1}{${k}}e^{${k}x}+C`, [`${k}e^{${k}x}+C`, `e^{${k}x}+C`, T`\dfrac{1}{${k + 1}}e^{${k + 1}x}+C`]],
    s: [T`\sin ${k}x`, T`-\dfrac{1}{${k}}\cos ${k}x+C`, [T`\dfrac{1}{${k}}\cos ${k}x+C`, T`-${k}\cos ${k}x+C`, T`-\cos ${k}x+C`]],
    c: [T`\cos ${k}x`, T`\dfrac{1}{${k}}\sin ${k}x+C`, [T`-\dfrac{1}{${k}}\sin ${k}x+C`, T`${k}\sin ${k}x+C`, T`\sin ${k}x+C`]],
    x: [T`\dfrac{${m}}{x}`, T`${m}\ln|x|+C`, [T`-\dfrac{${m}}{x^2}+C`, T`\ln|${m}x|+C`, T`\dfrac{${m}}{x^2}+C`]],
  };
  const [f, F, w] = Q[kind];
  return mcq(r, T`Họ nguyên hàm của hàm số $f(x)=${f}$ là`, F, w, T`Lấy đạo hàm của $${F}$ ta được $${f}$.`);
});
I.add('Nguyên hàm', 'short', 2, (r) => {
  const [a, b, c, u, v] = [r.nz(-3, 3), r.nz(-5, 5), r.int(-9, 9), r.int(-2, 2), r.int(-3, 4)];
  retryIf(u === v);
  const G = (x: number) => a * x ** 3 + b * x ** 2;
  return short(T`Cho $F(x)$ là một nguyên hàm của $f(x)=${poly([3 * a, 2 * b, 0])}$ thoả mãn $F(${u})=${c}$. Tính $F(${v})$.`, c + G(v) - G(u), T`$F(x)=${poly([a, b, 0, 0])}+C$. Từ $F(${u})=${c}$ suy ra $C=${num(c - G(u))}$, do đó $F(${v})=${num(c + G(v) - G(u))}$.`, near(c + integral((x) => 3 * a * x * x + 2 * b * x, u, v), c + G(v) - G(u)));
});
I.add('Tích phân', 'mcq', 1, (r) => {
  const [a, b, m, n] = [r.nz(-8, 9), r.nz(-8, 9), r.int(2, 4), r.nz(-3, 3)];
  const v = m * a + n * b;
  return mcqNum(r, T`Biết $\displaystyle\int_1^4 f(x)\,dx=${a}$ và $\displaystyle\int_1^4 g(x)\,dx=${b}$. Giá trị của $\displaystyle\int_1^4 [${sum([[m, 'f(x)'], [n, 'g(x)']])}]\,dx$ bằng`, v, [m * a - n * b, a + b, n * a + m * b, m * (a + b)], T`Theo tính chất tuyến tính, tích phân bằng $${m}\cdot ${par(a)}${n < 0 ? '-' : '+'}${Math.abs(n)}\cdot ${par(b)}=${num(v)}$.`);
});
I.add('Tích phân', 'mcq', 2, (r) => {
  const [a, b, c] = [r.nz(-8, 9), r.nz(-8, 9), r.int(3, 5)];
  return mcqNum(r, T`Biết $\displaystyle\int_0^2 f(x)\,dx=${a}$ và $\displaystyle\int_0^{${c}} f(x)\,dx=${b}$. Khi đó $\displaystyle\int_2^{${c}} f(x)\,dx$ bằng`, b - a, [a - b, a + b, a * b, -a - b], T`$\displaystyle\int_2^{${c}} f=\int_0^{${c}} f-\int_0^2 f=${b}-${par(a)}=${b - a}$.`);
});
I.add('Tích phân', 'short', 2, (r) => {
  const [a, b, c, u] = [r.nz(-3, 4), r.nz(-5, 5), r.nz(-6, 6), r.int(-2, 1)];
  const v = u + r.int(1, 3);
  const F = (x: number) => a * x ** 3 + b * x * x + c * x;
  return short(T`Tính $\displaystyle\int_{${u}}^{${v}} (${poly([3 * a, 2 * b, c])})\,dx$.`, F(v) - F(u), T`$\displaystyle\left.(${poly([a, b, c, 0])})\right|_{${u}}^{${v}}=${num(F(v))}-${par(F(u))}=${num(F(v) - F(u))}$.`, near(integral((x) => 3 * a * x * x + 2 * b * x + c, u, v), F(v) - F(u)));
});
I.add('Diện tích hình phẳng', 'mcq', 2, (r) => {
  const p = r.int(-3, 2);
  const w = r.int(1, 5);
  const q = p + w;
  const c = [1, -(p + q), p * q];
  return mcq(r, T`Diện tích hình phẳng giới hạn bởi parabol $y=${poly(c)}$ và trục hoành bằng`, frac(w ** 3, 6), [frac(w ** 3, 3), frac(w ** 3, 2), frac(w * w, 6), frac((w + 1) ** 3, 6), frac(w ** 3, 12)], T`Hai giao điểm $x=${p}$, $x=${q}$. $S=\displaystyle\int_{${p}}^{${q}}|${poly(c)}|\,dx=${frac(w ** 3, 6)}$.`, near(integral((x) => Math.abs(at(c, x)), p, q), w ** 3 / 6));
});
I.add('Diện tích hình phẳng', 'short', 4, (r) => {
  const w = 2 * r.int(2, 6);
  const h = 3 * r.int(1, 4);
  const cost = r.pick([200, 250, 300, 400, 500, 600]);
  const S = (2 * w * h) / 3;
  return short(T`Một cổng có dạng parabol, chân cổng rộng $${w}$ m và đỉnh cổng cao $${h}$ m. Người ta làm cửa kín toàn bộ cổng với giá $${cost}$ nghìn đồng mỗi mét vuông. Tổng chi phí là bao nhiêu triệu đồng?`, (S * cost) / 1000, T`Chọn hệ trục có gốc ở giữa chân cổng: $y=${h}-\dfrac{${h}}{${(w / 2) ** 2}}x^2$. Diện tích $S=\displaystyle\int_{-${w / 2}}^{${w / 2}}y\,dx=${num(S)}$ (m²). Chi phí $${num(S)}\cdot ${cost}=${num(S * cost)}$ nghìn đồng.`.replace('(m²)', T`($\text{m}^2$)`), near(integral((x) => h - (h / (w / 2) ** 2) * x * x, -w / 2, w / 2), S));
});
I.add('Thể tích khối tròn xoay', 'mcq', 2, (r) => {
  const [a, b] = [r.int(1, 3), r.int(1, 4)];
  const u = r.int(1, 3);
  const G = (x: number) => a * a * x ** 3 + 3 * a * b * x * x + 3 * b * b * x;
  const V = G(u); // 3 * tích phân
  return mcq(r, T`Cho hình phẳng giới hạn bởi $y=${poly([a, b])}$, trục hoành và hai đường thẳng $x=0$, $x=${u}$. Quay hình đó quanh trục $Ox$ được khối tròn xoay có thể tích bằng`, frac(V, 3) + T`\pi`, [frac(V, 3), frac(V, 1) + T`\pi`, frac(a * u * u + 2 * b * u, 2) + T`\pi`, frac(V, 6) + T`\pi`], T`$V=\pi\displaystyle\int_0^{${u}}(${poly([a, b])})^2\,dx=${frac(V, 3)}\pi$.`, near(integral((x) => (a * x + b) ** 2, 0, u), V / 3));
});
I.add('Thể tích khối tròn xoay', 'short', 3, (r) => {
  const [k, h] = [r.int(1, 4), r.int(2, 6)];
  return short(T`Một bình hoa có dạng khối tròn xoay tạo thành khi quay hình phẳng giới hạn bởi $y=\sqrt{${k === 1 ? '' : k}x+1}$, trục $Ox$, $x=0$ và $x=${h}$ quanh trục $Ox$ (đơn vị dm). Thể tích của bình là bao nhiêu lít?`, Math.PI * ((k * h * h) / 2 + h), T`$V=\pi\displaystyle\int_0^{${h}}(${k === 1 ? '' : k}x+1)\,dx=${num((k * h * h) / 2 + h)}\pi$ (lít).`, near(integral((x) => k * x + 1, 0, h), (k * h * h) / 2 + h), 1);
});
I.add('Bài toán chuyển động', 'tf', 3, (r) => {
  const a = r.int(2, 6);
  const t = r.int(2, 6);
  const v0 = a * t;
  const s = (a * t * t) / 2;
  return tf(r, T`Một ô tô đang chạy với vận tốc $${v0}$ m/s thì người lái đạp phanh. Từ lúc đó, ô tô chuyển động chậm dần đều với vận tốc $v(t)=${v0}-${a}t$ (m/s), trong đó $t$ là thời gian tính bằng giây.`, [
    [T`Ô tô dừng hẳn sau $${t}$ giây.`, T`Ô tô dừng hẳn sau $${t + 1}$ giây.`, T`$v(t)=0$ khi $t=${t}$.`],
    [T`Quãng đường $s(t)$ đi được từ lúc đạp phanh thoả mãn $s'(t)=v(t)$.`, T`Quãng đường $s(t)$ đi được từ lúc đạp phanh thoả mãn $v'(t)=s(t)$.`, T`Vận tốc là đạo hàm của quãng đường.`],
    [T`Trong 1 giây đầu sau khi đạp phanh, ô tô đi được $${num(v0 - a / 2)}$ m.`, T`Trong 1 giây đầu sau khi đạp phanh, ô tô đi được $${num(v0 - a)}$ m.`, T`$\displaystyle\int_0^1(${v0}-${a}t)\,dt=${num(v0 - a / 2)}$.`],
    [T`Từ lúc đạp phanh đến khi dừng hẳn, ô tô đi được $${num(s)}$ m.`, T`Từ lúc đạp phanh đến khi dừng hẳn, ô tô đi được $${num(2 * s)}$ m.`, T`$\displaystyle\int_0^{${t}}(${v0}-${a}t)\,dt=${num(s)}$.`],
  ], near(integral((x) => v0 - a * x, 0, t), s));
});
I.add('Tích phân', 'tf', 2, (r) => {
  const [a, b] = [r.nz(-4, 4), r.nz(-5, 5)];
  const c = r.nz(-5, 5);
  const F = (x: number) => a * x ** 3 + b * x * x + c;
  return tf(r, T`Cho hàm số $f(x)=${poly([3 * a, 2 * b, 0])}$ và $F(x)$ là nguyên hàm của $f(x)$ thoả mãn $F(0)=${c}$.`, [
    [T`$F'(x)=f(x)$ với mọi $x\in\mathbb{R}$.`, T`$f'(x)=F(x)$ với mọi $x\in\mathbb{R}$.`, 'Theo định nghĩa nguyên hàm.'],
    [T`$F(x)=${poly([a, b, 0, c])}$.`, T`$F(x)=${poly([a, b, 0, -c])}$.`, T`$F(x)=${poly([a, b, 0, 0])}+C$ và $F(0)=C=${c}$.`],
    [T`$\displaystyle\int_0^1 f(x)\,dx=${a + b}$.`, T`$\displaystyle\int_0^1 f(x)\,dx=${3 * a + 2 * b === a + b ? a + b + 1 : 3 * a + 2 * b}$.`, T`$F(1)-F(0)=${a + b}$.`],
    [T`$F(2)=${num(F(2))}$.`, T`$F(2)=${num(F(2) - c)}$.`, T`Thay $x=2$: $F(2)=${num(F(2))}$.`],
  ], near(integral((x) => 3 * a * x * x + 2 * b * x, 0, 2) + c, F(2)));
});

// ==================== Đạo hàm (lớp 11) ====================
const D = topic('Đạo hàm');
D.add('Quy tắc tính đạo hàm', 'mcq', 1, (r) => {
  const c = [r.nz(-4, 5), r.nz(-6, 6), r.nz(-8, 8), r.nz(-9, 9)];
  const d = D1(c);
  return mcq(r, T`Đạo hàm của hàm số $y=${poly(c)}$ là`, `y'=${poly(d)}`, [poly([d[0]!, d[1]!, 0]), poly([c[0]!, c[1]!, c[2]!]), poly([...d.slice(0, 2), d[2]! + c[3]!]), poly([d[0]!, c[1]!, c[2]!])].map((x) => `y'=${x}`), T`Dùng $(x^n)'=nx^{n-1}$.`, near(deriv((x) => at(c, x), 0.7), at(d, 0.7)));
});
D.add('Quy tắc tính đạo hàm', 'mcq', 2, (r) => {
  const [a, b, c, d] = [r.nz(-4, 5), r.nz(-6, 6), r.int(1, 3), r.nz(-5, 5)];
  const k = a * d - b * c;
  retryIf(k === 0);
  const den = `(${poly([c, d])})^2`;
  return mcq(r, T`Đạo hàm của hàm số $y=\dfrac{${poly([a, b])}}{${poly([c, d])}}$ là`, T`y'=\dfrac{${k}}{${den}}`, [T`y'=\dfrac{${-k}}{${den}}`, T`y'=\dfrac{${a * d + b * c}}{${den}}`, T`y'=\dfrac{${k}}{${poly([c, d])}}`, T`y'=${frac(a, c)}`], T`$\left(\dfrac{ax+b}{cx+d}\right)'=\dfrac{ad-bc}{(cx+d)^2}$ với $ad-bc=${k}$.`, near(deriv((x) => (a * x + b) / (c * x + d), 9), k / (9 * c + d) ** 2, 1e-5));
});
D.add('Tiếp tuyến', 'mcq', 2, (r) => {
  const c = [1, r.int(-3, 3), r.int(-4, 4), r.int(-5, 5)];
  const x0 = r.int(-2, 2);
  const [k, y0] = [at(D1(c), x0), at(c, x0)];
  const line = (m: number, n: number) => `y=${poly([m, n])}`;
  retryIf(k === 0);
  return mcq(r, T`Tiếp tuyến của đồ thị hàm số $y=${poly(c)}$ tại điểm có hoành độ $x_0=${x0}$ là`, line(k, y0 - k * x0), [line(k, y0 + k * x0), line(-k, y0 + k * x0), line(k, y0), line(k + 1, y0 - k * x0), line(k, y0 - k * x0 + 2)], T`$y'(${x0})=${k}$, $y(${x0})=${y0}$ nên tiếp tuyến là $y=${k}(x-${par(x0)})${y0 < 0 ? '' : '+'}${y0}$.`, near(deriv((x) => at(c, x), x0), k));
});
D.add('Tiếp tuyến', 'short', 1, (r) => {
  const c = [r.nz(-3, 3), r.nz(-6, 6), r.int(-9, 9)];
  const x0 = r.int(-4, 5);
  return short(T`Hệ số góc của tiếp tuyến của đồ thị hàm số $y=${poly(c)}$ tại điểm có hoành độ $${x0}$ bằng bao nhiêu?`, at(D1(c), x0), T`$y'=${poly(D1(c))}$, $y'(${x0})=${at(D1(c), x0)}$.`, near(deriv((x) => at(c, x), x0), at(D1(c), x0)));
});
D.add('Ý nghĩa của đạo hàm', 'tf', 2, (r) => {
  const [a, b, t] = [r.int(1, 4), r.int(2, 9), r.int(2, 5)];
  const s = (x: number) => a * x ** 3 + b * x * x;
  return tf(r, T`Một chất điểm chuyển động thẳng có phương trình $s(t)=${poly([a, b, 0, 0], 't')}$, trong đó $t$ tính bằng giây và $s$ tính bằng mét.`, [
    [T`Vận tốc tại thời điểm $t$ là $v(t)=${poly([3 * a, 2 * b, 0], 't')}$.`, T`Vận tốc tại thời điểm $t$ là $v(t)=${poly([3 * a, b, 0], 't')}$.`, T`$v(t)=s'(t)$.`],
    [T`Gia tốc tại thời điểm $t$ là $a(t)=${poly([6 * a, 2 * b], 't')}$.`, T`Gia tốc tại thời điểm $t$ là $a(t)=${poly([3 * a, 2 * b], 't')}$.`, T`$a(t)=v'(t)$.`],
    [T`Vận tốc tại $t=${t}$ là $${3 * a * t * t + 2 * b * t}$ m/s.`, T`Vận tốc tại $t=${t}$ là $${num(s(t))}$ m/s.`, T`$v(${t})=${3 * a * t * t + 2 * b * t}$.`],
    [T`Gia tốc tại $t=${t}$ là $${6 * a * t + 2 * b}$ $\text{m/s}^2$.`, T`Gia tốc tại $t=${t}$ là $${6 * a * t + b}$ $\text{m/s}^2$.`, T`$a(${t})=${6 * a * t + 2 * b}$.`],
  ], near(deriv(s, t), 3 * a * t * t + 2 * b * t));
});

// ==================== Giới hạn và hàm số liên tục ====================
const L = topic('Giới hạn và hàm số liên tục');
L.add('Giới hạn dãy số', 'mcq', 1, (r) => {
  const [a, b, c, d] = [r.nz(-6, 7), r.nz(-9, 9), r.int(2, 6), r.nz(-9, 9)];
  return mcq(r, T`$\lim\dfrac{${poly([a, b], 'n')}}{${poly([c, d], 'n')}}$ bằng`, frac(a, c), [frac(b, d), frac(-a, c), '0', frac(c, a), T`+\infty`], T`Chia cả tử và mẫu cho $n$ được giới hạn $${frac(a, c)}$.`, near((a * 1e9 + b) / (c * 1e9 + d), a / c));
});
L.add('Giới hạn hàm số', 'mcq', 2, (r) => {
  const [p, q] = r.distinct(2, -5, 6) as [number, number];
  return mcqNum(r, T`$\lim\limits_{x\to ${p}}\dfrac{${poly([1, -(p + q), p * q])}}{${poly([1, -p])}}$ bằng`, p - q, [q - p, 0, p + q, p], T`Phân thức bằng $${poly([1, -q])}$ khi $x\ne ${p}$ nên giới hạn là $${p}-${par(q)}=${p - q}$.`, near((() => { const x = p + 1e-5; return (x * x - (p + q) * x + p * q) / (x - p); })(), p - q, 1e-4));
});
L.add('Hàm số liên tục', 'short', 3, (r) => {
  const [p, q] = r.distinct(2, -5, 6) as [number, number];
  const c = r.nz(-6, 6);
  return short(T`Cho hàm số $f(x)=\begin{cases}\dfrac{${poly([1, -(p + q), p * q])}}{${poly([1, -p])}} & \text{khi } x\ne ${p}\\ m${c < 0 ? '-' : '+'}${Math.abs(c)} & \text{khi } x=${p}\end{cases}$. Tìm $m$ để hàm số liên tục tại $x=${p}$.`, p - q - c, T`$\lim\limits_{x\to ${p}}f(x)=${p - q}$. Hàm số liên tục khi $m${c < 0 ? '-' : '+'}${Math.abs(c)}=${p - q}$.`);
});
L.add('Giới hạn hàm số', 'short', 3, (r) => {
  const [a, k] = [r.int(1, 5), r.int(1, 6)];
  const b = k * 2 * a;
  return short(T`Tính $\lim\limits_{x\to+\infty}\left(\sqrt{${a * a === 1 ? '' : a * a}x^2+${b}x}-${a === 1 ? '' : a}x\right)$.`, k, T`Nhân liên hợp: biểu thức bằng $\dfrac{${b}x}{\sqrt{${a * a === 1 ? '' : a * a}x^2+${b}x}+${a === 1 ? '' : a}x}\to\dfrac{${b}}{${2 * a}}=${k}$.`, near((b * 1e8) / (Math.sqrt(a * a * 1e16 + b * 1e8) + a * 1e8), k, 1e-4));
});
L.add('Hàm số liên tục', 'tf', 2, (r) => {
  const p = r.int(1, 5);
  const k = r.pick([p, p + 1]);
  return tf(r, T`Cho hàm số $f(x)=\dfrac{x^2-${p * p}}{x-${p}}$ khi $x\ne ${p}$ và $f(${p})=${2 * k}$.`, [
    [T`$f(0)=${p}$.`, T`$f(0)=${-p}$.`, T`$f(0)=\dfrac{-${p * p}}{-${p}}=${p}$.`],
    [T`Với $x\ne ${p}$ thì $f(x)=x+${p}$.`, T`Với $x\ne ${p}$ thì $f(x)=x-${p}$.`, T`$x^2-${p * p}=(x-${p})(x+${p})$.`],
    [T`$\lim\limits_{x\to ${p}}f(x)=${2 * p}$.`, T`$\lim\limits_{x\to ${p}}f(x)=0$.`, T`$\lim\limits_{x\to ${p}}(x+${p})=${2 * p}$.`],
    k === p ? [T`Hàm số liên tục tại $x=${p}$.`, T`Hàm số gián đoạn tại $x=${p}$.`, T`$f(${p})=${2 * k}$ bằng giới hạn $${2 * p}$.`] : [T`Hàm số gián đoạn tại $x=${p}$.`, T`Hàm số liên tục tại $x=${p}$.`, T`$f(${p})=${2 * k}$ khác giới hạn $${2 * p}$.`],
  ]);
});

export const CALCULUS = [...A.list, ...I.list, ...D.list, ...L.list];
