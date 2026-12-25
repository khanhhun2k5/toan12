// Phụ huynh in bài đã giao cho con. Máy chủ chỉ trả đáp án khi con đã nộp bài.
import { t } from '@toan12/shared';
import { useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { fmtDateTime } from '../../lib/format';
import { ErrorState, PageSkeleton } from '../../components/ui';
import { ExamSheet } from '../../components/ExamSheet';

export default function PrintAssignment() {
  const { assignmentId = '' } = useParams();
  // Con vừa nộp bài thì lần mở sau phải có đáp án: luôn tải mới
  const q = useQuery({ queryKey: ['assignment-print', assignmentId], queryFn: () => api.assignments.printable(assignmentId), staleTime: 0 });
  if (q.isPending) return <div className="mx-auto max-w-3xl p-6"><PageSkeleton /></div>;
  if (q.isError) return <div className="mx-auto max-w-xl p-6"><ErrorState message={q.error.message} onRetry={() => void q.refetch()} /></div>;
  const a = q.data;
  return (
    <ExamSheet
      title={a.examTitle}
      description={a.description}
      durationMin={a.durationMin}
      kicker={a.kind === 'homework' ? t('PHIẾU BÀI TẬP') : t('PHIẾU HỌC TẬP')}
      studentName={a.studentName}
      aside={a.dueAt && <p>{t('Hạn nộp: {0}', fmtDateTime(a.dueAt))}</p>}
      questions={a.questions}
      backTo={`/p/child/${a.studentId}?tab=homework`}
      canShowAnswers={a.hasAnswers}
      answersNote={t('Đáp án và lời giải sẽ in được sau khi con nộp bài.')}
    />
  );
}
