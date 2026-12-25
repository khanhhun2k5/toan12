// Hình học: vectơ và toạ độ trong không gian, mặt phẳng, đường thẳng, mặt cầu (lớp 12); quan hệ vuông góc, thể tích (lớp 11);
// toạ độ phẳng, hệ thức lượng trong tam giác, vectơ (lớp 10).
import { cross, dot, frac, mcq, mcqNum, near, niceVec, num, par, plane, pt, retryIf, short, sphere, sqrt, sub, sum, tf, topic, vec, type V3 } from './core';

const T = String.raw;
const len2 = (v: number[]) => dot(v, v);
const zero = (v: number[]) => v.every((x) => x === 0);
const parallel = (a: V3, b: V3) => zero(cross(a, b));
const add3 = (a: V3, b: V3, k = 1): V3 => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
const OY = T`Trong không gian với hệ toạ độ $Oxyz$, `;
/** Phương trình tham số */
const param = (p: V3, u: V3) => T`\begin{cases}${(['x', 'y', 'z'] as const).map((v, i) => `${v}=${sum([[p[i]!, ''], [u[i]!, 't']])}`).join(T`\\ `)}\end{cases}`;

// ==================== Vectơ và hệ toạ độ trong không gian ====================
const V = topic('Vectơ và hệ toạ độ trong không gian');
V.add('Toạ độ của vectơ', 'mcq', 1, (r) => {
  const [a, b] = [vec(r), vec(r)];
  const d = sub(b, a);
  retryIf(zero(d));
  return mcq(r, OY + T`cho hai điểm $A${pt(...a)}$ và $B${pt(...b)}$. Toạ độ của vectơ $\overrightarrow{AB}$ là`, pt(...d), [pt(...sub(a, b)), pt(...add3(a, b)), pt(d[0], -d[1], d[2]), pt(d[0], d[1], -d[2]), pt(d[0] + 1, d[1], d[2])], T`$\overrightarrow{AB}=(x_B-x_A; y_B-y_A; z_B-z_A)=${pt(...d)}$.`);
});
V.add('Toạ độ của vectơ', 'mcq', 1, (r) => {
  const [a, b] = [vec(r), vec(r)];
  const m = r.int(2, 4);
  const v = a.map((x, i) => m * x - b[i]!) as V3;
  return mcq(r, OY + T`cho $\vec a=${pt(...a)}$ và $\vec b=${pt(...b)}$. Toạ độ của vectơ $${m}\vec a-\vec b$ là`, pt(...v), [pt(...add3(add3(a, a, m - 1), b)), pt(...sub(a, b)), pt(...sub(b, v)), pt(v[0], v[1], v[2] + b[2]! || 9), pt(-v[0], v[1], v[2])], T`$${m}\vec a-\vec b=(${v.map((_, i) => `${m}\\cdot ${par(a[i]!)}-${par(b[i]!)}`).join('; ')})=${pt(...v)}$.`);
});
V.add('Trung điểm, trọng tâm', 'mcq', 1, (r) => {
  const m = vec(r);
  const h = vec(r, 4);
  retryIf(zero(h));
  const [a, b] = [add3(m, h), sub(m, h)];
  return mcq(r, OY + T`cho hai điểm $A${pt(...a)}$ và $B${pt(...b)}$. Trung điểm của đoạn thẳng $AB$ có toạ độ là`, pt(...m), [pt(...h), pt(...add3(a, b)), pt(...sub(b, a)), pt(m[0], -m[1], m[2]), pt(m[0] + 1, m[1], m[2] - 1)], 'Toạ độ trung điểm là trung bình cộng toạ độ hai đầu mút.');
});
V.add('Trung điểm, trọng tâm', 'short', 2, (r) => {
  const [a, b, g] = [vec(r), vec(r), vec(r, 4)];
  const c = g.map((x, i) => 3 * x - a[i]! - b[i]!) as V3;
  retryIf(parallel(sub(b, a), sub(c, a)));
  const s = c[0] + c[1] + c[2];
  return short(OY + T`cho tam giác $ABC$ có $A${pt(...a)}$, $B${pt(...b)}$ và trọng tâm $G${pt(...g)}$. Gọi $C(a; b; c)$. Tính $a+b+c$.`, s, T`$\overrightarrow{OC}=3\overrightarrow{OG}-\overrightarrow{OA}-\overrightarrow{OB}$ nên $C${pt(...c)}$.`);
});
V.add('Tích vô hướng', 'mcq', 1, (r) => {
  const [a, b] = [vec(r), vec(r)];
  const p = a.map((x, i) => x * b[i]!);
  return mcqNum(r, OY + T`cho $\vec a=${pt(...a)}$ và $\vec b=${pt(...b)}$. Tích vô hướng $\vec a\cdot\vec b$ bằng`, dot(a, b), [-dot(a, b), p[0]! + p[1]! - p[2]!, p[0]! - p[1]! + p[2]!, dot(a, b) + 2], T`$\vec a\cdot\vec b=${a.map((x, i) => `${par(x)}\\cdot ${par(b[i]!)}`).join('+')}=${dot(a, b)}$.`);
});
V.add('Tích vô hướng', 'mcq', 2, (r) => {
  const [[a, la], [b, lb]] = [niceVec(r), niceVec(r)];
  const d = dot(a, b);
  retryIf(d === 0 || Math.abs(d) === la * lb);
  return mcq(r, OY + T`cho $\vec a=${pt(...a)}$ và $\vec b=${pt(...b)}$. Côsin của góc giữa hai vectơ $\vec a$ và $\vec b$ bằng`, frac(d, la * lb), [frac(-d, la * lb), frac(d, la + lb), frac(d, la * la), frac(d + 1, la * lb), frac(d, 2 * la * lb)], T`$\cos(\vec a,\vec b)=\dfrac{\vec a\cdot\vec b}{|\vec a||\vec b|}=\dfrac{${d}}{${la}\cdot ${lb}}=${frac(d, la * lb)}$.`, near(len2(a), la * la) && near(len2(b), lb * lb));
});
V.add('Tích vô hướng', 'short', 2, (r) => {
  const [a, b] = [vec(r), vec(r)];
  const k = r.int(0, 2);
  retryIf(a[k] === 0 || zero(b));
  const rest = dot(a, b) - a[k]! * b[k]!;
  const m = -rest / a[k]!;
  const show = (v: V3, i: number) => `(${v.map((x, j) => (j === i ? 'm' : num(x))).join('; ')})`;
  return short(OY + T`cho $\vec a=${pt(...a)}$ và $\vec b=${show(b, k)}$. Tìm $m$ để hai vectơ $\vec a$ và $\vec b$ vuông góc với nhau.`, m, T`$\vec a\perp\vec b$ khi $\vec a\cdot\vec b=0$, tức $${sum([[a[k]!, 'm'], [rest, '']])}=0$, suy ra $m=${num(m)}$.`);
});
V.add('Độ dài và khoảng cách', 'mcq', 1, (r) => {
  const [n] = niceVec(r);
  const a = vec(r);
  const b = add3(a, n);
  const l = Math.sqrt(len2(n));
  return mcqNum(r, OY + T`cho hai điểm $A${pt(...a)}$ và $B${pt(...b)}$. Độ dài đoạn thẳng $AB$ bằng`, l, [l * l, Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]), l + 2, l + 4], T`$AB=\sqrt{${n.map((x) => par(x) + '^2').join('+')}}=${l}$.`);
});
V.add('Tích có hướng', 'short', 3, (r) => {
  const a = vec(r, 4);
  const [u, v] = [vec(r, 3), vec(r, 3)];
  const n = cross(u, v);
  retryIf(zero(n));
  const S = Math.sqrt(len2(n)) / 2;
  return short(OY + T`cho ba điểm $A${pt(...a)}$, $B${pt(...add3(a, u))}$, $C${pt(...add3(a, v))}$. Tính diện tích tam giác $ABC$.`, S, T`$\overrightarrow{AB}=${pt(...u)}$, $\overrightarrow{AC}=${pt(...v)}$, $[\overrightarrow{AB},\overrightarrow{AC}]=${pt(...n)}$. $S=\dfrac12\sqrt{${len2(n)}}$.`, near(4 * S * S, len2(u) * len2(v) - dot(u, v) ** 2), 1);
});
V.add('Bài toán thực tế', 'short', 3, (r) => {
  const [f1, f2] = [r.int(3, 12), r.int(3, 12)];
  const [deg, c] = r.pick([[60, 0.5], [90, 0], [120, -0.5]] as const);
  return short(T`Hai lực $\overrightarrow{F_1}$ và $\overrightarrow{F_2}$ cùng tác dụng vào một vật, có độ lớn lần lượt là $${f1}$ N và $${f2}$ N, góc giữa hai lực bằng $${deg}^\circ$. Độ lớn của hợp lực là bao nhiêu niutơn?`, Math.sqrt(f1 * f1 + f2 * f2 + 2 * f1 * f2 * c), T`$|\vec F|^2=${f1}^2+${f2}^2+2\cdot ${f1}\cdot ${f2}\cdot\cos ${deg}^\circ=${f1 * f1 + f2 * f2 + 2 * f1 * f2 * c}$.`, true, 1);
});
V.add('Bài toán thực tế', 'short', 4, (r) => {
  const [x, y, h1, h2] = [r.int(2, 9), r.int(2, 9), r.int(1, 6), r.int(1, 6)];
  const d = Math.sqrt(x * x + y * y + (h1 + h2) ** 2);
  return short(OY + T`mặt phẳng $(Oxy)$ là mặt đất, đơn vị trên mỗi trục là mét. Hai điểm $A(0; 0; ${h1})$ và $B(${x}; ${y}; ${h2})$ ở phía trên mặt đất. Một điểm $M$ di động trên mặt đất. Giá trị nhỏ nhất của $MA+MB$ là bao nhiêu mét?`, d, T`Lấy $A'(0; 0; ${-h1})$ đối xứng với $A$ qua $(Oxy)$. $MA+MB=MA'+MB\ge A'B=\sqrt{${x}^2+${y}^2+${h1 + h2}^2}$.`, true, 1);
});
V.add('Toạ độ của vectơ', 'tf', 2, (r) => {
  const [a, b, c] = [vec(r, 4), vec(r, 4), vec(r, 4)];
  const [u, v] = [sub(b, a), sub(c, a)];
  retryIf(parallel(u, v));
  const d = dot(u, v);
  const e = add3(a, sub(c, b));
  const g = [0, 1, 2].map((i) => a[i]! + b[i]! + c[i]!);
  return tf(r, OY + T`cho ba điểm $A${pt(...a)}$, $B${pt(...b)}$, $C${pt(...c)}$.`, [
    [T`$\overrightarrow{AB}=${pt(...u)}$.`, T`$\overrightarrow{AB}=${pt(-u[0], -u[1], -u[2])}$.`, T`$\overrightarrow{AB}=${pt(...u)}$.`],
    [T`$\overrightarrow{AB}\cdot\overrightarrow{AC}=${d}$.`, T`$\overrightarrow{AB}\cdot\overrightarrow{AC}=${d + r.int(1, 4)}$.`, T`$\overrightarrow{AC}=${pt(...v)}$, tích vô hướng bằng $${d}$.`],
    [T`Tổng các toạ độ của trọng tâm tam giác $ABC$ bằng $${frac(g[0]! + g[1]! + g[2]!, 3)}$.`, T`Tổng các toạ độ của trọng tâm tam giác $ABC$ bằng $${frac(g[0]! + g[1]! + g[2]! + 3, 3)}$.`, T`Trọng tâm $G\left(${g.map((x) => frac(x, 3)).join('; ')}\right)$.`],
    [T`Tứ giác $ABCD$ là hình bình hành khi $D${pt(...e)}$.`, T`Tứ giác $ABCD$ là hình bình hành khi $D${pt(...add3(b, v))}$.`, T`$\overrightarrow{AD}=\overrightarrow{BC}$ suy ra $D${pt(...e)}$.`],
  ]);
});

