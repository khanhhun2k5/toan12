// Tổ hợp, xác suất, biến ngẫu nhiên và thống kê (lớp 10, 11, 12).
import { comb, fact, frac, mcq, mcqNum, near, num, retryIf, short, table, tf, topic, type Rng } from './core';

const T = String.raw;
const total = (l: number[]) => l.reduce((s, x) => s + x, 0);

// ==================== Đại số tổ hợp ====================
const C = topic('Đại số tổ hợp');
C.add('Hoán vị, chỉnh hợp, tổ hợp', 'mcq', 1, (r) => {
  const [n, k] = [r.int(6, 12), r.int(2, 4)];
  const order = r.pick([true, false]);
  const [c, a] = [comb(n, k), comb(n, k) * fact(k)];
  return mcqNum(r, order ? T`Có bao nhiêu cách chọn $${k}$ học sinh từ $${n}$ học sinh rồi xếp thành một hàng ngang?` : T`Có bao nhiêu cách chọn $${k}$ học sinh từ $${n}$ học sinh?`, order ? a : c, [order ? c : a, n ** k, n * k, comb(n, k - 1)], order ? T`$A_{${n}}^{${k}}=${num(a)}$.` : T`$C_{${n}}^{${k}}=${num(c)}$.`, order ? near(Array.from({ length: k }, (_, i) => n - i).reduce((s, x) => s * x, 1), a) : comb(n, n - k) === c);
});
C.add('Quy tắc đếm', 'mcq', 1, (r) => {
  const [a, b, c] = [r.int(3, 9), r.int(3, 9), r.int(2, 6)];
  return mcqNum(r, T`Bạn Nam có $${a}$ áo sơ mi, $${b}$ quần và $${c}$ đôi giày. Có bao nhiêu cách chọn một bộ gồm một áo, một quần và một đôi giày?`, a * b * c, [a + b + c, a * b + c, a * b, (a + b) * c], T`Theo quy tắc nhân: $${a}\cdot ${b}\cdot ${c}$.`);
});
C.add('Quy tắc đếm', 'short', 2, (r) => {
  const n = r.int(5, 9);
  const k = r.int(3, 4);
  const v = Array.from({ length: k }, (_, i) => n - i).reduce((s, x) => s * x, 1);
  return short(T`Từ các chữ số $1, 2, \ldots, ${n}$ lập được bao nhiêu số tự nhiên có $${k}$ chữ số đôi một khác nhau?`, v, T`$A_{${n}}^{${k}}=${num(v)}$.`, v === fact(n) / fact(n - k));
});
C.add('Hoán vị, chỉnh hợp, tổ hợp', 'short', 3, (r) => {
  const [a, b, k] = [r.int(4, 7), r.int(3, 6), r.int(3, 4)];
  const v = comb(a + b, k) - comb(a, k);
  let brute = 0;
  for (let i = 1; i <= k; i++) brute += comb(b, i) * comb(a, k - i);
  return short(T`Một tổ có $${a}$ nam và $${b}$ nữ. Có bao nhiêu cách chọn $${k}$ bạn sao cho có ít nhất một bạn nữ?`, v, T`$C_{${a + b}}^{${k}}-C_{${a}}^{${k}}=${comb(a + b, k)}-${comb(a, k)}$.`, brute === v);
});
C.add('Nhị thức Newton', 'mcq', 2, (r) => {
  const [n, a, k] = [r.int(4, 6), r.pick([2, 3, -2, -1]), r.int(1, 3)];
  const v = comb(n, k) * a ** (n - k);
  return mcqNum(r, T`Hệ số của $x^{${k}}$ trong khai triển $(x${a < 0 ? '-' : '+'}${Math.abs(a)})^{${n}}$ là`, v, [-v, comb(n, k), comb(n, k) * a ** k, comb(n, k + 1) * a ** (n - k - 1)], T`$C_{${n}}^{${k}}\cdot(${a})^{${n - k}}=${num(v)}$.`);
});
C.add('Hoán vị, chỉnh hợp, tổ hợp', 'tf', 2, (r) => {
  const [a, b] = [r.int(4, 7), r.int(3, 5)];
  const n = a + b;
  return tf(r, T`Một hộp có $${a}$ viên bi đỏ và $${b}$ viên bi xanh, các viên bi khác nhau. Lấy đồng thời 3 viên.`, [
    [T`Số cách lấy là $${comb(n, 3)}$.`, T`Số cách lấy là $${comb(n, 3) * 6}$.`, T`$C_{${n}}^3=${comb(n, 3)}$.`],
    [T`Số cách lấy được 3 viên bi đỏ là $${comb(a, 3)}$.`, T`Số cách lấy được 3 viên bi đỏ là $${3 * a}$.`, T`$C_{${a}}^3=${comb(a, 3)}$.`],
    [T`Số cách lấy được đúng 1 viên bi xanh là $${b * comb(a, 2)}$.`, T`Số cách lấy được đúng 1 viên bi xanh là $${b + comb(a, 2)}$.`, T`$C_{${b}}^1\cdot C_{${a}}^2=${b * comb(a, 2)}$.`],
    [T`Số cách lấy có đủ hai màu là $${comb(n, 3) - comb(a, 3) - comb(b, 3)}$.`, T`Số cách lấy có đủ hai màu là $${comb(n, 3) - comb(a, 3)}$.`, T`Lấy tất cả trừ các cách chỉ có một màu.`],
  ], b * comb(a, 2) + a * comb(b, 2) === comb(n, 3) - comb(a, 3) - comb(b, 3));
});

