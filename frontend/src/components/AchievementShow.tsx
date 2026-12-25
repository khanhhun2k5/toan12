// Màn chúc mừng toàn màn hình khi có thành tựu mới. Chiếu lần lượt từ bậc thấp tới bậc cao,
// cái sau luôn lớn hơn cái trước: nhiều pháo hơn, lâu hơn, thêm tia sáng rồi pháo hoa.
import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { BADGE_FAMILIES, badgeOf, TIER_LABELS, type BadgeId, t } from '@toan12/shared';
import { usePrefersReducedMotion } from '../lib/hooks';
import { Medal, TIER_COLORS } from './Medal';
import { cx } from './ui';

type Fire = (o: Record<string, unknown>) => unknown;

/** Bắn pháo theo sức mạnh 1 tới 5, trả về các hẹn giờ để huỷ khi chuyển màn */
function celebrate(fire: Fire, power: number, colors: string[], boost: number): number[] {
  const timers: number[] = [];
  const at = (ms: number, f: () => void) => timers.push(window.setTimeout(f, ms));
  const n = (k: number) => Math.round(k * boost * (window.innerWidth < 640 ? 0.6 : 1));
  const cannons = (k: number) => {
    fire({ particleCount: n(k), angle: 60, spread: 60, startVelocity: 55, origin: { x: 0, y: 0.75 }, colors });
    fire({ particleCount: n(k), angle: 120, spread: 60, startVelocity: 55, origin: { x: 1, y: 0.75 }, colors });
  };
  const firework = () =>
    fire({ particleCount: n(45), spread: 360, startVelocity: 26, gravity: 0.7, ticks: 90, shapes: ['star', 'circle'], origin: { x: 0.12 + Math.random() * 0.76, y: 0.1 + Math.random() * 0.35 }, colors });

  at(350, () => fire({ particleCount: n(50 + power * 25), spread: 60 + power * 22, startVelocity: 30 + power * 5, origin: { y: 0.42 }, colors }));
  if (power >= 2) at(650, () => cannons(35 + power * 10));
  if (power >= 3) at(1300, () => fire({ particleCount: n(70), spread: 360, startVelocity: 38, shapes: ['star'], scalar: 1.3, origin: { y: 0.4 }, colors }));
  if (power >= 4) for (let t = 1700; t < (power === 5 ? 7500 : 4500); t += power === 5 ? 300 : 420) at(t, firework);
  if (power >= 5) {
    for (const t of [2600, 4600, 6600]) at(t, () => cannons(70));
    at(7600, () => fire({ particleCount: n(220), spread: 360, startVelocity: 55, ticks: 260, shapes: ['star', 'circle', 'square'], scalar: 1.4, origin: { y: 0.42 }, colors }));
  }
  return timers;
}