// ==================== Phương trình mặt phẳng ====================
const P = topic('Phương trình mặt phẳng');
P.add('Vectơ pháp tuyến', 'mcq', 1, (r) => {
  const n = vec(r);
  const d = r.nz(-9, 9);
  retryIf(n.filter((x) => x).length < 2);
  return mcq(r, OY + T`mặt phẳng $(P): ${plane(...n, d)}$ có một vectơ pháp tuyến là`, T`\vec n=${pt(...n)}`, [pt(-n[0], n[1], n[2]), pt(n[0], n[1], d), pt(n[1], n[0], n[2]), pt(n[0], -n[1], n[2]), pt(n[0], n[1], n[2] + 1)].filter((s, _i, l) => l.indexOf(s) >= 0 && !parallel(n, JSON.parse(`[${s.slice(1, -1).replace(/;/g, ',')}]`) as V3)).map((x) => T`\vec n=${x}`), T`Hệ số của $x$, $y$, $z$ là toạ độ một vectơ pháp tuyến.`);
});
P.add('Viết phương trình mặt phẳng', 'mcq', 2, (r) => {
  const [a, n] = [vec(r), vec(r, 4)];
  retryIf(n.filter((x) => x).length < 2);
  const d = -dot(a, n);
  return mcq(r, OY + T`mặt phẳng đi qua điểm $A${pt(...a)}$ và nhận $\vec n=${pt(...n)}$ làm vectơ pháp tuyến có phương trình là`, plane(...n, d), [plane(...n, -d || 1), plane(...n, d + 1), plane(...n, d - 2), plane(n[0], n[1], -n[2], d)].filter((s) => s !== plane(...n, d)), T`Phương trình: $${n.map((x, i) => `${par(x)}(${['x', 'y', 'z'][i]}-${par(a[i]!)})`).join('+')}=0$, rút gọn được $${plane(...n, d)}$.`, dot(a, n) + d === 0);
});
P.add('Viết phương trình mặt phẳng', 'mcq', 2, (r) => {
  const [m, h] = [vec(r, 4), vec(r, 3)];
  retryIf(h.filter((x) => x).length < 2);
  const [a, b] = [sub(m, h), add3(m, h)];
  const d = -dot(m, h);
  return mcq(r, OY + T`cho $A${pt(...a)}$ và $B${pt(...b)}$. Mặt phẳng trung trực của đoạn thẳng $AB$ có phương trình là`, plane(...h, d), [plane(...h, -dot(a, h)), plane(...h, -dot(b, h)), plane(...h, d + 1), plane(...h, -d || 2)], T`Trung điểm $I${pt(...m)}$, vectơ pháp tuyến $\dfrac12\overrightarrow{AB}=${pt(...h)}$.`, near(len2(sub(m, a)), len2(sub(m, b))));
});
P.add('Khoảng cách', 'mcq', 2, (r) => {
  const [n, l] = niceVec(r);
  const a = vec(r);
  const d = r.int(-12, 12);
  const k = Math.abs(dot(a, n) + d);
  retryIf(k === 0);
  return mcq(r, OY + T`khoảng cách từ điểm $A${pt(...a)}$ đến mặt phẳng $(P): ${plane(...n, d)}$ bằng`, frac(k, l), [frac(k, l * l), String(k), frac(k + 1, l), frac(Math.abs(dot(a, n) - d) || 5, l), frac(k + l, l)], T`$d(A,(P))=\dfrac{|${dot(a, n)}${d < 0 ? '-' : '+'}${Math.abs(d)}|}{\sqrt{${len2(n)}}}=${frac(k, l)}$.`, len2(n) === l * l);
});
P.add('Khoảng cách', 'short', 2, (r) => {
  const [n, l] = niceVec(r);
  const k = r.int(1, 9);
  const d = r.int(-9, 9);
  return short(OY + T`tính khoảng cách giữa hai mặt phẳng song song $(P): ${plane(...n, d)}$ và $(Q): ${plane(...n, d + k * l)}$.`, k, T`$d=\dfrac{|${d + k * l}-${par(d)}|}{\sqrt{${l * l}}}=\dfrac{${k * l}}{${l}}=${k}$.`);
});
P.add('Viết phương trình mặt phẳng', 'short', 3, (r) => {
  const [a, b, c] = [r.nz(-6, 6), r.nz(-6, 6), r.nz(-6, 6)];
  return short(OY + T`mặt phẳng $(P)$ cắt các trục $Ox$, $Oy$, $Oz$ lần lượt tại $A(${a}; 0; 0)$, $B(0; ${b}; 0)$, $C(0; 0; ${c})$. Tính thể tích khối tứ diện $OABC$.`, Math.abs(a * b * c) / 6, T`$V=\dfrac16 OA\cdot OB\cdot OC=\dfrac{${Math.abs(a)}\cdot ${Math.abs(b)}\cdot ${Math.abs(c)}}{6}$.`);
});
P.add('Viết phương trình mặt phẳng', 'short', 3, (r) => {
  const [a, u, v] = [vec(r, 3), vec(r, 3), vec(r, 3)];
  const n = cross(u, v);
  retryIf(n[0] === 0 || zero(n));
  const [B, C, D] = [n[1] / n[0], n[2] / n[0], -dot(a, n) / n[0]];
  retryIf(![B, C, D].every(Number.isInteger));
  return short(OY + T`mặt phẳng đi qua ba điểm $A${pt(...a)}$, $B${pt(...add3(a, u))}$, $C${pt(...add3(a, v))}$ có phương trình $x+by+cz+d=0$. Tính $b+c+d$.`, B + C + D, T`Vectơ pháp tuyến $[\overrightarrow{AB},\overrightarrow{AC}]=${pt(...n)}$. Phương trình: $${plane(1, B, C, D)}$.`, [a, add3(a, u), add3(a, v)].every((p) => near(dot(p, [1, B, C]) + D, 0)));
});
P.add('Vị trí tương đối', 'tf', 2, (r) => {
  const [n, l] = niceVec(r);
  const d = r.nz(-9, 9);
  const a = vec(r, 4);
  const e = dot(a, n) + d;
  const f = r.nz(1, 6);
  return tf(r, OY + T`cho mặt phẳng $(P): ${plane(...n, d)}$ và điểm $A${pt(...a)}$.`, [
    [T`$\vec n=${pt(...n)}$ là một vectơ pháp tuyến của $(P)$.`, T`$\vec n=${pt(-n[0], n[1], n[2])}$ là một vectơ pháp tuyến của $(P)$.`, 'Đọc hệ số của $x$, $y$, $z$.'],
    e === 0 ? [T`Điểm $A$ thuộc $(P)$.`, T`Điểm $A$ không thuộc $(P)$.`, T`Thay toạ độ $A$ vào vế trái được 0.`] : [T`Điểm $A$ không thuộc $(P)$.`, T`Điểm $A$ thuộc $(P)$.`, T`Thay toạ độ $A$ vào vế trái được $${e}\ne 0$.`],
    [T`Khoảng cách từ $A$ đến $(P)$ bằng $${frac(Math.abs(e), l)}$.`, T`Khoảng cách từ $A$ đến $(P)$ bằng $${frac(Math.abs(e) + f, l)}$.`, T`$d=\dfrac{|${e}|}{${l}}$.`],
    [T`Mặt phẳng qua $A$ và song song với $(P)$ (hoặc trùng $(P)$) có phương trình $${plane(...n, -dot(a, n))}$.`, T`Mặt phẳng qua $A$ và song song với $(P)$ (hoặc trùng $(P)$) có phương trình $${plane(...n, -dot(a, n) + f)}$.`, T`Giữ vectơ pháp tuyến, thay toạ độ $A$ để tìm hệ số tự do $${-dot(a, n)}$.`],
  ]);
});

