// Nội dung dải trái của hồ sơ học sinh, đổi theo mục đang xem. Dùng chung cho gia sư và phụ huynh.
import { AssignmentFilters, useAssignmentFilters, useStudentAssignments } from '../../components/lists';
import { MonthFilter } from '../../components/StudentSessions';
import { LearningFilters, useLearningFilters } from './LearningDashboard';

export function usePanelState(tab: string): { active: number; onClear: () => void; phone?: boolean } {
  const learning = useLearningFilters();
  const list = useAssignmentFilters();
  if (tab === 'overview') return { active: learning.active, onClear: learning.clear };
  if (tab === 'homework') return { active: list.active, onClear: list.clear };
  return { active: 0, onClear: learning.clear, phone: false };
}

export function StudentPanel({ tab, studentId }: { tab: string; studentId: string }) {
  const q = useStudentAssignments(studentId, tab === 'homework');
  if (tab === 'overview') return <LearningFilters studentId={studentId} />;
  if (tab === 'homework') return <AssignmentFilters list={q.data?.assignments ?? []} />;
  if (tab === 'sessions' || tab === 'fees') return <MonthFilter />;
  return null;
}
