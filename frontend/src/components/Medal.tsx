// Huy chương thành tựu: khung 2D cầu kỳ dần theo bậc, hình ở giữa lấy từ bộ icon chung.
import { useId } from 'react';
import { BADGE_FAMILIES, badgeOf, type BadgeId, type BadgeTier } from '@toan12/shared';
import { ArrowUp, Bars, Bird, Books, CalendarBlank, CalendarCheck, CalendarStats, ChartLine, CheckCircle, CheckSquare, Clock, Crown, Diamond, Fire, Flag, Hourglass, House, Lightbulb, Lightning, ListChecks, Medal as MedalIcon, Mountain, Notebook, Presentation, Puzzle, RocketLaunch, ShieldCheck, Sparkle, Stairs, Star, Target, TrendUp, Trophy, type Icon } from './icons';

const ICONS: Record<string, Icon> = { ArrowUp, Bars, Bird, Books, CalendarBlank, CalendarCheck, CalendarStats, ChartLine, CheckCircle, CheckSquare, Clock, Crown, Diamond, Fire, Flag, Hourglass, House, Lightbulb, Lightning, ListChecks, Medal: MedalIcon, Mountain, Notebook, Presentation, Puzzle, RocketLaunch, ShieldCheck, Sparkle, Stairs, Star, Target, TrendUp, Trophy };
const ICON_OF = new Map(BADGE_FAMILIES.map((f) => [f.id, ICONS[f.icon] ?? Star]));

export const TIER_COLORS: Record<BadgeTier, { light: string; main: string; dark: string; ink: string }> = {
  1: { light: '#f0c7a3', main: '#c88854', dark: '#8a5228', ink: '#4a2509' },
  2: { light: '#f3f6f9', main: '#b4c0cc', dark: '#6d7b89', ink: '#2b3642' },
  3: { light: '#fff0b3', main: '#f2b705', dark: '#a87700', ink: '#523900' },
  4: { light: '#dcf8fa', main: '#5fc0cf', dark: '#1d7886', ink: '#063c45' },
  5: { light: '#c4a5ff', main: '#7c3aed', dark: '#43138c', ink: '#ffffff' },
};
const GOLD = TIER_COLORS[3];

/** Đa giác n cánh, bán kính ngoài và trong xen kẽ */
const burst = (n: number, out: number, inner: number) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const r = i % 2 ? inner : out;
    const a = (i * Math.PI) / n - Math.PI / 2;
    return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');

/** Vòng nguyệt quế ôm hai bên */
const Laurel = ({ fill, stroke }: { fill: string; stroke: string }) => (
  <g fill={fill} stroke={stroke} strokeWidth={0.8}>
    {[-1, 1].flatMap((side) =>
      [20, 42, 64, 86, 108, 130].map((deg) => {
        const a = ((90 - side * deg) * Math.PI) / 180;
        const [x, y] = [50 + 41 * Math.cos(a), 50 + 41 * Math.sin(a)];
        return <ellipse key={`${side}${deg}`} cx={x} cy={y} rx={3.6} ry={8} transform={`rotate(${-side * (deg - 62)} ${x} ${y})`} />;
      }),
    )}
  </g>
);

const Ribbon = ({ fill }: { fill: string }) => (
  <g fill={fill}>
    <polygon points="30,66 48,74 39,99 32,90 21,92" />
    <polygon points="70,66 52,74 61,99 68,90 79,92" />
  </g>
);

export function Medal({ id, locked, className }: { id: BadgeId; locked?: boolean; className?: string }) {
  const { tier, family } = badgeOf(id);
  const gid = useId();
  const c = TIER_COLORS[tier];
  const I = ICON_OF.get(family)!;
  const core = [0, 40, 34, 32, 31, 28][tier]!;
  const icon = core * 1.12;
  return (
    <svg viewBox="0 0 100 100" className={className} style={locked ? { filter: 'grayscale(1)', opacity: 0.38 } : undefined} aria-hidden>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c.light} />
          <stop offset="0.55" stopColor={c.main} />
          <stop offset="1" stopColor={c.main} />
        </linearGradient>
      </defs>
      {tier === 5 && <polygon points={burst(20, 50, 33)} fill={GOLD.main} stroke={GOLD.dark} strokeWidth={0.6} />}
      {(tier === 2 || tier === 3) && <Ribbon fill={tier === 2 ? '#1d5fd6' : '#b3261e'} />}
      {tier >= 4 && <Laurel fill={tier === 5 ? GOLD.light : c.light} stroke={tier === 5 ? GOLD.dark : c.dark} />}
      {tier === 3 && <polygon points={burst(14, 44, 36)} fill={c.main} stroke={c.dark} strokeWidth={1.5} strokeLinejoin="round" />}
      {tier === 2 && <polygon points={burst(28, 40, 37)} fill={c.main} stroke={c.dark} strokeWidth={1} strokeLinejoin="round" />}
      {tier === 4 ? (
        <polygon points={burst(4, core + 3, core + 3)} fill={`url(#${gid})`} stroke={c.dark} strokeWidth={2.5} strokeLinejoin="round" />
      ) : (
        <circle cx={50} cy={50} r={core} fill={`url(#${gid})`} stroke={tier === 5 ? GOLD.main : c.dark} strokeWidth={tier === 5 ? 3 : 2.5} />
      )}
      <circle cx={50} cy={50} r={core - 4.5} fill="none" stroke={c.light} strokeWidth={1.4} strokeOpacity={0.9} />
      {tier === 5 && <path d="M36 21 L33 5 L42.5 12 L50 2 L57.5 12 L67 5 L64 21 Z" fill={GOLD.main} stroke={GOLD.dark} strokeWidth={1.2} strokeLinejoin="round" />}
      <g transform={`translate(${50 - icon / 2} ${50 - icon / 2})`} style={{ color: c.ink }}>
        <I size={icon} weight="bold" />
      </g>
    </svg>
  );
}
