// Khung chung cho biểu đồ SVG tự vẽ: viewBox responsive, tooltip, bảng số liệu ẩn cho trình đọc màn hình.
import { useState, type ReactNode } from 'react';
import { ChartLine } from '@phosphor-icons/react';
import { cx } from '../ui';

export interface Tip {
  x: number;
  y: number;
  node: ReactNode;
}

export function useTip() {
  const [tip, setTip] = useState<Tip | null>(null);
  return {
    tip,
    show: (x: number, y: number, node: ReactNode) => setTip({ x, y, node }),
    hide: () => setTip(null),
  };
}

export interface ChartTable {
  caption: string;
  head: string[];
  rows: (string | number)[][];
}

export function ChartBox({ w, h, label, tip, table, children, className }: { w: number; h: number; label: string; tip: Tip | null; table: ChartTable; children: ReactNode; className?: string }) {
  return (
    <figure className={cx('relative m-0', className)}>
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" role="img" aria-label={label} className={cx('block h-auto w-full overflow-visible select-none', w >= 600 && 'chart-wide')} style={{ touchAction: 'manipulation' }}>
        <title>{label}</title>
        {children}
      </svg>
      {tip && (
        <div
          role="tooltip"
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm shadow-lg"
          style={{ left: `${Math.max(8, Math.min(92, (tip.x / w) * 100))}%`, top: `${(tip.y / h) * 100}%` }}
        >
          {tip.node}
        </div>
      )}
      <table className="sr-only">
        <caption>{table.caption}</caption>
        <thead>
          <tr>
            {table.head.map((x) => (
              <th key={x}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export function EmptyChart({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line px-4 py-8 text-center">
      <ChartLine size={32} className="text-muted" aria-hidden />
      <p className="font-semibold">{title}</p>
      <p className="max-w-sm text-sm text-muted">{hint}</p>
    </div>
  );
}

/** Màu theo ngưỡng điểm thang 10: >= 8 tốt, < 5 cần cải thiện */
export function scoreColor(s10: number): 'good' | 'bad' | 'primary' {
  return s10 >= 8 ? 'good' : s10 < 5 ? 'bad' : 'primary';
}
/** Màu theo tỉ lệ 0..1 (tương ứng ngưỡng 8 và 5 trên thang 10) */
export function ratioColor(r: number): 'good' | 'bad' | 'primary' {
  return scoreColor(r * 10);
}
export const FILL = { good: 'fill-good', bad: 'fill-bad', primary: 'fill-primary', warn: 'fill-warn', muted: 'fill-muted' } as const;
export const STROKE = { good: 'stroke-good', bad: 'stroke-bad', primary: 'stroke-primary', warn: 'stroke-warn', muted: 'stroke-muted' } as const;

export function trunc(s: string, n: number): string {
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}
