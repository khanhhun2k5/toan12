// Kết quả sau khi nộp: điểm đếm lên, lời khích lệ, XP, thành tựu mới, pháo giấy nếu >= 8, xem lại từng câu.
// Trang này dùng chung cho gia sư và phụ huynh xem bài làm (prop backTo).
import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { animate, motion } from 'motion/react';
import { AppWindow, ArrowSquareOut, ArrowsIn, Clock, Copy, Lightning, ListChecks, Notebook, PauseCircle, ShieldCheck, ShieldWarning, type Icon } from '../../components/icons';
import { INTEGRITY_LABELS, TF_RATIO, encouragement, type AttemptResult, type IntegrityKind, type IntegrityReport, t } from '@toan12/shared';
import { api } from '../../lib/api';
import { fmtDateTime, fmtDuration, fmtScore } from '../../lib/format';
import { usePrefersReducedMotion } from '../../lib/hooks';
import { Async, Button, Card, Chip, ErrorState, LinkButton, PageSkeleton, SectionTitle, cx } from '../../components/ui';
import { FILL_SCROLL, NumberStrip, Page, ScrollMore, Slicer, StepButtons } from '../../components/layout';
import { Dialog } from '../../components/Dialog';
import { QuestionView, TF_LABELS } from '../../components/QuestionView';
import { MathText } from '../../components/MathText';
import { ResultBadge } from '../../components/badges';
import { AchievementShow } from '../../components/AchievementShow';
import { homeFor, useAuth } from '../../lib/auth';
import { lastPlace } from '../../lib/place';

