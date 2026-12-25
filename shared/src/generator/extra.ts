// Vectơ phẳng (lớp 10) và các chuyên đề: hệ ba ẩn, phép biến hình, lí thuyết đồ thị.
import { comb, mcq, mcqNum, near, num, par, pt, retryIf, short, sum, tf, topic, type Rng } from './core';

const T = String.raw;

// ==================== Vectơ trong mặt phẳng ====================
const V = topic('Vectơ trong mặt phẳng');
const v2 = (r: Rng): [number, number] => {
  const v: [number, number] = [r.int(-6, 6), r.int(-6, 6)];
  retryIf(!v[0] && !v[1]);
  return v;
};
V.add('Toạ độ của vectơ', 'mcq', 1, (r) => {
  const [a, b, k, m] = [v2(r), v2(r), r.int(2, 4), r.nz(-3, 3)];
  const w = [k * a[0] + m * b[0], k * a[1] + m * b[1]] as const;
  return mcq(r, T`Trong mặt phẳng $Oxy$, cho $\vec a=${pt(...a)}$ và $\vec b=${pt(...b)}$. Toạ độ của vectơ $${sum([[k, T`\vec a`], [m, T`\vec b`]])}$ là`, pt(...w), [pt(w[0], -w[1]), pt(k * a[0] - m * b[0], k * a[1] - m * b[1]), pt(w[0] + 1, w[1]), pt(w[1], w[0]), pt(w[0], w[1] - 2)], T`Tính theo từng toạ độ: hoành độ $${w[0]}$, tung độ $${w[1]}$.`);
});
V.add('Tích vô hướng', 'mcq', 1, (r) => {
  const [a, b] = [v2(r), v2(r)];
  const d = a[0] * b[0] + a[1] * b[1];
  return mcqNum(r, T`Trong mặt phẳng $Oxy$, tích vô hướng của $\vec a=${pt(...a)}$ và $\vec b=${pt(...b)}$ bằng`, d, [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0], -d], T`$\vec a\cdot\vec b=${par(a[0])}\cdot ${par(b[0])}+${par(a[1])}\cdot ${par(b[1])}=${d}$.`);
});
V.add('Tích vô hướng', 'short', 2, (r) => {
  const [p, q] = [r.int(2, 9), r.int(2, 9)];
  const deg = r.pick([60, 120]);
  const s = deg === 60 ? 1 : -1;
  const [m, n] = [r.int(2, 4), r.nz(-3, 3)];
  // a·(m a + n b)
  const v = m * p * p + (n * p * q * s) / 2;
  return short(T`Cho hai vectơ $\vec a$, $\vec b$ có $|\vec a|=${p}$, $|\vec b|=${q}$ và góc giữa chúng bằng $${deg}^\circ$. Tính $\vec a\cdot(${sum([[m, T`\vec a`], [n, T`\vec b`]])})$.`, v, T`$\vec a\cdot\vec a=${p * p}$, $\vec a\cdot\vec b=${p}\cdot ${q}\cdot\cos ${deg}^\circ=${num((p * q * s) / 2)}$. Biểu thức bằng $${m}\cdot ${p * p}+${par(n)}\cdot ${par((p * q * s) / 2)}$.`, near(p * (m * p + n * q * Math.cos((deg * Math.PI) / 180)), v));
});
V.add('Bài toán thực tế', 'short', 3, (r) => {
  const [a, b] = r.pick([[3, 4], [5, 12], [8, 6], [15, 8], [20, 21], [7, 24], [9, 40], [12, 16]] as const);
  const k = r.int(1, 5);
  return short(T`Hai lực có độ lớn $${a * k}$ N và $${b * k}$ N cùng tác dụng lên một vật theo hai phương vuông góc với nhau. Độ lớn của hợp lực là bao nhiêu niutơn?`, k * Math.hypot(a, b), T`$F=\sqrt{${a * k}^2+${b * k}^2}$.`);
});
V.add('Toạ độ của vectơ', 'tf', 2, (r) => {
  const [A, B, C] = [v2(r), v2(r), v2(r)];
  const [ab, ac] = [[B[0] - A[0], B[1] - A[1]] as const, [C[0] - A[0], C[1] - A[1]] as const];
  const [det, d] = [ab[0] * ac[1] - ab[1] * ac[0], ab[0] * ac[0] + ab[1] * ac[1]];
  retryIf(!det);
  const D = [A[0] + C[0] - B[0], A[1] + C[1] - B[1]] as const;
  return tf(r, T`Trong mặt phẳng $Oxy$, cho ba điểm $A${pt(...A)}$, $B${pt(...B)}$, $C${pt(...C)}$.`, [
    [T`$\overrightarrow{AB}=${pt(...ab)}$.`, T`$\overrightarrow{AB}=${pt(-ab[0], -ab[1])}$.`, 'Lấy toạ độ điểm cuối trừ toạ độ điểm đầu.'],
    [T`$\overrightarrow{AB}\cdot\overrightarrow{AC}=${d}$.`, T`$\overrightarrow{AB}\cdot\overrightarrow{AC}=${d + 2}$.`, T`$\overrightarrow{AC}=${pt(...ac)}$, tích vô hướng bằng $${d}$.`],
    [T`Diện tích tam giác $ABC$ bằng $${num(Math.abs(det) / 2)}$.`, T`Diện tích tam giác $ABC$ bằng $${num(Math.abs(det))}$.`, T`$S=\dfrac12|x_1y_2-x_2y_1|=${num(Math.abs(det) / 2)}$ với $\overrightarrow{AB}=(x_1; y_1)$, $\overrightarrow{AC}=(x_2; y_2)$.`],
    [T`Tứ giác $ABCD$ là hình bình hành khi $D${pt(...D)}$.`, T`Tứ giác $ABCD$ là hình bình hành khi $D${pt(D[0] + 1, D[1])}$.`, T`$\overrightarrow{AD}=\overrightarrow{BC}$ suy ra $D${pt(...D)}$.`],
  ], near(Math.sqrt((ab[0] ** 2 + ab[1] ** 2) * (ac[0] ** 2 + ac[1] ** 2) - d * d), Math.abs(det)));
});