/** firstOrder: đây là thành tựu thứ mấy của học sinh (cái đầu tiên trong lần này) */
export function AchievementShow({ ids, firstOrder, onClose }: { ids: BadgeId[]; firstOrder: number | null; onClose: () => void }) {
  const reduced = usePrefersReducedMotion();
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const [at, setAt] = useState(0);
  const list = [...ids].sort((a, b) => badgeOf(a).tier - badgeOf(b).tier);
  const powers: number[] = [];
  for (const id of list) powers.push(Math.min(5, Math.max(badgeOf(id).tier, (powers.at(-1) ?? 0) + 1)));
  const id = list[at]!;
  const def = badgeOf(id);
  const power = powers[at]!;
  const color = TIER_COLORS[def.tier];
  const family = BADGE_FAMILIES.find((f) => f.id === def.family)!;
  const later = family.badges.find((b) => b.goal > def.goal && !ids.includes(b.id));
  const order = firstOrder === null ? null : firstOrder + at;
  const last = at === list.length - 1;

  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
    next.current?.focus();
  }, []);

  useEffect(() => {
    if (reduced) return;
    let timers: number[] = [];
    let stop = () => {};
    let gone = false;
    void import('canvas-confetti').then((m) => {
      if (gone || !canvas.current) return;
      // Hộp thoại nằm trên mọi lớp khác nên pháo giấy phải vẽ vào canvas của chính nó
      const fire = m.default.create(canvas.current, { resize: true, useWorker: false });
      stop = () => fire.reset();
      timers = celebrate(fire as unknown as Fire, power, [color.light, color.main, '#ffd34d', '#ffffff', '#4f8dff'], 1 + Math.min(0.6, (order ?? 0) / 60));
    });
    return () => {
      gone = true;
      timers.forEach(clearTimeout);
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, reduced]);

  const size = `min(${150 + power * 26}px, ${28 + power * 3}dvh)`;
  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      aria-label={t('Thành tựu mới')}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden border-0 p-0 text-white backdrop:bg-[#070d24]"
      style={{ background: `radial-gradient(circle at 50% 40%, color-mix(in srgb, ${color.main} ${14 + power * 6}%, #0b1433), #070d24 70%)` }}
    >
      {power >= 3 && (
        <motion.div
          key={`tia${at}`}
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-[40%] size-[200vmax] -translate-x-1/2 -translate-y-1/2"
          style={{
            background: `repeating-conic-gradient(${color.light} 0deg ${power + 2}deg, transparent ${power + 2}deg 20deg)`,
            maskImage: 'radial-gradient(circle, #000 0%, transparent 42%)',
            x: '-50%',
            y: '-50%',
            translate: 'none',
          }}
          initial={reduced ? { opacity: 0.16 } : { opacity: 0, rotate: 0 }}
          animate={reduced ? { opacity: 0.16 } : { opacity: 0.1 + power * 0.04, rotate: 360 }}
          transition={{ opacity: { duration: 0.8, delay: 0.4 }, rotate: { duration: 70 - power * 8, repeat: Infinity, ease: 'linear' } }}
        />
      )}
      <canvas ref={canvas} className="pointer-events-none absolute inset-0 size-full" aria-hidden />
      <div className="relative flex h-full flex-col items-center justify-center gap-[2dvh] px-5 py-4 text-center">
        <div key={id} aria-live="polite" className="flex min-h-0 flex-col items-center gap-[1.6dvh]">
          <div className="relative" style={{ width: size, height: size }}>
            {!reduced &&
              Array.from({ length: power }, (_, i) => (
                <motion.span
                  key={i}
                  aria-hidden
                  className="pointer-events-none absolute inset-0 rounded-full border-4"
                  style={{ borderColor: color.light }}
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1.6 + power * 0.35, opacity: [0, 0.8, 0] }}
                  transition={{ delay: 0.35 + i * 0.22, duration: 1.1, ease: 'easeOut' }}
                />
              ))}
            <motion.div
              className="size-full drop-shadow-2xl"
              initial={reduced ? false : { scale: power >= 3 ? 3 : 0.3, opacity: 0, rotateY: power >= 4 ? 360 * (power - 2) : 0, rotate: power < 3 ? -20 : 0 }}
              animate={{ scale: 1, opacity: 1, rotateY: 0, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 170 - power * 18, damping: 15, opacity: { duration: 0.25 } }}
            >
              <Medal id={id} className="size-full" />
            </motion.div>
          </div>
          <motion.div initial={reduced ? false : { y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.45, duration: 0.45 }}>
            <p className="text-base font-semibold" style={{ color: color.light }}>
              {t('Bậc {0}, nhóm {1}', TIER_LABELS[def.tier], family.name)}
            </p>
            <h2 className={cx('font-bold leading-tight', power >= 4 ? 'text-5xl max-sm:text-4xl' : 'text-4xl max-sm:text-3xl')}>{def.name}</h2>
            <p className="mt-1.5 text-lg">{def.description}</p>
            <p className="mt-1 text-sm text-white/75">
              {order !== null && t('Thành tựu thứ {0} của em. ', order)}
              {later ? t('Mốc tiếp theo: {0}{1}.', later.description.charAt(0).toLowerCase(), later.description.slice(1)) : t('Em đã đạt mốc cao nhất của nhóm này.')}
            </p>
          </motion.div>
        </div>
        <div className="flex items-center gap-3">
          {!last && (
            <button type="button" onClick={onClose} className="min-h-11 rounded-xl px-4 font-semibold text-white/80 hover:bg-white/10 hover:text-white">
              {t('Bỏ qua')}
            </button>
          )}
          <button ref={next} type="button" onClick={() => (last ? onClose() : setAt(at + 1))} className="min-h-11 rounded-xl bg-white px-6 font-semibold text-[#0b1433] hover:bg-white/90 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-white">
            {last ? t('Tuyệt vời') : t('Tiếp tục ({0}/{1})', at + 1, list.length)}
          </button>
        </div>
      </div>
    </dialog>
  );
}
