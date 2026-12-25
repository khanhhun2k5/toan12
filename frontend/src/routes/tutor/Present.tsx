// Chế độ trình chiếu khi dạy tại nhà học sinh: toàn màn hình, chữ to, mỗi lần một câu.
import { t } from '@toan12/shared';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, CornersOut, Eye, EyeSlash, Lightbulb, Pause, Play, Timer, X } from '../../components/icons';
import { api } from '../../lib/api';
import { fmtClock } from '../../lib/format';
import { usePrefersReducedMotion } from '../../lib/hooks';
import { Button, ErrorState, PageSkeleton } from '../../components/ui';
import { MathText } from '../../components/MathText';
import { QuestionView } from '../../components/QuestionView';

export default function Present() {
  const { examId = '' } = useParams();
  const q = useQuery({ queryKey: ['exam', examId], queryFn: () => api.exams.get(examId) });
  if (q.isPending) return <div className="mx-auto max-w-5xl p-6"><PageSkeleton /></div>;
  if (q.isError) return <div className="mx-auto max-w-xl p-6"><ErrorState message={q.error.message} onRetry={() => void q.refetch()} /></div>;
  return <Slides exam={q.data.exam} />;
}

function Slides({ exam }: { exam: import('@toan12/shared').Exam }) {
  const reduced = usePrefersReducedMotion();
  const total = exam.questions.length;
  const [i, setI] = useState(0);
  const [showAns, setShowAns] = useState(false);
  const [showSol, setShowSol] = useState(false);
  const [clock, setClock] = useState<{ on: boolean; sec: number } | null>(null);

  const go = useCallback(
    (d: number) => {
      setI((x) => Math.max(0, Math.min(total - 1, x + d)));
      setShowAns(false);
      setShowSol(false);
    },
    [total],
  );

  const toggleAns = useCallback(() => {
    setShowAns((v) => {
      if (!v && !reduced) void import('canvas-confetti').then((m) => m.default({ particleCount: 40, spread: 55, startVelocity: 25, origin: { y: 0.8 }, disableForReducedMotion: true }));
      return !v;
    });
  }, [reduced]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') go(1);
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(-1);
      else if (e.key.toLowerCase() === 'a') toggleAns();
      else if (e.key.toLowerCase() === 'l') setShowSol((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, toggleAns]);

  // Đồng hồ bấm giờ tuỳ chọn
  useEffect(() => {
    if (!clock?.on) return;
    const t = setInterval(() => setClock((c) => (c ? { ...c, sec: c.sec + 1 } : c)), 1000);
    return () => clearInterval(t);
  }, [clock?.on]);

  const cur = exam.questions[i];
  if (!cur) return <div className="mx-auto max-w-xl p-6"><ErrorState message={t('Đề này chưa có câu nào.')} /></div>;
  const q = cur.question;

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <Link to="/t/exams" aria-label={t('Thoát trình chiếu')} className="inline-flex size-10 items-center justify-center rounded-xl hover:bg-primary-soft">
            <X size={22} aria-hidden />
          </Link>
          <p className="truncate font-semibold">{exam.title}</p>
          <span className="text-muted tnum">
            {i + 1}/{total}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {clock ? (
            <div className="inline-flex items-center gap-1 rounded-xl border border-line px-2 py-1">
              <span className="min-w-16 text-center text-lg font-bold tnum" role="timer" aria-label={t('Đồng hồ bấm giờ')}>
                {fmtClock(clock.sec)}
              </span>
              <button type="button" aria-label={clock.on ? t('Tạm dừng') : t('Chạy')} className="inline-flex size-8 items-center justify-center rounded-lg hover:bg-primary-soft" onClick={() => setClock({ ...clock, on: !clock.on })}>
                {clock.on ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}
              </button>
              <button type="button" aria-label={t('Tắt đồng hồ')} className="inline-flex size-8 items-center justify-center rounded-lg hover:bg-primary-soft" onClick={() => setClock(null)}>
                <X size={16} aria-hidden />
              </button>
            </div>
          ) : (
            <Button variant="secondary" small onClick={() => setClock({ on: true, sec: 0 })}>
              <Timer size={18} aria-hidden />{t(' Bấm giờ')}
            </Button>
          )}
          <Button variant="secondary" small onClick={() => void document.documentElement.requestFullscreen?.()} aria-label={t('Toàn màn hình')}>
            <CornersOut size={18} aria-hidden />
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8">
        <QuestionView q={q} index={i + 1} size="large" answer={showAns ? q.answer : null} hideMeta />
        {showSol && (
          <div className="mt-6 rounded-2xl border border-line bg-surface p-5">
            <p className="mb-2 flex items-center gap-2 text-xl font-semibold text-primary">
              <Lightbulb size={24} aria-hidden />{t(' Lời giải')}
            </p>
            {q.solution.trim() ? <MathText source={q.solution} figures={q.figures} size="large" /> : <p className="text-xl text-muted">{t('Câu này chưa có lời giải.')}</p>}
          </div>
        )}
      </main>

      <footer className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface px-4 py-3">
        <Button variant="secondary" onClick={() => go(-1)} disabled={i === 0}>
          <ArrowLeft size={20} aria-hidden />{t(' Câu trước')}
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant={showAns ? 'primary' : 'secondary'} onClick={toggleAns} aria-pressed={showAns}>
            {showAns ? <EyeSlash size={20} aria-hidden /> : <Eye size={20} aria-hidden />} {showAns ? t('Ẩn đáp án') : t('Hiện đáp án')}
          </Button>
          <Button variant={showSol ? 'primary' : 'secondary'} onClick={() => setShowSol((v) => !v)} aria-pressed={showSol}>
            <Lightbulb size={20} aria-hidden /> {showSol ? t('Ẩn lời giải') : t('Hiện lời giải')}
          </Button>
        </div>
        <Button variant="secondary" onClick={() => go(1)} disabled={i === total - 1}>
          {t('Câu sau ')}<ArrowRight size={20} aria-hidden />
        </Button>
      </footer>
      <p className="sr-only">{t('Phím tắt: mũi tên trái phải đổi câu, phím A hiện đáp án, phím L hiện lời giải.')}</p>
    </div>
  );
}
