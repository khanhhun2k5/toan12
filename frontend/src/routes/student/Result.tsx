// Kết quả sau khi nộp: điểm đếm lên, lời khích lệ, XP, huy hiệu mới, pháo giấy nếu >= 8, xem lại từng câu.
// Trang này dùng chung cho gia sư và phụ huynh xem bài làm (prop backTo).
import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { animate, motion } from 'motion/react';
import { AppWindow, ArrowSquareOut, ArrowsIn, Clock, Copy, Lightning, ListChecks, Notebook, PauseCircle, ShieldCheck, ShieldWarning, type Icon } from '../../components/icons';
import { BADGES, INTEGRITY_LABELS, TF_RATIO, encouragement, type AttemptResult, type IntegrityKind, type IntegrityReport } from '@toan12/shared';
import { api } from '../../lib/api';
import { fmtDateTime, fmtDuration, fmtScore } from '../../lib/format';
import { usePrefersReducedMotion } from '../../lib/hooks';
import { Async, Button, Card, Chip, PageSkeleton, SectionTitle, cx } from '../../components/ui';
import { FILL_SCROLL, NumberStrip, Page, Slicer, StepButtons } from '../../components/layout';
import { Dialog } from '../../components/Dialog';
import { QuestionView, TF_LABELS } from '../../components/QuestionView';
import { MathText } from '../../components/MathText';
import { ResultBadge } from '../../components/badges';
import { BadgeIcon } from '../../components/Rewards';

