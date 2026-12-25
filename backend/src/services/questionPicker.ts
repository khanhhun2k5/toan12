// Chọn câu ngẫu nhiên từ ngân hàng theo chủ đề / dạng bài / mức độ, ưu tiên câu học sinh chưa được giao.
// Dùng chung cho "Ra đề nhanh" (POST /exams/suggest) và "Tạo phiếu nhanh" (POST /exams/auto).
import type { QuestionType } from '@toan12/shared';
import { badRequest, str } from '../lib/http';
import { num, type Row } from '../lib/db';

export interface PickedQuestion {
  id: string;
  type: QuestionType;
  /** Ít nhất một học sinh được chọn đã từng được giao câu này */
  given: boolean;
}

const TYPES: QuestionType[] = ['mcq', 'tf', 'short'];

const idList = (v: unknown, max: number): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, max) : []);

/** body: { topic, subtopic?, level?, counts, studentId? | studentIds?, exclude? } */
export async function pickQuestions(db: D1Database, body: Record<string, unknown>): Promise<{ picked: PickedQuestion[]; shortage: Record<QuestionType, number> }> {
  const topic = str(body.topic);
  if (!topic) throw badRequest('Chọn chủ đề.');
  const subtopic = str(body.subtopic);
  const level = body.level === undefined || body.level === null || body.level === '' ? null : Number(body.level);
  if (level !== null && ![1, 2, 3, 4].includes(level)) throw badRequest('Mức độ phải từ 1 đến 4.');
  const raw = (body.counts ?? {}) as Record<string, unknown>;
  const counts = { mcq: Number(raw.mcq ?? 0), tf: Number(raw.tf ?? 0), short: Number(raw.short ?? 0) } as Record<QuestionType, number>;
  if (Object.values(counts).some((n) => !Number.isInteger(n) || n < 0)) throw badRequest('Số câu không hợp lệ.');
  const total = counts.mcq + counts.tf + counts.short;
  if (total < 1 || total > 100) throw badRequest('Phiếu cần từ 1 đến 100 câu.');
  const studentIds = [...idList(body.studentIds, 50), ...(str(body.studentId) ? [str(body.studentId)] : [])];
  const exclude = idList(body.exclude, 200);

  const where = ['q.deleted = 0', 'q.type = ?', 'q.topic = ?', 'q.id NOT IN (SELECT value FROM json_each(?))'];
  const extra: unknown[] = [topic, JSON.stringify(exclude)];
  if (subtopic) (where.push('q.subtopic = ?'), extra.push(subtopic));
  if (level !== null) (where.push('q.level = ?'), extra.push(level));
  const types = TYPES.filter((t) => counts[t] > 0);
  const res = await db.batch<Row>(
    types.map((t) =>
      db
        .prepare(
          `SELECT q.id, q.type, EXISTS (SELECT 1 FROM exam_questions eq JOIN assignments a ON a.exam_id = eq.exam_id
             WHERE eq.question_id = q.id AND a.deleted = 0 AND a.student_id IN (SELECT value FROM json_each(?))) AS given
           FROM questions q WHERE ${where.join(' AND ')} ORDER BY given, RANDOM() LIMIT ?`,
        )
        .bind(JSON.stringify(studentIds), t, ...extra, counts[t]),
    ),
  );
  const picked = res.flatMap((r) => r.results).map((r) => ({ id: r.id as string, type: r.type as QuestionType, given: num(r.given) === 1 }));
  if (!picked.length) throw badRequest('Ngân hàng chưa có câu nào khớp chủ đề / dạng bài / mức độ đã chọn.');
  const shortage = Object.fromEntries(types.map((t, i) => [t, counts[t] - res[i]!.results.length])) as Record<QuestionType, number>;
  return { picked, shortage };
}
