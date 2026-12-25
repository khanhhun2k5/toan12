import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ORAL_OUTCOMES, type OralOutcome, type OralReview, t } from '@toan12/shared';
import { FILL_CARD, FILL_SCROLL } from '../../components/layout';
import { QuestionView } from '../../components/QuestionView';
import { Async, Button, Card, EmptyState, FormErrors, ListSkeleton, SectionTitle } from '../../components/ui';
import { Question as ChatIcon } from '../../components/icons';
import { api } from '../../lib/api';

export function OralReviews({ studentId }: { studentId: string }) {
  const query = useQuery({ queryKey: ['oral-reviews', studentId], queryFn: () => api.oralReviews.list(studentId) });
  if (query.data && !query.data.reviews.length) return <EmptyState title={t('Chưa có câu nào để hỏi lại')} hint={t('Khi giao bài, bật mục Hỏi lại một câu đã làm đúng vào đầu buổi sau.')} />;
  return (
    <Card className={FILL_CARD}>
      <SectionTitle icon={ChatIcon}>{t('Hỏi lại đầu buổi')}</SectionTitle>
      <Async q={query} skeleton={<ListSkeleton rows={1} className="h-12" />}>
        {({ reviews }) => {
          const recorded = reviews.filter((r) => r.outcome);
          return (
            <div className={`${FILL_SCROLL} grid content-start gap-2`}>
              {recorded.length > 0 && <p>{t('Tự làm được {0}/{1} câu đã hỏi lại.', recorded.filter((r) => r.outcome === 'independent').length, recorded.length)}</p>}
              {reviews.map((review) => <ReviewRow key={review.attemptId} review={review} studentId={studentId} />)}
            </div>
          );
        }}
      </Async>
    </Card>
  );
}

function ReviewRow({ review, studentId }: { review: OralReview; studentId: string }) {
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: (outcome: OralOutcome) => api.oralReviews.record(review.attemptId, outcome),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['oral-reviews', studentId] }),
  });
  return (
    <details className="rounded-xl border border-line p-3">
      <summary className="cursor-pointer font-semibold">{t('{0}, câu {1}: {2}', review.examTitle, review.questionNumber, review.outcome ? ORAL_OUTCOMES[review.outcome] : t('Chờ hỏi lại'))}</summary>
      <div className="mt-3 grid gap-3">
        <QuestionView q={review.question} />
        <p className="text-sm text-muted">{t('Mời học sinh giải thích một bước, rồi thử đổi một dữ kiện.')}</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('Kết quả hỏi lại')}>
          {(Object.keys(ORAL_OUTCOMES) as OralOutcome[]).map((outcome) => (
            <Button key={outcome} small variant={review.outcome === outcome ? 'primary' : 'secondary'} aria-pressed={review.outcome === outcome} disabled={save.isPending} onClick={() => save.mutate(outcome)}>
              {ORAL_OUTCOMES[outcome]}
            </Button>
          ))}
        </div>
        <FormErrors error={save.error} />
      </div>
    </details>
  );
}