// ==================== Phương trình đường thẳng ====================
const L = topic('Phương trình đường thẳng');
L.add('Vectơ chỉ phương', 'mcq', 1, (r) => {
  const [p, u] = [vec(r), vec(r)];
  retryIf(u.filter((x) => x).length < 2 || parallel(p, u) || new Set(u).size < 2);
  const w = [p, [-u[0], u[1], u[2]] as V3, [u[1], u[0], u[2]] as V3, [u[0], u[1], -u[2]] as V3, add3(p, u)].filter((x) => !zero(x) && !parallel(x, u));
  return mcq(r, OY + T`đường thẳng $d: ${param(p, u)}$ có một vectơ chỉ phương là`, T`\vec u=${pt(...u)}`, w.map((x) => T`\vec u=${pt(...x)}`), 'Hệ số của $t$ là toạ độ một vectơ chỉ phương.');
});
L.add('Viết phương trình đường thẳng', 'mcq', 2, (r) => {
  const [a, u] = [vec(r, 4), vec(r, 4)];
  retryIf(zero(u) || zero(a) || parallel(a, u));
  const b = add3(a, u);
  return mcq(r, OY + T`đường thẳng đi qua hai điểm $A${pt(...a)}$ và $B${pt(...b)}$ có phương trình tham số là`, param(a, u), [param(u, a), param(a, b), param([-a[0], -a[1], -a[2]], u), param(b, a)].filter((_, i) => i !== 1 || !parallel(u, b)).concat(param(add3(a, [1, 0, 0]), u[1] || u[2] ? u : [u[0], 1, 0])), T`Đường thẳng qua $A$ và có vectơ chỉ phương $\overrightarrow{AB}=${pt(...u)}$.`, !parallel(sub([-a[0], -a[1], -a[2]], a), u));
});
L.add('Viết phương trình đường thẳng', 'mcq', 1, (r) => {
  const [p, u] = [vec(r, 4), [r.nz(-5, 5), r.nz(-5, 5), r.nz(-5, 5)] as V3];
  const f = (v: string, x: number, d: number) => T`\dfrac{${sum([[1, v], [-x, '']])}}{${d}}`;
  const line = (q: V3, w: V3) => `${f('x', q[0], w[0])}=${f('y', q[1], w[1])}=${f('z', q[2], w[2])}`;
  const neg: V3 = [-p[0], -p[1], -p[2]];
  retryIf(zero(p) || parallel(p, u) || new Set(u.map(Math.abs)).size < 2);
  return mcq(r, OY + T`đường thẳng đi qua điểm $M${pt(...p)}$ và có vectơ chỉ phương $\vec u=${pt(...u)}$ có phương trình chính tắc là`, line(p, u), [line(neg, u), line(p, [-u[0], u[1], u[2]]), line(p, [u[0], -u[1], u[2]]), line(neg, [u[0], u[1], -u[2]])], T`Thay vào dạng $\dfrac{x-x_0}{a}=\dfrac{y-y_0}{b}=\dfrac{z-z_0}{c}$.`);
});
L.add('Giao điểm', 'short', 3, (r) => {
  const [p, u, n] = [vec(r, 4), vec(r, 3), vec(r, 3)];
  const k = dot(u, n);
  const t0 = r.nz(-3, 3);
  retryIf(k === 0);
  const q = add3(p, u, t0);
  const d = -dot(q, n);
  return short(OY + T`đường thẳng $d: ${param(p, u)}$ cắt mặt phẳng $(P): ${plane(...n, d)}$ tại điểm $M(a; b; c)$. Tính $a+b+c$.`, q[0] + q[1] + q[2], T`Thay phương trình của $d$ vào $(P)$ được $${sum([[k, 't'], [dot(p, n) + d, '']])}=0$, suy ra $t=${t0}$ và $M${pt(...q)}$.`, near(dot(p, n) + d + k * t0, 0));
});
L.add('Khoảng cách và góc', 'short', 3, (r) => {
  const [p, a] = [vec(r, 4), vec(r, 4)];
  const [u, l] = niceVec(r);
  const w = sub(a, p);
  const c = cross(w, u);
  retryIf(zero(c));
  const v = Math.sqrt(len2(c)) / l;
  return short(OY + T`tính khoảng cách từ điểm $A${pt(...a)}$ đến đường thẳng $d: ${param(p, u)}$.`, v, T`$d$ qua $M${pt(...p)}$, vectơ chỉ phương $\vec u=${pt(...u)}$. $d(A,d)=\dfrac{|[\overrightarrow{MA},\vec u]|}{|\vec u|}=\dfrac{\sqrt{${len2(c)}}}{${l}}$.`, near(v * v, len2(w) - dot(w, u) ** 2 / (l * l)), 1);
});
L.add('Khoảng cách và góc', 'short', 3, (r) => {
  const [[u, a], [n, b]] = [niceVec(r), niceVec(r)];
  const k = Math.abs(dot(u, n)) / (a * b);
  retryIf(k === 0 || k > 0.999);
  return short(OY + T`góc giữa đường thẳng $d: ${param(vec(r, 4), u)}$ và mặt phẳng $(P): ${plane(...n, r.nz(-9, 9))}$ bằng bao nhiêu độ?`, (Math.asin(k) * 180) / Math.PI, T`$\sin(d,(P))=\dfrac{|\vec u\cdot\vec n|}{|\vec u||\vec n|}=\dfrac{${Math.abs(dot(u, n))}}{${a}\cdot ${b}}$.`, true, 0);
});
L.add('Vị trí tương đối', 'tf', 3, (r) => {
  const [p, u, n] = [vec(r, 4), vec(r, 3), vec(r, 3)];
  retryIf(zero(u) || zero(n) || parallel(u, n));
  const t0 = r.pick([-2, -1, 1, 2]);
  const q = add3(p, u, t0);
  const k = dot(u, n);
  const d = r.nz(-9, 9);
  retryIf(dot(p, n) + d === 0);
  return tf(r, OY + T`cho đường thẳng $d: ${param(p, u)}$ và mặt phẳng $(P): ${plane(...n, d)}$.`, [
    [T`Đường thẳng $d$ đi qua điểm $M${pt(...p)}$.`, T`Đường thẳng $d$ đi qua điểm $M${pt(...add3(p, n))}$.`, T`Cho $t=0$ được $M${pt(...p)}$.`],
    [T`Điểm $N${pt(...q)}$ thuộc $d$.`, T`Điểm $N${pt(...add3(q, n))}$ thuộc $d$.`, T`Ứng với $t=${t0}$ là điểm $${pt(...q)}$.`],
    [T`Tích vô hướng của vectơ chỉ phương $${pt(...u)}$ và vectơ pháp tuyến $${pt(...n)}$ bằng $${k}$.`, T`Tích vô hướng của vectơ chỉ phương $${pt(...u)}$ và vectơ pháp tuyến $${pt(...n)}$ bằng $${k + 2}$.`, T`$${u.map((x, i) => `${par(x)}\\cdot ${par(n[i]!)}`).join('+')}=${k}$.`],
    k === 0 ? [T`Đường thẳng $d$ song song với $(P)$.`, T`Đường thẳng $d$ cắt $(P)$.`, T`Tích vô hướng bằng 0 và $M$ không thuộc $(P)$.`] : [T`Đường thẳng $d$ cắt $(P)$.`, T`Đường thẳng $d$ song song với $(P)$.`, T`Tích vô hướng bằng $${k}\ne 0$.`],
  ], zero(cross(sub(q, p), u)));
});

