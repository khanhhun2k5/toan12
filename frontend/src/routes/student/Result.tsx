// Kết quả sau khi nộp: điểm đếm lên, lời khích lệ, XP, huy hiệu mới, pháo giấy nếu >= 8, xem lại từng câu.
// Trang này dùng chung cho gia sư và phụ huynh xem bài làm (prop backTo).
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { animate, motion } from 'motion/react';
import { AppWindow, ArrowSquareOut, ArrowsIn, CaretDown, CaretUp, Clock, Copy, Lightning, PauseCircle, ShieldCheck, ShieldWarning, type Icon } from '@phosphor-icons/react';
import { BADGES, INTEGRITY_LABELS, TF_RATIO, encouragement, type AttemptResult, type IntegrityKind, type IntegrityReport } from '@toan12/shared';
import { api } from '../../lib/api';
import { fmtDateTime, fmtDuration, fmtScore } from '../../lib/format';
import { usePrefersReducedMotion } from '../../lib/hooks';
import { Async, Button, Card, Chip, PageSkeleton, PageHeader, Segmented, cx } from '../../components/ui';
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
  const [onlyWrong, setOnlyWrong] = useState<'all' | 'wrong'>('all');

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

  return (
    <div className="grid gap-5">
      <PageHeader title={r.examTitle} actions={<Link to={backTo} className="font-semibold text-primary hover:underline">{backLabel}</Link>} />
      <Card className="grid gap-4 text-center md:grid-cols-[auto_1fr] md:text-left md:items-center">
        <motion.div initial={reduced ? false : { scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 18 }} className="px-4">
          <p className="text-sm text-muted">Điểm</p>
          <p className={cx('text-7xl font-bold leading-none tnum', tone)} aria-label={`Điểm ${fmtScore(r.score10)} trên 10`}>
            {fmtScore(shown, shown >= r.score10 ? 2 : 1)}
            <span className="text-2xl font-semibold text-muted">/10</span>
          </p>
        </motion.div>
        <div className="grid gap-3">
          <p className="text-lg font-medium leading-relaxed">{encouragement(r.score10)}</p>
          <div className="flex flex-wrap justify-center gap-2 md:justify-start">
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
                <PauseCircle size={14} aria-hidden /> Tạm dừng {r.pauseCount} lần, tổng {fmtDuration(r.pausedSec)}
              </Chip>
            )}
            <Chip>Nộp lúc {fmtDateTime(r.submittedAt)}</Chip>
          </div>
          {celebrate && r.newBadges.length > 0 && (
            <div>
              <Button variant="secondary" small onClick={() => setUnlock(true)}>
                Xem {r.newBadges.length} huy hiệu mới
              </Button>
            </div>
          )}
        </div>
      </Card>

      {r.integrity && <IntegrityCard report={r.integrity} startedAt={r.startedAt} />}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Từng câu</h2>
        <Segmented
          label="Lọc câu"
          value={onlyWrong}
          onChange={setOnlyWrong}
          options={[
            { value: 'all', label: `Tất cả (${items.length})` },
            { value: 'wrong', label: `Chỉ câu sai (${wrongCount})` },
          ]}
        />
      </div>
      {shownItems.length === 0 ? (
        <Card className="text-center text-lg">Không có câu sai. Em làm đúng hết rồi!</Card>
      ) : (
        shownItems.map((x) => <ReviewCard key={x.question.id} r={r} {...x} />)
      )}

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
    </div>
  );
}