// ==================== Biến cố và xác suất ====================
const P = topic('Biến cố và xác suất');
P.add('Xác suất cổ điển', 'mcq', 1, (r) => {
  const s = r.int(3, 11);
  let n = 0;
  for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) if (i + j === s) n++;
  return mcq(r, T`Gieo đồng thời hai con xúc xắc cân đối. Xác suất để tổng số chấm bằng $${s}$ là`, frac(n, 36), [frac(n + 1, 36), frac(1, 11), frac(n, 12), frac(n, 18), frac(s, 36)], T`Có $${n}$ kết quả thuận lợi trong 36 kết quả.`, n === 6 - Math.abs(s - 7));
});
P.add('Xác suất cổ điển', 'short', 2, (r) => {
  const [a, b] = [r.int(3, 8), r.int(3, 8)];
  const p = (a * b) / comb(a + b, 2);
  return short(T`Một hộp có $${a}$ quả bóng trắng và $${b}$ quả bóng đen cùng kích thước. Lấy ngẫu nhiên đồng thời 2 quả. Tính xác suất để lấy được hai quả khác màu.`, p, T`$P=\dfrac{${a}\cdot ${b}}{C_{${a + b}}^2}=${frac(a * b, comb(a + b, 2))}$.`, near(1 - (comb(a, 2) + comb(b, 2)) / comb(a + b, 2), p), 2);
});
P.add('Quy tắc cộng, nhân xác suất', 'mcq', 2, (r) => {
  const [a, b] = [r.int(3, 9), r.int(3, 9)];
  const v = 1 - ((10 - a) * (10 - b)) / 100;
  return mcqNum(r, T`Hai xạ thủ độc lập cùng bắn vào một mục tiêu với xác suất trúng lần lượt là $0{,}${a}$ và $0{,}${b}$. Xác suất để có ít nhất một người bắn trúng là`, v, [(a * b) / 100, 1 - (a * b) / 100, ((10 - a) * (10 - b)) / 100, (a + b) / 20], T`$1-(1-0{,}${a})(1-0{,}${b})=${num(v)}$.`, near(a / 10 + b / 10 - (a * b) / 100, v));
});
P.add('Quy tắc cộng, nhân xác suất', 'short', 3, (r) => {
  const [a, b, c] = [r.int(5, 9) / 10, r.int(5, 9) / 10, r.int(5, 9) / 10];
  const v = a * b * (1 - c) + a * (1 - b) * c + (1 - a) * b * c;
  return short(T`Ba học sinh độc lập cùng giải một bài toán với xác suất giải được lần lượt là $${num(a)}$; $${num(b)}$; $${num(c)}$. Tính xác suất để có đúng hai học sinh giải được bài.`, v, T`$${num(a)}\cdot ${num(b)}\cdot ${num(1 - c)}+${num(a)}\cdot ${num(1 - b)}\cdot ${num(c)}+${num(1 - a)}\cdot ${num(b)}\cdot ${num(c)}=${num(v)}$.`, near(a * b + b * c + a * c - 3 * a * b * c, v), 2);
});
P.add('Quy tắc cộng, nhân xác suất', 'tf', 2, (r) => {
  const [a, b] = [r.int(3, 9) / 10, r.int(2, 8) / 10];
  retryIf(a === b);
  return tf(r, T`Cho hai biến cố độc lập $A$, $B$ với $P(A)=${num(a)}$ và $P(B)=${num(b)}$.`, [
    [T`$P(\overline A)=${num(1 - a)}$.`, T`$P(\overline A)=${num(1 - b)}$.`, T`$P(\overline A)=1-P(A)$.`],
    [T`$P(AB)=${num(a * b)}$.`, T`$P(AB)=${num(a + b)}$.`, T`Vì $A$, $B$ độc lập nên $P(AB)=P(A)P(B)$.`],
    [T`$P(A\cup B)=${num(a + b - a * b)}$.`, T`$P(A\cup B)=${num(a * b + 0.01)}$.`, T`$P(A\cup B)=P(A)+P(B)-P(AB)$.`],
    [T`$P(A\overline B)=${num(a * (1 - b))}$.`, T`$P(A\overline B)=${num((1 - a) * b)}$.`, T`$A$ và $\overline B$ cũng độc lập.`],
  ], near(1 - (1 - a) * (1 - b), a + b - a * b));
});

