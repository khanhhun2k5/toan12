// Đại số và giải tích lớp 10, 11: mũ và lôgarit, lượng giác, dãy số, hàm số bậc hai, bất phương trình, tập hợp; toán tài chính, tối ưu tuyến tính.
import { frac, mcq, mcqNum, near, num, par, poly, retryIf, scan, short, sum, tf, topic, type Rng } from './core';

const T = String.raw;

// ==================== Hàm số mũ và hàm số lôgarit ====================
const E = topic('Hàm số mũ và hàm số lôgarit');
E.add('Luỹ thừa, lôgarit', 'mcq', 1, (r) => {
  const [a, m, n] = [r.pick([2, 3, 5, 7]), r.int(2, 5), r.int(2, 5)];
  return mcq(r, T`Với $a>0$, $a\ne 1$, giá trị của $\log_{a^{${n}}}a^{${m}}$ bằng`, frac(m, n), [frac(n, m), String(m * n), String(m + n), String(m - n), frac(m + 1, n)], T`$\log_{a^{n}}a^{m}=\dfrac{m}{n}$ với $m=${m}$, $n=${n}$.`, near(Math.log(a ** m) / Math.log(a ** n), m / n));
});
E.add('Luỹ thừa, lôgarit', 'mcq', 1, (r) => {
  const [m, n] = [r.int(2, 7), r.int(2, 7)];
  const [b, c] = r.pick([[2, 5], [3, 7], [2, 3], [3, 5]] as const);
  retryIf(m === n);
  const x = T`\log_{${b}}${c}`;
  return mcq(r, T`Đặt $a=${x}$. Khi đó $\log_{${b}}${num(b ** Math.min(m, 4) * c ** 2)}$ bằng`, `${Math.min(m, 4)}+2a`, [`2+${Math.min(m, 4)}a`, `${2 * Math.min(m, 4)}a`, `${Math.min(m, 4)}+a`, `${Math.min(m, 4)}+a^2`, `${Math.min(m, 4) + 2}a`].filter((s) => Math.min(m, 4) !== 2 || s !== '2+2a'), T`$${num(b ** Math.min(m, 4) * c ** 2)}=${b}^{${Math.min(m, 4)}}\cdot ${c}^2$.`, near(Math.log(b ** Math.min(m, 4) * c * c) / Math.log(b), Math.min(m, 4) + (2 * Math.log(c)) / Math.log(b)));
});
E.add('Phương trình mũ, lôgarit', 'mcq', 1, (r) => {
  const [a, k, p, q] = [r.pick([2, 3, 5]), r.int(2, 4), r.int(1, 3), r.nz(-5, 5)];
  return mcq(r, T`Nghiệm của phương trình $${a}^{${poly([p, q])}}=${num(a ** k)}$ là`, `x=${frac(k - q, p)}`, [`x=${frac(k + q, p)}`, `x=${frac(q - k, p)}`, `x=${frac(k - q + 1, p)}`, `x=${k}`, `x=${frac(k - q + 2, p)}`], T`$${num(a ** k)}=${a}^{${k}}$ nên $${poly([p, q])}=${k}$.`, near(a ** (p * ((k - q) / p) + q), a ** k));
});
E.add('Phương trình mũ, lôgarit', 'short', 2, (r) => {
  const [a, k, q, p] = [r.pick([2, 3, 5]), r.int(1, 4), r.nz(-9, 9), r.int(1, 2)];
  const x = (a ** k - q) / p;
  return short(T`Tìm nghiệm của phương trình $\log_{${a}}(${poly([p, q])})=${k}$.`, x, T`$${poly([p, q])}=${a}^{${k}}=${a ** k}$, suy ra $x=${num(x)}$ (thoả mãn điều kiện).`, near(Math.log(p * x + q) / Math.log(a), k));
});
E.add('Phương trình mũ, lôgarit', 'short', 3, (r) => {
  const a = r.pick([2, 3]);
  const [m, n] = r.distinct(2, 0, a === 2 ? 5 : 3) as [number, number];
  const [s, p] = [a ** m + a ** n, a ** (m + n)];
  return short(T`Tính tổng các nghiệm của phương trình $${a * a}^x-${s}\cdot ${a}^x+${p}=0$.`, m + n, T`Đặt $t=${a}^x>0$: $t^2-${s}t+${p}=0$ có nghiệm $t=${a ** m}$, $t=${a ** n}$, suy ra $x=${m}$, $x=${n}$.`, [m, n].every((x) => (a * a) ** x - s * a ** x + p === 0));
});
E.add('Bất phương trình mũ, lôgarit', 'mcq', 2, (r) => {
  const [a, k, q] = [r.pick([2, 3, 5]), r.int(1, 3), r.nz(-6, 6)];
  const hi = a ** k - q;
  return mcq(r, T`Tập nghiệm của bất phương trình $\log_{${a}}(${poly([1, q])})<${k}$ là`, `(${-q}; ${hi})`, [T`(-\infty; ${hi})`, T`(${hi}; +\infty)`, `[${-q}; ${hi})`, `(${-q}; ${hi}]`, T`(${-q}; +\infty)`], T`Điều kiện $x>${-q}$. Bất phương trình tương đương $${poly([1, q])}<${a ** k}$.`, hi > -q);
});
E.add('Bất phương trình mũ, lôgarit', 'short', 3, (r) => {
  const [a, k, q] = [r.pick([2, 3, 4]), r.int(2, 4), r.nz(-9, 9)];
  const n = a ** k;
  let c = 0;
  for (let x = -20; x < 400; x++) if (x + q > 0 && x + q <= n) c++;
  return short(T`Bất phương trình $\log_{${a}}(${poly([1, q])})\le ${k}$ có bao nhiêu nghiệm nguyên?`, n, T`$0<${poly([1, q])}\le ${n}$ nên $${-q}<x\le ${n - q}$, có $${n}$ số nguyên.`, c === n);
});
E.add('Tập xác định', 'mcq', 1, (r) => {
  const [p, q] = r.distinct(2, -5, 6).sort((x, y) => x - y) as [number, number];
  return mcq(r, T`Tập xác định của hàm số $y=\log_{${r.int(2, 9)}}(${poly([-1, p + q, -p * q])})$ là`, `(${p}; ${q})`, [`[${p}; ${q}]`, T`(-\infty; ${p})\cup(${q}; +\infty)`, T`\mathbb{R}\setminus\{${p}; ${q}\}`, T`(${p}; +\infty)`], T`Điều kiện $${poly([-1, p + q, -p * q])}>0$, tức $${p}<x<${q}$.`);
});
E.add('Hàm số mũ, lôgarit', 'tf', 2, (r) => {
  const [a, q, k] = [r.pick([2, 3, 5]), r.int(1, 6), r.int(1, 3)];
  return tf(r, T`Cho hàm số $f(x)=\log_{${a}}(x-${q})$.`, [
    [T`Tập xác định của hàm số là $(${q}; +\infty)$.`, T`Tập xác định của hàm số là $[${q}; +\infty)$.`, T`Điều kiện $x-${q}>0$.`],
    [T`Hàm số đồng biến trên tập xác định.`, T`Hàm số nghịch biến trên tập xác định.`, T`Cơ số $${a}>1$.`],
    [T`$f(${q + a ** k})=${k}$.`, T`$f(${q + a ** k})=${a ** k}$.`, T`$\log_{${a}}${a ** k}=${k}$.`],
    [T`Phương trình $f(x)=0$ có nghiệm $x=${q + 1}$.`, T`Phương trình $f(x)=0$ có nghiệm $x=${q}$.`, T`$x-${q}=1$.`],
  ]);
});
E.add('Bài toán thực tế', 'short', 3, (r) => {
  const [T0, h, k] = [r.pick([5, 8, 10, 12, 15, 20]), r.pick([80, 120, 160, 200, 400, 640]), r.int(2, 5)];
  const m = h / 2 ** k;
  return short(T`Một chất phóng xạ có chu kì bán rã $${T0}$ ngày. Ban đầu có $${h}$ gam. Sau $${k * T0}$ ngày, khối lượng chất đó còn lại bao nhiêu gam?`, m, T`$m=${h}\cdot\left(\dfrac12\right)^{${k * T0}/${T0}}=\dfrac{${h}}{${2 ** k}}$.`, true, Number.isInteger(m * 10) ? undefined : 1);
});

