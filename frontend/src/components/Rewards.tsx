// Khu khích lệ: XP, chuỗi, thành tựu, lời khen.
import { useState } from 'react';
import { Fire, Heart, Medal as MedalIcon, RocketLaunch, Star, type Icon } from './icons';
import { BADGES, BADGE_FAMILIES, GROUP_LABELS, TIER_LABELS, type BadgeDef, type BadgeFamily, type BadgeGroup, type Praise, type Progress, t } from '@toan12/shared';
import { fmtDate, fmtScore } from '../lib/format';
import { Dialog } from './Dialog';
import { Fit } from './layout';
import { Medal } from './Medal';
import { Button, Card, EmptyState, SectionTitle, Segmented, cx } from './ui';

export const STICKERS: { id: 'star' | 'rocket' | 'medal' | 'heart' | 'fire'; label: string; Icon: Icon }[] = [
  { id: 'star', label: t('Ngôi sao'), Icon: Star },
  { id: 'rocket', label: t('Tên lửa'), Icon: RocketLaunch },
  { id: 'medal', label: t('Huy chương'), Icon: MedalIcon },
  { id: 'heart', label: t('Trái tim'), Icon: Heart },
  { id: 'fire', label: t('Ngọn lửa'), Icon: Fire },
];

export function XpBar({ progress }: { progress: Pick<Progress, 'xp' | 'level' | 'xpToNext'> }) {
  // Cấp n cần 100 + 50*(n-1) XP
  const need = 100 + 50 * (progress.level - 1);
  const pct = Math.max(0, Math.min(100, ((need - progress.xpToNext) / need) * 100));
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-base font-semibold">
          {t('Cấp {0}', progress.level)}
        </p>
        <p className="text-sm text-muted tnum">{t('{0} XP, còn {1} XP lên cấp', progress.xp, progress.xpToNext)}</p>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={need}
        aria-valuenow={need - progress.xpToNext}
        aria-label={t('Tiến độ lên cấp')}
        className="mt-2 h-3 overflow-hidden rounded-full bg-line"
      >
        <div className="h-full rounded-full bg-reward transition-[width] duration-700" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function StreakFlame({ streak }: { streak: number }) {
  const on = streak > 0;
  return (
    <div className="flex items-center gap-3">
      <span className={cx('flex size-12 items-center justify-center rounded-full', on ? 'bg-reward/25 text-reward' : 'bg-line text-muted')}>
        <Fire size={28} weight={on ? 'fill' : 'duotone'} aria-hidden />
      </span>
      <div>
        <p className="text-xl font-bold tnum">{t('{0} bài', streak)}</p>
        <p className="text-sm text-muted">{on ? t('Chuỗi nộp đúng hạn') : t('Nộp đúng hạn để bắt đầu chuỗi')}</p>
      </div>
    </div>
  );
}

type Earned = Pick<Progress, 'badges' | 'best'>;
interface FamilyState {
  family: BadgeFamily;
  value: number;
  got: Map<string, string>;
  /** Mốc cao nhất đã đạt */
  top: BadgeDef | null;
  next: BadgeDef | null;
  ratio: number;
}
function familyStates(p: Earned): FamilyState[] {
  const got = new Map<string, string>(p.badges.map((b) => [b.id, b.earnedAt]));
  return BADGE_FAMILIES.map((family) => {
    const next = family.badges.find((b) => !got.has(b.id)) ?? null;
    const value = p.best[family.id];
    return { family, value, got, next, top: [...family.badges].reverse().find((b) => got.has(b.id)) ?? null, ratio: next ? Math.min(1, value / next.goal) : 1 };
  });
}
/** Nhóm có thành tựu bậc cao lên trước, sau đó là nhóm sắp đạt mốc kế tiếp */
const byShine = (a: FamilyState, b: FamilyState) => (b.top?.tier ?? 0) - (a.top?.tier ?? 0) || b.ratio - a.ratio;
const HOME_COUNT = 10;
const goalText = (s: FamilyState) => (s.next ? `${fmtScore(Math.min(s.value, s.next.goal))}/${s.next.goal} ${s.family.unit}` : t('Đã đạt mốc cao nhất'));

function GoalBar({ s, className }: { s: FamilyState; className?: string }) {
  return (
    <div className={cx('h-2 overflow-hidden rounded-full bg-line', className)} aria-hidden>
      <div className="h-full rounded-full bg-reward" style={{ width: `${s.ratio * 100}%` }} />
    </div>
  );
}

/** Thẻ thành tựu: mỗi nhóm một huy chương cao nhất đã đạt và tiến độ tới mốc sau. compact cho trang chủ học sinh: chỉ các nhóm nổi bật. */
export function AchievementCard({ progress, compact, className }: { progress: Earned; compact?: boolean; className?: string }) {
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState<BadgeGroup>('effort');
  const states = familyStates(progress);
  const shine = [...states].sort(byShine);
  const total = (g: BadgeGroup) => states.filter((s) => s.family.group === g).reduce((n, s) => n + s.family.badges.filter((b) => s.got.has(b.id)).length, 0);
  // Mốc gần đạt nhất, để học sinh biết nên cố thêm ở đâu
  const near = states.filter((s) => s.next).sort((a, b) => b.ratio - a.ratio)[0];
  return (
    <Card className={cx('flex min-w-0 flex-col', className)}>
      <SectionTitle
        icon={MedalIcon}
        action={
          <button type="button" onClick={() => setOpen(true)} className="min-h-7 rounded-lg px-1.5 text-sm font-semibold text-primary hover:bg-primary-soft pointer-coarse:-my-2 pointer-coarse:min-h-11">
            {t('Xem tất cả')}
          </button>
        }
      >
        {t('Thành tựu ({0}/{1})', progress.badges.length, Object.keys(BADGES).length)}
      </SectionTitle>
      {compact ? (
        <>
          <ul className="grid grid-cols-5 gap-x-1 gap-y-1.5 short:grid-cols-10 short:gap-x-0.5">
            {shine.slice(0, HOME_COUNT).map((s) => (
              <li key={s.family.id} title={`${s.top ? t('{0}, bậc {1}', s.top.name, TIER_LABELS[s.top.tier]) : t('Chưa đạt')}. ${s.next ? `${s.next.description}: ${goalText(s)}` : goalText(s)}`} className="flex min-w-0 flex-col items-center">
                <Medal id={(s.top ?? s.family.badges[0]!).id} locked={!s.top} className="size-12 short:size-8" />
                <span className="max-w-full truncate text-xs text-muted short:sr-only">{s.family.name}</span>
                <span className="sr-only">
                  {s.top ? s.top.name : t('Chưa đạt')}, {goalText(s)}
                </span>
              </li>
            ))}
          </ul>
          {near?.next && (
            <div className="mt-2 text-xs">
              <p className="flex justify-between gap-2">
                <span className="min-w-0 truncate" title={near.next.description}>
                  {t('Sắp đạt: ')}<b className="font-semibold">{near.next.name}</b>
                </span>
                <span className="shrink-0 text-muted tnum">{goalText(near)}</span>
              </p>
              <GoalBar s={near} className="mt-1" />
            </div>
          )}
        </>
      ) : (
        <Fit items={shine} row={60} gap={6} minCol={230} mobile={8} unit={t('nhóm')}>
          {(slice, { cols }) => (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 fit:gap-x-3 fit:gap-y-1.5" style={cols > 1 ? { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } : undefined}>
          {slice.map((s) => (
            <li key={s.family.id} title={s.next?.description} className="flex min-w-0 items-center gap-2.5 fit:h-15">
              <Medal id={(s.top ?? s.family.badges[0]!).id} locked={!s.top} className="size-14 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="flex items-baseline justify-between gap-2 text-sm leading-tight">
                  <b className="truncate font-semibold">{s.top?.name ?? s.family.name}</b>
                  <span className="shrink-0 text-xs text-muted">{s.top ? TIER_LABELS[s.top.tier] : t('Chưa đạt')}</span>
                </p>
                <GoalBar s={s} className="my-1" />
                <p className="truncate text-xs leading-tight text-muted tnum">{goalText(s)}</p>
              </div>
            </li>
          ))}
        </ul>
          )}
        </Fit>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} title={t('Tất cả thành tựu')} wide footer={<Button onClick={() => setOpen(false)}>{t('Đóng')}</Button>}>
        <Segmented label={t('Loại thành tựu')} value={group} onChange={setGroup} small options={(Object.keys(GROUP_LABELS) as BadgeGroup[]).map((g) => ({ value: g, label: `${GROUP_LABELS[g]} (${total(g)})` }))} />
        {states.filter((s) => s.family.group === group).map((s) => (
          <section key={s.family.id}>
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="font-semibold">{s.family.name}</h3>
              <span className="text-sm text-muted tnum">{goalText(s)}</span>
            </div>
            <GoalBar s={s} className="mb-2 mt-1" />
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {s.family.badges.map((b) => {
                const day = s.got.get(b.id);
                return (
                  <li key={b.id} className={cx('flex flex-col items-center rounded-xl border px-2 py-2 text-center', day ? 'border-reward/60 bg-reward/10' : 'border-dashed border-control')}>
                    <Medal id={b.id} locked={!day} className="size-16" />
                    <p className="mt-1 text-sm font-semibold leading-tight">{b.name}</p>
                    <p className="text-xs text-muted">{TIER_LABELS[b.tier]}</p>
                    <p className="mt-0.5 text-xs leading-snug text-muted">{b.description}</p>
                    <p className="mt-auto pt-1 text-xs font-semibold">{day ? t('Đạt ngày {0}', fmtDate(day)) : t('Chưa đạt')}</p>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </Dialog>
    </Card>
  );
}

export function StickerIcon({ id, size = 24 }: { id: string; size?: number }) {
  const s = STICKERS.find((x) => x.id === id) ?? STICKERS[0]!;
  return <s.Icon size={size} weight="fill" aria-hidden />;
}

export function PraiseList({ praises }: { praises: Praise[] }) {
  if (!praises.length) return <EmptyState title={t('Chưa có lời khen nào')} hint={t('Lời khen của gia sư sẽ hiện ở đây.')} />;
  return (
    <Fit items={praises} row={68} gap={6} mobile={5} unit={t('lời khen')}>
      {(slice) => (
        <ul className="grid gap-1.5">
          {slice.map((p) => (
            <li key={p.id} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2 fit:h-17 fit:py-0">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-reward/25 text-reward">
                <StickerIcon id={p.sticker} />
              </span>
              <div className="min-w-0">
                <p className="text-sm leading-snug fit:line-clamp-2" title={p.message}>
                  {p.message}
                </p>
                <p className="text-xs text-muted">{fmtDate(p.createdAt)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Fit>
  );
}
