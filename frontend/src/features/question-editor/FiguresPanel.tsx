// Danh sách hình TikZ của một câu: render ngay trên trình duyệt hoặc dán SVG làm sẵn.
import { useEffect, useRef, useState } from 'react';
import { ImageSquare, Warning } from '@phosphor-icons/react';
import type { FigureMap } from '@toan12/shared';
import { renderTikz } from '../../lib/tikz';
import { Button, Card, Chip, TextArea } from '../../components/ui';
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
      if (alive.current) setErr((x) => ({ ...x, [hash]: e instanceof Error ? e.message : 'Không render được hình.' }));
    } finally {
      if (alive.current) setBusy(null);
    }
  };
  const applyPaste = (hash: string) => {
    const v = (paste[hash] ?? '').trim();
    if (!v.startsWith('<svg')) {
      setErr((x) => ({ ...x, [hash]: 'Mã SVG phải bắt đầu bằng <svg.' }));
      return;
    }
    onChange({ ...figures, [hash]: v });
    setPaste((p) => ({ ...p, [hash]: undefined }));
    setErr((x) => ({ ...x, [hash]: '' }));
  };

  return (
    <Card className="grid gap-4">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <ImageSquare size={22} aria-hidden /> Hình TikZ ({tikz.length})
        </h2>
        <p className="text-sm text-muted">Mỗi hình cần được render thành SVG để học sinh nhìn thấy. Nếu không render được, dán SVG làm sẵn.</p>
      </div>
      {tikz.map((t, i) => {
        const svg = figures[t.hash];
        return (
          <div key={t.hash} className="grid gap-2 rounded-xl border border-line p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">Hình {i + 1}</span>
              {svg ? <Chip tone="good">Đã render</Chip> : <Chip tone="warn"><Warning size={14} aria-hidden /> Chưa render</Chip>}
            </div>
            <details>
              <summary className="cursor-pointer text-sm text-muted">Xem mã hình</summary>
              <pre tabIndex={0} className="mt-1 max-h-32 overflow-auto rounded-lg bg-bg p-2 font-mono text-xs">{t.code}</pre>
            </details>
            {svg && <div className="math-content"><span className="figure" dangerouslySetInnerHTML={{ __html: sanitizeSvg(svg) }} /></div>}
            <div className="flex flex-wrap gap-2">
              <Button small variant={svg ? 'secondary' : 'primary'} loading={busy === t.hash} disabled={!!busy && busy !== t.hash} onClick={() => void render(t.hash, t.code)}>
                {svg ? 'Render lại' : 'Render hình'}
              </Button>
              <Button small variant="secondary" onClick={() => setPaste((p) => ({ ...p, [t.hash]: p[t.hash] === undefined ? '' : undefined }))}>
                Dán SVG
              </Button>
            </div>
            {paste[t.hash] !== undefined && (
              <div className="grid gap-2">
                <TextArea aria-label="Mã SVG" rows={4} value={paste[t.hash]} onChange={(e) => setPaste((p) => ({ ...p, [t.hash]: e.target.value }))} className="font-mono !text-xs" spellCheck={false} />
                <div>
                  <Button small onClick={() => applyPaste(t.hash)}>
                    Dùng SVG này
                  </Button>
                </div>
              </div>
            )}
            {err[t.hash] && (
              <p role="alert" className="text-sm text-bad">
                {err[t.hash]}
              </p>
            )}
          </div>
        );
      })}
    </Card>
  );
}
