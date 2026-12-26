// Trang làm bài tập trung: đếm ngược, tự lưu nháp (debounce 3 s + localStorage), tự nộp khi hết giờ,
// giám sát rời trang / sao chép (cảnh báo học sinh, ghi nhật ký cho gia sư).
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowsOut, CaretLeft, CaretRight, CheckCircle, CloudArrowUp, PauseCircle, PlayCircle, ShieldCheck, Timer, WarningCircle } from '../../components/icons';
import { INTEGRITY_LABELS, emptyAnswer, isAnswered, isPartial, type AttemptStart, type IntegrityKind, type QuestionForStudent, type QuestionType, type StudentAnswer, t } from '@toan12/shared';
import { api, ApiError } from '../../lib/api';
import { fmtClock, fmtDuration } from '../../lib/format';
import { useNow } from '../../lib/hooks';
import { clearGuard, useExamGuard } from '../../lib/examGuard';
import { Button, Card, ErrorState, FormErrors, LinkButton, PageSkeleton, cx } from '../../components/ui';
import { FILL_SCROLL, NumberStrip } from '../../components/layout';
import { ConfirmDialog, Dialog } from '../../components/Dialog';
import { QuestionView } from '../../components/QuestionView';
import { McqInput, ShortInput, TfInput } from '../../components/inputs';
import { useToast } from '../../components/Toast';

const DRAFT_KEY = (id: string) => `toan12:draft:${id}`;
const WARNING_TITLES: Record<IntegrityKind, string> = {
  hidden: t('Em vừa rời khỏi bài làm'),
  blur: t('Em vừa chuyển sang cửa sổ khác'),
  fullscreen_exit: t('Em vừa thoát toàn màn hình'),
  copy: t('Không sao chép đề được'),
};
const SECTIONS: { type: QuestionType; title: string; hint: string }[] = [
  { type: 'mcq', title: t('Phần I. Trắc nghiệm'), hint: t('Chọn một phương án đúng.') },
  { type: 'tf', title: t('Phần II. Đúng hoặc sai'), hint: t('Mỗi câu có 4 mệnh đề, chọn Đúng hoặc Sai cho từng mệnh đề.') },
  { type: 'short', title: t('Phần III. Trả lời ngắn'), hint: t('Điền đáp án vào 4 ô, tối đa 4 ký tự.') },
];

interface Draft {
  answers: Record<string, StudentAnswer>;
  at: number;
  /** true khi bản nháp này đã được lưu lên máy chủ thành công */
  synced: boolean;
}

/**
 * Chỉ dùng bản nháp chưa đồng bộ (thay đổi chưa kịp lên máy chủ, ví dụ rớt mạng).
 * Bản nháp đã đồng bộ có thể cũ hơn bản trên máy chủ (em làm tiếp trên máy khác) nên bỏ qua.
 */
function readDraft(attemptId: string): Record<string, StudentAnswer> {
  try {
    const raw = localStorage.getItem(DRAFT_KEY(attemptId));
    if (!raw) return {};
    const d = JSON.parse(raw) as Partial<Draft>;
    return d.synced === false ? (d.answers ?? {}) : {};
  } catch {
    return {};
  }
}

function writeDraft(attemptId: string, draft: Draft) {
  try {
    localStorage.setItem(DRAFT_KEY(attemptId), JSON.stringify(draft));
  } catch {
    /* localStorage đầy hoặc bị chặn: vẫn còn bản lưu trên máy chủ */
  }
}

