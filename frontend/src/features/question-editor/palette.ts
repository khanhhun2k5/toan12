// Bảng công thức và ký hiệu của bộ gõ. Kiểm thử: shared/test/formulaPalette.test.ts
import { t } from '@toan12/shared';

export interface PaletteItem {
  label: string;
  /** Hình trên nút */
  show: string;
  /** Mẫu chèn vào ô gõ: #@ = phần đang chọn, #0 = phần đang chọn hoặc ô trống, #? = ô trống */
  insert: string;
  /** Từ khoá thêm khi tìm */
  also?: string;
}
export interface PaletteGroup {
  id: string;
  group: string;
  items: PaletteItem[];
}

const item = (label: string, show: string, insert = show + ' ', also?: string): PaletteItem => ({ label, show, insert, also });
const greek = (name: string, tex = '\\' + name): PaletteItem => item(name, tex);

const FRAC = item(t('Phân số'), '\\frac{a}{b}', '\\frac{#@}{#?}');
const POWER = item(t('Luỹ thừa'), 'x^{n}', '#@^{#?}', 'mu so mu');
const SUB = item(t('Chỉ số dưới'), 'x_{n}', '#@_{#?}');
const SQRT = item(t('Căn bậc hai'), '\\sqrt{x}', '\\sqrt{#0}');
const ABS = item(t('Trị tuyệt đối'), '|x|', '\\left|#0\\right|', 'gia tri tuyet doi mo dun');
const CASES2 = item(t('Hệ 2 phương trình'), '\\begin{cases}x\\\\y\\end{cases}', '\\begin{cases}#?\\\\#?\\end{cases}', 'he phuong trinh');
const INTEGRAL = item(t('Tích phân'), '\\int_a^b', '\\int_{#?}^{#?}#?\\,\\mathrm{d}x', 'can');
const LIMIT = item(t('Giới hạn'), '\\lim\\limits_{x\\to a}', '\\lim\\limits_{x\\to #?}#?', 'lim');
const LOG = item(t('Lôgarit'), '\\log_a b', '\\log_{#?}#?', 'log');
const VECTOR = item(t('Vectơ'), '\\overrightarrow{AB}', '\\overrightarrow{#0}', 'vec');
const ANGLE = item(t('Góc'), '\\widehat{ABC}', '\\widehat{#0}', 'mu');
const DEGREE = item(t('Độ'), '90^\\circ', '^\\circ');
const INFTY = item(t('Vô cực'), '\\infty', '\\infty ', 'vo cung');
const PI = item(t('Số pi'), '\\pi');
const LE = item(t('Nhỏ hơn hoặc bằng'), '\\le');
const GE = item(t('Lớn hơn hoặc bằng'), '\\ge');
const NE = item(t('Khác'), '\\ne');
const PM = item(t('Cộng trừ'), '\\pm');
const CDOT = item(t('Dấu nhân chấm'), '\\cdot');
const IN = item(t('Thuộc'), '\\in');
const REAL = item(t('Tập số thực'), '\\mathbb{R}', '\\mathbb{R}');
const IMPLIES = item(t('Suy ra'), '\\Rightarrow');
const IFF = item(t('Tương đương'), '\\Leftrightarrow');

