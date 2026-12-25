// Chọn đề nguồn: tìm theo tên đề (không cần dấu), mới sửa trước. Dùng khi lấy lại câu từ đề cũ.
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { matchesSearch, type ExamSummary, t } from '@toan12/shared';
import { api } from '../lib/api';
import { fmtDate } from '../lib/format';
import { Async, EmptyState, ListSkeleton, Segmented, TextInput, cx } from '../components/ui';
import { Fit } from '../components/layout';

export type QuestionSource = 'exam' | 'bank';
export const useExams = (enabled = true) => useQuery({ queryKey: ['exams', ''], queryFn: () => api.exams.list(), enabled });

export function SourceSwitch({ value, onChange }: { value: QuestionSource; onChange: (v: QuestionSource) => void }) {
  return (
    <Segmented
      small
      label={t('Lấy câu từ đâu')}
      value={value}
      onChange={onChange}
      options={[
        { value: 'exam', label: t('Theo đề') },
        { value: 'bank', label: t('Cả ngân hàng') },
      ]}
    />
  );
}

export function ExamPicker({ exams, value, onChange }: { exams: ReturnType<typeof useExams>; value?: string; onChange: (e: ExamSummary) => void }) {
  const [text, setText] = useState('');
  return (
    <div className="flex min-w-0 flex-col gap-2 fit:min-h-0 fit:flex-1">
      <TextInput type="search" aria-label={t('Tìm theo tên đề')} placeholder={t('Tên đề, không cần dấu')} value={text} onChange={(e) => setText(e.target.value)} className="shrink-0" />
      <Async q={exams} skeleton={<ListSkeleton rows={6} className="h-12" />} isEmpty={(d) => !d.exams.length} empty={<EmptyState title={t('Chưa có đề nào')} />}>
        {(d) => {
          const list = d.exams.filter((e) => matchesSearch(e.title, text));
          if (!list.length) return <p className="py-3 text-sm text-muted">{t('Không có đề nào khớp tên này.')}</p>;
          return (
            <Fit items={list} row={56} gap={4} resetKey={text} unit={t('đề')}>
              {(slice) => (
                <ul className="grid gap-1">
                  {slice.map((e) => (
                    <li key={e.id}>
                      <button
                        type="button"
                        aria-pressed={e.id === value}
                        title={e.title}
                        onClick={() => onChange(e)}
                        className={cx('flex h-14 w-full min-w-0 flex-col justify-center rounded-lg border px-2.5 text-left transition', e.id === value ? 'border-primary bg-primary-soft text-primary' : 'border-line bg-surface hover:border-control hover:bg-primary-soft')}
                      >
                        <span className="line-clamp-2 text-[13px] font-semibold leading-4">{e.title}</span>
                        <span className="truncate text-xs leading-4 text-muted tnum">
                          {t('{0} câu, {1}', e.questionCount, fmtDate(e.updatedAt))}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Fit>
          );
        }}
      </Async>
    </div>
  );
}