export default function DoExam() {
  const { assignmentId = '' } = useParams();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['attempt-start', assignmentId],
    queryFn: () => api.assignments.start(assignmentId),
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  if (q.isPending) return <div className="mx-auto max-w-4xl p-6"><PageSkeleton /></div>;
  if (q.isError) {
    const e = q.error;
    // Bài đã nộp: chuyển thẳng sang kết quả
    if (e instanceof ApiError && e.status === 409 && typeof e.body?.attemptId === 'string') return <Navigate to={`/s/result/${e.body.attemptId}`} replace />;
    return (
      <div className="mx-auto max-w-xl p-6">
        <ErrorState message={e instanceof Error ? e.message : undefined} onRetry={() => void q.refetch()} />
        <a href="/s" className="mt-4 inline-block font-semibold text-primary hover:underline">
          {t('Về trang chủ')}
        </a>
      </div>
    );
  }
  const data = q.data;
  const update = (d: AttemptStart) => qc.setQueryData(['attempt-start', assignmentId], d);
  if (data.pausedAt) return <PausedScreen data={data} onResumed={update} />;
  // Mỗi lần làm tiếp là một Runner mới: đồng hồ và bộ giám sát bắt đầu lại từ dữ liệu máy chủ
  return <Runner key={data.pauseCount} data={data} onPaused={update} onStale={() => void q.refetch()} />;
}

/** Màn hình khi tạm dừng: không có nội dung đề (máy chủ cũng không gửi), đồng hồ đứng yên, không giám sát. */
function PausedScreen({ data, onResumed }: { data: AttemptStart; onResumed: (d: AttemptStart) => void }) {
  const qc = useQueryClient();
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    document.title = t('Đang tạm dừng: {0}', data.examTitle);
    heading.current?.focus();
    void qc.invalidateQueries({ queryKey: ['assignments'] });
  }, [data.examTitle, qc]);
  const usedMs = Date.parse(data.pausedAt!) - Date.parse(data.startedAt) - data.pausedMs;
  const left = data.durationMin ? Math.max(0, Math.floor((data.durationMin * 60_000 - usedMs) / 1000)) : null;
  const resume = async () => {
    setBusy(true);
    setError(null);
    try {
      onResumed(await api.attempts.resume(data.attemptId));
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  };
  return (
    <main className="mx-auto grid min-h-dvh max-w-lg content-center gap-5 px-4 py-8">
      <Card className="grid justify-items-center gap-4 py-8 text-center">
        <PauseCircle size={56} weight="duotone" className="text-primary" aria-hidden />
        <div>
          <h1 ref={heading} tabIndex={-1} className="text-2xl font-bold outline-none">
            {t('Bài đang tạm dừng')}
          </h1>
          <p className="mt-1 text-muted">{data.examTitle}</p>
        </div>
        <dl className="grid w-full grid-cols-2 gap-3">
          <div className="rounded-xl bg-bg p-3">
            <dt className="text-sm text-muted">{t('Đã làm')}</dt>
            <dd className="text-xl font-bold tnum">
              {t('{0}/{1} câu', data.answeredCount, data.questionCount)}
            </dd>
          </div>
          <div className="rounded-xl bg-bg p-3">
            <dt className="text-sm text-muted">{t('Thời gian còn lại')}</dt>
            <dd className="text-xl font-bold tnum">{left === null ? t('Không giới hạn') : fmtClock(left)}</dd>
          </div>
        </dl>
        <p>{t('Câu trả lời của em đã được lưu. Đồng hồ làm bài đang dừng, còn hạn nộp gia sư giao vẫn giữ nguyên.')}</p>
        <FormErrors error={error} />
        <div className="grid w-full gap-2">
          <Button onClick={() => void resume()} loading={busy}>
            <PlayCircle size={22} weight="fill" aria-hidden />{t(' Làm tiếp')}
          </Button>
          <LinkButton to="/s">{t('Về trang chủ, làm tiếp sau')}</LinkButton>
        </div>
      </Card>
    </main>
  );
}

type SaveState = 'saved' | 'dirty' | 'saving' | 'error';

type ExamView = 'all' | 'one';
const VIEW_KEY = 'toan12:exam-view';
const readView = (): ExamView => {
  try {
    return localStorage.getItem(VIEW_KEY) === 'one' ? 'one' : 'all';
  } catch {
    return 'all';
  }
};

