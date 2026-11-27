// Nạp StudentInfo / ParentInfo (kèm liên kết phụ huynh - học sinh) bằng 2 truy vấn.
import type { ParentInfo, StudentInfo } from '@toan12/shared';
import { groupBy, rowToParent, rowToStudent, type Row } from '../lib/db';

const byName = (a: { displayName: string }, b: { displayName: string }) => a.displayName.localeCompare(b.displayName, 'vi');

export async function loadUsers(
  db: D1Database,
  opts: { role?: 'student' | 'parent'; id?: string } = {},
): Promise<{ students: StudentInfo[]; parents: ParentInfo[] }> {
  const where = ["role IN ('student', 'parent')"];
  const params: unknown[] = [];
  if (opts.role) {
    where.push('role = ?');
    params.push(opts.role);
  }
  if (opts.id) {
    where.push('id = ?');
    params.push(opts.id);
  }
  const linkStmt = opts.id
    ? db.prepare('SELECT parent_id, student_id FROM parent_student WHERE parent_id = ? OR student_id = ?').bind(opts.id, opts.id)
    : db.prepare('SELECT parent_id, student_id FROM parent_student');
  const [users, links] = await db.batch<Row>([
    db.prepare(`SELECT * FROM users WHERE ${where.join(' AND ')}`).bind(...params),
    linkStmt,
  ]);
  const parentsOf = groupBy(links!.results, 'student_id', 'parent_id');
  const childrenOf = groupBy(links!.results, 'parent_id', 'student_id');
  const students: StudentInfo[] = [];
  const parents: ParentInfo[] = [];
  for (const r of users!.results) {
    if (r.role === 'student') students.push(rowToStudent(r, parentsOf.get(r.id as string) ?? []));
    else parents.push(rowToParent(r, childrenOf.get(r.id as string) ?? []));
  }
  return { students: students.sort(byName), parents: parents.sort(byName) };
}
