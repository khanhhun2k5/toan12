// Trang chủ, danh sách bài tập, thống kê của học sinh. Mỗi trang gọn trong một màn hình.
import { t } from '@toan12/shared';
import { useQuery } from '@tanstack/react-query';
import { ChartLineUp, CheckCircle, Clock, Fire, Heart, House, ListChecks, Notebook, PlayCircle, Star } from '../../components/icons';
import type { Assignment } from '@toan12/shared';
import { api } from '../../lib/api';
import { useNoScroll } from '../../lib/hooks';
import { useAuth } from '../../lib/auth';
import { dueText, firstName, fmtDate, fmtScore, greeting } from '../../lib/format';
import { Async, Card, Chip, EmptyState, IconTile, LinkButton, ListSkeleton, SectionTitle, Stat, cx } from '../../components/ui';
import { StatusChip } from '../../components/badges';
import { LearningDashboard, LearningFilters, useLearningFilters } from '../../features/learning/LearningDashboard';
import { Fit, Page } from '../../components/layout';
import { AchievementCard, PraiseList } from '../../components/Rewards';
import { AssignmentFilters, AssignmentRow, useAssignmentFilters } from '../../components/lists';

const TODO = new Set(['pending', 'in_progress', 'overdue']);
const useMine = () => useQuery({ queryKey: ['assignments', {}], queryFn: () => api.assignments.list() });
const byDue = (x: Assignment, y: Assignment) => (x.dueAt ? Date.parse(x.dueAt) : Infinity) - (y.dueAt ? Date.parse(y.dueAt) : Infinity);

