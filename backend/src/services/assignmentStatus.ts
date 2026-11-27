// Tính AssignmentStatus khi đọc (không lưu trong DB) theo quy tắc ở docs/API.md.
import { isOnTime, type AssignmentStatus } from '@toan12/shared';

export interface StatusInput {
  dueAt: string | null;
  attemptId: string | null;
  submittedAt: string | null;
}

export function computeStatus(a: StatusInput, now: Date = new Date()): AssignmentStatus {
  if (a.attemptId && a.submittedAt) {
    return isOnTime({ submittedAt: a.submittedAt, dueAt: a.dueAt }) ? 'submitted' : 'late';
  }
  const overdue = a.dueAt !== null && Date.parse(a.dueAt) < now.getTime();
  if (overdue) return 'overdue';
  return a.attemptId ? 'in_progress' : 'pending';
}