export default function Result({ backTo = '/s/assignments', backLabel = 'Về danh sách bài tập', celebrate = true }: { backTo?: string; backLabel?: string; celebrate?: boolean }) {
  const { attemptId = '' } = useParams();
  const q = useQuery({
    queryKey: ['attempt', attemptId],
    queryFn: () => api.attempts.get(attemptId),
    // Giữ nguyên dữ liệu từ lúc nộp (có newBadges, xpGained), không tự tải lại
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  return (
    <Async q={q} skeleton={<PageSkeleton />}>
      {(r) => <ResultBody r={r} backTo={backTo} backLabel={backLabel} celebrate={celebrate} />}
    </Async>
  );
}

function ResultBody({ r, backTo, backLabel, celebrate }: { r: AttemptResult; backTo: string; backLabel: string; celebrate: boolean }) {
  const reduced = usePrefersReducedMotion();
  const [shown, setShown] = useState(reduced ? r.score10 : 0);
  const [unlock, setUnlock] = useState(false);
  const [search] = useSearchParams();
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
      done = sessionStorage.getItem(key) === '1';
    } catch {
      /* bỏ qua */
    }
    if (done) return;
    try {
      sessionStorage.setItem(key, '1');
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
      back={{ to: backTo, label: backLabel }}
      stickyActions
      actions={shownItems.length > 1 && <StepButtons at={pos} count={shownItems.length} onAt={setAt} />}
      panel={{
        title: 'Bài làm',
        icon: ListChecks,
        open: true,
        children: (
          <>
            <motion.div initial={reduced ? false : { scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 18 }}>
              <p className={cx('text-5xl font-bold leading-none tnum', tone)} aria-label={`Điểm ${fmtScore(r.score10)} trên 10`}>
                {fmtScore(shown, shown >= r.score10 ? 2 : 1)}
                <span className="text-xl font-semibold text-muted">/10</span>
              </p>
            </motion.div>
            <p className="text-sm leading-relaxed">{encouragement(r.score10)}</p>
            <div className="flex flex-wrap gap-1.5">
              <Chip tone="primary">
                {fmtScore(r.score)}/{fmtScore(r.maxScore)} điểm thô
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
                  <PauseCircle size={14} aria-hidden /> Dừng {r.pauseCount} lần, {fmtDuration(r.pausedSec)}
                </Chip>
              )}
            </div>
            <p className="text-xs text-muted">Nộp lúc {fmtDateTime(r.submittedAt)}</p>
            {celebrate && r.newBadges.length > 0 && (
              <Button variant="secondary" small onClick={() => setUnlock(true)}>
                Xem {r.newBadges.length} huy hiệu mới
              </Button>
            )}
            <Slicer
              label="Câu hỏi"
              cols={2}
              value={onlyWrong}
              onChange={(v) => {
                setOnlyWrong(v);
                setAt(0);
              }}
              options={[
                { value: 'all', label: 'Tất cả', count: items.length },
                { value: 'wrong', label: 'Câu sai', count: wrongCount },
              ]}
            />
            <NumberStrip at={pos} onAt={setAt} items={shownItems.map((x) => ({ key: x.question.id, label: String(x.number), tone: x.res?.correct ? 'good' : 'bad', hint: x.res?.correct ? 'đúng' : x.res && x.res.earned > 0 ? 'đúng một phần' : 'sai' }))} />
          </>
        ),
      }}
    >
      {!cur ? <Card className="text-center text-lg">Không có câu sai. Em làm đúng hết rồi!</Card> : <Review key={cur.question.id} r={r} {...cur} />}

      <Dialog open={unlock} onClose={() => setUnlock(false)} title="Huy hiệu mới" footer={<Button onClick={() => setUnlock(false)}>Tuyệt vời</Button>}>
        <ul className="grid gap-3">
          {r.newBadges.map((id, i) => (
            <motion.li
              key={id}
              initial={reduced ? false : { scale: 0.6, opacity: 0, rotate: -6 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ delay: reduced ? 0 : 0.15 * i, type: 'spring', stiffness: 260, damping: 16 }}
              className="flex items-center gap-4 rounded-2xl border border-reward/60 bg-reward/10 p-4"
            >
              <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-reward/30">
                <BadgeIcon id={id} size={34} />
              </span>
              <div>
                <p className="text-lg font-bold">{BADGES[id].name}</p>
                <p className="text-muted">{BADGES[id].description}</p>
              </div>
            </motion.li>
          ))}
        </ul>
      </Dialog>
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
          <h2 className="text-lg font-bold text-primary">Câu {number}</h2>
          {res && <ResultBadge result={res} answered={answered} />}
          {res && (
            <span className="text-sm text-muted tnum">
              {fmtScore(res.earned)}/{fmtScore(res.points)} điểm
            </span>
          )}
          {question.topic && <Chip className="ml-auto">{question.topic}</Chip>}
        </div>
        <div className={FILL_SCROLL}>
          <QuestionView q={{ ...question, options: question.options }} hideMeta hideOptions={question.type === 'tf' || question.type === 'short'} answer={question.type === 'mcq' ? question.answer : null} />
          <AnswerCompare question={question} mine={mine} />
          {question.type === 'tf' && res?.tfCorrectCount !== undefined && (
            <p className="mt-2 text-sm text-muted">
              Đúng {res.tfCorrectCount}/4 ý, được {Math.round((TF_RATIO[res.tfCorrectCount] ?? 0) * 100)}% điểm câu.
            </p>
          )}
        </div>
      </Card>
      {side && (
        <div className="flex min-w-0 flex-col gap-3 fit:min-h-0">
          {question.solution.trim() && (
            <Card className="flex min-w-0 flex-col fit:min-h-0 fit:flex-1">
              <SectionTitle icon={Notebook}>Lời giải</SectionTitle>
              <div className={FILL_SCROLL}>
                <MathText source={question.solution} figures={question.figures} />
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
        <span className={cx('font-semibold', v === key.value ? 'text-good' : 'text-bad')}>Em chọn: {v ?? 'chưa chọn'}</span>
        <span className="text-muted">, đáp án đúng: </span>
        <span className="font-semibold text-good">{key.value}</span>
      </p>
    );
  }
  if (key.type === 'short') {
    const v = mine?.type === 'short' ? mine.value : null;
    return (
      <p className="mt-3 text-sm">
        <span className="font-semibold">Em điền: {v ?? 'chưa điền'}</span>
        <span className="text-muted">, đáp án đúng: </span>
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
            <th className="py-1 pr-3 font-medium">Mệnh đề</th>
            <th className="w-20 py-1 pr-3 font-medium">Em chọn</th>
            <th className="w-16 py-1 font-medium">Đáp án</th>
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
                <td className={cx('py-2 pr-3 font-semibold', ok ? 'text-good' : 'text-bad')}>{m === null ? 'Chưa chọn' : m ? 'Đúng' : 'Sai'}</td>
                <td className="py-2 font-semibold text-good">{key.value[i] ? 'Đúng' : 'Sai'}</td>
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
          <b className="font-semibold">Giám sát: không có cảnh báo.</b> <span className="text-muted">Học sinh không rời trang và không sao chép đề.</span>
        </p>
      </Card>
    );
  return (
    <Card className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
      <ShieldWarning size={22} weight="fill" className="shrink-0 text-warn" aria-hidden />
      <p className="min-w-0 flex-1 basis-48">
        <b className="font-semibold">Giám sát:</b> rời trang {report.leaveCount} lần, tổng {report.awaySec > 0 ? fmtDuration(report.awaySec) : '0 giây'}, {report.events.length - report.leaveCount} cảnh báo khác.
      </p>
      <Button small variant="secondary" onClick={() => setOpen(true)}>
        Xem diễn biến
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Diễn biến giám sát" footer={<Button onClick={() => setOpen(false)}>Đóng</Button>}>
        <ol className="grid gap-0" aria-label="Diễn biến">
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
                        {e.awayMs === null ? '(không quay lại hoặc đã đóng trang)' : `(${fmtDuration(Math.max(1, Math.round(e.awayMs / 1000)))})`}
                      </span>
                    )}
                  </p>
                  <p className="text-muted tnum">
                    Phút thứ {minute + 1}, lúc {fmtDateTime(e.at)}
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