// ==================== Phương trình mặt cầu ====================
const S = topic('Phương trình mặt cầu');
S.add('Tâm và bán kính', 'mcq', 1, (r) => {
  const c = vec(r);
  const R = r.int(2, 9);
  retryIf(zero(c));
  const o = c.map((x) => -x);
  const f = (v: number[], k: number) => T`I${pt(...v)},\ R=${k}`;
  return mcq(r, OY + T`mặt cầu $(S): ${sphere(c, R * R)}$ có tâm $I$ và bán kính $R$ là`, f(c, R), [f(o, R), f(c, R * R), f(o, R * R)], T`So với $(x-a)^2+(y-b)^2+(z-c)^2=R^2$ được $I${pt(...c)}$, $R=${R}$.`);
});
S.add('Tâm và bán kính', 'mcq', 2, (r) => {
  const c = vec(r, 4);
  const R = r.int(2, 8);
  retryIf(zero(c));
  const d = len2(c) - R * R;
  return mcqNum(r, OY + T`mặt cầu $(S): ${sum([[1, 'x^2'], [1, 'y^2'], [1, 'z^2'], [-2 * c[0], 'x'], [-2 * c[1], 'y'], [-2 * c[2], 'z'], [d, '']])}=0$ có bán kính bằng`, R, [R * R, R + 1, 2 * R, R + 3], T`Tâm $I${pt(...c)}$, $R=\sqrt{${len2(c)}-${par(d)}}=${R}$.`);
});
S.add('Viết phương trình mặt cầu', 'mcq', 2, (r) => {
  const [m, h] = [vec(r, 4), vec(r, 3)];
  retryIf(zero(h) || zero(m));
  const k = len2(h);
  const o = m.map((x) => -x);
  return mcq(r, OY + T`cho $A${pt(...sub(m, h))}$ và $B${pt(...add3(m, h))}$. Mặt cầu đường kính $AB$ có phương trình là`, sphere(m, k), [sphere(m, 4 * k), sphere(o, k), sphere(o, 4 * k), sphere(m, k + 1)], T`Tâm là trung điểm $I${pt(...m)}$, $R^2=IA^2=${k}$.`);
});
S.add('Viết phương trình mặt cầu', 'short', 3, (r) => {
  const [n, l] = niceVec(r);
  const c = vec(r, 4);
  const R = r.int(1, 9);
  const d = r.pick([-1, 1]) * R * l - dot(c, n);
  return short(OY + T`mặt cầu tâm $I${pt(...c)}$ và tiếp xúc với mặt phẳng $(P): ${plane(...n, d)}$ có bán kính bằng bao nhiêu?`, R, T`$R=d(I,(P))=\dfrac{|${dot(c, n) + d}|}{${l}}=${R}$.`, near(Math.abs(dot(c, n) + d) / l, R));
});
S.add('Mặt phẳng cắt mặt cầu', 'short', 3, (r) => {
  const [a, b, R] = r.pick([[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 6, 10], [8, 15, 17]] as const);
  const [n, l] = niceVec(r);
  const c = vec(r, 3);
  const d = a * l - dot(c, n);
  return short(OY + T`mặt phẳng $(P): ${plane(...n, d)}$ cắt mặt cầu $(S): ${sphere(c, R * R)}$ theo một đường tròn. Bán kính của đường tròn đó bằng bao nhiêu?`, b, T`Khoảng cách từ tâm đến $(P)$ là $h=\dfrac{${a * l}}{${l}}=${a}$. Bán kính đường tròn $\sqrt{R^2-h^2}=\sqrt{${R * R}-${a * a}}=${b}$.`, a * a + b * b === R * R);
});
S.add('Vị trí tương đối', 'tf', 2, (r) => {
  const c = vec(r, 4);
  const R = r.int(2, 6);
  const a = vec(r, 5);
  retryIf(zero(c));
  const k = len2(sub(a, c));
  const pos = k > R * R ? 'nằm ngoài' : k < R * R ? 'nằm trong' : 'nằm trên';
  return tf(r, OY + T`cho mặt cầu $(S): ${sphere(c, R * R)}$ và điểm $A${pt(...a)}$.`, [
    [T`Tâm của $(S)$ là $I${pt(...c)}$.`, T`Tâm của $(S)$ là $I${pt(...c.map((x) => -x))}$.`, T`$I${pt(...c)}$.`],
    [T`Bán kính của $(S)$ bằng $${R}$.`, T`Bán kính của $(S)$ bằng $${R * R}$.`, T`$R=\sqrt{${R * R}}=${R}$.`],
    [T`$IA^2=${k}$.`, T`$IA^2=${k + r.int(1, 5)}$.`, T`$\overrightarrow{IA}=${pt(...sub(a, c))}$.`],
    [T`Điểm $A$ ${pos} mặt cầu $(S)$.`, T`Điểm $A$ ${pos === 'nằm ngoài' ? 'nằm trong' : 'nằm ngoài'} mặt cầu $(S)$.`, T`So sánh $IA^2=${k}$ với $R^2=${R * R}$.`],
  ]);
});
S.add('Bài toán thực tế', 'short', 3, (r) => {
  const [x, y, z] = [r.int(1, 9), r.int(1, 9), r.int(1, 4)];
  const R = r.int(6, 12);
  const [u, v, w] = [x + r.int(10, 30), y + r.int(8, 30), 0];
  const d = Math.sqrt((u - x) ** 2 + (v - y) ** 2 + z * z) - R;
  retryIf(d <= 0);
  return short(OY + T`đơn vị trên mỗi trục là kilômét. Một trạm phát sóng đặt tại $I(${x}; ${y}; ${z})$ phủ sóng trong bán kính $${R}$ km. Một người đang ở vị trí $A(${u}; ${v}; ${w})$. Người đó cần di chuyển ít nhất bao nhiêu kilômét để vào vùng phủ sóng?`, d, T`$IA=\sqrt{${u - x}^2+${v - y}^2+${z}^2}$. Khoảng cách ngắn nhất tới mặt cầu là $IA-R$.`, true, 1);
});

