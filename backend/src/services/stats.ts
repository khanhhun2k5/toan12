// Thống kê: vài truy vấn tổng hợp (1 batch) rồi tính bằng JS.
import {
  lastMonths,
  vnMonth,
  type AssignmentKind,
  type AssignmentStatus,
  type QuestionType,
  type StudentStats,
  type TutorOverview,
} from '@toan12/shared';
import { notFound } from '../lib/http';
import { num, strOrNull, type Row } from '../lib/db';
import { listAssignments } from './assignments';
import { computeStatus } from './assignmentStatus';

const round2 = (n: number) => Math.round(n * 100) / 100;
const TYPES: QuestionType[] = ['mcq', 'tf', 'short'];
const monthOf = (iso: string) => vnMonth(new Date(iso));

export async function studentStats(db: D1Database, studentId: string, months: number, now = new Date()): Promise<StudentStats> {
  const monthList = lastMonths(vnMonth(now), months);
  const sinceMonth = monthList[0]!;
  const sinceIso = new Date(`${sinceMonth}-01T00:00:00+07:00`).toISOString();
  const sinceDate = `${sinceMonth}-01`;

  const [nameRes, attemptRes, aggRes, hwRes, sessionRes] = await db.batch<Row>([
    db.prepare("SELECT display_name FROM users WHERE id = ? AND role = 'student'").bind(studentId),
    db
      .prepare(
        `SELECT t.id, t.submitted_at, t.score10, a.kind, e.title
         FROM attempts t JOIN assignments a ON a.id = t.assignment_id AND a.deleted = 0 JOIN exams e ON e.id = t.exam_id
         WHERE t.student_id = ? AND t.submitted_at >= ? ORDER BY t.submitted_at`,
      )
      .bind(studentId, sinceIso),
    db
      .prepare(
        `SELECT json_extract(s.value, '$.type') AS qtype, json_extract(s.value, '$.topic') AS topic,
                SUM(json_extract(r.value, '$.earned')) AS earned, SUM(json_extract(r.value, '$.points')) AS max, COUNT(*) AS n
         FROM attempts t JOIN assignments a ON a.id = t.assignment_id AND a.deleted = 0,
              json_each(t.snapshot) s, json_each(t.results) r
         WHERE t.student_id = ? AND t.submitted_at >= ?
           AND json_extract(r.value, '$.questionId') = json_extract(s.value, '$.questionId')
         GROUP BY qtype, topic`,
      )
      .bind(studentId, sinceIso),
    db
      .prepare(
        `SELECT a.due_at, a.assigned_at, t.id AS attempt_id, t.submitted_at
         FROM assignments a LEFT JOIN attempts t ON t.assignment_id = a.id
         WHERE a.student_id = ? AND a.deleted = 0 AND a.kind = 'homework' AND a.assigned_at >= ?`,
      )
      .bind(studentId, sinceIso),
    db
      .prepare(
        `SELECT substr(date, 1, 7) AS month, COUNT(*) AS n FROM sessions
         WHERE student_id = ? AND status = 'done' AND date >= ? GROUP BY month`,
      )
      .bind(studentId, sinceDate),
  ]);

  const name = nameRes!.results[0];
  if (!name) throw notFound('Không tìm thấy học sinh.');

  const timeline = attemptRes!.results.map((r) => ({
    attemptId: r.id as string,
    date: r.submitted_at as string,
    title: r.title as string,
    score10: num(r.score10),
    kind: r.kind as AssignmentKind,
  }));

  const typeAcc = new Map<QuestionType, { earned: number; max: number }>(TYPES.map((t) => [t, { earned: 0, max: 0 }]));
  const topicAcc = new Map<string, { earned: number; max: number; count: number }>();
  for (const r of aggRes!.results) {
    const earned = num(r.earned);
    const max = num(r.max);
    const t = typeAcc.get(r.qtype as QuestionType);
    if (t) {
      t.earned += earned;
      t.max += max;
    }
    const topic = strOrNull(r.topic) || 'Chưa phân loại';
    const acc = topicAcc.get(topic) ?? { earned: 0, max: 0, count: 0 };
    acc.earned += earned;
    acc.max += max;
    acc.count += num(r.n);
    topicAcc.set(topic, acc);
  }

  const homework: Record<AssignmentStatus, number> = { pending: 0, in_progress: 0, submitted: 0, late: 0, overdue: 0 };
  const hwTotal = new Map<string, number>();
  const hwOnTime = new Map<string, number>();
  for (const r of hwRes!.results) {
    const status = computeStatus(
      { dueAt: strOrNull(r.due_at), attemptId: strOrNull(r.attempt_id), submittedAt: strOrNull(r.submitted_at) },
      now,
    );
    homework[status]++;
    const m = monthOf(r.assigned_at as string);
    hwTotal.set(m, (hwTotal.get(m) ?? 0) + 1);
    if (status === 'submitted') hwOnTime.set(m, (hwOnTime.get(m) ?? 0) + 1);
  }

  const sessions = new Map(sessionRes!.results.map((r) => [r.month as string, num(r.n)]));
  const scoreByMonth = new Map<string, number[]>();
  for (const p of timeline) {
    const m = monthOf(p.date);
    scoreByMonth.set(m, [...(scoreByMonth.get(m) ?? []), p.score10]);
  }

  return {
    studentId,
    studentName: name.display_name as string,
    timeline,
    byType: TYPES.map((type) => ({ type, ...typeAcc.get(type)! })).map((x) => ({ ...x, earned: round2(x.earned), max: round2(x.max) })),
    byTopic: [...topicAcc]
      .map(([topic, v]) => ({ topic, earned: round2(v.earned), max: round2(v.max), count: v.count }))
      .sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic)),
    homework,
    monthly: monthList.map((month) => {
      const scores = scoreByMonth.get(month) ?? [];
      return {
        month,
        sessions: sessions.get(month) ?? 0,
        avgScore10: scores.length ? round2(scores.reduce((s, x) => s + x, 0) / scores.length) : null,
        homeworkOnTime: hwOnTime.get(month) ?? 0,
        homeworkTotal: hwTotal.get(month) ?? 0,
      };
    }),
  };
}