/** roomy: có thêm dòng lời nhắn của gia sư (trang chủ) */
function TodoCard({ a, roomy }: { a: Assignment; roomy?: boolean }) {
  const ms = a.dueAt ? Date.parse(a.dueAt) - Date.now() : null;
  const soon = ms !== null && ms > 0 && ms < 24 * 3600 * 1000;
  const note = [a.oralReview && t('Đầu buổi sau, em sẽ giải thích cách làm một câu trong bài.'), a.note && t('Lời nhắn: {0}', a.note)].filter(Boolean).join(' ');
  return (
    <Card raised={false} className={cx('flex items-center gap-3 !px-3 !py-2.5 fit:!py-0', roomy ? 'fit:h-19' : 'fit:h-15', soon && 'border-warn')}>
      <IconTile icon={Notebook} tone={a.status === 'overdue' ? 'bad' : soon ? 'warn' : 'primary'} />
      <div className="min-w-0 flex-1 leading-snug">
        <p className="truncate font-semibold" title={a.examTitle}>
          {a.examTitle}
        </p>
        <p className={cx('flex items-center gap-1.5 text-[13px]', soon ? 'font-semibold text-warn' : a.status === 'overdue' ? 'text-bad' : 'text-muted')}>
          <Clock size={15} className="shrink-0" aria-hidden /> <span className="fit:truncate">{dueText(a.dueAt)}</span>
        </p>
        {roomy && note && (
          <p className="text-[13px] text-muted fit:truncate" title={note}>
            {note}
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2 phone:flex-col phone:items-end phone:gap-1">
        {/* Điện thoại: màu hạn nộp và chữ trên nút đã nói trạng thái */}
        <span className={cx(!a.paused && a.status !== 'overdue' && 'hidden fit:inline-flex')}>{a.paused ? <Chip>{t('Tạm dừng')}</Chip> : <StatusChip status={a.status} />}</span>
        <LinkButton small to={`/s/do/${a.id}`} variant="primary" aria-label={`${a.status === 'in_progress' ? t('Làm tiếp') : t('Làm bài')} ${a.examTitle}`}>
          <PlayCircle size={18} weight="fill" className="hidden fit:block" aria-hidden /> {a.status === 'in_progress' ? t('Làm tiếp') : t('Làm bài')}
        </LinkButton>
      </div>
    </Card>
  );
}

export function StudentHome() {
  const fit = useNoScroll();
  const { user } = useAuth();
  const id = user!.id;
  const as = useMine();
  const pr = useQuery({ queryKey: ['progress', id], queryFn: () => api.progress(id) });
  const list = as.data?.assignments ?? [];
  const todo = list.filter((a) => TODO.has(a.status)).sort(byDue);
  const last = list.filter((a) => a.score10 !== null && a.submittedAt).sort((a, b) => b.submittedAt!.localeCompare(a.submittedAt!))[0];
  const p = pr.data;
  return (
    <Page
      icon={House}
      title={`${greeting()}, ${firstName(user!.displayName)}`}
      // Điện thoại đã có hai mục này ở thanh dưới
      actions={fit && (
        <>
          <LinkButton small to="/s/stats">
            <ChartLineUp size={18} aria-hidden />{t(' Kết quả học tập')}
          </LinkButton>
          <LinkButton small to="/s/assignments">
            <ListChecks size={18} aria-hidden />{t(' Tất cả bài tập')}
          </LinkButton>
        </>
      )}
    >
      <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={ListChecks} label={t('Bài cần làm')} value={as.data ? todo.length : '...'} hint={as.data && !todo.length ? t('Em đã làm hết bài rồi') : todo[0]?.dueAt ? dueText(todo[0].dueAt) : undefined} />
        <Stat icon={CheckCircle} label={t('Điểm bài gần nhất')} value={last ? fmtScore(last.score10) : t('Chưa có')} unit={last ? '/10' : undefined} hint={last ? t('Nộp ngày {0}', fmtDate(last.submittedAt)) : undefined} />
        <Stat icon={Fire} label={t('Chuỗi nộp đúng hạn')} value={p?.streak ?? '...'} unit={t(' bài')} hint={p && !p.streak ? t('Nộp đúng hạn để bắt đầu chuỗi') : undefined} />
        <Stat icon={Star} label={t('Cấp độ')} value={p?.level ?? '...'} hint={p ? t('{0} XP, còn {1} XP lên cấp', p.xp, p.xpToNext) : undefined} />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 fit:min-h-0 fit:flex-1 fit:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="flex min-w-0 flex-col fit:min-h-0">
          <SectionTitle icon={ListChecks}>{t('Bài cần làm')}</SectionTitle>
          <Async
            q={as}
            skeleton={<ListSkeleton rows={2} className="h-16" />}
            isEmpty={() => !todo.length}
            empty={<EmptyState icon={<CheckCircle size={34} aria-hidden />} title={t('Em đã làm hết bài rồi')} hint={t('Khi gia sư giao bài mới, bài sẽ hiện ở đây.')} />}
          >
            {() => (
              <Fit items={todo} row={76} gap={8} mobile={6} unit={t('bài')}>
                {(slice) => (
                  <div className="grid gap-2">
                    {slice.map((a) => (
                      <TodoCard key={a.id} a={a} roomy />
                    ))}
                  </div>
                )}
              </Fit>
            )}
          </Async>
        </Card>
        <div className="flex min-w-0 flex-col gap-3 fit:min-h-0">
          <Async q={pr} skeleton={<ListSkeleton rows={2} className="h-32" />}>
            {(d) => (
              <>
                <AchievementCard progress={d} compact className="shrink-0" />
                <Card className="flex min-w-0 flex-col fit:min-h-0 fit:flex-1">
                  <SectionTitle icon={Heart}>{t('Lời khen của gia sư')}</SectionTitle>
                  <PraiseList praises={d.praises} />
                </Card>
              </>
            )}
          </Async>
        </div>
      </div>
    </Page>
  );
}

export function Assignments() {
  const q = useMine();
  const f = useAssignmentFilters();
  return (
    <Page icon={ListChecks} title={t('Bài tập')} panel={{ active: f.active, onClear: f.clear, children: <AssignmentFilters list={q.data?.assignments ?? []} /> }}>
      <Async q={q} skeleton={<ListSkeleton rows={5} className="h-14" />} isEmpty={(d) => d.assignments.length === 0} empty={<EmptyState title={t('Chưa có bài nào')} hint={t('Khi gia sư giao bài, bài sẽ hiện ở đây.')} />}>
        {(d) => {
          const list = f.apply(d.assignments);
          if (!list.length) return <EmptyState title={t('Không có bài nào khớp bộ lọc')} hint={t('Chọn trạng thái hoặc loại bài khác.')} />;
          const sorted = [...list.filter((a) => TODO.has(a.status)).sort(byDue), ...list.filter((a) => !TODO.has(a.status))];
          return (
            <Fit remember="bai" items={sorted} row={60} gap={8} minCol={520} resetKey={f.kind + f.status} unit={t('bài')}>
              {(slice, { cols }) => (
                <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
                  {slice.map((a) => (TODO.has(a.status) ? <TodoCard key={a.id} a={a} /> : <AssignmentRow key={a.id} a={a} viewTo={a.attemptId ? `/s/result/${a.attemptId}` : null} />))}
                </div>
              )}
            </Fit>
          );
        }}
      </Async>
    </Page>
  );
}

export function StudentStatsPage() {
  const { user } = useAuth();
  const id = user!.id;
  const f = useLearningFilters();
  return (
    <Page icon={ChartLineUp} title={t('Kết quả học tập')} panel={{ active: f.active, onClear: f.clear, children: <LearningFilters studentId={id} /> }}>
      <LearningDashboard studentId={id} viewer="student" resultPath={(a) => `/s/result/${a}`} />
    </Page>
  );
}
