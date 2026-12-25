// Câu prompt mẫu để dán vào ChatGPT, Gemini, Claude...: AI trả về mã LaTeX ex_test mà trang Nhập đọc được ngay.
// Prompt luôn viết bằng tiếng Việt vì đề bằng tiếng Việt. docs/PROMPT-SINH-DE.md được kiểm tra khớp với file này.
import { GRADES, subtopicsOf } from './generator';
import type { Level, QuestionType } from './types';

const LEVEL_NAME: Record<Level, string> = { 1: 'nhận biết', 2: 'thông hiểu', 3: 'vận dụng', 4: 'vận dụng cao' };
const TYPE_NAME: Record<QuestionType, string> = { mcq: 'trắc nghiệm 4 phương án', tf: 'đúng/sai 4 ý', short: 'trả lời ngắn' };

/** Ba câu mẫu, mỗi dạng một câu; cũng là phần ví dụ trong prompt */
export const PROMPT_SAMPLES: Record<QuestionType, string> = {
  mcq: String.raw`\begin{ex}%[Mức độ: 1]%[Chủ đề: Ứng dụng đạo hàm]%[Dạng: Tính đơn điệu]
Hàm số $y=x^3-3x$ nghịch biến trên khoảng nào dưới đây?
\choice
{$(0;2)$}
{\True $(-1;1)$}
{$(1;+\infty)$}
{$(-\infty;-1)$}
\loigiai{Ta có $y'=3x^2-3$ và $y'<0 \Leftrightarrow -1<x<1$. Vậy hàm số nghịch biến trên $(-1;1)$.}
\end{ex}`,
  tf: String.raw`\begin{ex}%[Mức độ: 3]%[Chủ đề: Nguyên hàm và tích phân]%[Dạng: Bài toán chuyển động]
Một ô tô đang chạy thì người lái đạp phanh. Từ lúc đó, ô tô chuyển động chậm dần đều với vận tốc $v(t)=12-2t$ (m/s), trong đó $t$ là thời gian tính bằng giây kể từ lúc đạp phanh.
\choiceTF
{\True Vận tốc của ô tô tại thời điểm $t=2$ là $8$ m/s.}
{Ô tô dừng hẳn sau $5$ giây kể từ lúc đạp phanh.}
{\True Quãng đường ô tô đi được từ lúc đạp phanh đến khi dừng hẳn là $36$ m.}
{Quãng đường ô tô đi được trong $3$ giây đầu là $30$ m.}
\loigiai{a) Đúng: $v(2)=12-4=8$.

b) Sai: $v(t)=0 \Leftrightarrow t=6$.

c) Đúng: $\displaystyle\int_0^6 (12-2t)\,dt=72-36=36$.

d) Sai: $\displaystyle\int_0^3 (12-2t)\,dt=36-9=27$.}
\end{ex}`,
  short: String.raw`\begin{ex}%[Mức độ: 2]%[Chủ đề: Xác suất có điều kiện]%[Dạng: Tính xác suất có điều kiện]
Cho hai biến cố $A$, $B$ thoả mãn $P(B)=0{,}4$ và $P(AB)=0{,}1$. Tính $P(A|B)$.
\shortans{0,25}
\loigiai{Ta có $P(A|B)=\dfrac{P(AB)}{P(B)}=\dfrac{0{,}1}{0{,}4}=0{,}25$.}
\end{ex}`,
};

export interface PromptOptions {
  /** Cả đề hay chỉ một câu */
  kind: 'exam' | 'question';
  /** '' = đề tổng hợp */
  topic?: string;
  subtopic?: string;
  /** null = AI tự phân bố mức độ */
  level?: Level | null;
  /** Dùng cho cả đề */
  counts?: Record<QuestionType, number>;
  /** Dùng cho một câu */
  type?: QuestionType;
  notes?: string;
}

export const DEFAULT_COUNTS: Record<QuestionType, number> = { mcq: 12, tf: 4, short: 6 };
const ORDER: QuestionType[] = ['mcq', 'tf', 'short'];

function request(o: PromptOptions, types: QuestionType[], counts: Record<QuestionType, number>): string[] {
  const topic = o.topic?.trim();
  const sub = o.subtopic?.trim();
  const known = topic ? subtopicsOf(topic) : [];
  const total = types.reduce((n, k) => n + counts[k], 0);
  return [
    o.kind === 'exam' ? `- Số câu: ${types.map((k) => `${counts[k]} câu ${TYPE_NAME[k]}`).join(', ')}; tổng ${total} câu, xếp đúng thứ tự này.` : `- Số câu: đúng 1 câu ${TYPE_NAME[types[0]!]}.`,
    topic ? `- Chủ đề: ${topic}.` : `- Chủ đề: ${o.kind === 'exam' ? 'đề tổng hợp, chia đều' : 'chọn một'} trong các chủ đề Toán 12: ${GRADES[0]!.topics.join('; ')}.`,
    ...(sub ? [`- Dạng bài: ${sub}.`] : known.length ? [`- Dạng bài: ${o.kind === 'exam' ? 'chọn đa dạng' : 'chọn một'} trong: ${known.join('; ')}.`] : []),
    o.level
      ? `- Mức độ: ${o.level} (${LEVEL_NAME[o.level]}).`
      : o.kind === 'exam'
        ? '- Mức độ: khoảng 40% mức 1, 30% mức 2, 20% mức 3, 10% mức 4; trong mỗi phần xếp từ dễ đến khó.'
        : '- Mức độ: 2 (thông hiểu).',
    ...(o.notes?.trim() ? [`- Yêu cầu thêm: ${o.notes.trim()}`] : []),
  ];
}

