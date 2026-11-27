import { CheckCircle, MinusCircle, XCircle } from '@phosphor-icons/react';
import { STATUS_LABELS, type AssignmentStatus, type QuestionResult } from '@toan12/shared';
import { Chip } from './ui';

const STATUS_TONE: Record<AssignmentStatus, 'muted' | 'warn' | 'good' | 'bad'> = {
  pending: 'muted',
  in_progress: 'warn',
  submitted: 'good',
  late: 'warn',
  overdue: 'bad',
};

export function StatusChip({ status }: { status: AssignmentStatus }) {
  return <Chip tone={STATUS_TONE[status]}>{STATUS_LABELS[status]}</Chip>;
}

/** Đúng / sai / một phần theo kết quả chấm một câu */
export function ResultBadge({ result, answered = true }: { result: QuestionResult; answered?: boolean }) {
  if (result.correct) {
    return (
      <Chip tone="good">
        <CheckCircle size={16} weight="fill" aria-hidden /> Đúng
      </Chip>
    );
  }
  if (result.earned > 0) {
    return (
      <Chip tone="warn">
        <MinusCircle size={16} weight="fill" aria-hidden /> Một phần
      </Chip>
    );
  }
  return (
    <Chip tone="bad">
      <XCircle size={16} weight="fill" aria-hidden /> {answered ? 'Sai' : 'Chưa trả lời'}
    </Chip>
  );
}
