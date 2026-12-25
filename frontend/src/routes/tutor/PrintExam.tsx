// In đề / phiếu học tập / phiếu bài tập của gia sư.
// ?session=<id> điền tên học sinh + ngày học; ?kind=class|homework đặt tiêu đề phiếu.
import { useParams, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { fmtYmd } from '../../lib/format';
import { ErrorState, PageSkeleton } from '../../components/ui';
import { ExamSheet } from '../../components/ExamSheet';

const KICKER: Record<string, string> = { class: 'PHIẾU HỌC TẬP', homework: 'PHIẾU BÀI TẬP' };

export default function PrintExam() {
  const { examId = '' } = useParams();
  const [params] = useSearchParams();
  const sessionId = params.get('session') ?? '';
  const kind = params.get('kind') ?? '';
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
      kicker={KICKER[kind]}
      studentName={s?.studentName}
      aside={s && <p>Ngày {fmtYmd(s.date)}</p>}
      subject={s?.topic}
      questions={e.questions.map((x) => x.question)}
      backTo={sessionId ? '/t/sessions' : '/t/exams'}
      canShowAnswers
      defaultAnswers={params.get('answers') === '1'}
      defaultWorkspace={kind === 'class'}
    />
  );
}
