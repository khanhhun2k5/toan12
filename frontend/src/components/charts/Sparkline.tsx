import { t } from '@toan12/shared';
/** Đường xu hướng thu nhỏ: chỉ cho thấy hình dáng, chấm ở bài mới nhất. */
export function Sparkline({ values, label, width = 120, height = 32 }: { values: number[]; label: string; width?: number; height?: number }) {
  if (values.length < 2) return <span className="text-sm text-muted">{values.length ? t('Mới có 1 bài') : t('Chưa có bài')}</span>;
  const lo = Math.min(...values);
  const span = Math.max(1, Math.max(...values) - lo);
  const x = (i: number) => 4 + (i * (width - 8)) / (values.length - 1);
  const y = (v: number) => height - 5 - ((v - lo) / span) * (height - 10);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const n = values.length - 1;
  return (
    <svg role="img" aria-label={label} width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="max-w-full">
      <path d={`${d}L${x(n)} ${height}L${x(0)} ${height}Z`} className="fill-primary" opacity={0.1} />
      <path d={d} fill="none" className="stroke-primary" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(n)} cy={y(values[n]!)} r={3.5} className="fill-primary" />
    </svg>
  );
}