// ==================== Toán tài chính ====================
const F = topic('Lãi suất và toán tài chính');
F.add('Lãi kép', 'short', 3, (r) => {
  const [A, p, n] = [10 * r.int(5, 40), r.pick([5, 5.5, 6, 6.5, 7, 7.5, 8]), r.int(2, 9)];
  return short(T`Một người gửi $${A}$ triệu đồng vào ngân hàng với lãi suất $${num(p)}\%$/năm, lãi nhập gốc hằng năm. Sau $${n}$ năm, người đó nhận được cả gốc lẫn lãi bao nhiêu triệu đồng?`, A * (1 + p / 100) ** n, T`$${A}\cdot(1+${num(p / 100)})^{${n}}$ (triệu đồng).`, near(Array.from({ length: n }).reduce<number>((s) => s + (s * p) / 100, A), A * (1 + p / 100) ** n), 0);
});
F.add('Lãi kép', 'short', 4, (r) => {
  const [p, k] = [r.pick([5, 6, 7, 8, 9, 10]), r.pick([1.5, 2, 2.5, 3])];
  let [n, s] = [0, 1];
  while (s < k) {
    s *= 1 + p / 100;
    n++;
  }
  const exact = Math.log(k) / Math.log(1 + p / 100);
  retryIf(Math.abs(exact - Math.round(exact)) < 0.01);
  return short(T`Gửi tiết kiệm với lãi suất $${p}\%$/năm, lãi nhập gốc hằng năm. Sau ít nhất bao nhiêu năm thì số tiền nhận được không ít hơn $${num(k)}$ lần số tiền ban đầu?`, n, T`$(1+${num(p / 100)})^n\ge ${num(k)}$ khi $n\ge\log_{${num(1 + p / 100)}}${num(k)}\approx ${num(exact, 2)}$.`, Math.ceil(exact) === n);
});
F.add('Lãi kép', 'mcq', 2, (r) => {
  const [A, p, n] = [10 * r.int(5, 50), r.int(4, 9), r.int(3, 10)];
  const q = num(1 + p / 100);
  return mcq(r, T`Gửi $${A}$ triệu đồng với lãi suất $${p}\%$/năm theo thể thức lãi kép. Số tiền cả gốc và lãi sau $${n}$ năm (triệu đồng) là`, T`${A}\cdot ${q}^{${n}}`, [T`${A}\cdot ${q}^{${n - 1}}`, T`${A}\cdot ${n}\cdot ${q}`, T`${A}\cdot(1+${n}\cdot ${num(p / 100)})`, T`${A}\cdot ${num(p / 100)}^{${n}}`], T`Mỗi năm số tiền nhân với $1+${num(p / 100)}=${q}$.`);
});
F.add('Trả góp', 'short', 4, (r) => {
  const [A, p, n] = [10 * r.int(5, 60), r.pick([0.5, 0.6, 0.7, 0.8, 0.9, 1]), r.pick([12, 18, 24, 36, 48])];
  const i = p / 100;
  const m = (A * i * (1 + i) ** n) / ((1 + i) ** n - 1);
  let s = A;
  for (let k = 0; k < n; k++) s = s * (1 + i) - m;
  return short(T`Một người vay $${A}$ triệu đồng với lãi suất $${num(p)}\%$/tháng tính trên dư nợ, trả góp đều hằng tháng, bắt đầu trả sau một tháng kể từ ngày vay và trả hết nợ sau $${n}$ tháng. Mỗi tháng người đó trả bao nhiêu triệu đồng?`, m, T`$m=\dfrac{A\,r(1+r)^n}{(1+r)^n-1}$ với $A=${A}$, $r=${num(i)}$, $n=${n}$.`, Math.abs(s) < 1e-6, 1);
});
F.add('Lãi kép', 'tf', 3, (r) => {
  const [A, p] = [100 * r.int(1, 5), r.pick([5, 6, 8, 10])];
  const q = 1 + p / 100;
  return tf(r, T`Bác An gửi $${A}$ triệu đồng, lãi suất $${p}\%$/năm, lãi nhập gốc hằng năm. Gọi $T_n$ (triệu đồng) là số tiền cả gốc và lãi sau $n$ năm.`, [
    [T`$T_1=${num(A * q)}$.`, T`$T_1=${num(A * (1 + (2 * p) / 100))}$.`, T`$T_1=${A}\cdot ${num(q)}=${num(A * q)}$.`],
    [T`$(T_n)$ là cấp số nhân với công bội $${num(q)}$.`, T`$(T_n)$ là cấp số cộng.`, T`$T_{n+1}=${num(q)}T_n$.`],
    [T`$T_2=${num(A * q * q)}$.`, T`$T_2=${num(A * (1 + (2 * p) / 100))}$.`, T`$T_2=${A}\cdot ${num(q)}^2$.`],
    [T`Tiền lãi của năm thứ hai lớn hơn tiền lãi của năm thứ nhất.`, T`Tiền lãi của năm thứ hai bằng tiền lãi của năm thứ nhất.`, T`Năm thứ hai tính lãi trên số tiền $T_1>${A}$.`],
  ]);
});