export const PALETTE: PaletteGroup[] = [
  {
    id: 'common',
    group: t('Hay dùng'),
    items: [FRAC, POWER, SUB, SQRT, ABS, CASES2, INTEGRAL, LIMIT, LOG, VECTOR, ANGLE, DEGREE, INFTY, PI, LE, GE, NE, PM, CDOT, IN, REAL, IMPLIES, IFF],
  },
  {
    id: 'layout',
    group: t('Phân số, ngoặc, hệ'),
    items: [
      FRAC,
      item(t('Phân số lớn'), '\\dfrac{a}{b}', '\\dfrac{#@}{#?}'),
      POWER,
      SUB,
      item(t('Chỉ số trên và dưới'), 'x_{a}^{b}', '#@_{#?}^{#?}'),
      SQRT,
      item(t('Căn bậc n'), '\\sqrt[n]{x}', '\\sqrt[#?]{#0}', 'can bac ba'),
      ABS,
      item(t('Độ dài, chuẩn'), '\\left\\|x\\right\\|', '\\left\\|#0\\right\\|'),
      item(t('Ngoặc tròn'), '(x)', '\\left(#0\\right)'),
      item(t('Ngoặc vuông'), '[x]', '\\left[#0\\right]'),
      item(t('Ngoặc nhọn'), '\\{x\\}', '\\left\\{#0\\right\\}', 'tap hop'),
      item(t('Đoạn'), '[a;b]', '\\left[#?;#?\\right]', 'khoang'),
      item(t('Khoảng'), '(a;b)', '\\left(#?;#?\\right)'),
      item(t('Nửa khoảng, kín bên trái'), '[a;b)', '\\left[#?;#?\\right)'),
      item(t('Nửa khoảng, kín bên phải'), '(a;b]', '\\left(#?;#?\\right]'),
      CASES2,
      item(t('Hệ 3 phương trình'), '\\begin{cases}x\\\\y\\\\z\\end{cases}', '\\begin{cases}#?\\\\#?\\\\#?\\end{cases}', 'he phuong trinh'),
      item(t('Hoặc (ngoặc vuông 2 dòng)'), '\\left[\\begin{array}{l}x\\\\y\\end{array}\\right.', '\\left[\\begin{array}{l}#?\\\\#?\\end{array}\\right.', 'tuyen nghiem'),
      item(t('Hàm số cho bởi 2 công thức'), '\\begin{cases}a&x>0\\\\b&x\\le 0\\end{cases}', '\\begin{cases}#?&\\text{khi }#?\\\\#?&\\text{khi }#?\\end{cases}', 'tung khuc'),
      item(t('Ma trận 2x2'), '\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}', '\\begin{pmatrix}#?&#?\\\\#?&#?\\end{pmatrix}'),
      item(t('Định thức 2x2'), '\\begin{vmatrix}a&b\\\\c&d\\end{vmatrix}', '\\begin{vmatrix}#?&#?\\\\#?&#?\\end{vmatrix}'),
      item(t('Gạch ngang trên đầu'), '\\overline{abc}', '\\overline{#0}', 'so co ba chu so bien co doi'),
      item(t('Ngoặc ở dưới'), '\\underbrace{x}_{n}', '\\underbrace{#0}_{#?}'),
      item(t('Đóng khung'), '\\boxed{x}', '\\boxed{#0}'),
      item(t('Chữ trong công thức'), '\\text{chữ}', '\\text{#0}'),
    ],
  },
  {
    id: 'calculus',
    group: t('Giải tích'),
    items: [
      item(t('Đạo hàm'), "f'(x)", "f'(x)"),
      item(t('Đạo hàm cấp hai'), "f''(x)", "f''(x)"),
      item(t('Đạo hàm theo biến'), '\\frac{\\mathrm{d}y}{\\mathrm{d}x}', '\\frac{\\mathrm{d}#?}{\\mathrm{d}#?}'),
      item(t('Vi phân'), '\\mathrm{d}x', '\\,\\mathrm{d}#?'),
      item(t('Nguyên hàm'), '\\int f\\,\\mathrm{d}x', '\\int #?\\,\\mathrm{d}x'),
      INTEGRAL,
      item(t('Thế cận'), 'F\\Big|_a^b', '\\left.#0\\right|_{#?}^{#?}', 'tich phan'),
      LIMIT,
      item(t('Giới hạn bên phải'), '\\lim\\limits_{x\\to a^+}', '\\lim\\limits_{x\\to #?^{+}}#?'),
      item(t('Giới hạn bên trái'), '\\lim\\limits_{x\\to a^-}', '\\lim\\limits_{x\\to #?^{-}}#?'),
      item(t('Giới hạn tại vô cực'), '\\lim\\limits_{x\\to+\\infty}', '\\lim\\limits_{x\\to +\\infty}#?', 'tiem can'),
      item(t('Giới hạn dãy số'), '\\lim u_n', '\\lim #?'),
      item(t('Tổng'), '\\sum_{i=1}^{n}', '\\sum_{#?}^{#?}#?', 'xich ma sigma'),
      item(t('Tích nhiều thừa số'), '\\prod_{i=1}^{n}', '\\prod_{#?}^{#?}#?'),
      item(t('Giá trị lớn nhất'), '\\max\\limits_{[a;b]}', '\\max\\limits_{\\left[#?;#?\\right]}#?', 'gtln max'),
      item(t('Giá trị nhỏ nhất'), '\\min\\limits_{[a;b]}', '\\min\\limits_{\\left[#?;#?\\right]}#?', 'gtnn min'),
      INFTY,
      item(t('Cộng vô cực'), '+\\infty'),
      item(t('Trừ vô cực'), '-\\infty'),
      item(t('Số gia'), '\\Delta x', '\\Delta #?', 'delta'),
      item(t('Tiến tới'), '\\to'),
    ],
  },
  {
    id: 'functions',
    group: t('Mũ, lôgarit, lượng giác'),
    items: [
      item(t('Số e mũ'), 'e^{x}', 'e^{#?}'),
      item(t('Mũ cơ số a'), 'a^{x}', '#?^{#?}'),
      LOG,
      item(t('Lôgarit tự nhiên'), '\\ln x', '\\ln #?'),
      item(t('Lôgarit thập phân'), '\\log x', '\\log #?'),
      item(t('Hàm sin'), '\\sin x', '\\sin #?'),
      item(t('Hàm cos'), '\\cos x', '\\cos #?'),
      item(t('Hàm tan'), '\\tan x', '\\tan #?'),
      item(t('Hàm cot'), '\\cot x', '\\cot #?'),
      item(t('Sin bình phương'), '\\sin^2 x', '\\sin^{2}#?'),
      item(t('Cos bình phương'), '\\cos^2 x', '\\cos^{2}#?'),
      item(t('Hàm arcsin'), '\\arcsin x', '\\arcsin #?'),
      item(t('Hàm arccos'), '\\arccos x', '\\arccos #?'),
      item(t('Hàm arctan'), '\\arctan x', '\\arctan #?'),
      PI,
      item(t('Cộng k2π'), '+k2\\pi', '+k2\\pi ', 'nghiem luong giac'),
      item(t('Cộng kπ'), '+k\\pi', '+k\\pi ', 'nghiem luong giac'),
      item(t('k là số nguyên'), 'k\\in\\mathbb{Z}', '\\left(k\\in\\mathbb{Z}\\right)'),
      DEGREE,
    ],
  },
  {
    id: 'geometry',
    group: t('Hình học, toạ độ'),
    items: [
      VECTOR,
      item(t('Vectơ một chữ'), '\\vec{a}', '\\vec{#0}', 'vec'),
      item(t('Vectơ pháp tuyến'), '\\vec{n}', '\\vec{n}'),
      item(t('Vectơ chỉ phương'), '\\vec{u}', '\\vec{u}'),
      item(t('Vectơ không'), '\\vec{0}', '\\vec{0}'),
      item(t('Độ dài vectơ'), '|\\vec{a}|', '\\left|\\vec{#?}\\right|'),
      item(t('Tích vô hướng'), '\\vec{a}\\cdot\\vec{b}', '\\vec{#?}\\cdot\\vec{#?}'),
      item(t('Tích có hướng'), '[\\vec{a},\\vec{b}]', '\\left[\\vec{#?},\\vec{#?}\\right]'),
      item(t('Toạ độ 3 thành phần'), '(x;y;z)', '\\left(#?;#?;#?\\right)', 'diem oxyz'),
      item(t('Toạ độ 2 thành phần'), '(x;y)', '\\left(#?;#?\\right)', 'diem oxy'),
      ANGLE,
      item(t('Ký hiệu góc'), '\\angle', '\\angle '),
      DEGREE,
      item(t('Tam giác'), '\\triangle', '\\triangle '),
      item(t('Cung tròn'), '\\overset{\\frown}{AB}', '\\overset{\\frown}{#0}'),
      item(t('Vuông góc'), '\\perp'),
      item(t('Song song'), '\\parallel'),
      item(t('Không song song'), '\\nparallel'),
      item(t('Đồng dạng'), '\\sim'),
      item(t('Bằng nhau (hình)'), '\\cong'),
      item(t('Trùng nhau'), '\\equiv'),
      item(t('Khoảng cách'), 'd(A,(P))', 'd\\left(#?,#?\\right)'),
      item(t('Góc giữa hai đối tượng'), '(d,(P))', '\\widehat{\\left(#?,#?\\right)}'),
      item(t('Hình chiếu, phẩy'), "A'", "#@'", 'a phay'),
      item(t('Thể tích khối chóp'), 'V_{S.ABC}', 'V_{#?}'),
      item(t('Diện tích'), 'S_{ABC}', 'S_{#?}'),
    ],
  },
  {
    id: 'stats',
    group: t('Xác suất, thống kê'),
    items: [
      item(t('Xác suất'), 'P(A)', 'P\\left(#?\\right)'),
      item(t('Xác suất có điều kiện'), 'P(A\\mid B)', 'P\\left(#?\\mid #?\\right)'),
      item(t('Biến cố đối'), '\\overline{A}', '\\overline{#0}'),
      item(t('Giao hai biến cố'), 'A\\cap B', '#?\\cap #?'),
      item(t('Hợp hai biến cố'), 'A\\cup B', '#?\\cup #?'),
      item(t('Không gian mẫu'), '\\Omega'),
      item(t('Số phần tử'), 'n(A)', 'n\\left(#?\\right)'),
      item(t('Tổ hợp'), '\\mathrm{C}_n^k', '\\mathrm{C}_{#?}^{#?}', 'nhi thuc'),
      item(t('Chỉnh hợp'), '\\mathrm{A}_n^k', '\\mathrm{A}_{#?}^{#?}'),
      item(t('Hoán vị'), '\\mathrm{P}_n', '\\mathrm{P}_{#?}'),
      item(t('Giai thừa'), 'n!', '#@!'),
      item(t('Số trung bình'), '\\overline{x}', '\\overline{x}'),
      item(t('Phương sai'), 's^2', 's^{2}'),
      item(t('Độ lệch chuẩn'), 's=\\sqrt{s^2}', 's=\\sqrt{#?}'),
      item(t('Tứ phân vị'), 'Q_1', 'Q_{#?}'),
      item(t('Khoảng tứ phân vị'), '\\Delta_Q', '\\Delta_Q '),
      item(t('Trung vị'), 'M_e', 'M_e '),
      item(t('Kỳ vọng'), 'E(X)', 'E\\left(X\\right)'),
      item(t('Phân phối chuẩn'), 'N(\\mu;\\sigma^2)', 'N\\left(#?;#?^{2}\\right)'),
      item(t('Phần trăm'), '\\%', '\\%'),
    ],
  },
  {
    id: 'sets',
    group: t('Tập hợp, quan hệ'),
    items: [
      IN,
      item(t('Không thuộc'), '\\notin'),
      item(t('Tập con'), '\\subset'),
      item(t('Tập con hoặc bằng'), '\\subseteq'),
      item(t('Không là tập con'), '\\not\\subset'),
      item(t('Hợp của hai tập hợp'), '\\cup'),
      item(t('Giao của hai tập hợp'), '\\cap'),
      item(t('Hiệu hai tập hợp'), '\\setminus'),
      item(t('Tập rỗng'), '\\varnothing'),
      item(t('Tập số tự nhiên'), '\\mathbb{N}', '\\mathbb{N}'),
      item(t('Tập số nguyên'), '\\mathbb{Z}', '\\mathbb{Z}'),
      item(t('Tập số hữu tỉ'), '\\mathbb{Q}', '\\mathbb{Q}'),
      REAL,
      item(t('Tập xác định'), '\\mathscr{D}', '\\mathscr{D}'),
      item(t('Với mọi'), '\\forall'),
      item(t('Tồn tại'), '\\exists'),
      LE,
      GE,
      NE,
      item(t('Xấp xỉ'), '\\approx'),
      item(t('Nhỏ hơn'), '<', '<'),
      item(t('Lớn hơn'), '>', '>'),
      IMPLIES,
      item(t('Mũi tên trái'), '\\Leftarrow'),
      IFF,
      item(t('Mũi tên phải'), '\\rightarrow'),
      item(t('Đồng biến, mũi tên lên'), '\\nearrow'),
      item(t('Nghịch biến, mũi tên xuống'), '\\searrow'),
      PM,
      item(t('Trừ cộng'), '\\mp'),
      CDOT,
      item(t('Dấu nhân'), '\\times'),
      item(t('Dấu chia'), '\\div', '\\div '),
      item(t('Chia hết cho'), '\\vdots', '\\mathrel{\\vdots}'),
      item(t('Dấu ba chấm'), '\\ldots'),
      item(t('Dấu sao'), '(*)', '\\left(*\\right)'),
      item(t('Và'), '\\wedge'),
      item(t('Hoặc'), '\\vee'),
    ],
  },
  {
    id: 'greek',
    group: t('Chữ Hy Lạp'),
    items: [
      ...['alpha', 'beta', 'gamma', 'delta', 'varepsilon', 'eta', 'theta', 'lambda', 'mu', 'pi', 'rho', 'sigma', 'tau', 'varphi', 'phi', 'omega', 'xi', 'psi'].map((n) => greek(n)),
      ...['Delta', 'Gamma', 'Sigma', 'Phi', 'Omega', 'Pi', 'Lambda', 'Theta'].map((n) => greek(n)),
      item(t('Chữ l kiểu viết tay'), '\\ell'),
    ],
  },
  {
    id: 'samples',
    group: t('Công thức mẫu'),
    items: [
      item(t('Nghiệm phương trình bậc hai'), 'x=\\frac{-b\\pm\\sqrt{\\Delta}}{2a}', 'x=\\frac{-b\\pm\\sqrt{\\Delta}}{2a}'),
      item(t('Công thức tính tích phân'), '\\int_a^b f(x)\\,\\mathrm{d}x=F(b)-F(a)', '\\int_{a}^{b}f(x)\\,\\mathrm{d}x=F(b)-F(a)', 'newton leibniz'),
      item(t('Diện tích giữa hai đồ thị'), 'S=\\int_a^b|f(x)-g(x)|\\,\\mathrm{d}x', 'S=\\int_{a}^{b}\\left|f(x)-g(x)\\right|\\,\\mathrm{d}x', 'hinh phang'),
      item(t('Thể tích khối tròn xoay'), 'V=\\pi\\int_a^b f^2(x)\\,\\mathrm{d}x', 'V=\\pi\\int_{a}^{b}f^{2}(x)\\,\\mathrm{d}x'),
      item(t('Phương trình tiếp tuyến'), "y=f'(x_0)(x-x_0)+y_0", "y=f'(x_0)(x-x_0)+y_0"),
      item(t('Hàm phân thức bậc nhất'), 'y=\\frac{ax+b}{cx+d}', 'y=\\frac{ax+b}{cx+d}'),
      item(t('Phương trình mặt phẳng'), 'ax+by+cz+d=0', 'ax+by+cz+d=0', 'oxyz'),
      item(t('Phương trình mặt cầu'), '(x-a)^2+(y-b)^2+(z-c)^2=R^2', '(x-a)^{2}+(y-b)^{2}+(z-c)^{2}=R^{2}', 'oxyz'),
      item(t('Đường thẳng dạng tham số'), '\\begin{cases}x=x_0+at\\\\y=y_0+bt\\\\z=z_0+ct\\end{cases}', '\\begin{cases}x=x_0+at\\\\y=y_0+bt\\\\z=z_0+ct\\end{cases}', 'phuong trinh oxyz'),
      item(t('Đường thẳng dạng chính tắc'), '\\frac{x-x_0}{a}=\\frac{y-y_0}{b}=\\frac{z-z_0}{c}', '\\frac{x-x_0}{a}=\\frac{y-y_0}{b}=\\frac{z-z_0}{c}', 'phuong trinh oxyz'),
      item(t('Khoảng cách từ điểm đến mặt phẳng'), 'd=\\frac{|ax_0+by_0+cz_0+d|}{\\sqrt{a^2+b^2+c^2}}', '\\frac{\\left|ax_0+by_0+cz_0+d\\right|}{\\sqrt{a^{2}+b^{2}+c^{2}}}', 'oxyz'),
      item(t('Độ dài đoạn thẳng trong không gian'), 'AB=\\sqrt{(x_B-x_A)^2+\\ldots}', 'AB=\\sqrt{(x_B-x_A)^{2}+(y_B-y_A)^{2}+(z_B-z_A)^{2}}', 'khoang cach oxyz'),
      item(t('Cosin góc giữa hai vectơ'), '\\cos(\\vec{a},\\vec{b})=\\frac{\\vec{a}\\cdot\\vec{b}}{|\\vec{a}|\\cdot|\\vec{b}|}', '\\cos\\left(\\vec{a},\\vec{b}\\right)=\\frac{\\vec{a}\\cdot\\vec{b}}{\\left|\\vec{a}\\right|\\cdot\\left|\\vec{b}\\right|}'),
      item(t('Công thức xác suất có điều kiện'), 'P(A\\mid B)=\\frac{P(AB)}{P(B)}', 'P(A\\mid B)=\\frac{P(AB)}{P(B)}'),
      item(t('Xác suất toàn phần'), 'P(A)=P(B)P(A\\mid B)+\\ldots', 'P(A)=P(B)\\cdot P(A\\mid B)+P(\\overline{B})\\cdot P(A\\mid\\overline{B})'),
      item(t('Công thức Bayes'), 'P(B\\mid A)=\\frac{P(B)P(A\\mid B)}{P(A)}', 'P(B\\mid A)=\\frac{P(B)\\cdot P(A\\mid B)}{P(A)}'),
      item(t('Định lý cosin'), 'a^2=b^2+c^2-2bc\\cos A', 'a^{2}=b^{2}+c^{2}-2bc\\cos A', 'dinh li'),
      item(t('Cấp số cộng'), 'u_n=u_1+(n-1)d', 'u_n=u_1+(n-1)d'),
      item(t('Cấp số nhân'), 'u_n=u_1\\cdot q^{n-1}', 'u_n=u_1\\cdot q^{n-1}'),
    ],
  },
];
