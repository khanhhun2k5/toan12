import { CheckCircle, Circle, Hourglass, MinusCircle, PencilSimple, WarningCircle, XCircle, type Icon } from './icons';
import { STATUS_LABELS, type AssignmentStatus, type QuestionResult, t } from '@toan12/shared';
import { Chip } from './ui';

const STATUS_TONE: Record<AssignmentStatus, 'muted' | 'warn' | 'good' | 'bad'> = {
  pending: 'muted',
  in_progress: 'warn',
  submitted: 'good',
  late: 'warn',
  overdue: 'bad',
};

const STATUS_ICON: Record<AssignmentStatus, Icon> = { pending: Circle, in_progress: PencilSimple, submitted: CheckCircle, late: Hourglass, overdue: WarningCircle };

export function StatusIcon({ status }: { status: AssignmentStatus }) {
  const I = STATUS_ICON[status];
  return <I size={16} aria-hidden />;
}

export function StatusChip({ status }: { status: AssignmentStatus }) {
  return (
    <Chip tone={STATUS_TONE[status]}>
      <StatusIcon status={status} /> {STATUS_LABELS[status]}
    </Chip>
  );
}

/** Đúng / sai / một phần theo kết quả chấm một câu */
export function ResultBadge({ result, answered = true }: { result: QuestionResult; answered?: boolean }) {
  if (result.correct) {
    return (
      <Chip tone="good">
        <CheckCircle size={16} weight="fill" aria-hidden />{t(' Đúng')}
      </Chip>
    );
  }
  if (result.earned > 0) {
    return (
      <Chip tone="warn">
        <MinusCircle size={16} weight="fill" aria-hidden />{t(' Một phần')}
      </Chip>
    );
  }
  return (
    <Chip tone="bad">
      <XCircle size={16} weight="fill" aria-hidden /> {answered ? t('Sai') : t('Chưa trả lời')}
    </Chip>
  );
}