function ReviewCard({ r, question, number, res }: { r: AttemptResult; question: AttemptResult['questions'][number]; number: number; res: AttemptResult['results'][number] | undefined }) {
  const [open, setOpen] = useState(false);
  const mine = r.answers[question.id];
  const answered = !!mine && (mine.type === 'tf' ? mine.value.some((v) => v !== null) : mine.value !== null && mine.value !== '');
  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {res && <ResultBadge result={res} answered={answered} />}
          {res && (
            <span className="text-sm text-muted tnum">
              {fmtScore(res.earned)}/{fmtScore(res.points)} điểm
            </span>
          )}
        </div>
        {question.topic && <Chip>{question.topic}</Chip>}
      </div>
      <QuestionView q={{ ...question, options: question.options }} index={number} hideMeta hideOptions={question.type === 'tf' || question.type === 'short'} answer={question.type === 'mcq' ? question.answer : null} />
      <AnswerCompare question={question} mine={mine} />
      {question.type === 'tf' && res?.tfCorrectCount !== undefined && (
        <p className="mt-2 text-sm text-muted">
          Đúng {res.tfCorrectCount}/4 ý, được {Math.round((TF_RATIO[res.tfCorrectCount] ?? 0) * 100)}% điểm câu.
        </p>
      )}
      {question.solution.trim() && (
        <div className="mt-4 border-t border-line pt-3">
          <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="inline-flex min-h-10 items-center gap-1.5 font-semibold text-primary">
            {open ? <CaretUp size={16} aria-hidden /> : <CaretDown size={16} aria-hidden />} {open ? 'Ẩn lời giải' : 'Xem lời giải'}
          </button>
          {open && (
            <div className="mt-2 rounded-xl bg-bg p-3">
              <MathText source={question.solution} figures={question.figures} />
            </div>
          )}
        </div>
      )}
    </Card>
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
    <div className="mt-3 overflow-x-auto">
      <table className="w-full min-w-[420px] text-left text-sm">
        <thead className="text-muted">
          <tr>
            <th className="py-1 pr-3 font-medium">Mệnh đề</th>
            <th className="py-1 pr-3 font-medium">Em chọn</th>
            <th className="py-1 font-medium">Đáp án</th>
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
const COLLAPSED = 6;

function IntegrityCard({ report, startedAt }: { report: IntegrityReport; startedAt: string }) {
  const [all, setAll] = useState(false);
  const start = Date.parse(startedAt);
  const clean = report.events.length === 0;
  const others = report.events.length - report.leaveCount;
  const shown = all ? report.events : report.events.slice(0, COLLAPSED);

  if (clean) {
    return (
      <Card className="flex items-center gap-3">
        <ShieldCheck size={26} weight="fill" className="shrink-0 text-good" aria-hidden />
        <div>
          <h2 className="font-bold">Giám sát làm bài: không có cảnh báo</h2>
          <p className="text-sm text-muted">Học sinh không rời trang và không sao chép đề trong lúc làm.</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="grid gap-4">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <ShieldWarning size={24} weight="fill" className="text-warn" aria-hidden /> Giám sát làm bài
      </h2>
      <dl className="grid grid-cols-3 gap-3 text-center sm:text-left">
        <Metric label="Lần rời trang" value={String(report.leaveCount)} />
        <Metric label="Tổng thời gian rời" value={report.awaySec > 0 ? fmtDuration(report.awaySec) : '0 giây'} />
        <Metric label="Cảnh báo khác" value={String(others)} />
      </dl>
      <ol className="grid gap-0" aria-label="Diễn biến">
        {shown.map((e, i) => {
          const I = KIND_ICON[e.kind];
          const leave = e.kind === 'hidden' || e.kind === 'blur';
          const long = leave && (e.awayMs === null || e.awayMs >= LONG_AWAY_MS);
          const minute = Math.max(0, Math.floor((Date.parse(e.at) - start) / 60_000));
          return (
            <li key={i} className="relative flex gap-3 pb-3 last:pb-0">
              {i < shown.length - 1 && <span aria-hidden className="absolute left-[15px] top-8 bottom-0 w-px bg-line" />}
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
      {report.events.length > COLLAPSED && (
        <div>
          <Button variant="ghost" small onClick={() => setAll((v) => !v)}>
            {all ? <CaretUp size={16} aria-hidden /> : <CaretDown size={16} aria-hidden />}
            {all ? 'Thu gọn' : `Xem tất cả ${report.events.length} sự kiện`}
          </Button>
        </div>
      )}
    </Card>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-bg px-3 py-2.5">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-lg font-bold tnum">{value}</dd>
    </div>
  );
}