// ==================== Hàm số lượng giác và phương trình lượng giác ====================
const G = topic('Lượng giác');
const PI = T`\pi`;
G.add('Giá trị lượng giác', 'mcq', 2, (r) => {
  const [a, b, c] = r.pick([[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17]] as const);
  const two = r.pick([true, false]); // góc phần tư thứ II hoặc I
  const co = two ? -b : b;
  return mcq(r, T`Cho $\sin\alpha=\dfrac{${a}}{${c}}$ với $${two ? T`\dfrac{\pi}{2}<\alpha<\pi` : T`0<\alpha<\dfrac{\pi}{2}`}$. Giá trị của $\cos\alpha$ bằng`, frac(co, c), [frac(-co, c), frac(a, c), frac(-a, c), frac(b, a)], T`$\cos^2\alpha=1-\sin^2\alpha=\dfrac{${b * b}}{${c * c}}$ và $\cos\alpha${two ? '<' : '>'}0$.`, a * a + b * b === c * c);
});
G.add('Công thức lượng giác', 'short', 2, (r) => {
  const [p, q] = r.pick([[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5]] as const);
  const sin = r.pick([true, false]);
  const v = sin ? 1 - (2 * p * p) / (q * q) : (2 * p * p) / (q * q) - 1;
  return short(T`Cho $${sin ? T`\sin` : T`\cos`}\alpha=\dfrac{${p}}{${q}}$. Tính $\cos 2\alpha$.`, v, T`$\cos2\alpha=${sin ? T`1-2\sin^2\alpha` : T`2\cos^2\alpha-1`}=${frac(sin ? q * q - 2 * p * p : 2 * p * p - q * q, q * q)}$.`, near(Math.cos(2 * (sin ? Math.asin(p / q) : Math.acos(p / q))), v), 2);
});
G.add('Phương trình lượng giác', 'mcq', 1, (r) => {
  const [fn, val, x, y] = r.pick([
    ['sin', T`\dfrac12`, T`\dfrac{\pi}{6}`, T`\dfrac{5\pi}{6}`],
    ['sin', T`\dfrac{\sqrt3}{2}`, T`\dfrac{\pi}{3}`, T`\dfrac{2\pi}{3}`],
    ['cos', T`\dfrac12`, T`\dfrac{\pi}{3}`, T`-\dfrac{\pi}{3}`],
    ['cos', T`\dfrac{\sqrt2}{2}`, T`\dfrac{\pi}{4}`, T`-\dfrac{\pi}{4}`],
    ['cos', T`-\dfrac12`, T`\dfrac{2\pi}{3}`, T`-\dfrac{2\pi}{3}`],
  ] as const);
  const f = (a: string, b: string, k: string) => `x=${a}+${k},\\ x=${b}+${k}`;
  return mcq(r, T`Nghiệm của phương trình $${`\\${fn}`} x=${val}$ là (với $k\in\mathbb{Z}$)`, f(x, y, T`k2\pi`), [f(x, y, T`k\pi`), T`x=${x}+k2\pi`, fn === 'sin' ? f(x, `-${x}`, T`k2\pi`) : f(x, T`\pi-${x}`, T`k2\pi`), T`x=${x}+k\pi`], fn === 'sin' ? T`$\sin x=\sin a$ khi $x=a+k2\pi$ hoặc $x=\pi-a+k2\pi$.` : T`$\cos x=\cos a$ khi $x=\pm a+k2\pi$.`);
});
G.add('Hàm số lượng giác', 'mcq', 1, (r) => {
  const [a, b, f] = [r.int(2, 6), r.nz(-6, 6), r.pick(['sin', 'cos'])];
  const max = r.pick([true, false]);
  return mcqNum(r, T`Giá trị ${max ? 'lớn' : 'nhỏ'} nhất của hàm số $y=${a}\FN ${r.pick(['', '2', '3'])}x${b < 0 ? '-' : '+'}${Math.abs(b)}$ là`.replace('FN', f), max ? a + b : b - a, [max ? b - a : a + b, a, b, a - b], T`Vì $-1\le\FN u\le1$ nên $${b - a}\le y\le ${a + b}$.`.replace('FN', f));
});
G.add('Phương trình lượng giác', 'short', 3, (r) => {
  const [k, m] = [r.int(1, 4), r.int(1, 4)];
  const f = r.pick(['sin', 'cos'] as const);
  // số nghiệm của f(kx) = 0 trên (0; mπ)
  let n = 0;
  if (f === 'sin') n = k * m - 1;
  else n = k * m;
  const g = (x: number) => (f === 'sin' ? Math.sin(k * x) : Math.cos(k * x));
  let c = 0;
  const N = 40009;
  for (let i = 1; i < N - 1; i++) if (g((m * Math.PI * i) / N) * g((m * Math.PI * (i + 1)) / N) < 0) c++;
  return short(T`Phương trình $\FN ${k === 1 ? '' : k}x=0$ có bao nhiêu nghiệm thuộc khoảng $(0; ${m === 1 ? '' : m}\pi)$?`.replace('FN', f), n, f === 'sin' ? T`$x=\dfrac{k\pi}{${k}}$ với $0<k<${k * m}$, có $${n}$ nghiệm.` : T`$x=\dfrac{\pi}{${2 * k}}+\dfrac{k\pi}{${k}}$, có $${n}$ nghiệm trong khoảng đã cho.`, c === n);
});
G.add('Hàm số lượng giác', 'tf', 2, (r) => {
  const [a, b] = [r.int(2, 5), r.int(1, 6)];
  return tf(r, T`Cho hàm số $f(x)=${a}\sin 2x+${b}$.`, [
    [T`Tập xác định của hàm số là $\mathbb{R}$.`, T`Tập xác định của hàm số là $\mathbb{R}\setminus\{k\pi\}$.`, T`$\sin 2x$ xác định với mọi $x$.`],
    [T`Hàm số tuần hoàn với chu kì $${PI}$.`, T`Chu kì tuần hoàn (nhỏ nhất) của hàm số là $2\pi$.`, T`Chu kì $\dfrac{2\pi}{2}=\pi$.`],
    [T`Giá trị lớn nhất của hàm số là $${a + b}$.`, T`Giá trị lớn nhất của hàm số là $${2 * a + b}$.`, T`$\sin2x\le1$.`],
    [T`$f\left(\dfrac{\pi}{4}\right)=${a + b}$.`, T`$f\left(\dfrac{\pi}{4}\right)=${b}$.`, T`$\sin\dfrac{\pi}{2}=1$.`],
  ]);
});
G.add('Bài toán thực tế', 'short', 3, (r) => {
  const [a, b, c] = [r.int(2, 6), r.int(8, 15), r.pick([2, 3, 4])];
  // h = a cos(πt/(2c)... ) đạt cực đại lần đầu tại t = 6c/... chọn chu kì 12: cos(πt/6 - πc/6)
  return short(T`Mực nước trong một con kênh tại thời điểm $t$ (giờ, $0\le t<12$) trong ngày là $h(t)=${a}\cos\left(\dfrac{\pi t}{6}-\dfrac{${c}\pi}{6}\right)+${b}$ (mét). Mực nước cao nhất vào lúc mấy giờ?`, c, T`$h$ lớn nhất khi côsin bằng $1$, tức $\dfrac{\pi t}{6}-\dfrac{${c}\pi}{6}=k2\pi$, $t=${c}+12k$. Với $0\le t<12$ được $t=${c}$.`, near(scan((t) => a * Math.cos((Math.PI * (t - c)) / 6) + b, 0, 12).max, a + b));
});