// ==================== Quan hệ vuông góc, thể tích (lớp 11) ====================
const K = topic('Quan hệ vuông góc và thể tích');
K.add('Thể tích khối chóp', 'mcq', 1, (r) => {
  const [B, h] = [r.int(3, 20), 3 * r.int(1, 6)];
  return mcqNum(r, T`Khối chóp có diện tích đáy bằng $${B}$ và chiều cao bằng $${h}$ có thể tích bằng`, (B * h) / 3, [B * h, (B * h) / 2, (B * h) / 6, B + h], T`$V=\dfrac13Bh=${(B * h) / 3}$.`);
});
K.add('Thể tích khối chóp', 'mcq', 2, (r) => {
  const [a, k] = [r.int(2, 6), r.int(2, 5)];
  return mcq(r, T`Cho hình chóp $S.ABCD$ có đáy là hình vuông cạnh $${a}$, $SA$ vuông góc với mặt phẳng đáy và $SA=${k}\sqrt{3}$. Thể tích khối chóp $S.ABCD$ bằng`, T`${frac(a * a * k, 3)}\sqrt{3}`, [a * a * k, a * a * k * 3, 2 * a * a * k].map((v) => T`${frac(v, v === a * a * k ? 1 : v === 3 * a * a * k ? 6 : 9)}\sqrt{3}`).concat(T`${frac(a * a * k, 3)}`, T`${frac(a * k, 3)}\sqrt{3}`), T`$V=\dfrac13\cdot ${a}^2\cdot ${k}\sqrt3$.`);
});
K.add('Góc', 'short', 2, (r) => {
  const [a, h] = [r.int(2, 9), r.int(2, 12)];
  return short(T`Cho hình chóp $S.ABC$ có $SA\perp(ABC)$, $SA=${h}$ và $AB=${a}$. Góc giữa đường thẳng $SB$ và mặt phẳng $(ABC)$ bằng bao nhiêu độ?`, (Math.atan(h / a) * 180) / Math.PI, T`Hình chiếu của $SB$ trên $(ABC)$ là $AB$ nên góc cần tìm là $\widehat{SBA}$, $\tan\widehat{SBA}=\dfrac{${h}}{${a}}$.`, true, 0);
});
K.add('Khoảng cách', 'short', 3, (r) => {
  const [a, h] = [r.int(2, 12), r.int(2, 12)];
  const d = (a * h) / Math.hypot(a, h);
  return short(T`Cho hình chóp $S.ABCD$ có đáy $ABCD$ là hình vuông cạnh $${a}$, $SA\perp(ABCD)$ và $SA=${h}$. Tính khoảng cách từ $A$ đến mặt phẳng $(SBC)$.`, d, T`Kẻ $AH\perp SB$ tại $H$. Vì $BC\perp(SAB)$ nên $AH\perp(SBC)$. $\dfrac{1}{AH^2}=\dfrac{1}{${h}^2}+\dfrac{1}{${a}^2}$.`, near(1 / (d * d), 1 / (a * a) + 1 / (h * h)), 1);
});
K.add('Thể tích khối lăng trụ', 'short', 2, (r) => {
  const [a, b, h] = [r.int(3, 9), r.int(4, 10), r.int(3, 12)];
  return short(T`Một bể nước có dạng khối lăng trụ đứng, đáy là tam giác vuông có hai cạnh góc vuông $${a}$ dm và $${b}$ dm, chiều cao $${h}$ dm. Bể chứa được tối đa bao nhiêu lít nước?`, (a * b * h) / 2, T`$V=\dfrac12\cdot ${a}\cdot ${b}\cdot ${h}$ ($\text{dm}^3$), $1\ \text{dm}^3=1$ lít.`);
});
K.add('Quan hệ vuông góc', 'tf', 3, (r) => {
  const [a, h] = [r.int(2, 8), r.int(2, 9)];
  return tf(r, T`Cho hình chóp $S.ABCD$ có đáy $ABCD$ là hình vuông cạnh $${a}$, $SA\perp(ABCD)$ và $SA=${h}$.`, [
    [T`$BC\perp(SAB)$.`, T`$BD\perp(SAB)$.`, T`$BC\perp AB$ và $BC\perp SA$ nên $BC\perp(SAB)$; $BD$ tạo với $AB$ góc $45^\circ$.`],
    [T`Thể tích khối chóp $S.ABCD$ bằng $${frac(a * a * h, 3)}$.`, T`Thể tích khối chóp $S.ABCD$ bằng $${a * a * h}$.`, T`$V=\dfrac13\cdot ${a * a}\cdot ${h}$.`],
    [T`$SC=${sqrt(2 * a * a + h * h)}$.`, T`$SC=${sqrt(a * a + h * h)}$.`, T`$SC^2=SA^2+AC^2=${h * h}+${2 * a * a}$.`],
    [T`Côsin góc giữa hai mặt phẳng $(SBC)$ và $(ABCD)$ bằng $\dfrac{${a}}{${sqrt(a * a + h * h)}}$.`, T`Côsin góc giữa hai mặt phẳng $(SBC)$ và $(ABCD)$ bằng $\dfrac{${a}}{${sqrt(2 * a * a + h * h)}}$.`, T`Góc cần tìm là $\widehat{SBA}$, $\cos\widehat{SBA}=\dfrac{AB}{SB}$ với $SB=${sqrt(a * a + h * h)}$.`],
  ]);
});