export default function Result({ backTo = '/s/assignments', backLabel = t('Về danh sách bài tập'), celebrate = true }: { backTo?: string; backLabel?: string; celebrate?: boolean }) {
  const { attemptId = '' } = useParams();
  const q = useQuery({
    queryKey: ['attempt', attemptId],
    queryFn: () => api.attempts.get(attemptId),
    // Giữ nguyên dữ liệu từ lúc nộp (có newBadges, xpGained), không tự tải lại
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  const { user } = useAuth();
  const [from] = useState(() => lastPlace(homeFor(user!.role)));
  const back = from ? { to: from, label: t('Quay lại') } : { to: backTo, label: backLabel };
  if (q.isError)
    return (
      <Page title={t('Kết quả bài làm')} back={back}>
        <ErrorState message={q.error.message} onRetry={() => void q.refetch()} />
        <LinkButton to={backTo} className="self-center">
          {backLabel}
        </LinkButton>
      </Page>
    );
  return (
    <Async q={q} skeleton={<PageSkeleton />}>
      {(r) => <ResultBody r={r} back={back} celebrate={celebrate} />}
    </Async>
  );
}

function ResultBody({ r, back, celebrate }: { r: AttemptResult; back: { to: string; label: string }; celebrate: boolean }) {
  const reduced = usePrefersReducedMotion();
  const [shown, setShown] = useState(reduced ? r.score10 : 0);
  const [unlock, setUnlock] = useState(false);
  const [search] = useSearchParams();
  const { user } = useAuth();
  const progress = useQuery({ queryKey: ['progress', user?.id], queryFn: () => api.progress(user!.id), enabled: celebrate && !!user && r.newBadges.length > 0 });
  const orders = r.newBadges.map((id) => progress.data?.badges.findIndex((b) => b.id === id) ?? -1);
  const firstOrder = orders.length && !orders.includes(-1) ? Math.min(...orders) + 1 : null;
  const [onlyWrong, setOnlyWrong] = useState<'all' | 'wrong'>(search.get('loc') === 'sai' ? 'wrong' : 'all');

  useEffect(() => {
    if (reduced) {
      setShown(r.score10);
      return;
    }
    const c = animate(0, r.score10, { duration: 1.2, ease: 'easeOut', onUpdate: (v) => setShown(v) });
    return () => c.stop();
  }, [r.score10, reduced]);

  // Hiệu ứng ăn mừng chỉ chạy một lần cho mỗi bài
  useEffect(() => {
    if (!celebrate) return;
    const key = 'toan12:celebrated:' + r.attemptId;
    let done = false;
    try {
      done = localStorage.getItem(key) === '1';
    } catch {
      /* bỏ qua */
    }
    if (done) return;
    try {
      localStorage.setItem(key, '1');
    } catch {
      /* bỏ qua */
    }
    if (r.score10 >= 8 && !reduced) {
      void import('canvas-confetti').then((m) => {
        const confetti = m.default;
        confetti({ particleCount: 120, spread: 80, origin: { y: 0.35 }, disableForReducedMotion: true });
        if (r.score10 >= 10) setTimeout(() => confetti({ particleCount: 100, spread: 120, origin: { y: 0.5 }, disableForReducedMotion: true }), 400);
      });
    }
    if (r.newBadges.length) setTimeout(() => setUnlock(true), reduced ? 0 : 1300);
  }, [r.attemptId, r.score10, r.newBadges.length, reduced, celebrate]);

  const tone = r.score10 >= 8 ? 'text-good' : r.score10 < 5 ? 'text-bad' : 'text-primary';
  const resultOf = new Map(r.results.map((x) => [x.questionId, x]));
  const items = r.questions.map((question, i) => ({ question, number: i + 1, res: resultOf.get(question.id) }));
  const shownItems = onlyWrong === 'wrong' ? items.filter((x) => x.res && !x.res.correct) : items;
  const wrongCount = items.filter((x) => x.res && !x.res.correct).length;

  const [at, setAt] = useState(0);
  const pos = Math.min(at, Math.max(0, shownItems.length - 1));
  const cur = shownItems[pos];

  return (
    <Page
      title={r.examTitle}
      back={back}
      stickyActions
      actions={shownItems.length > 1 && <StepButtons at={pos} count={shownItems.length} onAt={setAt} />}
      panel={{
        title: t('Bài làm'),
        icon: ListChecks,
        open: true,
        children: (
          <>
            <motion.div initial={reduced ? false : { scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 18 }}>
              <p className={cx('text-5xl font-bold leading-none tnum', tone)} aria-label={t('Điểm {0} trên 10', fmtScore(r.score10))}>
                {fmtScore(shown, shown >= r.score10 ? 2 : 1)}
                <span className="text-xl font-semibold text-muted">/10</span>
              </p>
            </motion.div>
            <p className="text-sm leading-relaxed">{encouragement(r.score10)}</p>
            <div className="flex flex-wrap gap-1.5">
              <Chip tone="primary">
                {t('{0}/{1} điểm thô', fmtScore(r.score), fmtScore(r.maxScore))}
              </Chip>
              {r.xpGained > 0 && (
                <Chip tone="reward">
                  <Lightning size={14} weight="fill" aria-hidden /> +{r.xpGained} XP
                </Chip>
              )}
              <Chip>
                <Clock size={14} aria-hidden /> {fmtDuration(r.durationSec)}
              </Chip>
              {r.pauseCount > 0 && (
                <Chip>
                  <PauseCircle size={14} aria-hidden />{t(' Dừng {0} lần, {1}', r.pauseCount, fmtDuration(r.pausedSec))}
                </Chip>
              )}
            </div>
            <p className="text-xs text-muted">{t('Nộp lúc {0}', fmtDateTime(r.submittedAt))}</p>
            {celebrate && r.newBadges.length > 0 && (
              <Button variant="secondary" small onClick={() => setUnlock(true)}>
                {t('Xem {0} thành tựu mới', r.newBadges.length)}
              </Button>
            )}
            <Slicer
              label={t('Câu hỏi')}
              cols={2}
              value={onlyWrong}
              onChange={(v) => {
                setOnlyWrong(v);
                setAt(0);
              }}
              options={[
                { value: 'all', label: t('Tất cả'), count: items.length },
                { value: 'wrong', label: t('Câu sai'), count: wrongCount },
              ]}
            />
            <NumberStrip at={pos} onAt={setAt} items={shownItems.map((x) => ({ key: x.question.id, label: String(x.number), tone: x.res?.correct ? 'good' : 'bad', hint: x.res?.correct ? t('đúng') : x.res && x.res.earned > 0 ? t('đúng một phần') : t('sai') }))} />
          </>
        ),
      }}
    >
      {!cur ? <Card className="text-center text-base">{t('Không có câu sai. Em làm đúng hết rồi!')}</Card> : <Review key={cur.question.id} r={r} {...cur} />}

      {unlock && <AchievementShow ids={r.newBadges} firstOrder={firstOrder} onClose={() => setUnlock(false)} />}
    </Page>
  );
}

/** Câu đang xem bên trái; lời giải và nhật ký giám sát bên phải */
function Review({ r, question, number, res }: { r: AttemptResult; question: AttemptResult['questions'][number]; number: number; res: AttemptResult['results'][number] | undefined }) {
  const mine = r.answers[question.id];
  const answered = !!mine && (mine.type === 'tf' ? mine.value.some((v) => v !== null) : mine.value !== null && mine.value !== '');
  const side = !!question.solution.trim() || !!r.integrity;
  return (
    <div className={cx('grid grid-cols-[minmax(0,1fr)] gap-3 fit:min-h-0 fit:flex-1', side && 'fit:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]')}>
      <Card className="flex min-w-0 flex-col fit:min-h-0">
        <div className="mb-2 flex shrink-0 flex-wrap items-center gap-2">
          <h2 className="text-base font-bold text-primary">{t('Câu {0}', number)}</h2>
          {res && <ResultBadge result={res} answered={answered} />}
          {res && (
            <span className="text-sm text-muted tnum">
              {t('{0}/{1} điểm', fmtScore(res.earned), fmtScore(res.points))}
            </span>
          )}
          {question.topic && <Chip className="ml-auto">{t(question.topic)}</Chip>}
        </div>
        <div className={FILL_SCROLL}>
          <QuestionView q={{ ...question, options: question.options }} hideMeta hideOptions={question.type === 'tf' || question.type === 'short'} answer={question.type === 'mcq' ? question.answer : null} />
          <AnswerCompare question={question} mine={mine} />
          {question.type === 'tf' && res?.tfCorrectCount !== undefined && (
            <p className="mt-2 text-sm text-muted">
              {t('Đúng {0}/4 ý, được {1}% điểm câu.', res.tfCorrectCount, Math.round((TF_RATIO[res.tfCorrectCount] ?? 0) * 100))}
            </p>
          )}
          <ScrollMore />
        </div>
      </Card>
      {side && (
        <div className="flex min-w-0 flex-col gap-3 fit:min-h-0">
          {question.solution.trim() && (
            <Card className="flex min-w-0 flex-col fit:min-h-0 fit:flex-1">
              <SectionTitle icon={Notebook}>{t('Lời giải')}</SectionTitle>
              <div className={FILL_SCROLL}>
                <MathText source={question.solution} figures={question.figures} />
                <ScrollMore />
              </div>
            </Card>
          )}
          {r.integrity && <IntegrityCard report={r.integrity} startedAt={r.startedAt} />}
        </div>
      )}
    </div>
  );
}

function AnswerCompare({ question, mine }: { question: AttemptResult['questions'][number]; mine: AttemptResult['answers'][string] | undefined }) {
  const key = question.answer;
  if (key.type === 'mcq') {
    const v = mine?.type === 'mcq' ? mine.value : null;
    return (
      <p className="mt-3 text-sm">
        <span className={cx('font-semibold', v === key.value ? 'text-good' : 'text-bad')}>{t('Em chọn: {0}', v ?? t('chưa chọn'))}</span>
        <span className="text-muted">{t(', đáp án đúng: ')}</span>
        <span className="font-semibold text-good">{key.value}</span>
      </p>
    );
  }
  if (key.type === 'short') {
    const v = mine?.type === 'short' ? mine.value : null;
    return (
      <p className="mt-3 text-sm">
        <span className="font-semibold">{t('Em điền: {0}', v ?? t('chưa điền'))}</span>
        <span className="text-muted">{t(', đáp án đúng: ')}</span>
        <span className="font-semibold text-good">{key.value}</span>
      </p>
    );
  }
  const tfMine = mine?.type === 'tf' ? mine.value : [null, null, null, null];
  return (
    <div className="mt-3">
      <table className="w-full table-fixed text-left text-sm">
        <thead className="text-muted">
          <tr>
            <th className="py-1 pr-3 font-medium">{t('Mệnh đề')}</th>
            <th className="w-20 py-1 pr-3 font-medium">{t('Em chọn')}</th>
            <th className="w-16 py-1 font-medium">{t('Đáp án')}</th>
          </tr>
        </thead>
        <tbody>
          {question.options.map((o, i) => {
            const m = tfMine[i] ?? null;
            const ok = m === key.value[i];
            return (
              <tr key={i} className="border-t border-line align-top">
                <td className="py-2 pr-3">
                  <div className="flex gap-2">
                    <span className="font-bold text-muted">{TF_LABELS[i]})</span>
                    <MathText source={o} figures={question.figures} className="!text-base !leading-7" />
                  </div>
                </td>
                <td className={cx('py-2 pr-3 font-semibold', ok ? 'text-good' : 'text-bad')}>{m === null ? t('Chưa chọn') : m ? t('Đúng') : t('Sai')}</td>
                <td className="py-2 font-semibold text-good">{key.value[i] ? t('Đúng') : t('Sai')}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Nhật ký giám sát (chỉ gia sư nhận được dữ liệu này). */
const KIND_ICON: Record<IntegrityKind, Icon> = { hidden: AppWindow, blur: ArrowSquareOut, fullscreen_exit: ArrowsIn, copy: Copy };
const LONG_AWAY_MS = 60_000;

function IntegrityCard({ report, startedAt }: { report: IntegrityReport; startedAt: string }) {
  const [open, setOpen] = useState(false);
  const start = Date.parse(startedAt);
  if (!report.events.length)
    return (
      <Card className="flex shrink-0 items-center gap-2.5 text-sm">
        <ShieldCheck size={22} weight="fill" className="shrink-0 text-good" aria-hidden />
        <p>
          <b className="font-semibold">{t('Giám sát: không có cảnh báo.')}</b> <span className="text-muted">{t('Học sinh không rời trang và không sao chép đề.')}</span>
        </p>
      </Card>
    );
  return (
    <Card className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
      <ShieldWarning size={22} weight="fill" className="shrink-0 text-warn" aria-hidden />
      <p className="min-w-0 flex-1 basis-48">
        <b className="font-semibold">{t('Giám sát:')}</b>{t(' rời trang {0} lần, tổng {1}, {2} cảnh báo khác.', report.leaveCount, report.awaySec > 0 ? fmtDuration(report.awaySec) : t('0 giây'), report.events.length - report.leaveCount)}
      </p>
      <Button small variant="secondary" onClick={() => setOpen(true)}>
        {t('Xem diễn biến')}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t('Diễn biến giám sát')} footer={<Button onClick={() => setOpen(false)}>{t('Đóng')}</Button>}>
        <ol className="grid gap-0" aria-label={t('Diễn biến')}>
          {report.events.map((e, i) => {
            const I = KIND_ICON[e.kind];
            const leave = e.kind === 'hidden' || e.kind === 'blur';
            const long = leave && (e.awayMs === null || e.awayMs >= LONG_AWAY_MS);
            const minute = Math.max(0, Math.floor((Date.parse(e.at) - start) / 60_000));
            return (
              <li key={i} className="relative flex gap-3 pb-3 last:pb-0">
                {i < report.events.length - 1 && <span aria-hidden className="absolute left-[15px] top-8 bottom-0 w-px bg-line" />}
                <span className={cx('flex size-8 shrink-0 items-center justify-center rounded-full', long ? 'bg-bad-soft text-bad' : 'bg-warn-soft text-warn')}>
                  <I size={16} weight="bold" aria-hidden />
                </span>
                <div className="min-w-0 pt-1 text-sm">
                  <p className="font-medium">
                    {INTEGRITY_LABELS[e.kind]}
                    {leave && (
                      <span className={cx('ml-1.5', long ? 'font-semibold text-bad' : 'text-muted')}>
                        {e.awayMs === null ? t('(không quay lại hoặc đã đóng trang)') : `(${fmtDuration(Math.max(1, Math.round(e.awayMs / 1000)))})`}
                      </span>
                    )}
                  </p>
                  <p className="text-muted tnum">
                    {t('Phút thứ {0}, lúc {1}', minute + 1, fmtDateTime(e.at))}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </Dialog>
    </Card>
  );
}