// ==================== Dãy số, cấp số cộng, cấp số nhân ====================
const Q = topic('Dãy số, cấp số cộng và cấp số nhân');
Q.add('Cấp số cộng', 'mcq', 1, (r) => {
  const [u, d, n] = [r.int(-9, 9), r.nz(-6, 7), r.int(5, 20)];
  return mcqNum(r, T`Cho cấp số cộng $(u_n)$ có $u_1=${u}$ và công sai $d=${d}$. Số hạng $u_{${n}}$ bằng`, u + (n - 1) * d, [u + n * d, u + (n + 1) * d, u * (n - 1) + d, u + (n - 2) * d], T`$u_{${n}}=u_1+${n - 1}d=${u}+${n - 1}\cdot ${par(d)}$.`);
});
Q.add('Cấp số cộng', 'short', 2, (r) => {
  const [u, d, n] = [r.int(1, 12), r.int(1, 6), r.int(8, 25)];
  const S = (n * (2 * u + (n - 1) * d)) / 2;
  return short(T`Một nhà hát có $${n}$ hàng ghế. Hàng đầu có $${u + 10}$ ghế, mỗi hàng sau nhiều hơn hàng liền trước $${d}$ ghế. Nhà hát có tất cả bao nhiêu ghế?`, S + 10 * n, T`$S_{${n}}=\dfrac{${n}(2\cdot ${u + 10}+${n - 1}\cdot ${d})}{2}$.`, near(Array.from({ length: n }, (_, i) => u + 10 + i * d).reduce((s, x) => s + x, 0), S + 10 * n));
});
Q.add('Cấp số nhân', 'mcq', 1, (r) => {
  const [u, q, n] = [r.nz(-4, 5), r.pick([2, 3, -2]), r.int(4, 6)];
  return mcqNum(r, T`Cho cấp số nhân $(u_n)$ có $u_1=${u}$ và công bội $q=${q}$. Số hạng $u_{${n}}$ bằng`, u * q ** (n - 1), [u * q ** n, u * q ** (n - 2), u + (n - 1) * q, -u * q ** (n - 1)], T`$u_{${n}}=u_1q^{${n - 1}}=${u}\cdot ${par(q)}^{${n - 1}}$.`);
});
Q.add('Cấp số nhân', 'short', 3, (r) => {
  const [q, h] = [r.pick([[1, 2], [2, 3], [3, 4], [3, 5], [4, 5]] as const), r.int(2, 12)];
  const k = q[0] / q[1];
  const S = h + (2 * h * k) / (1 - k);
  return short(T`Một quả bóng được thả từ độ cao $${h}$ m. Mỗi lần chạm đất, bóng nảy lên độ cao bằng $\dfrac{${q[0]}}{${q[1]}}$ độ cao trước đó. Tổng quãng đường bóng đi được đến khi dừng hẳn là bao nhiêu mét?`, S, T`$S=${h}+2\left(${h}q+${h}q^2+\cdots\right)=${h}+\dfrac{2\cdot ${h}q}{1-q}$ với $q=\dfrac{${q[0]}}{${q[1]}}$.`, near(Array.from({ length: 400 }).reduce<[number, number]>(([s, x]) => [s + 2 * x * k, x * k], [h, h])[0], S));
});
Q.add('Cấp số cộng', 'tf', 2, (r) => {
  const [u, d] = [r.int(-8, 8), r.nz(-5, 6)];
  const n = r.int(8, 20);
  const S = (n * (2 * u + (n - 1) * d)) / 2;
  return tf(r, T`Cho dãy số $(u_n)$ với $u_n=${sum([[d, 'n'], [u - d, '']])}$.`, [
    [T`$u_1=${u}$.`, T`$u_1=${u - d}$.`, T`Thay $n=1$.`],
    [T`$(u_n)$ là cấp số cộng có công sai $${d}$.`, T`$(u_n)$ là cấp số nhân có công bội $${d}$.`, T`$u_{n+1}-u_n=${d}$ không đổi.`],
    [d > 0 ? 'Dãy số đã cho là dãy số tăng.' : 'Dãy số đã cho là dãy số giảm.', d > 0 ? 'Dãy số đã cho là dãy số giảm.' : 'Dãy số đã cho là dãy số tăng.', T`Công sai $${d}${d > 0 ? '>' : '<'}0$.`],
    [T`Tổng $${n}$ số hạng đầu bằng $${num(S)}$.`, T`Tổng $${n}$ số hạng đầu bằng $${num(S + Math.abs(d))}$.`, T`$S_{${n}}=\dfrac{${n}(u_1+u_{${n}})}{2}=${num(S)}$.`],
  ]);
});

