// Lịch dạy cố định hằng tuần: đọc từ cài đặt, sửa ở trang Buổi học hoặc Cài đặt.
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { WEEKDAYS, WEEKDAYS_SHORT, type TeachingDay, t } from '@toan12/shared';
import { api } from '../lib/api';
import { TimeSelect } from '../components/DatePicker';
import { Async, Button, FormErrors, Skeleton, cx } from '../components/ui';
import { useToast } from '../components/Toast';

export const useSettings = () => useQuery({ queryKey: ['settings'], queryFn: api.settings.get });
export const scheduleText = (days: TeachingDay[]) => (days.length ? days.map((d) => WEEKDAYS_SHORT[d.day - 1] + (d.time ? ` ${d.time}` : '')).join(', ') : t('Chưa đặt'));

export function ScheduleForm({ onSaved }: { onSaved?: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useSettings();
  const [days, setDays] = useState<TeachingDay[] | null>(null);
  useEffect(() => {
    if (q.data && days === null) setDays(q.data.teachingDays);
  }, [q.data, days]);
  const save = useMutation({
    mutationFn: () => api.settings.update({ teachingDays: days ?? [] }),
    onSuccess: (s) => {
      qc.setQueryData(['settings'], s);
      toast.success(t('Đã lưu lịch dạy cố định.'));
      onSaved?.();
    },
  });
  const list = days ?? [];
  const toggle = (day: number) => setDays(list.some((d) => d.day === day) ? list.filter((d) => d.day !== day) : [...list, { day, time: null }].sort((a, b) => a.day - b.day));
  return (
    <Async q={q} skeleton={<Skeleton className="h-24" />}>
      {() => (
        <div className="grid gap-3">
          <div role="group" aria-label={t('Các thứ có dạy')} className="grid grid-cols-7 gap-1">
            {WEEKDAYS_SHORT.map((label, i) => {
              const on = list.some((d) => d.day === i + 1);
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={on}
                  aria-label={WEEKDAYS[i]}
                  onClick={() => toggle(i + 1)}
                  className={cx('min-h-10 rounded-lg border text-sm font-semibold transition pointer-coarse:min-h-11', on ? 'border-primary bg-primary text-on-primary' : 'border-control text-muted hover:border-primary hover:text-ink')}
                >
                  {label}
                </button>
              );
            })}
          </div>
          {list.map((d) => (
            <div key={d.day} className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium">{t('{0}, giờ bắt đầu', WEEKDAYS[d.day - 1])}</span>
              <TimeSelect optional label={t('Giờ bắt đầu {0}', WEEKDAYS[d.day - 1])} value={d.time ?? ''} onChange={(t) => setDays(list.map((x) => (x.day === d.day ? { ...x, time: t || null } : x)))} />
            </div>
          ))}
          <p className="text-sm text-muted">{t('Tuần nào đổi ngày, cứ ghi buổi vào ngày thật.')}</p>
          <FormErrors error={save.error} />
          <div>
            <Button onClick={() => save.mutate()} loading={save.isPending}>
              {t('Lưu lịch dạy')}
            </Button>
          </div>
        </div>
      )}
    </Async>
  );
}