// ==================== Xác suất có điều kiện ====================
const D = topic('Xác suất có điều kiện');
D.add('Tính xác suất có điều kiện', 'mcq', 1, (r) => {
  const [b, ab] = [r.int(4, 9), r.int(1, 7)];
  retryIf(ab >= b);
  return mcq(r, T`Cho hai biến cố $A$, $B$ với $P(B)=0{,}${b}$ và $P(AB)=0{,}${ab}$. Xác suất $P(A\mid B)$ bằng`, frac(ab, b), [frac(ab * b, 100), frac(b, ab), frac(b - ab, 10), frac(ab, 10), frac(b - ab, b)], T`$P(A\mid B)=\dfrac{P(AB)}{P(B)}=\dfrac{0{,}${ab}}{0{,}${b}}$.`);
});
D.add('Tính xác suất có điều kiện', 'mcq', 2, (r) => {
  const [a, b, c, d] = [r.int(5, 20), r.int(5, 20), r.int(5, 20), r.int(5, 20)];
  return mcq(r, T`Một lớp có $${a + b}$ nam và $${c + d}$ nữ. Có $${a}$ nam và $${c}$ nữ tham gia câu lạc bộ Toán. Chọn ngẫu nhiên một học sinh, biết rằng em đó tham gia câu lạc bộ Toán. Xác suất để em đó là nam bằng`, frac(a, a + c), [frac(a, a + b), frac(a, a + b + c + d), frac(c, a + c), frac(a + c, a + b + c + d), frac(a + b, a + b + c + d)], T`Trong $${a + c}$ em tham gia câu lạc bộ có $${a}$ nam.`, near(a / (a + b + c + d) / ((a + c) / (a + b + c + d)), a / (a + c)));
});
D.add('Xác suất toàn phần', 'mcq', 2, (r) => {
  const [p, a, b] = [r.int(2, 8), r.int(1, 9), r.int(1, 9)];
  retryIf(a === b);
  const v = (p * a + (10 - p) * b) / 100;
  return mcqNum(r, T`Cho $P(B)=0{,}${p}$, $P(A\mid B)=0{,}${a}$ và $P(A\mid\overline B)=0{,}${b}$. Giá trị của $P(A)$ là`, v, [(p * b + (10 - p) * a) / 100, (p * a) / 100, (a + b) / 20, ((10 - p) * b) / 100], T`$P(A)=P(B)P(A\mid B)+P(\overline B)P(A\mid\overline B)=0{,}${p}\cdot0{,}${a}+0{,}${10 - p}\cdot0{,}${b}$.`);
});
D.add('Công thức Bayes', 'short', 3, (r) => {
  const [p, a, b] = [r.int(3, 7) * 10, r.int(1, 6), r.int(1, 6)];
  retryIf(a === b);
  const v = (p * a) / (p * a + (100 - p) * b);
  return short(T`Một nhà máy có hai dây chuyền. Dây chuyền I làm ra $${p}\%$ sản phẩm với tỉ lệ phế phẩm $${a}\%$, dây chuyền II làm ra $${100 - p}\%$ sản phẩm với tỉ lệ phế phẩm $${b}\%$. Chọn ngẫu nhiên một sản phẩm thì được phế phẩm. Tính xác suất để sản phẩm đó do dây chuyền I làm ra.`, v, T`Theo công thức Bayes: $\dfrac{${num(p / 100)}\cdot ${num(a / 100)}}{${num(p / 100)}\cdot ${num(a / 100)}+${num(1 - p / 100)}\cdot ${num(b / 100)}}=${frac(p * a, p * a + (100 - p) * b)}$.`, true, 2);
});
D.add('Công thức Bayes', 'short', 4, (r) => {
  const [p, se, sp] = [r.int(1, 10), r.int(90, 99), r.int(90, 99)];
  const [x, y] = [p * se, (100 - p) * (100 - sp)];
  return short(T`Một bệnh có tỉ lệ người mắc là $${p}\%$. Xét nghiệm cho kết quả dương tính với $${se}\%$ người mắc bệnh và cho kết quả âm tính với $${sp}\%$ người không mắc bệnh. Một người có kết quả dương tính. Tính xác suất để người đó thực sự mắc bệnh.`, x / (x + y), T`$P=\dfrac{${num(p / 100)}\cdot ${num(se / 100)}}{${num(p / 100)}\cdot ${num(se / 100)}+${num(1 - p / 100)}\cdot ${num(1 - sp / 100)}}$.`, true, 2);
});
D.add('Xác suất toàn phần', 'tf', 3, (r) => {
  const [a, b, c, d] = [r.int(3, 7), r.int(2, 6), r.int(2, 6), r.int(3, 7)];
  // hộp I: a đỏ b xanh; hộp II: c đỏ d xanh; chuyển 1 viên từ I sang II rồi lấy 1 viên từ II
  const [n1, n2] = [a + b, c + d + 1];
  const red = a * (c + 1) + b * c;
  retryIf(a * d === b * c || red * 2 === n1 * n2);
  return tf(r, T`Hộp I có $${a}$ bi đỏ, $${b}$ bi xanh; hộp II có $${c}$ bi đỏ, $${d}$ bi xanh. Lấy ngẫu nhiên một viên bi từ hộp I bỏ sang hộp II, rồi lấy ngẫu nhiên một viên bi từ hộp II. Gọi $B$ là biến cố viên bi chuyển sang có màu đỏ, $A$ là biến cố viên bi lấy ra từ hộp II có màu đỏ.`, [
    [T`$P(B)=${frac(a, n1)}$.`, T`$P(B)=${frac(a + 1, n1 + 1)}$.`, T`Hộp I có $${a}$ bi đỏ trong $${n1}$ viên.`],
    [T`$P(A\mid B)=${frac(c + 1, n2)}$.`, T`$P(A\mid B)=${frac(c, n2)}$.`, T`Khi đó hộp II có $${c + 1}$ bi đỏ trong $${n2}$ viên.`],
    [T`$P(A)=${frac(red, n1 * n2)}$.`, T`$P(A)=${frac(red + 1, n1 * n2)}$.`, T`$P(A)=${frac(a, n1)}\cdot ${frac(c + 1, n2)}+${frac(b, n1)}\cdot ${frac(c, n2)}$.`],
    [T`$P(B\mid A)=${frac(a * (c + 1), red)}$.`, T`$P(B\mid A)=${frac(a * (c + 1) + 1, red + 1)}$.`, T`$P(B\mid A)=\dfrac{P(B)P(A\mid B)}{P(A)}$.`],
  ]);
});

