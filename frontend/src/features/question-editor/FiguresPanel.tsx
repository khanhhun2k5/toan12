// Danh sách hình TikZ của một câu: render ngay trên trình duyệt hoặc dán SVG làm sẵn.
import { t } from '@toan12/shared';
import { useEffect, useRef, useState } from 'react';
import { ImageSquare, Warning } from '../../components/icons';
import type { FigureMap } from '@toan12/shared';
import { renderTikz } from '../../lib/tikz';
import { Button, Chip, TextArea } from '../../components/ui';
import { sanitizeSvg } from '../../components/MathText';

export function FiguresPanel({ tikz, figures, onChange }: { tikz: { hash: string; code: string }[]; figures: FigureMap; onChange: (f: FigureMap) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<Record<string, string>>({});
  const [paste, setPaste] = useState<Record<string, string | undefined>>({});
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);

  const render = async (hash: string, code: string) => {
    setBusy(hash);
    setErr((e) => ({ ...e, [hash]: '' }));
    try {
      const svg = await renderTikz(code);
      if (alive.current) onChange({ ...figures, [hash]: svg });
    } catch (e) {
      if (alive.current) setErr((x) => ({ ...x, [hash]: e instanceof Error ? e.message : t('Không render được hình.') }));
    } finally {
      if (alive.current) setBusy(null);
    }
  };
  const applyPaste = (hash: string) => {
    const v = (paste[hash] ?? '').trim();
    if (!v.startsWith('<svg')) {
      setErr((x) => ({ ...x, [hash]: t('Mã SVG phải bắt đầu bằng <svg.') }));
      return;
    }
    onChange({ ...figures, [hash]: v });
    setPaste((p) => ({ ...p, [hash]: undefined }));
    setErr((x) => ({ ...x, [hash]: '' }));
  };

  return (
    <div className="grid grid-cols-1 gap-3">
      <div>
        <h2 className="flex items-center gap-2 font-semibold">
          <ImageSquare size={22} aria-hidden />{t(' Hình TikZ ({0})', tikz.length)}
        </h2>
        <p className="text-sm text-muted">{t('Mỗi hình cần được render thành SVG để học sinh nhìn thấy. Nếu không render được, dán SVG làm sẵn.')}</p>
      </div>
      {tikz.map((fig, i) => {
        const svg = figures[fig.hash];
        return (
          <div key={fig.hash} className="grid gap-2 rounded-xl border border-line p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">{t('Hình {0}', i + 1)}</span>
              {svg ? <Chip tone="good">{t('Đã render')}</Chip> : <Chip tone="warn"><Warning size={14} aria-hidden />{t(' Chưa render')}</Chip>}
            </div>
            <details>
              <summary className="cursor-pointer text-sm text-muted">{t('Xem mã hình')}</summary>
              <pre tabIndex={0} className="mt-1 max-h-32 overflow-auto rounded-lg bg-bg p-2 font-mono text-xs">{fig.code}</pre>
            </details>
            {svg && <div className="math-content"><span className="figure" dangerouslySetInnerHTML={{ __html: sanitizeSvg(svg) }} /></div>}
            <div className="flex flex-wrap gap-2">
              <Button small variant={svg ? 'secondary' : 'primary'} loading={busy === fig.hash} disabled={!!busy && busy !== fig.hash} onClick={() => void render(fig.hash, fig.code)}>
                {svg ? t('Render lại') : t('Render hình')}
              </Button>
              <Button small variant="secondary" onClick={() => setPaste((p) => ({ ...p, [fig.hash]: p[fig.hash] === undefined ? '' : undefined }))}>
                {t('Dán SVG')}
              </Button>
            </div>
            {paste[fig.hash] !== undefined && (
              <div className="grid gap-2">
                <TextArea aria-label={t('Mã SVG')} rows={4} value={paste[fig.hash]} onChange={(e) => setPaste((p) => ({ ...p, [fig.hash]: e.target.value }))} className="font-mono !text-xs" spellCheck={false} />
                <div>
                  <Button small onClick={() => applyPaste(fig.hash)}>
                    {t('Dùng SVG này')}
                  </Button>
                </div>
              </div>
            )}
            {err[fig.hash] && (
              <p role="alert" className="text-sm text-bad">
                {err[fig.hash]}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
