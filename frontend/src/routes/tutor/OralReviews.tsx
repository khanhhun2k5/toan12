import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ORAL_OUTCOMES, type OralOutcome, type OralReview } from '@toan12/shared';
import { QuestionView } from '../../components/QuestionView';
import { Async, Button, Card, FormErrors, ListSkeleton } from '../../components/ui';
import { api } from '../../lib/api';

export function OralReviews({ studentId }: { studentId: string }) {
  const query = useQuery({ queryKey: ['oral-reviews', studentId], queryFn: () => api.oralReviews.list(studentId) });
  return (
    <Card>
      <h2 className="mb-3 text-lg font-semibold">Hỏi lại đầu buổi</h2>
      <Async q={query} skeleton={<ListSkeleton rows={1} className="h-12" />}>
        {({ reviews }) => {
          const recorded = reviews.filter((r) => r.outcome);
          return (
            <div className="grid gap-3">
              {reviews.length === 0 && <p className="text-sm text-muted">Khi học sinh nộp bài có bật hỏi lại, một câu làm đúng sẽ xuất hiện ở đây.</p>}
              {recorded.length > 0 && <p>Tự làm được {recorded.filter((r) => r.outcome === 'independent').length}/{recorded.length} câu đã hỏi lại.</p>}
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
      <summary className="cursor-pointer font-semibold">{review.examTitle} · Câu {review.questionNumber} · {review.outcome ? ORAL_OUTCOMES[review.outcome] : 'Chờ hỏi lại'}</summary>
      <div className="mt-3 grid gap-3">
        <QuestionView q={review.question} />
        <p className="text-sm text-muted">Mời học sinh giải thích một bước, rồi thử đổi một dữ kiện.</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Kết quả hỏi lại">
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