// ==================== Hệ phương trình bậc nhất ba ẩn ====================
const H = topic('Hệ phương trình bậc nhất ba ẩn');
type M3 = [number, number, number][];
const det3 = (m: M3) => m[0]![0] * (m[1]![1] * m[2]![2] - m[1]![2] * m[2]![1]) - m[0]![1] * (m[1]![0] * m[2]![2] - m[1]![2] * m[2]![0]) + m[0]![2] * (m[1]![0] * m[2]![1] - m[1]![1] * m[2]![0]);
const sys = (r: Rng) => {
  const m = Array.from({ length: 3 }, () => [r.int(-3, 4), r.int(-3, 4), r.int(-3, 4)]) as M3;
  retryIf(!det3(m) || m.some((l) => l.filter(Boolean).length < 2));
  const x = [r.int(-4, 5), r.int(-4, 5), r.int(-4, 5)] as [number, number, number];
  const b = m.map((l) => l[0] * x[0] + l[1] * x[1] + l[2] * x[2]);
  // Quy tắc Cramer phải trả lại đúng nghiệm đã chọn
  const back = [0, 1, 2].map((j) => det3(m.map((l, i) => l.map((v, k) => (k === j ? b[i]! : v)) as [number, number, number])) / det3(m));
  return { m, x, b, ok: back.every((v, i) => near(v, x[i]!)), show: T`\begin{cases}${m.map((l, i) => `${sum([[l[0], 'x'], [l[1], 'y'], [l[2], 'z']])}=${b[i]}`).join(T`\\ `)}\end{cases}` };
};
H.add('Giải hệ phương trình', 'mcq', 1, (r) => {
  const s = sys(r);
  const [x, y, z] = s.x;
  return mcq(r, T`Nghiệm của hệ phương trình $${s.show}$ là`, pt(x, y, z), [pt(x + 1, y, z), pt(x, y - 1, z), pt(x, y, z + 1), pt(x + 1, y - 1, z), pt(-x || 1, y, z)], T`Khử dần các ẩn, hoặc thay từng bộ số vào hệ: $(x; y; z)=${pt(x, y, z)}$ thoả mãn cả ba phương trình.`, s.ok);
});
H.add('Giải hệ phương trình', 'short', 2, (r) => {
  const s = sys(r);
  const [p, q, t] = [1, r.int(2, 4), r.nz(-3, 3)];
  return short(T`Gọi $(x; y; z)$ là nghiệm của hệ phương trình $${s.show}$. Tính $${sum([[p, 'x'], [q, 'y'], [t, 'z']])}$.`, p * s.x[0] + q * s.x[1] + t * s.x[2], T`Giải hệ được $(x; y; z)=${pt(...s.x)}$.`, s.ok);
});
H.add('Bài toán thực tế', 'short', 3, (r) => {
  const [x, y, z] = [r.int(5, 20), r.int(5, 20), r.int(5, 20)];
  retryIf(x === y || y === z || x === z);
  const L: M3 = [[r.int(1, 3), r.int(1, 3), r.int(1, 3)], [r.int(1, 4), r.int(1, 4), r.int(1, 4)], [r.int(1, 4), r.int(1, 4), r.int(1, 4)]];
  retryIf(!det3(L));
  const c = L.map((l) => l[0] * x + l[1] * y + l[2] * z);
  const who = ['An', 'Bình', 'Chi'];
  return short(T`${L.map((l, i) => T`Bạn ${who[i]} mua $${l[0]}$ quyển vở, $${l[1]}$ cái bút và $${l[2]}$ cái thước hết $${c[i]}$ nghìn đồng.`).join(' ')} Mỗi quyển vở, mỗi cái bút và mỗi cái thước cùng loại có giá như nhau. Tính tổng số tiền (nghìn đồng) khi mua một quyển vở, một cái bút và một cái thước.`, x + y + z, T`Gọi giá mỗi loại là $x$, $y$, $z$ (nghìn đồng), lập hệ ba phương trình, giải được $x=${x}$, $y=${y}$, $z=${z}$.`);
});
H.add('Giải hệ phương trình', 'tf', 2, (r) => {
  const s = sys(r);
  const [x, y, z] = s.x;
  return tf(r, T`Cho hệ phương trình $${s.show}$ có nghiệm duy nhất $(x_0; y_0; z_0)$.`, [
    [T`$x_0=${x}$.`, T`$x_0=${x + 1}$.`, T`Nghiệm của hệ là $${pt(x, y, z)}$.`],
    [T`$y_0=${y}$.`, T`$y_0=${y - 1}$.`, T`Nghiệm của hệ là $${pt(x, y, z)}$.`],
    [T`$x_0+y_0+z_0=${x + y + z}$.`, T`$x_0+y_0+z_0=${x + y + z + 2}$.`, T`Cộng ba thành phần của nghiệm.`],
    [T`Bộ số $${pt(x, y, z)}$ thoả mãn cả ba phương trình của hệ.`, T`Bộ số $${pt(x, y, z + 1)}$ thoả mãn cả ba phương trình của hệ.`, T`Hệ có nghiệm duy nhất $${pt(x, y, z)}$.`],
  ], s.ok);
});