// ==================== Biến ngẫu nhiên rời rạc ====================
const X = topic('Biến ngẫu nhiên rời rạc');
const dist = (r: Rng) => {
  const w = [r.int(1, 4), r.int(1, 4), r.int(1, 4)];
  w.push(10 - total(w));
  retryIf(w[3]! < 1);
  const x = r.distinct(4, 0, 6).sort((a, b) => a - b);
  const e = total(x.map((v, i) => (v * w[i]!) / 10));
  return { w, x, e, v: total(x.map((v, i) => (v * v * w[i]!) / 10)) - e * e };
};
const law = (x: number[], p: (number | string)[]) => table(['$X$', '$P$'], x.map(String), p.map((v) => (typeof v === 'number' ? num(v / 10) : v)));
X.add('Bảng phân bố xác suất', 'mcq', 1, (r) => {
  const { w, x } = dist(r);
  const k = r.int(0, 3);
  return mcqNum(r, T`Biến ngẫu nhiên rời rạc $X$ có bảng phân bố xác suất: ${law(x, w.map((v, i) => (i === k ? 'a' : v)))} Giá trị của $a$ là`, w[k]! / 10, [(w[k]! + 1) / 10, 1 - w[k]! / 10, (w[k]! + 2) / 10, w[k]! / 20], T`Tổng các xác suất bằng 1.`);
});
X.add('Kì vọng, phương sai', 'short', 2, (r) => {
  const { w, x, e } = dist(r);
  return short(T`Biến ngẫu nhiên rời rạc $X$ có bảng phân bố xác suất: ${law(x, w)} Tính kì vọng $E(X)$.`, e, T`$E(X)=${x.map((v, i) => `${v}\\cdot ${num(w[i]! / 10)}`).join('+')}=${num(e)}$.`);
});
X.add('Kì vọng, phương sai', 'short', 3, (r) => {
  const { w, x, e, v } = dist(r);
  return short(T`Biến ngẫu nhiên rời rạc $X$ có bảng phân bố xác suất: ${law(x, w)} Tính phương sai $V(X)$.`, v, T`$E(X)=${num(e)}$, $V(X)=E(X^2)-[E(X)]^2=${num(v)}$.`, near(total(x.map((a, i) => ((a - e) ** 2 * w[i]!) / 10)), v), 2);
});
X.add('Phân bố nhị thức', 'short', 3, (r) => {
  const [n, k, p] = [r.int(4, 8), r.int(2, 4), r.pick([0.2, 0.25, 0.3, 0.4, 0.5, 0.6])];
  const v = comb(n, k) * p ** k * (1 - p) ** (n - k);
  return short(T`Một xạ thủ bắn $${n}$ viên đạn vào bia, các lần bắn độc lập, xác suất trúng tâm của mỗi viên là $${num(p)}$. Tính xác suất để có chính xác $${k}$ viên trúng tâm.`, v, T`$P(X=${k})=C_{${n}}^{${k}}\cdot ${num(p)}^{${k}}\cdot ${num(1 - p)}^{${n - k}}$.`, near(total(Array.from({ length: n + 1 }, (_, i) => comb(n, i) * p ** i * (1 - p) ** (n - i))), 1), 2);
});
X.add('Kì vọng, phương sai', 'tf', 2, (r) => {
  const { w, x, e, v } = dist(r);
  return tf(r, T`Biến ngẫu nhiên rời rạc $X$ có bảng phân bố xác suất: ${law(x, w)}`, [
    [T`$P(X=${x[1]})=${num(w[1]! / 10)}$.`, T`$P(X=${x[1]})=${num((w[1]! + 1) / 10)}$.`, 'Đọc trong bảng.'],
    [T`$P(X\ge ${x[2]})=${num((w[2]! + w[3]!) / 10)}$.`, T`$P(X\ge ${x[2]})=${num(w[3]! / 10)}$.`, T`Cộng xác suất tại $${x[2]}$ và $${x[3]}$.`],
    [T`$E(X)=${num(e)}$.`, T`$E(X)=${num(total(x) / 4 === e ? e + 0.1 : total(x) / 4)}$.`, T`$E(X)=\sum x_ip_i=${num(e)}$.`],
    [T`$V(X)=${num(v)}$.`, T`$V(X)=${num(v + e * e)}$.`, T`$V(X)=E(X^2)-[E(X)]^2=${num(v)}$.`],
  ]);
});

