// Khu khích lệ: XP, chuỗi, huy hiệu, lời khen.
import type { ComponentType } from 'react';
import { Bird, Books, CheckSquare, Crown, Fire, Flag, Heart, Lightning, Medal, RocketLaunch, Star, Target, TrendUp, type IconProps } from './icons';
import { BADGES, type BadgeId, type Praise, type Progress } from '@toan12/shared';
import { fmtDate } from '../lib/format';
import { Fit } from './layout';
import { EmptyState, cx } from './ui';

type Icon = ComponentType<IconProps>;
const BADGE_ICONS: Record<string, Icon> = { Flag, Crown, Fire, Lightning, Books, Bird, TrendUp, CheckSquare, Target };
export const STICKERS: { id: 'star' | 'rocket' | 'medal' | 'heart' | 'fire'; label: string; Icon: Icon }[] = [
  { id: 'star', label: 'Ngôi sao', Icon: Star },
  { id: 'rocket', label: 'Tên lửa', Icon: RocketLaunch },
  { id: 'medal', label: 'Huy chương', Icon: Medal },
  { id: 'heart', label: 'Trái tim', Icon: Heart },
  { id: 'fire', label: 'Ngọn lửa', Icon: Fire },
];

export function BadgeIcon({ id, size = 28, weight = 'duotone' }: { id: BadgeId; size?: number; weight?: 'duotone' | 'fill' }) {
  const I = BADGE_ICONS[BADGES[id].icon] ?? Star;
  return <I size={size} weight={weight} aria-hidden />;
}

export function XpBar({ progress }: { progress: Pick<Progress, 'xp' | 'level' | 'xpToNext'> }) {
  // Cấp n cần 100 + 50*(n-1) XP
  const need = 100 + 50 * (progress.level - 1);
  const pct = Math.max(0, Math.min(100, ((need - progress.xpToNext) / need) * 100));
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-lg font-semibold">
          Cấp {progress.level}
        </p>
        <p className="text-sm text-muted tnum">{progress.xp} XP, còn {progress.xpToNext} XP lên cấp</p>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={need}
        aria-valuenow={need - progress.xpToNext}
        aria-label="Tiến độ lên cấp"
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
        <p className="text-xl font-bold tnum">{streak} bài</p>
        <p className="text-sm text-muted">{on ? 'Chuỗi nộp đúng hạn' : 'Nộp đúng hạn để bắt đầu chuỗi'}</p>
      </div>
    </div>
  );
}

/** compact: chỉ icon và tên, cách đạt nằm trong chú thích */
export function BadgeGrid({ earned, compact }: { earned: { id: BadgeId; earnedAt: string }[]; compact?: boolean }) {
  const map = new Map(earned.map((b) => [b.id, b.earnedAt]));
  return (
    <ul className={cx('grid gap-2', compact ? 'grid-cols-2 short:grid-cols-9 short:gap-1' : 'grid-cols-2 xl:grid-cols-3')}>
      {(Object.keys(BADGES) as BadgeId[]).map((id) => {
        const def = BADGES[id];
        const at = map.get(id);
        const how = at ? `Đạt ngày ${fmtDate(at)}` : def.description;
        return (
          <li key={id} title={how} className={cx('flex min-w-0 items-center gap-2 rounded-xl border', compact ? 'px-2 py-1 short:border-0 short:!bg-transparent short:p-0' : 'px-3 py-2', at ? 'border-reward/60 bg-reward/10' : 'border-dashed border-control bg-bg')}>
            <span className={cx('flex shrink-0 items-center justify-center rounded-full', compact ? 'size-7' : 'size-10', at ? 'bg-reward/30 text-ink' : 'bg-line text-muted')}>
              <BadgeIcon id={id} size={compact ? 17 : 24} />
            </span>
            <div className="min-w-0">
              <p className={cx('font-semibold', compact ? 'truncate text-[13px] short:sr-only' : 'text-sm', !at && 'text-muted')}>{def.name}</p>
              <p className={compact ? 'sr-only' : 'text-xs leading-snug text-muted'}>{how}</p>
              {!at && <span className="sr-only">Chưa đạt</span>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function StickerIcon({ id, size = 24 }: { id: string; size?: number }) {
  const s = STICKERS.find((x) => x.id === id) ?? STICKERS[0]!;
  return <s.Icon size={size} weight="fill" aria-hidden />;
}

export function PraiseList({ praises }: { praises: Praise[] }) {
  if (!praises.length) return <EmptyState title="Chưa có lời khen nào" hint="Lời khen của gia sư sẽ hiện ở đây." />;
  return (
    <Fit items={praises} row={68} gap={6} mobile={5} unit="lời khen">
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