// ==================== Phép biến hình ====================
const B = topic('Phép biến hình trong mặt phẳng');
B.add('Phép tịnh tiến', 'mcq', 1, (r) => {
  const [M, v] = [v2(r), v2(r)];
  const R = [M[0] + v[0], M[1] + v[1]] as const;
  return mcq(r, T`Trong mặt phẳng $Oxy$, phép tịnh tiến theo $\vec v=${pt(...v)}$ biến điểm $M${pt(...M)}$ thành điểm có toạ độ`, pt(...R), [pt(M[0] - v[0], M[1] - v[1]), pt(v[0] - M[0], v[1] - M[1]), pt(R[0], M[1] - v[1]), pt(R[0] + 1, R[1]), pt(R[0], R[1] + 1)], T`$x'=x+a$, $y'=y+b$ với $\vec v=(a; b)$.`);
});
B.add('Phép đối xứng, phép quay', 'mcq', 1, (r) => {
  const M = v2(r);
  const [x, y] = M;
  retryIf(!x || !y || Math.abs(x) === Math.abs(y));
  const [name, R, why] = r.pick([
    [T`phép đối xứng trục $Ox$`, [x, -y], T`Đối xứng qua $Ox$: giữ hoành độ, đổi dấu tung độ.`],
    [T`phép đối xứng trục $Oy$`, [-x, y], T`Đối xứng qua $Oy$: đổi dấu hoành độ, giữ tung độ.`],
    [T`phép đối xứng tâm $O$`, [-x, -y], T`Đối xứng qua $O$: đổi dấu cả hai toạ độ.`],
    [T`phép quay tâm $O$ góc $90^\circ$`, [-y, x], T`Quay tâm $O$ góc $90^\circ$: $(x; y)$ thành $(-y; x)$.`],
    [T`phép quay tâm $O$ góc $-90^\circ$`, [y, -x], T`Quay tâm $O$ góc $-90^\circ$: $(x; y)$ thành $(y; -x)$.`],
  ] as [string, [number, number], string][]);
  return mcq(r, T`Trong mặt phẳng $Oxy$, ${name} biến điểm $M${pt(x, y)}$ thành điểm có toạ độ`, pt(...R), [pt(x, -y), pt(-x, y), pt(-x, -y), pt(-y, x), pt(y, -x)], why);
});
B.add('Phép vị tự', 'short', 2, (r) => {
  const [I, M, k] = [v2(r), v2(r), r.pick([-3, -2, 2, 3, 4])];
  const R = [I[0] + k * (M[0] - I[0]), I[1] + k * (M[1] - I[1])] as const;
  return short(T`Trong mặt phẳng $Oxy$, phép vị tự tâm $I${pt(...I)}$ tỉ số $${k}$ biến điểm $M${pt(...M)}$ thành điểm $M'(a; b)$. Tính $a+b$.`, R[0] + R[1], T`$\overrightarrow{IM'}=${k}\overrightarrow{IM}$ nên $M'${pt(...R)}$.`);
});
B.add('Phép vị tự', 'short', 3, (r) => {
  const [R, k, S] = [r.int(2, 9), r.pick([2, 3, 4, 5]), r.int(3, 20)];
  const area = r.pick([true, false]);
  return area
    ? short(T`Phép vị tự tỉ số $${-k}$ biến tam giác $ABC$ có diện tích $${S}$ thành tam giác $A'B'C'$. Tính diện tích tam giác $A'B'C'$.`, S * k * k, T`Diện tích nhân với $k^2=${k * k}$.`)
    : short(T`Phép đồng dạng tỉ số $${k}$ biến đường tròn bán kính $${R}$ thành đường tròn có bán kính bằng bao nhiêu?`, k * R, T`$R'=kR=${k}\cdot ${R}$.`);
});
B.add('Phép tịnh tiến', 'tf', 2, (r) => {
  const [I, v, R, k] = [v2(r), v2(r), r.int(2, 6), r.int(2, 4)];
  const J = [I[0] + v[0], I[1] + v[1]] as const;
  return tf(r, T`Trong mặt phẳng $Oxy$, cho đường tròn $(C)$ tâm $I${pt(...I)}$, bán kính $${R}$. Gọi $(C')$ là ảnh của $(C)$ qua phép tịnh tiến theo $\vec v=${pt(...v)}$ và $(C'')$ là ảnh của $(C)$ qua phép vị tự tâm $O$ tỉ số $${k}$.`, [
    [T`Tâm của $(C')$ là $${pt(...J)}$.`, T`Tâm của $(C')$ là $${pt(I[0] - v[0], I[1] - v[1])}$.`, T`Cộng toạ độ tâm với $\vec v$.`],
    [T`Bán kính của $(C')$ bằng $${R}$.`, T`Bán kính của $(C')$ bằng $${R + 1}$.`, 'Phép tịnh tiến giữ nguyên khoảng cách.'],
    [T`Tâm của $(C'')$ là $${pt(k * I[0], k * I[1])}$.`, T`Tâm của $(C'')$ là $${pt(k + I[0], k + I[1])}$.`, T`Nhân toạ độ tâm với $${k}$.`],
    [T`Bán kính của $(C'')$ bằng $${k * R}$.`, T`Bán kính của $(C'')$ bằng $${R}$.`, T`Bán kính nhân với $${k}$.`],
  ]);
});