// ==================== Hàm số bậc hai và bất phương trình bậc hai ====================
const B = topic('Hàm số bậc hai và tam thức bậc hai');
B.add('Hàm số bậc hai', 'mcq', 1, (r) => {
  const [a, h, k] = [r.pick([1, -1, 2, -2, 3]), r.nz(-4, 4), r.int(-7, 7)];
  const c = [a, -2 * a * h, a * h * h + k];
  return mcq(r, T`Đỉnh của parabol $y=${poly(c)}$ có toạ độ là`, `(${h}; ${k})`, [`(${-h}; ${k})`, `(${h}; ${-k || 1})`, `(${-h}; ${-k || 1})`, `(${2 * h}; ${c[2]})`, `(${k}; ${h})`], T`$x=-\dfrac{b}{2a}=${h}$, $y(${h})=${k}$.`, near(a * h * h + c[1]! * h + c[2]!, k));
});
B.add('Bất phương trình bậc hai', 'mcq', 1, (r) => {
  const [p, q] = r.distinct(2, -5, 7).sort((x, y) => x - y) as [number, number];
  const less = r.pick([true, false]);
  const [inn, out] = [`(${p}; ${q})`, T`(-\infty; ${p})\cup(${q}; +\infty)`];
  return mcq(r, T`Tập nghiệm của bất phương trình $${poly([1, -(p + q), p * q])}${less ? '<' : '>'}0$ là`, less ? inn : out, [less ? out : inn, `[${p}; ${q}]`, `(${-q}; ${-p})`, T`(-\infty; ${p})`, T`(${q}; +\infty)`], T`Tam thức có hai nghiệm $${p}$, $${q}$ và hệ số $a=1>0$.`);
});
B.add('Bất phương trình bậc hai', 'short', 3, (r) => {
  const k = r.int(1, 9);
  const s = r.nz(-5, 5);
  // x^2 - 2(m-s)x + k^2 > 0 với mọi x
  return short(T`Có bao nhiêu giá trị nguyên của tham số $m$ để $x^2-2(m${s < 0 ? '+' : '-'}${Math.abs(s)})x+${k * k}>0$ với mọi $x\in\mathbb{R}$?`, 2 * k - 1, T`$\Delta'=(m${s < 0 ? '+' : '-'}${Math.abs(s)})^2-${k * k}<0$, tức $${s - k}<m<${s + k}$.`, Array.from({ length: 81 }, (_, i) => i - 40).filter((m) => (m - s) ** 2 < k * k).length === 2 * k - 1);
});
B.add('Bài toán thực tế', 'short', 2, (r) => {
  const [t, h0] = [r.int(1, 4), r.int(1, 6)];
  const v = 10 * t;
  return short(T`Một quả bóng được ném lên từ độ cao $${h0}$ m với vận tốc ban đầu $${v}$ m/s; độ cao sau $t$ giây là $h(t)=-5t^2+${v}t+${h0}$ (mét). Độ cao lớn nhất của quả bóng là bao nhiêu mét?`, 5 * t * t + h0, T`Parabol có đỉnh tại $t=${t}$, $h(${t})=${5 * t * t + h0}$.`, near(scan((x) => -5 * x * x + v * x + h0, 0, 2 * t).max, 5 * t * t + h0));
});
B.add('Hàm số bậc hai', 'tf', 2, (r) => {
  const p = r.int(-3, 2);
  const q = p + 2 * r.int(1, 3);
  const [h, k] = [(p + q) / 2, -(((q - p) / 2) ** 2)];
  return tf(r, T`Cho hàm số $f(x)=${poly([1, -(p + q), p * q])}$.`, [
    [T`Đồ thị có trục đối xứng $x=${h}$.`, T`Đồ thị có trục đối xứng $x=${p + q === h ? h + 1 : p + q}$.`, T`$x=-\dfrac{b}{2a}=${h}$.`],
    [T`Giá trị nhỏ nhất của hàm số là $${k}$.`, T`Giá trị nhỏ nhất của hàm số là $${k + 1}$.`, T`$f(${h})=${k}$.`],
    [T`Đồ thị cắt trục hoành tại hai điểm có hoành độ $${p}$ và $${q}$.`, T`Đồ thị không cắt trục hoành.`, T`$f(x)=0$ có nghiệm $${p}$, $${q}$.`],
    [T`$f(x)<0$ khi và chỉ khi $x\in(${p}; ${q})$.`, T`$f(x)>0$ khi và chỉ khi $x\in(${p}; ${q})$.`, T`Hệ số $a=1>0$ nên $f(x)<0$ trong khoảng hai nghiệm.`],
  ]);
});

