// In đề / phiếu của gia sư. ?session=<id> điền tên học sinh + ngày học.
import { t } from '@toan12/shared';
import { useParams, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { fmtYmd } from '../../lib/format';
import { ErrorState, PageSkeleton } from '../../components/ui';
import { ExamSheet } from '../../components/ExamSheet';

export default function PrintExam() {
  const { examId = '' } = useParams();
  const [params] = useSearchParams();
  const sessionId = params.get('session') ?? '';
  const exam = useQuery({ queryKey: ['exam', examId], queryFn: () => api.exams.get(examId) });
  const session = useQuery({ queryKey: ['session', sessionId], queryFn: () => api.sessions.get(sessionId), enabled: !!sessionId });

  if (exam.isPending) return <div className="mx-auto max-w-3xl p-6"><PageSkeleton /></div>;
  if (exam.isError) return <div className="mx-auto max-w-xl p-6"><ErrorState message={exam.error.message} onRetry={() => void exam.refetch()} /></div>;
  const e = exam.data.exam;
  const s = session.data?.session;
  return (
    <ExamSheet
      title={e.title}
      description={e.description}
      durationMin={e.durationMin}
      studentName={s?.studentName}
      aside={s && <p>{t('Ngày {0}', fmtYmd(s.date))}</p>}
      subject={s?.topic}
      questions={e.questions.map((x) => x.question)}
      backTo={sessionId ? '/t/sessions' : '/t/exams'}
      canShowAnswers
      allowOwnFont
      defaultAnswers={params.get('answers') === '1'}
    />
  );
}
