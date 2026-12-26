// Sửa buổi học ngay trên lịch: đổi ô nào lưu ô đó, không cần mở hộp thoại.
import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { validateSession, type Session, type SessionInput, t } from '@toan12/shared';
import { api } from '../../lib/api';
import { useNoScroll } from '../../lib/hooks';
import { fmtDayLong } from '../../lib/format';
import { CheckCircle, CircleNotch, Star, Trash } from '../../components/icons';
import { Button, Field, FormErrors, IconButton, Segmented, Select, TextArea, TextInput, cx } from '../../components/ui';
import { DatePicker, TimeSelect } from '../../components/DatePicker';
import { FILL_SCROLL, ScrollMore } from '../../components/layout';
import { useToast } from '../../components/Toast';
import { SessionSheets } from './SessionSheets';

/** Gõ chữ thì chờ một nhịp rồi lưu; rời ô là lưu ngay */
const TYPING_PAUSE = 1200;
const inputOf = (s: Session): SessionInput => ({ studentId: s.studentId, date: s.date, startTime: s.startTime, durationMin: s.durationMin, topic: s.topic, content: s.content, tutorNote: s.tutorNote, rating: s.rating, status: s.status });

export function SessionEditor({ s, onSaved, onDelete }: { s: Session; /** open = false: gia sư đã rời buổi này, chỉ cập nhật dữ liệu, không kéo trang quay lại */ onSaved: (n: Session, open: boolean) => void | Promise<void>; onDelete: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const students = useQuery({ queryKey: ['students'], queryFn: api.users.students });
  const fit = useNoScroll();
  const [tab, setTab] = useState<'info' | 'sheets'>('info'); // máy tính: hai thẻ để không phải cuộn; điện thoại: hiện cả hai
  const [f, setF] = useState(() => inputOf(s));
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [errors, setErrors] = useState<string[] | null>(null);
  const latest = useRef(f);
  const saved = useRef(JSON.stringify(f));
  const busy = useRef(false);
  const open = useRef(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Mỗi lúc chỉ một lần gửi; đổi tiếp khi đang gửi thì gửi lại bản mới nhất ngay sau đó
  const flush = async () => {
    clearTimeout(timer.current);
    if (busy.current) return;
    busy.current = true;
    try {
      while (JSON.stringify(latest.current) !== saved.current) {
        const snap = latest.current;
        const v = validateSession(snap);
        if (!v.ok) {
          setErrors(v.errors);
          setState('error');
          return;
        }
        setErrors(null);
        setState('saving');
        const { session } = await api.sessions.update(s.id, v.value);
        saved.current = JSON.stringify(snap);
        await onSaved(session, open.current);
        setState('saved');
      }
      setErrors(null);
      setState((x) => (x === 'error' ? 'idle' : x));
    } catch (e) {
      setState('error');
      setErrors([(e as Error).message]);
      toast.error(t('Chưa lưu được buổi học: {0}', (e as Error).message));
    } finally {
      busy.current = false;
    }
    for (const key of ['salary', 'salary-history', 'salary-student', 'fee-report', 'overview', 'stats']) void qc.invalidateQueries({ queryKey: [key] });
  };
  const flushRef = useRef(flush);
  flushRef.current = flush;
  // Chuyển sang buổi khác hoặc rời trang khi còn chữ chưa lưu: lưu nốt
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
      void flushRef.current();
    };
  }, []);

  const change = (patch: Partial<SessionInput>, typing = false) => {
    latest.current = { ...latest.current, ...patch };
    setF(latest.current);
    clearTimeout(timer.current);
    if (typing) timer.current = setTimeout(() => void flushRef.current(), TYPING_PAUSE);
    else void flush();
  };
  const text = (k: 'topic' | 'content' | 'tutorNote') => ({ value: f[k], onChange: (e: { target: { value: string } }) => change({ [k]: e.target.value }, true), onBlur: () => void flush() });

  return (
    <div className="flex min-w-0 flex-col gap-2 fit:min-h-0 fit:flex-1">
      <div className="flex shrink-0 items-center gap-2">
        {fit ? (
          <div className="min-w-0 flex-1">
            <Segmented
              small
              label={t('Phần của buổi học')}
              value={tab}
              onChange={setTab}
              options={[
                { value: 'info', label: t('Thông tin') },
                { value: 'sheets', label: t('Phiếu ({0})', s.sheets.length) },
              ]}
            />
          </div>
        ) : (
          <h2 className="min-w-0 flex-1 truncate font-semibold">{fmtDayLong(f.date)}</h2>
        )}
        <span role="status" className="inline-flex shrink-0 items-center gap-1 text-xs text-muted">
          {state === 'saving' && (
            <>
              <CircleNotch size={14} className="animate-spin" aria-hidden />{t(' Đang lưu')}
            </>
          )}
          {state === 'saved' && (
            <>
              <CheckCircle size={14} className="text-good" aria-hidden />{t(' Đã lưu')}
            </>
          )}
        </span>
        <IconButton label={t('Xoá buổi học')} className="!size-9 pointer-coarse:!size-11" onClick={onDelete}>
          <Trash size={18} aria-hidden />
        </IconButton>
      </div>
      <div className={cx(FILL_SCROLL, 'grid grid-cols-2 content-start gap-x-2.5 gap-y-2 fit:-mx-1 fit:px-1 fit:pb-1')}>
        {(!fit || tab === 'info') && <>
        <Field label={t('Học sinh')}>
          <Select className="!pl-2.5 !pr-1" value={f.studentId} onChange={(e) => change({ studentId: e.target.value })}>
            {!students.data?.some((x) => x.id === f.studentId) && <option value={f.studentId}>{s.studentName}</option>}
            {students.data?.filter((x) => x.active || x.id === f.studentId).map((x) => (
              <option key={x.id} value={x.id}>
                {x.displayName}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t('Trạng thái')}>
          <Select className="!pl-2.5 !pr-1" value={f.status} onChange={(e) => change({ status: e.target.value as SessionInput['status'] })}>
            <option value="done">{t('Đã học')}</option>
            <option value="cancelled">{t('Huỷ buổi')}</option>
          </Select>
        </Field>
        <Field label={t('Ngày học')} group>
          <DatePicker label={t('Ngày học')} value={f.date} onChange={(v) => v && change({ date: v })} />
        </Field>
        <Field label={t('Giờ bắt đầu')} group>
          <TimeSelect fill optional label={t('Giờ bắt đầu')} value={f.startTime ?? ''} onChange={(v) => change({ startTime: v || null })} />
        </Field>
        <Field label={t('Số phút')}>
          <TextInput type="number" inputMode="numeric" min={15} max={600} step={15} value={f.durationMin || ''} onChange={(e) => change({ durationMin: Number(e.target.value) }, true)} onBlur={() => void flush()} />
        </Field>
        <Field label={t('Tinh thần')} group>
          <StarInput small value={f.rating} onChange={(rating) => change({ rating })} />
        </Field>
        <Field label={t('Chủ đề')} className="col-span-2">
          <TextInput maxLength={200} {...text('topic')} />
        </Field>
        <Field label={t('Nội dung đã dạy')} className="col-span-2">
          <TextArea rows={2} className="block field-sizing-content fit:!py-1.5" {...text('content')} />
        </Field>
        <Field label={t('Nhận xét gửi phụ huynh')} className="col-span-2">
          <TextArea rows={2} className="block field-sizing-content fit:!py-1.5" {...text('tutorNote')} />
        </Field>
        </>}
        {errors && (
          <div className="col-span-2 grid gap-2">
            <FormErrors error={{ errors }} />
            <Button small variant="secondary" onClick={() => void flush()}>
              {t('Lưu lại')}
            </Button>
          </div>
        )}
        {(!fit || tab === 'sheets') && (
          <div className="col-span-2">
            <SessionSheets s={s} />
          </div>
        )}
        <ScrollMore />
      </div>
    </div>
  );
}

export function StarInput({ value, onChange, small }: { value: number | null; onChange: (v: number | null) => void; small?: boolean }) {
  return (
    <div className="flex items-center" role="radiogroup" aria-label={t('Tinh thần học tập từ 1 đến 5 sao')}>
      {[1, 2, 3, 4, 5].map((n) => {
        const on = value !== null && n <= value;
        return (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={t('{0} sao', n)} onClick={() => onChange(value === n ? null : n)} className={cx('inline-flex items-center justify-center rounded-lg hover:bg-primary-soft active:scale-95', small ? 'h-10 min-w-0 flex-1 pointer-coarse:h-11' : 'size-11')}>
            <Star size={small ? 22 : 28} weight={on ? 'fill' : 'regular'} className={on ? 'text-reward' : 'text-muted'} aria-hidden />
          </button>
        );
      })}
    </div>
  );
}
