// Dựng SubmissionFact (đầu vào của computeRewards) từ attempts + assignments.
// correctByType đếm từ results + snapshot types ngay trong SQLite (json_each) nên không phải tải snapshot lớn.
import {
  computeRewards,
  type Praise,
  type Progress,
  type QuestionResult,
  type QuestionType,
  type RewardState,
  type SubmissionFact,
} from '@toan12/shared';
import { num, rows, type Row } from '../lib/db';

/** Lấy facts của nhiều học sinh bằng 2 truy vấn (1 round trip). `excludeAttemptId` dùng khi tính "trước khi nộp". */
export async function loadFacts(
  db: D1Database,
  studentIds: string[],
  excludeAttemptId?: string,
): Promise<Map<string, SubmissionFact[]>> {
  const out = new Map<string, SubmissionFact[]>(studentIds.map((id) => [id, []]));
  if (studentIds.length === 0) return out;
  const ids = JSON.stringify(studentIds);
  const excl = excludeAttemptId ?? '';
  const [factRows, typeRows] = await db.batch<Row>([
    db
      .prepare(
        `SELECT t.id AS attempt_id, t.student_id, a.kind, t.submitted_at, a.due_at, t.score10
         FROM attempts t JOIN assignments a ON a.id = t.assignment_id AND a.deleted = 0
         WHERE t.submitted_at IS NOT NULL AND t.id <> ? AND t.student_id IN (SELECT value FROM json_each(?))
         ORDER BY t.submitted_at`,
      )
      .bind(excl, ids),
    db
      .prepare(
        `SELECT t.id AS attempt_id, json_extract(s.value, '$.type') AS qtype, COUNT(*) AS n
         FROM attempts t JOIN assignments a ON a.id = t.assignment_id AND a.deleted = 0,
              json_each(t.snapshot) s, json_each(t.results) r
         WHERE t.submitted_at IS NOT NULL AND t.id <> ? AND t.student_id IN (SELECT value FROM json_each(?))
           AND json_extract(r.value, '$.questionId') = json_extract(s.value, '$.questionId')
           AND json_extract(r.value, '$.correct') = 1
         GROUP BY t.id, qtype`,
      )
      .bind(excl, ids),
  ]);
  const byAttempt = new Map<string, Partial<Record<QuestionType, number>>>();
  for (const r of typeRows!.results) {
    const id = r.attempt_id as string;
    const m = byAttempt.get(id) ?? {};
    m[r.qtype as QuestionType] = num(r.n);
    byAttempt.set(id, m);
  }
  for (const r of factRows!.results) {
    const list = out.get(r.student_id as string);
    if (!list) continue;
    list.push({
      attemptId: r.attempt_id as string,
      kind: r.kind as SubmissionFact['kind'],
      submittedAt: r.submitted_at as string,
      dueAt: (r.due_at as string | null) ?? null,
      score10: num(r.score10),
      correctByType: byAttempt.get(r.attempt_id as string) ?? {},
    });
  }
  return out;
}

/** Fact của lần nộp vừa chấm (tính trong bộ nhớ từ snapshot + results). */
export function factFromGrading(args: {
  attemptId: string;
  kind: SubmissionFact['kind'];
  submittedAt: string;
  dueAt: string | null;
  score10: number;
  types: Record<string, QuestionType>;
  results: QuestionResult[];
}): SubmissionFact {
  const correctByType: Partial<Record<QuestionType, number>> = {};
  for (const r of args.results) {
    const t = args.types[r.questionId];
    if (r.correct && t) correctByType[t] = (correctByType[t] ?? 0) + 1;
  }
  return {
    attemptId: args.attemptId,
    kind: args.kind,
    submittedAt: args.submittedAt,
    dueAt: args.dueAt,
    score10: args.score10,
    correctByType,
  };
}

export function rowToPraise(r: Row): Praise {
  return {
    id: r.id as string,
    studentId: r.student_id as string,
    message: r.message as string,
    sticker: r.sticker as string,
    createdAt: r.created_at as string,
  };
}

export function toProgress(studentId: string, state: RewardState, praises: Praise[]): Progress {
  return {
    studentId,
    xp: state.xp,
    level: state.level,
    xpToNext: state.xpToNext,
    streak: state.streak,
    badges: state.badges.map((b) => ({ id: b.id, earnedAt: b.earnedAt })),
    best: state.best,
    praises,
  };
}

/** 20 lời khen gần nhất của mỗi học sinh trong 1 truy vấn (window function). */
export async function loadPraises(db: D1Database, studentIds: string[], perStudent = 20): Promise<Map<string, Praise[]>> {
  const out = new Map<string, Praise[]>(studentIds.map((id) => [id, []]));
  if (studentIds.length === 0) return out;
  const list = await rows(
    db
      .prepare(
        `SELECT id, student_id, message, sticker, created_at FROM (
           SELECT p.*, ROW_NUMBER() OVER (PARTITION BY student_id ORDER BY created_at DESC, id DESC) AS rn
           FROM praises p WHERE student_id IN (SELECT value FROM json_each(?))
         ) WHERE rn <= ? ORDER BY created_at DESC, id DESC`,
      )
      .bind(JSON.stringify(studentIds), perStudent),
  );
  for (const r of list) out.get(r.student_id as string)?.push(rowToPraise(r));
  return out;
}

/** Progress của nhiều học sinh. */
export async function loadProgress(db: D1Database, studentIds: string[]): Promise<Map<string, Progress>> {
  const [facts, praises] = await Promise.all([loadFacts(db, studentIds), loadPraises(db, studentIds)]);
  const out = new Map<string, Progress>();
  for (const id of studentIds) out.set(id, toProgress(id, computeRewards(facts.get(id) ?? []), praises.get(id) ?? []));
  return out;
}