// ==================== Mẫu số liệu ghép nhóm ====================
const M = topic('Mẫu số liệu ghép nhóm');
const CTX = ['Thời gian tự học mỗi ngày (phút) của một nhóm học sinh', 'Chiều cao (cm) của một số cây giống', 'Cân nặng (kg) của một nhóm học sinh', 'Quãng đường chạy bộ (km) mỗi tháng của các thành viên một câu lạc bộ', 'Thời gian chờ xe buýt (phút) của một số hành khách'];
const grouped = (r: Rng) => {
  const k = r.int(4, 5);
  const [a, h] = [5 * r.int(0, 8), r.pick([2, 4, 5, 10])];
  const f = Array.from({ length: k }, () => r.int(2, 12));
  const n = total(f);
  const lo = f.map((_, i) => a + i * h);
  const mid = lo.map((x) => x + h / 2);
  const mean = total(mid.map((x, i) => x * f[i]!)) / n;
  const v = total(mid.map((x, i) => (x - mean) ** 2 * f[i]!)) / n;
  const q = (t: number) => {
    let c = 0;
    let i = 0;
    while (c + f[i]! < t * n) c += f[i++]!;
    return { i, c, value: lo[i]! + ((t * n - c) / f[i]!) * h };
  };
  const cls = lo.map((x) => `[${x}; ${x + h})`);
  return { k, a, h, f, n, lo, mid, mean, v, q, cls, text: `${r.pick(CTX)} được ghi lại trong bảng sau: ${table(['Nhóm', 'Tần số'], cls, f)}` };
};
/** Tính lại tứ phân vị bằng hàm phân phối tích luỹ tuyến tính từng khúc */
const quant = (g: ReturnType<typeof grouped>, t: number) => {
  let [lo, hi] = [g.a, g.a + g.k * g.h];
  const F = (x: number) => total(g.f.map((c, i) => c * Math.max(0, Math.min(1, (x - g.lo[i]!) / g.h))));
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (F(m) < t * g.n) lo = m;
    else hi = m;
  }
  return lo;
};
M.add('Khoảng biến thiên', 'mcq', 1, (r) => {
  const g = grouped(r);
  return mcqNum(r, T`${g.text} Khoảng biến thiên của mẫu số liệu ghép nhóm trên là`, g.k * g.h, [g.h, (g.k - 1) * g.h, Math.max(...g.f) - Math.min(...g.f), (g.k + 1) * g.h], T`$R=${g.a + g.k * g.h}-${g.a}=${g.k * g.h}$.`);
});
M.add('Tứ phân vị', 'mcq', 2, (r) => {
  const g = grouped(r);
  const w = r.pick([1, 3]);
  const q = g.q(w / 4);
  retryIf(q.c === (w * g.n) / 4 || q.c + g.f[q.i]! === (w * g.n) / 4);
  return mcq(r, T`${g.text} Nhóm chứa tứ phân vị thứ ${w === 1 ? 'nhất' : 'ba'} là`, g.cls[q.i]!, g.cls, T`$n=${g.n}$, $\dfrac{${w === 1 ? '' : 3}n}{4}=${num((w * g.n) / 4)}$. Cộng dồn tần số đến nhóm $${g.cls[q.i]}$ thì vượt giá trị này.`);
});
M.add('Tứ phân vị', 'short', 3, (r) => {
  const g = grouped(r);
  const [q1, q3] = [g.q(0.25), g.q(0.75)];
  return short(T`${g.text} Tính khoảng tứ phân vị của mẫu số liệu ghép nhóm trên.`, q3.value - q1.value, T`$n=${g.n}$. $Q_1=${g.lo[q1.i]}+\dfrac{${num(g.n / 4)}-${q1.c}}{${g.f[q1.i]}}\cdot ${g.h}\approx ${num(q1.value, 2)}$; $Q_3=${g.lo[q3.i]}+\dfrac{${num((3 * g.n) / 4)}-${q3.c}}{${g.f[q3.i]}}\cdot ${g.h}\approx ${num(q3.value, 2)}$. $\Delta_Q=Q_3-Q_1$.`, near(quant(g, 0.75) - quant(g, 0.25), q3.value - q1.value), 1);
});
M.add('Phương sai, độ lệch chuẩn', 'short', 2, (r) => {
  const g = grouped(r);
  return short(T`${g.text} Tính độ lệch chuẩn của mẫu số liệu ghép nhóm trên.`, Math.sqrt(g.v), T`Giá trị đại diện: ${g.mid.map((x) => `$${num(x)}$`).join('; ')}. $\overline x\approx ${num(g.mean, 2)}$, $s^2\approx ${num(g.v, 2)}$, $s=\sqrt{s^2}$.`, near(total(g.mid.map((x, i) => x * x * g.f[i]!)) / g.n - g.mean ** 2, g.v), 1);
});
M.add('Số trung bình', 'short', 1, (r) => {
  const g = grouped(r);
  return short(T`${g.text} Tính số trung bình của mẫu số liệu ghép nhóm trên.`, g.mean, T`$\overline x=\dfrac{${g.mid.map((x, i) => `${g.f[i]}\\cdot ${num(x)}`).join('+')}}{${g.n}}$.`, true, 1);
});
M.add('Các số đặc trưng', 'tf', 3, (r) => {
  const g = grouped(r);
  const q = g.q(0.5);
  const top = g.f.indexOf(Math.max(...g.f));
  retryIf(g.f.filter((x) => x === g.f[top]).length > 1 || q.c === g.n / 2 || q.c + g.f[q.i]! === g.n / 2);
  return tf(r, g.text, [
    [T`Cỡ mẫu là $n=${g.n}$.`, T`Cỡ mẫu là $n=${g.k}$.`, 'Cộng các tần số.'],
    [T`Khoảng biến thiên bằng $${g.k * g.h}$.`, T`Khoảng biến thiên bằng $${(g.k - 1) * g.h}$.`, T`$${g.a + g.k * g.h}-${g.a}$.`],
    [T`Nhóm chứa trung vị là $${g.cls[q.i]}$.`, T`Nhóm chứa trung vị là $${g.cls[q.i ? q.i - 1 : 1]}$.`, T`$\dfrac n2=${num(g.n / 2)}$.`],
    [T`Số trung bình (làm tròn đến hàng phần trăm) là $${num(g.mean, 2)}$.`, T`Số trung bình (làm tròn đến hàng phần trăm) là $${num(g.mean + g.h / 2, 2)}$.`, T`Dùng giá trị đại diện của mỗi nhóm.`],
  ]);
});