// ==================== Lí thuyết đồ thị ====================
const D = topic('Lí thuyết đồ thị');
D.add('Bậc của đỉnh', 'mcq', 1, (r) => {
  const n = r.int(4, 8);
  const d = Array.from({ length: n }, () => r.int(1, 4));
  const s = d.reduce((a, b) => a + b, 0);
  retryIf(s % 2 === 1 || d.some((x) => x >= n) || s / 2 > comb(n, 2) || !graphical(d));
  return mcqNum(r, T`Một đồ thị có $${n}$ đỉnh với bậc lần lượt là ${d.map((x) => `$${x}$`).join('; ')}. Số cạnh của đồ thị là`, s / 2, [s, n, s / 2 + 1, s / 2 - 1], T`Tổng bậc các đỉnh bằng hai lần số cạnh: $${s}=2m$.`);
});
/** Định lí Havel, Hakimi: có đồ thị đơn nhận dãy bậc này không */
const graphical = (deg: number[]): boolean => {
  const l = [...deg].sort((a, b) => b - a);
  const k = l.shift();
  if (!k) return l.every((x) => !x);
  if (k > l.length) return false;
  for (let i = 0; i < k; i++) if (--l[i]! < 0) return false;
  return graphical(l);
};
D.add('Đồ thị đầy đủ', 'mcq', 1, (r) => {
  const n = r.int(5, 30);
  return mcqNum(r, T`Đồ thị đầy đủ có $${n}$ đỉnh có bao nhiêu cạnh?`, comb(n, 2), [n * (n - 1), n, comb(n + 1, 2), 2 * n], T`Mỗi cặp đỉnh nối với nhau bằng đúng một cạnh: $C_{${n}}^2=${comb(n, 2)}$.`);
});
D.add('Đồ thị đầy đủ', 'short', 2, (r) => {
  const [n, t] = [r.int(6, 20), r.int(1, 2)];
  return short(T`Một giải đấu có $${n}$ đội, hai đội bất kì gặp nhau đúng $${t}$ trận. Giải đấu có tất cả bao nhiêu trận?`, t * comb(n, 2), T`Coi mỗi đội là một đỉnh, mỗi cặp đấu là một cạnh: $${t === 1 ? '' : T`2\cdot`} C_{${n}}^2=${t * comb(n, 2)}$.`, comb(n, 2) === (n * (n - 1)) / 2);
});
D.add('Đường đi ngắn nhất', 'short', 3, (r) => {
  const N = 'ABCDEF';
  const E: [number, number, number][] = [[0, 1, 0], [0, 2, 0], [1, 2, 0], [1, 3, 0], [2, 3, 0], [2, 4, 0], [3, 4, 0], [3, 5, 0], [4, 5, 0]].map(([a, b]) => [a!, b!, r.int(2, 12)]);
  // Bellman, Ford và duyệt hết đường đi phải cho cùng kết quả
  const d = [0, 99, 99, 99, 99, 99];
  for (let k = 0; k < 6; k++) for (const [a, b, w] of E) [d[b], d[a]] = [Math.min(d[b]!, d[a]! + w), Math.min(d[a]!, d[b]! + w)];
  const all: [number, string][] = [];
  const go = (v: number, seen: string, len: number) => {
    if (v === 5) return void all.push([len, seen]);
    for (const [a, b, w] of E) for (const [p, q] of [[a, b], [b, a]] as const) if (p === v && !seen.includes(N[q]!)) go(q, seen + N[q], len + w);
  };
  go(0, 'A', 0);
  all.sort((x, y) => x[0] - y[0]);
  retryIf(all[0]![0] === all[1]![0]);
  return short(T`Mạng lưới đường nối sáu địa điểm $A$, $B$, $C$, $D$, $E$, $F$ có độ dài (km) như sau: ${E.map(([a, b, w]) => `$${N[a]}${N[b]}=${w}$`).join('; ')}. Độ dài đường đi ngắn nhất từ $A$ đến $F$ là bao nhiêu kilômét?`, d[5]!, T`Đường đi ngắn nhất là $${all[0]![1].split('').join(T`\to `)}$, dài $${d[5]}$ km.`, all[0]![0] === d[5]);
});
D.add('Đường đi Euler', 'tf', 2, (r) => {
  const n = r.int(4, 20);
  const euler = n % 2 === 1;
  return tf(r, T`Cho đồ thị đầy đủ $K_{${n}}$ có $${n}$ đỉnh.`, [
    [T`Mỗi đỉnh có bậc $${n - 1}$.`, T`Mỗi đỉnh có bậc $${n}$.`, 'Mỗi đỉnh kề với mọi đỉnh còn lại.'],
    [T`Đồ thị có $${comb(n, 2)}$ cạnh.`, T`Đồ thị có $${n * (n - 1)}$ cạnh.`, T`$C_{${n}}^2=${comb(n, 2)}$.`],
    [euler ? 'Đồ thị có chu trình Euler.' : 'Đồ thị không có chu trình Euler.', euler ? 'Đồ thị không có chu trình Euler.' : 'Đồ thị có chu trình Euler.', T`Đồ thị liên thông có chu trình Euler khi mọi đỉnh có bậc chẵn; ở đây bậc là $${n - 1}$.`],
    ['Đồ thị có chu trình Hamilton.', 'Đồ thị không có chu trình Hamilton.', 'Hai đỉnh bất kì kề nhau nên đi lần lượt qua các đỉnh rồi về đỉnh đầu được một chu trình Hamilton.'],
  ]);
});

export const EXTRA = [...V.list, ...H.list, ...B.list, ...D.list];
