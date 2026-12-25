// Nhật ký buổi học của một học sinh, xem theo tháng (gia sư, phụ huynh).
import { useQuery } from '@tanstack/react-query';
import { vnMonth } from '@toan12/shared';
import { api } from '../lib/api';
import { useParamState } from '../lib/hooks';
import { MonthPicker, PhoneMonth } from './MonthPicker';
import { SessionMonth } from './SessionMonth';
import { Async, ListSkeleton } from './ui';

export const useMonthParam = () => useParamState('thang', vnMonth());
export function MonthFilter() {
  const [month, setMonth] = useMonthParam();
  return <MonthPicker month={month} onChange={setMonth} />;
}
export function PhoneMonthFilter() {
  const [month, setMonth] = useMonthParam();
  return <PhoneMonth month={month} onChange={setMonth} />;
}
export function StudentSessions({ studentId }: { studentId: string }) {
  const [month] = useMonthParam();
  const q = useQuery({ queryKey: ['sessions', { studentId, month }], queryFn: () => api.sessions.list({ studentId, month }) });
  return (
    <>
    <PhoneMonthFilter />
    <Async q={q} skeleton={<ListSkeleton rows={3} className="h-24" />}>
      {(d) => <SessionMonth month={month} sessions={d.sessions} />}
    </Async>
    </>
  );
}