// ==================== Thống kê (lớp 10) ====================
const S = topic('Các số đặc trưng của mẫu số liệu');
const med = (l: number[]) => (l.length % 2 ? l[(l.length - 1) / 2]! : (l[l.length / 2 - 1]! + l[l.length / 2]!) / 2);
const sample = (r: Rng) => {
  const raw = Array.from({ length: r.int(7, 10) }, () => r.int(2, 15));
  const l = [...raw].sort((a, b) => a - b);
  const half = Math.floor(l.length / 2);
  const mean = total(l) / l.length;
  return { raw, l, q1: med(l.slice(0, half)), q2: med(l), q3: med(l.slice(-half)), mean, v: total(l.map((x) => (x - mean) ** 2)) / l.length, show: raw.map((x) => `$${x}$`).join('; ') };
};
S.add('Số trung bình, trung vị', 'mcq', 1, (r) => {
  const s = sample(r);
  return mcqNum(r, `Trung vị của mẫu số liệu ${s.show} là`, s.q2, [med(s.raw), s.q1, s.q3, s.q2 + 0.5], `Sắp xếp: ${s.l.map((x) => `$${x}$`).join('; ')}. Trung vị là giá trị ở giữa.`, s.l.filter((x) => x < s.q2).length <= s.l.length / 2);
});
S.add('Tứ phân vị', 'short', 2, (r) => {
  const s = sample(r);
  return short(`Tính khoảng tứ phân vị của mẫu số liệu ${s.show}.`, s.q3 - s.q1, T`Sắp xếp tăng dần: ${s.l.map((x) => `$${x}$`).join('; ')}. $Q_1=${num(s.q1)}$, $Q_3=${num(s.q3)}$.`);
});
S.add('Phương sai, độ lệch chuẩn', 'short', 2, (r) => {
  const s = sample(r);
  return short(`Tính độ lệch chuẩn của mẫu số liệu ${s.show}.`, Math.sqrt(s.v), T`$\overline x\approx ${num(s.mean, 2)}$, $s^2\approx ${num(s.v, 2)}$.`, near(total(s.l.map((x) => x * x)) / s.l.length - s.mean ** 2, s.v), 1);
});
S.add('Các số đặc trưng', 'tf', 2, (r) => {
  const s = sample(r);
  const R = s.l.at(-1)! - s.l[0]!;
  retryIf(s.q1 === s.q3);
  return tf(r, `Cho mẫu số liệu ${s.show}.`, [
    [T`Khoảng biến thiên bằng $${R}$.`, T`Khoảng biến thiên bằng $${R + 1}$.`, T`$${s.l.at(-1)}-${s.l[0]}$.`],
    [T`Trung vị bằng $${num(s.q2)}$.`, T`Trung vị bằng $${num(s.q2 + 1)}$.`, 'Sắp xếp rồi lấy giá trị ở giữa.'],
    [T`$Q_1=${num(s.q1)}$.`, T`$Q_1=${num(s.q3)}$.`, 'Trung vị của nửa dưới.'],
    [T`Tổng các số liệu bằng $${total(s.l)}$.`, T`Tổng các số liệu bằng $${total(s.l) + 2}$.`, 'Cộng các giá trị.'],
  ]);
});

export const DATA = [...C.list, ...P.list, ...D.list, ...X.list, ...M.list, ...S.list];