// ==================== Mệnh đề, tập hợp ====================
const M = topic('Mệnh đề và tập hợp');
M.add('Phép toán tập hợp', 'mcq', 1, (r) => {
  const [a, b, c, d] = r.distinct(4, -6, 9).sort((x, y) => x - y) as [number, number, number, number];
  const op = r.pick(['cap', 'cup']);
  const right = op === 'cap' ? `[${b}; ${c})` : `[${a}; ${d}]`;
  return mcq(r, T`Cho $A=[${a}; ${c})$ và $B=[${b}; ${d}]$. Tập hợp $A\OP B$ là`.replace('OP', op), right, [`[${b}; ${c})`, `[${a}; ${d}]`, `[${a}; ${b})`, `[${c}; ${d}]`, `(${b}; ${c})`], op === 'cap' ? 'Lấy các phần tử thuộc cả hai tập hợp.' : 'Lấy các phần tử thuộc ít nhất một trong hai tập hợp.');
});
M.add('Phép toán tập hợp', 'short', 2, (r) => {
  const [both, x, y, none] = [r.int(3, 12), r.int(4, 15), r.int(4, 15), r.int(0, 6)];
  return short(T`Lớp 10A có $${both + x + y + none}$ học sinh, trong đó $${both + x}$ em thích Toán, $${both + y}$ em thích Văn và $${none}$ em không thích môn nào trong hai môn đó. Có bao nhiêu em thích cả hai môn?`, both, T`Số em thích ít nhất một môn: $${both + x + y}$. Số em thích cả hai: $${both + x}+${both + y}-${both + x + y}=${both}$.`);
});
M.add('Tập hợp', 'mcq', 1, (r) => {
  const n = r.int(3, 6);
  return mcqNum(r, T`Tập hợp có $${n}$ phần tử có bao nhiêu tập con?`, 2 ** n, [n * n, 2 * n, 2 ** (n - 1), 2 ** n - 1], T`Số tập con là $2^{${n}}$.`);
});
M.add('Phép toán tập hợp', 'tf', 2, (r) => {
  const [a, b, c, d] = r.distinct(4, -6, 9).sort((x, y) => x - y) as [number, number, number, number];
  const n = c - b + 1;
  return tf(r, T`Cho hai tập hợp $A=[${a}; ${c}]$ và $B=[${b}; ${d}]$.`, [
    [T`$A\cap B=[${b}; ${c}]$.`, T`$A\cap B=[${a}; ${d}]$.`, 'Phần chung của hai đoạn.'],
    [T`$A\cup B=[${a}; ${d}]$.`, T`$A\cup B=[${b}; ${c}]$.`, 'Hợp của hai đoạn có phần chung.'],
    [T`$A\setminus B=[${a}; ${b})$.`, T`$A\setminus B=[${a}; ${b}]$.`, T`$${b}\in B$ nên không thuộc $A\setminus B$.`],
    [T`$A\cap B$ chứa đúng $${n}$ số nguyên.`, T`$A\cap B$ chứa đúng $${n - 1}$ số nguyên.`, T`Từ $${b}$ đến $${c}$ có $${n}$ số nguyên.`],
  ]);
});