const RULE: Record<QuestionType, string> = {
  mcq: String.raw`- Trắc nghiệm: \choice rồi đúng 4 nhóm {...}; đúng một nhóm bắt đầu bằng \True. Phương án sai phải xuất phát từ lỗi học sinh hay mắc. Vị trí phương án đúng thay đổi giữa các câu.`,
  tf: String.raw`- Đúng/sai: \choiceTF rồi đúng 4 nhóm {...}; mỗi ý đúng bắt đầu bằng \True, ý sai thì không. Có cả ý đúng và ý sai, độ khó tăng dần.`,
  short: String.raw`- Trả lời ngắn: \shortans{...} chỉ chứa một số, tối đa 4 ký tự gồm chữ số, dấu trừ và dấu phẩy thập phân, ví dụ 12 hoặc -1,5 hoặc 0,25. Không ghi đơn vị, phân số hay căn. Kết quả lẻ thì nêu rõ trong đề cần làm tròn đến hàng nào.`,
};

/** Soạn câu prompt hoàn chỉnh, dán vào AI nào cũng được */
export function buildPrompt(o: PromptOptions): string {
  const counts = o.counts ?? DEFAULT_COUNTS;
  const types = o.kind === 'question' ? [o.type ?? 'mcq'] : ORDER.filter((k) => counts[k] > 0);
  return [
    `Bạn là giáo viên Toán THPT giàu kinh nghiệm ở Việt Nam, soạn đề theo cấu trúc thi tốt nghiệp THPT từ năm 2025. Hãy soạn ${o.kind === 'exam' ? 'một đề' : 'một câu hỏi'} theo yêu cầu sau.`,
    '',
    'YÊU CẦU',
    ...request(o, types, counts),
    '',
    'ĐỊNH DẠNG (phần mềm sẽ đọc tự động, sai định dạng là không nhập được)',
    '- Chỉ trả về một khối mã LaTeX duy nhất, không viết gì ngoài khối mã, không có \\documentclass hay phần mở đầu.',
    '- Mỗi câu nằm trong \\begin{ex} ... \\end{ex}. Ngay sau \\begin{ex}, trên cùng dòng, ghi %[Mức độ: 1 đến 4]%[Chủ đề: ...]%[Dạng: ...]. Mức 1 nhận biết, 2 thông hiểu, 3 vận dụng, 4 vận dụng cao.',
    '- Ngoài dòng đó không dùng chú thích %. Dấu phần trăm trong đề viết là \\%.',
    ...types.map((k) => RULE[k]),
    '- Cuối mỗi câu có \\loigiai{...}: lời giải đủ bước, ngắn gọn, nêu rõ kết luận. Các dấu { } phải cân bằng.',
    '- Không tự đánh số "Câu 1", không ghi "A.", "B.", "a)", "b)" ở đầu phương án hoặc mệnh đề.',
    '',
    'CÁCH VIẾT TOÁN',
    '- Mọi công thức đặt trong $...$ và chỉ dùng lệnh LaTeX chuẩn mà KaTeX hiển thị được. Không dùng lệnh riêng như \\heva, \\hoac, \\immini, \\vv; hệ phương trình dùng \\begin{cases} ... \\end{cases}, vectơ dùng \\overrightarrow.',
    '- Số thập phân trong công thức viết 2{,}5. Toạ độ viết dạng (1;-2;3).',
    '- Bảng số liệu đặt trong $\\begin{array}{|c|c|c|} ... \\end{array}$, chữ trong bảng đặt trong \\text{...}.',
    '- Chỉ vẽ hình khi thật cần, bằng \\begin{tikzpicture} ... \\end{tikzpicture} với các lệnh TikZ cơ bản, không cần gói ngoài. Không dùng \\includegraphics. Không nhắc đến hình nếu không vẽ.',
    '- Viết tiếng Việt chuẩn, đúng thuật ngữ sách giáo khoa, đủ dữ kiện, số liệu hợp lý.',
    '',
    'KIỂM TRA TRƯỚC KHI TRẢ LỜI',
    `- Tự giải lại ${o.kind === 'exam' ? 'từng câu' : 'câu này'} bằng cách độc lập với lời giải; đáp án phải đúng và duy nhất, khớp với lời giải. Sai thì sửa rồi mới trả lời.`,
    ...(o.kind === 'exam' ? ['- Đếm lại số câu từng dạng. Các câu không trùng ý, không chỉ khác số liệu.'] : []),
    '',
    'VÍ DỤ ĐÚNG ĐỊNH DẠNG (chỉ để theo mẫu, không chép lại nội dung)',
    ...types.flatMap((k) => ['', PROMPT_SAMPLES[k]]),
  ].join('\n');
}