function Runner({ data, onPaused, onStale }: { data: AttemptStart; onPaused: (d: AttemptStart) => void; onStale: () => void }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const attemptId = data.attemptId;

  const [answers, setAnswers] = useState<Record<string, StudentAnswer>>(() => ({ ...data.answers, ...readDraft(attemptId) }));
  const answersRef = useRef(answers);
  const [save, setSave] = useState<SaveState>('saved');
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const finished = useRef(false);
  const [confirm, setConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const guard = useExamGuard(attemptId);
  const [askPause, setAskPause] = useState(false);
  const [pausing, setPausing] = useState(false);
  const stale = useRef(onStale);
  stale.current = onStale;
  useEffect(() => {
    document.title = t('{0} | Toán 12', data.examTitle);
  }, [data.examTitle]);

  // Sắp xếp theo phần, đánh số liên tục
  const sections = useMemo(() => {
    let n = 0;
    return SECTIONS.map((s) => ({ ...s, items: data.questions.filter((x) => x.type === s.type).map((question) => ({ question, number: ++n })) })).filter((s) => s.items.length);
  }, [data.questions]);

  const total = data.questions.length;
  const doneCount = data.questions.filter((x) => isAnswered(answers[x.id])).length;

  const flush = useCallback(async (keepalive = false) => {
    if (!dirty.current || finished.current) return;
    dirty.current = false;
    setSave('saving');
    const sent = answersRef.current;
    try {
      await api.attempts.saveAnswers(attemptId, sent, keepalive);
      // Đánh dấu đã đồng bộ nếu trong lúc gửi em không đổi thêm đáp án nào
      if (answersRef.current === sent) writeDraft(attemptId, { answers: sent, at: Date.now(), synced: true });
      if (!dirty.current) setSave('saved');
    } catch (e) {
      dirty.current = true;
      setSave('error');
      // Đã tạm dừng ở tab hoặc máy khác: chuyển sang màn hình tạm dừng, bản nháp vẫn còn trên máy này
      if (e instanceof ApiError && e.code === 'PAUSED' && !finished.current) {
        finished.current = true;
        stale.current();
      }
    }
  }, [attemptId]);

  const change = (qid: string, a: StudentAnswer) => {
    const next = { ...answersRef.current, [qid]: a };
    answersRef.current = next;
    setAnswers(next);
    writeDraft(attemptId, { answers: next, at: Date.now(), synced: false });
    dirty.current = true;
    setSave('dirty');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 3000);
  };

  // Lưu khi rời trang / ẩn tab / đóng tab
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') void flush(true);
    };
    const onPageHide = () => void flush(true);
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onPageHide);
      clearTimeout(timer.current);
      void flush(true);
    };
  }, [flush]);

  /** Trả về true khi đã nộp xong (hoặc máy chủ báo đã nộp trước đó). */
  const submit = useCallback(async (opts: { silent?: boolean } = {}): Promise<boolean> => {
    if (finished.current) return true;
    setSubmitting(true);
    clearTimeout(timer.current);
    await guard.finish();
    try {
      const result = await api.attempts.submit(attemptId, answersRef.current);
      finished.current = true;
      qc.setQueryData(['attempt', attemptId], result);
      try {
        localStorage.removeItem(DRAFT_KEY(attemptId));
      } catch {
        /* bỏ qua */
      }
      clearGuard(attemptId);
      void qc.invalidateQueries({ queryKey: ['assignments'] });
      void qc.invalidateQueries({ queryKey: ['progress'] });
      void qc.invalidateQueries({ queryKey: ['stats'] });
      navigate(`/s/result/${attemptId}`, { replace: true });
      return true;
    } catch (e) {
      if (e instanceof ApiError && e.code === 'PAUSED') {
        finished.current = true;
        stale.current();
        return true;
      }
      if (e instanceof ApiError && e.status === 409) {
        finished.current = true;
        clearGuard(attemptId);
        navigate(`/s/result/${attemptId}`, { replace: true });
        return true;
      }
      if (!opts.silent) toast.error(e instanceof Error ? e.message : t('Nộp bài chưa được, em thử lại nhé.'));
      guard.resume();
      setSubmitting(false);
      setConfirm(false);
      return false;
    }
  }, [attemptId, navigate, qc, toast, guard.finish, guard.resume]);

  const pause = async () => {
    if (finished.current || pausing) return;
    setPausing(true);
    clearTimeout(timer.current);
    try {
      const d = await api.attempts.pause(attemptId, answersRef.current);
      // Máy chủ đã giữ toàn bộ câu trả lời: chặn mọi lần tự lưu còn lại của màn hình này
      finished.current = true;
      dirty.current = false;
      writeDraft(attemptId, { answers: answersRef.current, at: Date.now(), synced: true });
      onPaused(d);
    } catch (e) {
      setPausing(false);
      setAskPause(false);
      if (e instanceof ApiError && e.status === 409) void submit();
      else {
        toast.error(e instanceof ApiError && e.status === 403 ? e.message : t('Chưa tạm dừng được nên đồng hồ vẫn chạy. Em kiểm tra mạng rồi thử lại nhé.'));
        void flush();
      }
    }
  };

  // Đếm ngược (thời gian tạm dừng được cộng thêm vào hạn giờ)
  const now = useNow(1000);
  const deadline = data.durationMin ? Date.parse(data.startedAt) + data.durationMin * 60_000 + data.pausedMs : null;
  const remainSec = deadline === null ? null : Math.max(0, Math.floor((deadline - now) / 1000));
  // Hết giờ: tự nộp; lỗi mạng thì thử lại sau 3, 6, 12... giây (tối đa 30 giây) cho tới khi được.
  const autoSubmitting = useRef(false);
  useEffect(() => {
    if (remainSec !== 0 || autoSubmitting.current) return;
    autoSubmitting.current = true;
    let cancelled = false;
    let retry: ReturnType<typeof setTimeout> | undefined;
    toast.success(t('Đã hết giờ, đang nộp bài của em...'));
    const attempt = async (n: number) => {
      if (cancelled) return;
      if (await submit({ silent: true })) return;
      toast.error(t('Chưa nộp được vì lỗi mạng. Hệ thống sẽ tự thử lại, em đừng đóng trang nhé.'));
      retry = setTimeout(() => void attempt(n + 1), Math.min(30_000, 3000 * 2 ** n));
    };
    void attempt(0);
    return () => {
      cancelled = true;
      clearTimeout(retry);
      autoSubmitting.current = false;
    };
  }, [remainSec, submit, toast]);

  // Hai cách xem: cuộn cả đề (mặc định) hoặc từng câu. Vào bài (hoặc làm tiếp) thì mở câu chưa làm đầu tiên.
  const [view, setView] = useState<ExamView>(readView);
  const all = sections.flatMap((s) => s.items.map((x) => ({ ...x, section: s })));
  const [at, setAt] = useState(() => Math.max(0, all.findIndex((x) => !isAnswered(answersRef.current[x.question.id]))));
  const cur = all[at];
  const undone = all.filter((x) => !isAnswered(answers[x.question.id]));
  const goTo = (i: number) => {
    setAt(i);
    if (view === 'all') document.getElementById(`q-${i}`)?.scrollIntoView();
    else window.scrollTo(0, 0);
  };
  const changeView = () => {
    const next = view === 'all' ? 'one' : 'all';
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      /* bỏ qua */
    }
  };
  // Mở chế độ cả đề: đưa tới câu đang làm, rồi đánh dấu câu đang xem khi cuộn
  const startAt = useRef(at);
  startAt.current = at;
  useEffect(() => {
    if (view !== 'all') return;
    if (startAt.current > 0) document.getElementById(`q-${startAt.current}`)?.scrollIntoView();
    const onScroll = () => {
      const cards = [...document.querySelectorAll<HTMLElement>('[id^="q-"]')];
      const atEnd = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const line = window.innerHeight * 0.4;
      const passed = cards.filter((c) => c.getBoundingClientRect().top <= line).length;
      setAt(atEnd ? cards.length - 1 : Math.max(0, passed - 1));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [view]);

  return (
    <div className={cx('flex min-h-dvh flex-col', view === 'one' && 'fit:h-dvh fit:overflow-hidden')}>
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2">
          <div className="flex min-w-0 items-center gap-2 max-sm:flex-1 max-sm:basis-32">
            <a href="/s" aria-label={t('Thoát về trang chủ (bài được lưu tự động)')} className="-ml-2 inline-flex size-11 shrink-0 items-center justify-center rounded-xl hover:bg-primary-soft">
              <ArrowLeft size={22} aria-hidden />
            </a>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold max-sm:text-base">{data.examTitle}</h1>
              <p className="text-sm text-muted tnum">
                {t('{0}/{1} câu', doneCount, total)}
                <SaveBadge s={save} />
              </p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {guard.leaveCount > 0 && (
              <span
                aria-label={t('Đã rời trang {0} lần, gia sư xem được', guard.leaveCount)}
                className="inline-flex items-center gap-1 rounded-xl bg-warn-soft px-2.5 py-1.5 text-sm font-semibold text-warn tnum"
              >
                <WarningCircle size={18} weight="fill" aria-hidden />
                <span aria-hidden>
                  <span className="hidden sm:inline">{t('Đã rời trang ')}</span>
                  {guard.leaveCount}
                  <span className="hidden sm:inline">{t(' lần')}</span>
                </span>
              </span>
            )}
            {remainSec !== null && (
              <div
                role="timer"
                aria-label={t('Thời gian còn lại')}
                className={cx('inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-base font-bold tnum', remainSec <= 60 ? 'border-bad text-bad' : remainSec <= 300 ? 'border-warn text-warn' : 'border-line')}
              >
                <Timer size={20} aria-hidden /> {fmtClock(remainSec)}
              </div>
            )}
            {data.allowPause && (
              <Button variant="secondary" onClick={() => setAskPause(true)} disabled={submitting} aria-label={t('Tạm dừng làm bài')} className="!px-3">
                <PauseCircle size={22} aria-hidden /> <span className="hidden sm:inline">{t('Tạm dừng')}</span>
              </Button>
            )}
            <Button onClick={() => setConfirm(true)} loading={submitting}>
              {t('Nộp bài')}
            </Button>
          </div>
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-2">
          <NumberStrip
            scroll
            at={at}
            onAt={goTo}
            items={all.map(({ question, number }) => {
              const done = isAnswered(answers[question.id]);
              const part = isPartial(answers[question.id]);
              return { key: question.id, label: String(number), tone: done ? ('primary' as const) : part ? ('warn' as const) : ('none' as const), hint: done ? t('đã làm') : part ? t('làm dở') : t('chưa làm') };
            })}
          />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 select-none flex-1 fit:min-h-0 [&_input]:select-text [&_textarea]:select-text">
        <div className="flex shrink-0 items-center gap-x-3 rounded-xl max-sm:gap-x-2 max-sm:text-xs max-sm:leading-snug bg-primary-soft px-3 py-1.5 text-sm">
          <ShieldCheck size={20} weight="fill" className="shrink-0 text-primary" aria-hidden />
          <p className="min-w-0 flex-1">
            <span className="font-semibold">{t('Bài làm có giám sát.')}</span>{t(' Mỗi lần em chuyển tab, mở ứng dụng khác hoặc sao chép đề, gia sư đều thấy.')}
          </p>
          <Button variant="secondary" small onClick={changeView} className="shrink-0 max-sm:!px-2.5" aria-label={view === 'all' ? t('Xem từng câu') : t('Xem cả đề')}>
            <span className="max-sm:hidden">{view === 'all' ? t('Xem từng câu') : t('Xem cả đề')}</span>
            <span className="sm:hidden">{view === 'all' ? t('Từng câu') : t('Cả đề')}</span>
          </Button>
          {guard.canFullscreen && !guard.fullscreen && (
            <Button variant="secondary" small onClick={guard.enterFullscreen} aria-label={t('Toàn màn hình')} title={t('Toàn màn hình')} className="shrink-0">
              <ArrowsOut size={18} aria-hidden /> <span className="hidden sm:inline">{t('Toàn màn hình')}</span>
            </Button>
          )}
        </div>
        {view === 'all' &&
          all.map(({ question, number, section }, i) => (
            <Fragment key={question.id}>
              {section !== all[i - 1]?.section && (
                <div className={cx(i > 0 && 'mt-4')}>
                  <h2 className="text-xl font-bold">{section.title}</h2>
                  <p className="text-muted">{section.hint}</p>
                </div>
              )}
              <Card id={`q-${i}`} className="min-w-0 scroll-mt-40">
                <QuestionView q={question} index={number} hideMeta hideOptions />
                <div className="mt-3">
                  <AnswerInput question={question} value={answers[question.id]} onChange={(a) => change(question.id, a)} />
                </div>
              </Card>
            </Fragment>
          ))}
        {view === 'all' && (
          <Button onClick={() => setConfirm(true)} loading={submitting} className="my-3 min-w-48 self-center">
            {t('Nộp bài')}
          </Button>
        )}
        {view === 'one' && cur && (
          <Card key={cur.question.id} className="flex min-w-0 flex-col fit:min-h-0 fit:flex-1">
            <p className="mb-2 shrink-0 text-sm text-muted">
              <b className="font-semibold text-ink">{cur.section.title}.</b> {cur.section.hint}
            </p>
            <div className={FILL_SCROLL}>
              <QuestionView q={cur.question} index={cur.number} hideMeta hideOptions />
              <div className="mt-3">
                <AnswerInput question={cur.question} value={answers[cur.question.id]} onChange={(a) => change(cur.question.id, a)} />
              </div>
            </div>
          </Card>
        )}
        {view === 'one' && (
          <div className="flex shrink-0 items-center justify-between gap-3 phone:sticky phone:bottom-0 phone:mt-auto phone:-mx-4 phone:-mb-3 phone:border-t phone:border-line phone:bg-surface phone:px-4 phone:pb-[max(0.5rem,env(safe-area-inset-bottom))] phone:pt-2 max-sm:[&>*]:flex-1">
            <Button variant="secondary" disabled={at <= 0} onClick={() => goTo(at - 1)}>
              <CaretLeft size={18} aria-hidden />{t(' Câu trước')}
            </Button>
            {at < all.length - 1 ? (
              <Button onClick={() => goTo(at + 1)}>
                {t('Câu sau ')}<CaretRight size={18} aria-hidden />
              </Button>
            ) : (
              <Button onClick={() => setConfirm(true)} loading={submitting}>
                {t('Nộp bài')}
              </Button>
            )}
          </div>
        )}
      </main>

      <Dialog
        open={!!guard.warning}
        onClose={guard.dismissWarning}
        title={guard.warning ? WARNING_TITLES[guard.warning.kind] : ''}
        footer={
          guard.warning?.kind === 'fullscreen_exit' && guard.canFullscreen ? (
            <>
              <Button variant="secondary" onClick={guard.dismissWarning}>
                {t('Làm tiếp')}
              </Button>
              <Button
                onClick={() => {
                  guard.dismissWarning();
                  guard.enterFullscreen();
                }}
              >
                <ArrowsOut size={18} aria-hidden />{t(' Bật lại toàn màn hình')}
              </Button>
            </>
          ) : (
            <Button onClick={guard.dismissWarning}>{t('Em hiểu, làm tiếp')}</Button>
          )
        }
      >
        {guard.warning && (
          <div className="grid gap-2">
            <p className="flex items-center gap-2 font-semibold text-warn">
              <WarningCircle size={22} weight="fill" aria-hidden /> {INTEGRITY_LABELS[guard.warning.kind]}
              {guard.warning.awayMs !== null && t(' trong {0}', fmtDuration(Math.max(1, Math.round(guard.warning.awayMs / 1000))))}
            </p>
            <p>
              {t('Việc này đã được ghi lại cho gia sư xem.')}
              {guard.leaveCount > 0 && <>{t(' Từ đầu bài, em đã rời trang ')}<b className="tnum">{guard.leaveCount}</b>{t(' lần.')}</>}
            </p>
            <p className="text-muted">{t('Em ở lại trang này cho tới khi nộp bài nhé.')}</p>
          </div>
        )}
      </Dialog>

      <ConfirmDialog
        open={askPause}
        onClose={() => setAskPause(false)}
        onConfirm={() => void pause()}
        loading={pausing}
        title={t('Tạm dừng làm bài?')}
        confirmLabel={t('Tạm dừng')}
        cancelLabel={t('Làm tiếp')}
        message={<p>{t('Đồng hồ sẽ dừng và đề được ẩn đi cho tới khi em bấm Làm tiếp. Gia sư xem được số lần và thời gian em tạm dừng.')}</p>}
      />
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={() => void submit()}
        loading={submitting}
        title={t('Nộp bài?')}
        confirmLabel={t('Nộp bài')}
        cancelLabel={t('Làm tiếp')}
        message={
          total - doneCount > 0 ? (
            <div className="grid gap-3">
              <p>
                <span className="font-semibold text-warn">{t('Em còn {0} câu chưa làm xong.', total - doneCount)}</span>{t(' Sau khi nộp, em không sửa được nữa. Bấm vào số câu để quay lại làm.')}
              </p>
              <NumberStrip
                at={-1}
                onAt={(i) => {
                  setConfirm(false);
                  // Chờ hộp thoại đóng và trả tiêu điểm xong rồi mới cuộn tới câu đó
                  setTimeout(() => goTo(all.indexOf(undone[i]!)), 50);
                }}
                items={undone.map((x) => {
                  const part = isPartial(answers[x.question.id]);
                  return { key: x.question.id, label: String(x.number), tone: part ? ('warn' as const) : ('none' as const), hint: part ? t('làm dở') : t('chưa làm') };
                })}
              />
            </div>
          ) : (
            <p>{t('Em đã làm hết {0} câu. Sau khi nộp, em không sửa được nữa.', total)}</p>
          )
        }
      />
    </div>
  );
}

function SaveBadge({ s }: { s: SaveState }) {
  const map: Record<SaveState, { text: string; cls: string; icon: React.ReactNode }> = {
    saved: { text: t('Đã lưu'), cls: 'text-good', icon: <CheckCircle size={14} weight="fill" aria-hidden /> },
    dirty: { text: t('Chưa lưu'), cls: 'text-muted', icon: <CloudArrowUp size={14} aria-hidden /> },
    saving: { text: t('Đang lưu'), cls: 'text-muted', icon: <CloudArrowUp size={14} aria-hidden /> },
    error: { text: t('Chưa lưu được, bài vẫn giữ trên máy'), cls: 'text-warn', icon: <WarningCircle size={14} weight="fill" aria-hidden /> },
  };
  const m = map[s];
  return (
    <span className={cx('ml-2 inline-flex items-center gap-1', m.cls)} aria-live="polite">
      {m.icon}
      {m.text}
    </span>
  );
}

function AnswerInput({ question, value, onChange }: { question: QuestionForStudent; value: StudentAnswer | undefined; onChange: (a: StudentAnswer) => void }) {
  const v = value && value.type === question.type ? value : emptyAnswer(question.type);
  if (v.type === 'mcq') return <McqInput options={question.options} figures={question.figures} value={v.value} onChange={(x) => onChange({ type: 'mcq', value: x })} />;
  if (v.type === 'tf') return <TfInput options={question.options} figures={question.figures} value={v.value} onChange={(x) => onChange({ type: 'tf', value: x })} />;
  return <ShortInput value={v.value} onChange={(x) => onChange({ type: 'short', value: x })} />;
}
