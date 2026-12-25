// Thống kê: vài truy vấn tổng hợp (1 batch) rồi tính bằng JS.
import {
  lastMonths,
  vnMonth,
  type AssignmentKind,
  type ClassRow,
  type LearningData,
  type Level,
  type QuestionType,
  type TutorOverview,
} from '@toan12/shared';
import { notFound } from '../lib/http';
import { num, strOrNull, type Row } from '../lib/db';
import { listAssignments } from './assignments';
import { computeStatus } from './assignmentStatus';

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Dữ liệu cho trang Kết quả học tập. Trả về mức chi tiết "bài x dạng câu x chủ đề x mức độ";
 * lọc theo kỳ, so với kỳ trước và xu hướng do shared/analytics.ts tính ở trình duyệt.
 * Phân loại lấy từ ngân hàng câu hiện tại nên sửa chủ đề một câu thì thống kê cũ cũng đúng theo.
 */
export async function learningData(db: D1Database, studentId: string, months: number, now = new Date()): Promise<LearningData> {
  const sinceMonth = lastMonths(vnMonth(now), months)[0]!;
  const sinceIso = new Date(`${sinceMonth}-01T00:00:00+07:00`).toISOString();

  const [nameRes, attemptRes, factRes, hwRes, sessionRes] = await db.batch<Row>([
    db.prepare("SELECT display_name FROM users WHERE id = ? AND role = 'student'").bind(studentId),
    db
      .prepare(
        `SELECT t.id, t.submitted_at, t.score10, t.duration_sec, a.kind, e.title
         FROM attempts t JOIN assignments a ON a.id = t.assignment_id AND a.deleted = 0 JOIN exams e ON e.id = t.exam_id
         WHERE t.student_id = ? AND t.submitted_at >= ? ORDER BY t.submitted_at`,
      )
      .bind(studentId, sinceIso),
    db
      .prepare(
        `SELECT t.id, q.type, q.topic, q.subtopic, q.level,
                SUM(json_extract(r.value, '$.earned')) AS earned, SUM(json_extract(r.value, '$.points')) AS max, COUNT(*) AS n,
                SUM(json_extract(r.value, '$.earned') < json_extract(r.value, '$.points')) AS lost
         FROM attempts t JOIN assignments a ON a.id = t.assignment_id AND a.deleted = 0
              JOIN json_each(t.results) r JOIN questions q ON q.id = json_extract(r.value, '$.questionId')
         WHERE t.student_id = ? AND t.submitted_at >= ?
         GROUP BY t.id, q.type, q.topic, q.subtopic, q.level`,
      )
      .bind(studentId, sinceIso),
    db
      .prepare(
        `SELECT a.due_at, a.assigned_at, t.id AS attempt_id, t.submitted_at
         FROM assignments a LEFT JOIN attempts t ON t.assignment_id = a.id
         WHERE a.student_id = ? AND a.deleted = 0 AND a.kind = 'homework' AND a.assigned_at >= ?`,
      )
      .bind(studentId, sinceIso),
    db.prepare("SELECT date, rating FROM sessions WHERE student_id = ? AND status = 'done' AND date >= ? ORDER BY date").bind(studentId, `${sinceMonth}-01`),
  ]);

  const name = nameRes!.results[0];
  if (!name) throw notFound('Không tìm thấy học sinh.');
  return {
    studentId,
    studentName: name.display_name as string,
    asOf: now.toISOString(),
    attempts: attemptRes!.results.map((r) => ({
      id: r.id as string,
      date: r.submitted_at as string,
      title: r.title as string,
      kind: r.kind as AssignmentKind,
      score10: num(r.score10),
      durationSec: r.duration_sec === null ? null : num(r.duration_sec),
    })),
    facts: factRes!.results.map((r) => ({
      attemptId: r.id as string,
      type: r.type as QuestionType,
      topic: strOrNull(r.topic) || 'Chưa phân loại',
      subtopic: strOrNull(r.subtopic) || 'Chưa phân dạng',
      level: num(r.level) as Level,
      earned: round2(num(r.earned)),
      max: round2(num(r.max)),
      count: num(r.n),
      lost: num(r.lost),
    })),
    homework: hwRes!.results.map((r) => ({
      assignedAt: r.assigned_at as string,
      dueAt: strOrNull(r.due_at),
      status: computeStatus({ dueAt: strOrNull(r.due_at), attemptId: strOrNull(r.attempt_id), submittedAt: strOrNull(r.submitted_at) }, now),
    })),
    sessions: sessionRes!.results.map((r) => ({ date: r.date as string, rating: r.rating === null ? null : num(r.rating) })),
  };
}