/**
 * Tổng quan cho gia sư. pendingHomework = BTVN chưa nộp còn hạn (gồm đang làm dở),
 * overdueHomework = BTVN chưa nộp đã quá hạn. Chỉ tính học sinh đang hoạt động.
 */
export async function tutorOverview(db: D1Database, now = new Date()): Promise<TutorOverview> {
  const month = vnMonth(now);
  const nowIso = now.toISOString();
  const [counts, recent] = await Promise.all([
    db
      .prepare(
        `SELECT
           (SELECT COUNT(*) FROM users WHERE role = 'student' AND active = 1) AS students,
           (SELECT COUNT(*) FROM users WHERE role = 'parent' AND active = 1) AS parents,
           (SELECT COUNT(*) FROM questions WHERE deleted = 0) AS questions,
           (SELECT COUNT(*) FROM exams WHERE deleted = 0) AS exams,
           (SELECT COUNT(*) FROM assignments a JOIN users u ON u.id = a.student_id AND u.active = 1
              LEFT JOIN attempts t ON t.assignment_id = a.id
              WHERE a.deleted = 0 AND a.kind = 'homework' AND t.submitted_at IS NULL
                AND (a.due_at IS NULL OR a.due_at >= ?)) AS pending,
           (SELECT COUNT(*) FROM assignments a JOIN users u ON u.id = a.student_id AND u.active = 1
              LEFT JOIN attempts t ON t.assignment_id = a.id
              WHERE a.deleted = 0 AND a.kind = 'homework' AND t.submitted_at IS NULL
                AND a.due_at IS NOT NULL AND a.due_at < ?) AS overdue,
           (SELECT COUNT(*) FROM sessions WHERE status = 'done' AND date BETWEEN ? AND ?) AS sessions,
           (SELECT COALESCE(SUM(fee), 0) FROM sessions WHERE status = 'done' AND date BETWEEN ? AND ?) AS income`,
      )
      .bind(nowIso, nowIso, `${month}-01`, `${month}-31`, `${month}-01`, `${month}-31`)
      .first<Row>(),
    listAssignments(db, { submittedOnly: true, orderBySubmitted: true, limit: 8 }, now),
  ]);
  const c = counts ?? {};
  return {
    studentCount: num(c.students),
    parentCount: num(c.parents),
    questionCount: num(c.questions),
    examCount: num(c.exams),
    pendingHomework: num(c.pending),
    overdueHomework: num(c.overdue),
    sessionsThisMonth: num(c.sessions),
    incomeThisMonth: num(c.income),
    recentSubmissions: recent,
  };
}