// ==================== Toạ độ trong mặt phẳng (lớp 10) ====================
const X = topic('Phương pháp toạ độ trong mặt phẳng');
const line2 = (a: number, b: number, c: number) => `${sum([[a, 'x'], [b, 'y'], [c, '']])}=0`;
X.add('Đường thẳng', 'mcq', 1, (r) => {
  const [a, b, x, y] = [r.nz(-5, 5), r.nz(-5, 5), r.int(-5, 5), r.int(-5, 5)];
  const c = -a * x - b * y;
  retryIf(Math.abs(a) === Math.abs(b));
  return mcq(r, T`Trong mặt phẳng $Oxy$, đường thẳng đi qua $M(${x}; ${y})$ và có vectơ pháp tuyến $\vec n=(${a}; ${b})$ có phương trình là`, line2(a, b, c), [line2(a, b, -c || 1), line2(b, a, -b * x - a * y), line2(b, -a, a * y - b * x), line2(a, b, c + 2)], T`$${a}(x-${par(x)})+${par(b)}(y-${par(y)})=0$.`, a * x + b * y + c === 0);
});
X.add('Khoảng cách', 'short', 2, (r) => {
  const [a, b, l] = r.pick([[3, 4, 5], [4, -3, 5], [5, 12, 13], [6, 8, 10], [8, -6, 10], [12, -5, 13]] as const);
  const [x, y, c] = [r.int(-6, 6), r.int(-6, 6), r.int(-12, 12)];
  const k = Math.abs(a * x + b * y + c) / l;
  retryIf(k === 0);
  return short(T`Trong mặt phẳng $Oxy$, tính khoảng cách từ điểm $M(${x}; ${y})$ đến đường thẳng $\Delta: ${line2(a, b, c)}$.`, k, T`$d=\dfrac{|${a * x + b * y + c}|}{${l}}$.`, a * a + b * b === l * l, 1);
});
X.add('Đường tròn', 'mcq', 1, (r) => {
  const [a, b, R] = [r.nz(-6, 6), r.nz(-6, 6), r.int(2, 9)];
  const f = (x: number, y: number, k: number) => T`I(${x}; ${y}),\ R=${k}`;
  return mcq(r, T`Trong mặt phẳng $Oxy$, đường tròn $(C): (${sum([[1, 'x'], [-a, '']])})^2+(${sum([[1, 'y'], [-b, '']])})^2=${R * R}$ có tâm và bán kính là`, f(a, b, R), [f(-a, -b, R), f(a, b, R * R), f(-a, -b, R * R), f(b, a, R + 1)], T`So với $(x-a)^2+(y-b)^2=R^2$.`);
});
X.add('Ba đường conic', 'mcq', 2, (r) => {
  const [a, b, c] = r.pick([[5, 4, 3], [5, 3, 4], [10, 8, 6], [10, 6, 8], [13, 12, 5], [13, 5, 12]] as const);
  return mcqNum(r, T`Trong mặt phẳng $Oxy$, elip $(E): \dfrac{x^2}{${a * a}}+\dfrac{y^2}{${b * b}}=1$ có tiêu cự bằng`, 2 * c, [c, 2 * a, 2 * b, c * c], T`$c=\sqrt{${a * a}-${b * b}}=${c}$, tiêu cự $2c=${2 * c}$.`, a * a - b * b === c * c);
});
X.add('Đường tròn', 'tf', 2, (r) => {
  const [a, b, R] = [r.nz(-5, 5), r.nz(-5, 5), r.pick([5, 10])];
  const [u, v] = R === 5 ? r.pick([[3, 4], [4, 3], [-3, 4], [4, -3]] as const) : r.pick([[6, 8], [8, -6], [-6, 8]] as const);
  const [x, y] = [a + u, b + v];
  const cc = -(u * x + v * y);
  return tf(r, T`Trong mặt phẳng $Oxy$, cho đường tròn $(C): ${sum([[1, 'x^2'], [1, 'y^2'], [-2 * a, 'x'], [-2 * b, 'y'], [a * a + b * b - R * R, '']])}=0$.`, [
    [T`Tâm của $(C)$ là $I(${a}; ${b})$.`, T`Tâm của $(C)$ là $I(${-a}; ${-b})$.`, T`$I(${a}; ${b})$.`],
    [T`Bán kính của $(C)$ bằng $${R}$.`, T`Bán kính của $(C)$ bằng $${R * R}$.`, T`$R=\sqrt{a^2+b^2-c}=${R}$.`],
    [T`Điểm $M(${x}; ${y})$ thuộc $(C)$.`, T`Điểm $M(${x + 1}; ${y})$ thuộc $(C)$.`, T`$\overrightarrow{IM}=(${u}; ${v})$ có độ dài $${R}$ khi $M(${x}; ${y})$.`],
    [T`Tiếp tuyến của $(C)$ tại điểm $(${x}; ${y})$ có phương trình $${line2(u, v, cc)}$.`, T`Tiếp tuyến của $(C)$ tại điểm $(${x}; ${y})$ có phương trình $${line2(u, v, cc + 1)}$.`, T`Vectơ pháp tuyến là $(${u}; ${v})$.`],
  ], (u + 1) ** 2 + v ** 2 !== R * R && u * u + v * v === R * R);
});