/** Mỗi học sinh đang hoạt động một dòng: điểm 90 ngày, bài nợ, chủ đề yếu nhất (từ 3 câu trở lên). */
async function classRows(db: D1Database, now: Date): Promise<ClassRow[]> {
  const nowIso = now.toISOString();
  const since = new Date(now.getTime() - 90 * 86_400_000).toISOString();
  const [students, scores, topics] = await db.batch<Row>([
    db
      .prepare(
        `SELECT u.id, u.display_name,
                COALESCE(SUM(a.id IS NOT NULL AND t.submitted_at IS NULL AND a.due_at < ?), 0) AS overdue,
                COALESCE(SUM(a.id IS NOT NULL AND t.submitted_at IS NULL AND (a.due_at IS NULL OR a.due_at >= ?)), 0) AS pending
         FROM users u LEFT JOIN assignments a ON a.student_id = u.id AND a.deleted = 0 AND a.kind = 'homework'
              LEFT JOIN attempts t ON t.assignment_id = a.id
         WHERE u.role = 'student' AND u.active = 1 GROUP BY u.id ORDER BY u.display_name`,
      )
      .bind(nowIso, nowIso),
    db
      .prepare(
        `SELECT t.student_id, t.score10, t.submitted_at FROM attempts t JOIN assignments a ON a.id = t.assignment_id AND a.deleted = 0
         WHERE t.submitted_at >= ? ORDER BY t.submitted_at`,
      )
      .bind(since),
    db
      .prepare(
        `SELECT t.student_id, q.topic, SUM(json_extract(r.value, '$.earned')) * 1.0 / SUM(json_extract(r.value, '$.points')) AS ratio
         FROM attempts t JOIN assignments a ON a.id = t.assignment_id AND a.deleted = 0
              JOIN json_each(t.results) r JOIN questions q ON q.id = json_extract(r.value, '$.questionId')
         WHERE t.submitted_at >= ? AND q.topic <> ''
         GROUP BY t.student_id, q.topic HAVING COUNT(*) >= 3 ORDER BY ratio`,
      )
      .bind(since),
  ]);
  return students!.results.map((s) => {
    const mine = scores!.results.filter((r) => r.student_id === s.id);
    const weak = topics!.results.find((r) => r.student_id === s.id);
    return {
      studentId: s.id as string,
      studentName: s.display_name as string,
      scores: mine.slice(-10).map((r) => num(r.score10)),
      overdue: num(s.overdue),
      pending: num(s.pending),
      lastSubmittedAt: mine.length ? (mine[mine.length - 1]!.submitted_at as string) : null,
      weakTopic: weak ? { topic: weak.topic as string, ratio: num(weak.ratio) } : null,
    };
  });
}

/**
 * Tổng quan cho gia sư. pendingHomework = BTVN chưa nộp còn hạn (gồm đang làm dở),
 * overdueHomework = BTVN chưa nộp đã quá hạn. Chỉ tính học sinh đang hoạt động.
 */
export async function tutorOverview(db: D1Database, now = new Date()): Promise<TutorOverview> {
  const month = vnMonth(now);
  const nowIso = now.toISOString();
  const last = lastMonths(month, 2)[0]!;
  const [counts, recent, rows] = await Promise.all([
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
           (SELECT COALESCE(SUM(fee), 0) FROM sessions WHERE status = 'done' AND date BETWEEN ? AND ?) AS income,
           (SELECT COUNT(*) FROM sessions WHERE status = 'done' AND date BETWEEN ? AND ?) AS sessions_last,
           (SELECT COALESCE(SUM(fee), 0) FROM sessions WHERE status = 'done' AND date BETWEEN ? AND ?) AS income_last`,
      )
      .bind(nowIso, nowIso, `${month}-01`, `${month}-31`, `${month}-01`, `${month}-31`, `${last}-01`, `${last}-31`, `${last}-01`, `${last}-31`)
      .first<Row>(),
    listAssignments(db, { submittedOnly: true, orderBySubmitted: true, limit: 6 }, now),
    classRows(db, now),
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
    sessionsLastMonth: num(c.sessions_last),
    incomeLastMonth: num(c.income_last),
    classRows: rows,
  };
}

