import type { AnswerKey, FigureMap, Level, QuestionType } from '@toan12/shared';
import { LEVEL_LABELS, TYPE_LABELS, t } from '@toan12/shared';
import { Check, CheckSquare, ListChecks, TextCursor, type Icon } from './icons';
import { MathText } from './MathText';
import { Chip, cx } from './ui';

/** Phần chung của Question (tutor) và QuestionForStudent (học sinh) */
export interface QView {
  type: QuestionType;
  content: string;
  options: string[];
  figures: FigureMap;
  level?: Level;
  topic?: string;
}

export const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;
export const TF_LABELS = ['a', 'b', 'c', 'd'] as const;

const TYPE_ICONS: Record<QuestionType, Icon> = { mcq: ListChecks, tf: CheckSquare, short: TextCursor };
/** Tên ngắn cho bảng, danh sách và bộ lọc */
export const TYPE_SHORT: Record<QuestionType, string> = { mcq: t('Trắc nghiệm'), tf: t('Đúng sai'), short: t('Trả lời ngắn') };
/** Nhãn dạng câu kèm icon */
export function TypeChip({ type }: { type: QuestionType }) {
  const I = TYPE_ICONS[type];
  return (
    <Chip tone="primary">
      <I size={15} aria-hidden /> {TYPE_LABELS[type]}
    </Chip>
  );
}

/** Hiển thị đề: số câu, nhãn dạng/mức độ, nội dung, phương án. `answer` để đánh dấu đáp án đúng. */
export function QuestionView({ q, index, answer, size = 'normal', hideMeta, hideOptions }: { q: QView; index?: number; answer?: AnswerKey | null; size?: 'normal' | 'large'; hideMeta?: boolean; hideOptions?: boolean }) {
  const large = size === 'large';
  return (
    <div>
      {(index !== undefined || !hideMeta) && (
        <div className="mb-2 flex flex-wrap items-center gap-2">
          {index !== undefined && <span className={cx('font-bold text-primary', large ? 'text-2xl' : 'text-base')}>{t('Câu {0}', index)}</span>}
          {!hideMeta && (
            <>
              <TypeChip type={q.type} />
              {q.level && <Chip>{LEVEL_LABELS[q.level]}</Chip>}
              {q.topic && <Chip>{t(q.topic)}</Chip>}
            </>
          )}
        </div>
      )}
      <MathText source={q.content} figures={q.figures} size={size} />
      {!hideOptions && q.type !== 'short' && q.options.length > 0 && (
        <ol className={cx('mt-3 grid gap-2', large ? 'gap-3' : '')}>
          {q.options.map((o, i) => {
            const isRight = answer?.type === 'mcq' ? answer.value === OPTION_LABELS[i] : answer?.type === 'tf' ? answer.value[i] === true : false;
            return (
              <li
                key={i}
                className={cx(
                  'flex items-start gap-3 rounded-xl border px-3 py-2',
                  isRight ? 'border-good bg-good-soft' : 'border-line',
                )}
              >
                <span className={cx('mt-0.5 shrink-0 font-semibold', large ? 'text-2xl' : 'text-base', isRight ? 'text-good' : 'text-muted')}>
                  {q.type === 'mcq' ? OPTION_LABELS[i] + '.' : TF_LABELS[i] + ')'}
                </span>
                <div className="min-w-0 flex-1">
                  <MathText source={o} figures={q.figures} size={size} />
                </div>
                {isRight && <Check size={large ? 28 : 20} weight="bold" className="mt-1 shrink-0 text-good" aria-label={q.type === 'tf' ? t('Mệnh đề đúng') : t('Đáp án đúng')} />}
              </li>
            );
          })}
        </ol>
      )}
      {answer?.type === 'short' && !hideOptions && (
        <p className={cx('mt-3 rounded-xl border border-good bg-good-soft px-3 py-2 font-semibold text-good', large && 'text-2xl')}>{t('Đáp án: {0}', answer.value)}</p>
      )}
    </div>
  );
}