// ==================== Hệ bất phương trình, quy hoạch tuyến tính ====================
const O = topic('Bất phương trình bậc nhất hai ẩn và tối ưu tuyến tính');
O.add('Miền nghiệm', 'mcq', 1, (r) => {
  const [a, b] = [r.nz(-4, 4), r.nz(-4, 4)];
  const c = r.int(-6, 6);
  const pts = Array.from({ length: 40 }, () => [r.int(-5, 5), r.int(-5, 5)] as const);
  const inn = pts.find(([x, y]) => a * x + b * y < c);
  const out = [...new Set(pts.filter(([x, y]) => a * x + b * y > c).map((p) => `(${p[0]}; ${p[1]})`))];
  retryIf(!inn || out.length < 3);
  return mcq(r, T`Điểm nào dưới đây thuộc miền nghiệm của bất phương trình $${sum([[a, 'x'], [b, 'y']])}<${c}$?`, `(${inn![0]}; ${inn![1]})`, out.slice(0, 3), T`Thay toạ độ: $${a * inn![0] + b * inn![1]}<${c}$.`);
});
/** max px+qy với ax+by<=m, cx+dy<=n, x,y>=0 */
const lp = (r: Rng) => {
  const [a, b, c, d] = [r.int(1, 4), r.int(1, 4), r.int(1, 4), r.int(1, 4)];
  const det = a * d - b * c;
  retryIf(det === 0);
  const [x0, y0] = [r.int(2, 12), r.int(2, 12)];
  const [m, n] = [a * x0 + b * y0, c * x0 + d * y0];
  const [p, q] = [r.int(1, 9), r.int(1, 9)];
  const V: [number, number][] = [[0, 0], [Math.min(m / a, n / c), 0], [0, Math.min(m / b, n / d)], [x0, y0]];
  const vals = V.map(([x, y]) => p * x + q * y);
  const max = Math.max(...vals);
  // Đỉnh tối ưu phải là giao điểm nguyên và duy nhất
  retryIf(vals[3] !== max || vals.filter((v) => v === max).length > 1);
  let brute = 0;
  for (let x = 0; x <= 60; x++) for (let y = 0; y <= 60; y++) if (a * x + b * y <= m && c * x + d * y <= n) brute = Math.max(brute, p * x + q * y);
  return { a, b, c, d, m, n, p, q, x0, y0, max, ok: brute === max, V };
};
O.add('Bài toán tối ưu', 'short', 3, (r) => {
  const s = lp(r);
  return short(T`Một xưởng làm hai loại sản phẩm I và II. Mỗi sản phẩm I cần $${s.a}$ kg nguyên liệu và $${s.c}$ giờ công; mỗi sản phẩm II cần $${s.b}$ kg nguyên liệu và $${s.d}$ giờ công. Xưởng có $${s.m}$ kg nguyên liệu và $${s.n}$ giờ công. Mỗi sản phẩm I lãi $${s.p}$ trăm nghìn đồng, mỗi sản phẩm II lãi $${s.q}$ trăm nghìn đồng. Lãi lớn nhất là bao nhiêu trăm nghìn đồng?`, s.max, T`Gọi $x$, $y$ là số sản phẩm mỗi loại: $${sum([[s.a, 'x'], [s.b, 'y']])}\le ${s.m}$, $${sum([[s.c, 'x'], [s.d, 'y']])}\le ${s.n}$, $x,y\ge0$. $F=${sum([[s.p, 'x'], [s.q, 'y']])}$ đạt giá trị lớn nhất tại đỉnh $(${s.x0}; ${s.y0})$ của miền nghiệm.`, s.ok);
});
O.add('Bài toán tối ưu', 'mcq', 2, (r) => {
  const s = lp(r);
  return mcqNum(r, T`Giá trị lớn nhất của $F=${sum([[s.p, 'x'], [s.q, 'y']])}$ trên miền xác định bởi $${sum([[s.a, 'x'], [s.b, 'y']])}\le ${s.m}$, $${sum([[s.c, 'x'], [s.d, 'y']])}\le ${s.n}$, $x\ge0$, $y\ge0$ bằng`, s.max, [s.p * s.x0, s.q * s.y0, s.max + s.p, s.max - s.q], T`Miền nghiệm là tứ giác có một đỉnh là $(${s.x0}; ${s.y0})$; tính $F$ tại các đỉnh, giá trị lớn nhất là $${s.max}$.`, s.ok);
});
O.add('Bài toán tối ưu', 'tf', 3, (r) => {
  const s = lp(r);
  return tf(r, T`Cho hệ bất phương trình $${sum([[s.a, 'x'], [s.b, 'y']])}\le ${s.m}$, $${sum([[s.c, 'x'], [s.d, 'y']])}\le ${s.n}$, $x\ge0$, $y\ge0$ và biểu thức $F=${sum([[s.p, 'x'], [s.q, 'y']])}$.`, [
    [T`Điểm $(0; 0)$ thuộc miền nghiệm.`, T`Điểm $(0; 0)$ không thuộc miền nghiệm.`, T`$0\le ${s.m}$ và $0\le ${s.n}$.`],
    [T`Điểm $(${s.x0}; ${s.y0})$ là một đỉnh của miền nghiệm.`, T`Điểm $(${s.x0 + 1}; ${s.y0})$ là một đỉnh của miền nghiệm.`, T`$(${s.x0}; ${s.y0})$ là giao điểm của hai đường thẳng biên.`],
    [T`Tại điểm $(${s.x0}; ${s.y0})$, $F=${s.max}$.`, T`Tại điểm $(${s.x0}; ${s.y0})$, $F=${s.max + s.q}$.`, T`$${s.p}\cdot ${s.x0}+${s.q}\cdot ${s.y0}=${s.max}$.`],
    [T`Giá trị lớn nhất của $F$ trên miền nghiệm là $${s.max}$.`, T`Giá trị lớn nhất của $F$ trên miền nghiệm là $${s.max + s.p + s.q}$.`, 'So sánh giá trị của $F$ tại các đỉnh.'],
  ], s.ok);
});

export const ALGEBRA = [...E.list, ...F.list, ...G.list, ...Q.list, ...B.list, ...M.list, ...O.list];