// ==================== Hệ thức lượng, vectơ (lớp 10) ====================
const H = topic('Hệ thức lượng trong tam giác');
H.add('Định lí côsin', 'mcq', 1, (r) => {
  const [a, b] = r.pick([[3, 8], [5, 8], [7, 15], [8, 15], [5, 21], [16, 21], [7, 40]] as const);
  const c = Math.sqrt(a * a + b * b - a * b);
  retryIf(!Number.isInteger(c));
  return mcqNum(r, T`Tam giác $ABC$ có $AB=${a}$, $AC=${b}$ và $\widehat{A}=60^\circ$. Độ dài cạnh $BC$ bằng`, c, [c + 1, a + b, c + 2, b - a], T`$BC^2=${a}^2+${b}^2-2\cdot ${a}\cdot ${b}\cdot\cos60^\circ=${c * c}$.`);
});
H.add('Định lí sin', 'mcq', 1, (r) => {
  const [deg, s] = r.pick([[30, 1], [45, Math.SQRT2], [60, Math.sqrt(3)], [120, Math.sqrt(3)], [150, 1]] as const);
  const R = r.int(2, 15);
  const root = s === 1 ? '' : near(s, Math.SQRT2) ? T`\sqrt2` : T`\sqrt3`;
  return mcq(r, T`Tam giác $ABC$ có $\widehat{A}=${deg}^\circ$ và bán kính đường tròn ngoại tiếp bằng $${R}$. Độ dài cạnh $BC$ bằng`, `${R}${root}`, [`${2 * R}${root}`, root ? `${R}` : T`${R}\sqrt3`, root ? `${2 * R}` : T`${R}\sqrt2`, frac(R, 2) + root], T`$BC=2R\sin A=2\cdot ${R}\cdot\sin ${deg}^\circ$.`, near(2 * R * Math.sin((deg * Math.PI) / 180), R * s));
});
H.add('Định lí sin', 'short', 2, (r) => {
  const [a, A, B] = [r.int(4, 20), r.int(30, 80), r.int(30, 80)];
  const rad = Math.PI / 180;
  return short(T`Tam giác $ABC$ có $BC=${a}$, $\widehat{A}=${A}^\circ$ và $\widehat{B}=${B}^\circ$. Tính độ dài cạnh $AC$.`, (a * Math.sin(B * rad)) / Math.sin(A * rad), T`$\dfrac{AC}{\sin B}=\dfrac{BC}{\sin A}$ nên $AC=\dfrac{${a}\sin ${B}^\circ}{\sin ${A}^\circ}$.`, true, 1);
});
H.add('Diện tích tam giác', 'mcq', 2, (r) => {
  const [a, b, c, s] = r.pick([[13, 14, 15, 84], [5, 12, 13, 30], [7, 15, 20, 42], [9, 10, 17, 36], [10, 13, 13, 60], [4, 13, 15, 24], [8, 15, 17, 60], [5, 5, 6, 12]] as const);
  const p = (a + b + c) / 2;
  return mcqNum(r, T`Diện tích tam giác có ba cạnh $${a}$, $${b}$, $${c}$ bằng`, s, [2 * s, s / 2, p, s + 6], T`$p=${num(p)}$, theo công thức Heron $S=\sqrt{p(p-a)(p-b)(p-c)}=${s}$.`, near(Math.sqrt(p * (p - a) * (p - b) * (p - c)), s));
});
H.add('Bài toán thực tế', 'short', 3, (r) => {
  const [d, A, B] = [10 * r.int(2, 9), r.int(25, 40), r.int(45, 65)];
  const rad = Math.PI / 180;
  const h = d / (1 / Math.tan(A * rad) - 1 / Math.tan(B * rad));
  return short(T`Từ hai điểm $A$, $B$ trên mặt đất cách nhau $${d}$ m và thẳng hàng với chân tháp, người ta nhìn thấy đỉnh tháp dưới các góc nâng $${A}^\circ$ và $${B}^\circ$ ($B$ nằm giữa $A$ và chân tháp). Chiều cao của tháp là bao nhiêu mét?`, h, T`Gọi $h$ là chiều cao. $\dfrac{h}{\tan ${A}^\circ}-\dfrac{h}{\tan ${B}^\circ}=${d}$.`, near(h, (d * Math.sin(A * rad) * Math.sin(B * rad)) / Math.sin((B - A) * rad)), 0);
});
H.add('Định lí côsin', 'tf', 2, (r) => {
  const k = r.int(1, 4);
  const [a, b, c] = r.pick([[7, 5, 3], [7, 8, 5], [7, 8, 3], [13, 7, 8], [13, 15, 7], [13, 15, 8]] as const).map((x) => k * x) as [number, number, number];
  const q = b * b + c * c - a * a;
  const s2 = 16 * (() => { const p = (a + b + c) / 2; return p * (p - a) * (p - b) * (p - c); })();
  const deg = q > 0 ? 60 : 120;
  return tf(r, T`Cho tam giác $ABC$ có $BC=${a}$, $CA=${b}$, $AB=${c}$.`, [
    [T`$\cos A=${frac(q, 2 * b * c)}$.`, T`$\cos A=${frac(-q, 2 * b * c)}$.`, T`$\cos A=\dfrac{b^2+c^2-a^2}{2bc}$.`],
    [T`$\widehat{A}=${deg}^\circ$.`, T`$\widehat{A}=${180 - deg}^\circ$.`, T`Suy ra từ $\cos A=${frac(q, 2 * b * c)}$.`],
    [T`Diện tích tam giác bằng $${frac(b * c, 4)}\sqrt3$.`, T`Diện tích tam giác bằng $${frac(b * c, 2)}\sqrt3$.`, T`$S=\dfrac12bc\sin A=\dfrac12\cdot ${b}\cdot ${c}\cdot\dfrac{\sqrt3}{2}$.`],
    [T`Bán kính đường tròn ngoại tiếp bằng $${frac(a, 3)}\sqrt3$.`, T`Bán kính đường tròn ngoại tiếp bằng $${frac(2 * a, 3)}\sqrt3$.`, T`$R=\dfrac{a}{2\sin A}=\dfrac{${a}}{\sqrt3}$.`],
  ], near(s2 / 16, (3 * (b * c) ** 2) / 16) && Math.abs(q) === b * c);
});

export const GEOMETRY = [...V.list, ...P.list, ...L.list, ...S.list, ...K.list, ...X.list, ...H.list];
