// Bộ sinh câu hỏi không dùng AI: chạy ngay trên máy người dùng, không gọi mạng, đáp án tính bằng công thức.
// Thêm dạng mới: viết thêm một khuôn `.add(...)` ở calculus.ts, geometry.ts, algebra.ts hoặc data.ts.
import type { Level, QuestionInput, QuestionType } from '../types';
import { validateQuestion } from '../validate';
import { ALGEBRA } from './algebra';
import { CALCULUS } from './calculus';
import { Retry, makeRng, type Rng, type Template } from './core';
import { DATA } from './data';
import { EXTRA } from './extra';
import { GEOMETRY } from './geometry';

export const TEMPLATES: readonly Template[] = [...CALCULUS, ...GEOMETRY, ...ALGEBRA, ...DATA, ...EXTRA];

/** Chủ đề theo khối lớp, đúng thứ tự hiện trong ô chọn */
export const GRADES: { grade: string; topics: string[] }[] = [
  { grade: 'Lớp 12', topics: ['Ứng dụng đạo hàm', 'Vectơ và hệ toạ độ trong không gian', 'Mẫu số liệu ghép nhóm', 'Nguyên hàm và tích phân', 'Phương trình mặt phẳng', 'Phương trình đường thẳng', 'Phương trình mặt cầu', 'Xác suất có điều kiện'] },
  { grade: 'Lớp 11', topics: ['Lượng giác', 'Dãy số, cấp số cộng và cấp số nhân', 'Giới hạn và hàm số liên tục', 'Hàm số mũ và hàm số lôgarit', 'Đạo hàm', 'Quan hệ vuông góc và thể tích', 'Biến cố và xác suất'] },
  { grade: 'Lớp 10', topics: ['Mệnh đề và tập hợp', 'Bất phương trình bậc nhất hai ẩn và tối ưu tuyến tính', 'Hàm số bậc hai và tam thức bậc hai', 'Hệ thức lượng trong tam giác', 'Vectơ trong mặt phẳng', 'Phương pháp toạ độ trong mặt phẳng', 'Đại số tổ hợp', 'Các số đặc trưng của mẫu số liệu'] },
  { grade: 'Chuyên đề', topics: ['Hệ phương trình bậc nhất ba ẩn', 'Phép biến hình trong mặt phẳng', 'Lí thuyết đồ thị', 'Biến ngẫu nhiên rời rạc', 'Lãi suất và toán tài chính'] },
];
/** Các chủ đề ra trong đề tổng hợp thi tốt nghiệp: toàn bộ lớp 12 và phần cốt lõi lớp 11 */
const EXAM_TOPICS = new Set([...GRADES[0]!.topics, 'Lượng giác', 'Dãy số, cấp số cộng và cấp số nhân', 'Hàm số mũ và hàm số lôgarit', 'Quan hệ vuông góc và thể tích', 'Biến cố và xác suất']);

export const subtopicsOf = (topic: string) => [...new Set(TEMPLATES.filter((t) => t.topic === topic).map((t) => t.subtopic))];

/** Một câu từ khuôn: số không đẹp thì chọn lại */
export function makeQuestion(t: Template, r: Rng): QuestionInput {
  for (let i = 0; i < 400; i++) {
    try {
      const m = t.make(r);
      // Hai cách tính lệch nhau thì không bao giờ đưa ra
      if (!m.ok) continue;
      const v = validateQuestion({ type: t.type, level: t.level, topic: t.topic, subtopic: t.subtopic, content: m.content, options: m.options, answer: m.answer, solution: m.solution, tags: ['Sinh tự động'], figures: {} });
      if (v.ok) return v.value;
    } catch (e) {
      if (!(e instanceof Retry)) throw e;
    }
  }
  throw new Error(`Không sinh được câu cho dạng "${t.subtopic}".`);
}

export interface GenerateOptions {
  /** '' = đề tổng hợp nhiều chủ đề */
  topic: string;
  subtopic?: string;
  level?: Level | null;
  counts: Record<QuestionType, number>;
  seed?: number;
  /** Nội dung các câu đã có, để không ra trùng */
  exclude?: string[];
}

/** Khuôn phù hợp nhất: đúng dạng bài và mức độ; không có thì lấy mức gần nhất, rồi tới cả chủ đề. */
function candidates(o: GenerateOptions, type: QuestionType): Template[] {
  const base = TEMPLATES.filter((t) => t.type === type && (o.topic ? t.topic === o.topic : EXAM_TOPICS.has(t.topic)));
  const sub = o.subtopic ? base.filter((t) => t.subtopic === o.subtopic) : base;
  const pool = sub.length ? sub : base;
  if (!o.level) return pool;
  const gap = Math.min(...pool.map((t) => Math.abs(t.level - o.level!)));
  return pool.filter((t) => Math.abs(t.level - o.level!) === gap);
}

export function generateQuestions(o: GenerateOptions): QuestionInput[] {
  const r = makeRng(o.seed ?? Math.floor(Math.random() * 2 ** 32));
  const seen = new Set(o.exclude);
  const out: QuestionInput[] = [];
  for (const type of ['mcq', 'tf', 'short'] as const) {
    const pool = candidates(o, type);
    if (!pool.length) continue;
    const list: QuestionInput[] = [];
    const usedTopic = new Map<string, number>();
    let bag: Template[] = [];
    for (let guard = 0; list.length < o.counts[type] && guard < o.counts[type] * 30; guard++) {
      if (!bag.length) bag = r.shuffle(pool);
      // Đề tổng hợp: ưu tiên chủ đề chưa ra để trải đều
      bag.sort((a, b) => (usedTopic.get(a.topic) ?? 0) - (usedTopic.get(b.topic) ?? 0));
      const t = bag.shift()!;
      const q = makeQuestion(t, r);
      if (seen.has(q.content)) continue;
      seen.add(q.content);
      usedTopic.set(t.topic, (usedTopic.get(t.topic) ?? 0) + 1);
      list.push(q);
    }
    // Từ dễ tới khó trong mỗi phần
    out.push(...list.sort((a, b) => a.level - b.level));
  }
  return out;
}
