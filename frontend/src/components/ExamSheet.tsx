// Tờ đề khổ A4 dùng chung cho gia sư (/t/print) và phụ huynh (/p/print): thanh công cụ + nội dung in.
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Printer } from './icons';
import { workspaceLines, type Level, type PrintableQuestion, type QuestionType, t } from '@toan12/shared';
import { Button, Select } from './ui';
import { MathEngineContext, MathText, defaultMathEngine } from './MathText';
import { TEXT_FONTS, printWhenReady, usePrintFonts } from '../lib/printFonts';
import { OPTION_LABELS, TF_LABELS } from './QuestionView';

/** Câu để in; `answer`/`solution` chỉ có khi người xem được phép thấy đáp án */
export type SheetQuestion = Omit<PrintableQuestion, 'points'> & { level?: Level };
/** Khoảng cách một dòng viết tay */
const LINE_MM = 8;

const SECTIONS: { type: QuestionType; title: string; hint: string }[] = [
  { type: 'mcq', title: t('PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn'), hint: t('Mỗi câu chỉ chọn một phương án.') },
  { type: 'tf', title: t('PHẦN II. Câu trắc nghiệm đúng sai'), hint: t('Trong mỗi ý a), b), c), d) ở mỗi câu, chọn đúng hoặc sai.') },
  { type: 'short', title: t('PHẦN III. Câu trắc nghiệm trả lời ngắn'), hint: t('Ghi đáp số vào các ô.') },
];

/** Bề rộng chữ của tờ A4 (210mm trừ hai lề 14mm), tính theo điểm ảnh CSS */
const PAGE_WIDTH = (182 / 25.4) * 96;
const OPTION_INDENT = 24;
const OPTION_GAP = 16;

/** Bốn phương án: đo bề rộng thật với font đang chọn rồi xếp 4, 2 hoặc 1 cột sao cho không đè nhau, không bị cắt. */
function PrintOptions({ q }: { q: SheetQuestion }) {
  const ref = useRef<HTMLOListElement>(null);
  const [cols, setCols] = useState(4);
  const engine = useContext(MathEngineContext);
  const fontKey = useContext(FontKeyContext);
  const pictures = q.options.some((o) => o.includes('tikzpicture'));
  useLayoutEffect(() => {
    let on = true;
    const measure = () => {
      const ol = ref.current;
      if (!on || !ol) return;
      ol.classList.add('print-measure');
      const widest = Math.max(...[...ol.children].map((li) => li.getBoundingClientRect().width));
      ol.classList.remove('print-measure');
      const room = PAGE_WIDTH - OPTION_INDENT;
      const fits = (n: number) => widest <= (room - OPTION_GAP * (n - 1)) / n;
      setCols(fits(4) && !pictures ? 4 : fits(2) || pictures ? 2 : 1);
    };
    measure();
    // Font tải xong thì bề rộng đổi: đo lại
    document.fonts.addEventListener('loadingdone', measure);
    return () => {
      on = false;
      document.fonts.removeEventListener('loadingdone', measure);
    };
  }, [engine, fontKey, q.options, pictures]);
  return (
    <ol ref={ref} className="mt-1.5 grid items-baseline gap-x-4 gap-y-1 pl-6" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {q.options.map((o, i) => (
        <li key={i} className="flex items-baseline gap-1.5">
          <b className="shrink-0 text-[17px]">{OPTION_LABELS[i]}.</b>
          <MathText source={o} figures={q.figures} />
        </li>
      ))}
    </ol>
  );
}
const FontKeyContext = createContext('');

interface Props {
  title: string;
  description?: string;
  durationMin: number | null;
  /** Dòng chữ nhỏ trên tên đề, vd: BÀI VỀ NHÀ */
  kicker?: string;
  studentName?: string;
  /** Các dòng thêm ở góc phải, vd: ngày học, hạn nộp */
  aside?: ReactNode;
  subject?: string;
  questions: SheetQuestion[];
  backTo: string;
  /** false: người xem chưa được thấy đáp án, `answersNote` nói vì sao */
  canShowAnswers: boolean;
  answersNote?: string;
  defaultAnswers?: boolean;
  defaultWorkspace?: boolean;
  /** Cho dùng font công thức riêng (MTPro2) lấy từ tệp trên máy */
  allowOwnFont?: boolean;
}

export function ExamSheet({ title, description, durationMin, kicker, studentName, aside, subject, questions, backTo, canShowAnswers, answersNote, defaultAnswers = false, defaultWorkspace = false, allowOwnFont = false }: Props) {
  const [withAnswers, setWithAnswers] = useState(defaultAnswers);
  const [workspace, setWorkspace] = useState(defaultWorkspace);
  const fonts = usePrintFonts(allowOwnFont);
  // Tên trang chính là tên file PDF trình duyệt gợi ý
  useEffect(() => {
    document.title = title;
  }, [title]);
  const numbered = useMemo(() => {
    let n = 0;
    return SECTIONS.map((s) => ({ ...s, items: questions.filter((q) => q.type === s.type).map((q) => ({ q, n: ++n })) })).filter((s) => s.items.length);
  }, [questions]);

  return (
    <div className="min-h-dvh bg-bg print:bg-white">
      <div className="no-print sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[210mm] flex-wrap items-center gap-x-5 gap-y-1 px-4 py-2">
          <Link to={backTo} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary hover:underline">
            <ArrowLeft size={18} aria-hidden />{t(' Quay lại')}
          </Link>
          {canShowAnswers && (
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={withAnswers} onChange={(e) => setWithAnswers(e.target.checked)} className="size-5 accent-[var(--primary)]" />
              {t('Kèm đáp án, lời giải')}
            </label>
          )}
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={workspace} onChange={(e) => setWorkspace(e.target.checked)} className="size-5 accent-[var(--primary)]" />
            {t('Chừa chỗ làm bài')}
          </label>
          <Button className="ml-auto" onClick={() => void printWhenReady()} loading={fonts.loading}>
            <Printer size={20} aria-hidden />{t(' In / Lưu PDF')}
          </Button>
        </div>
        <div className="mx-auto flex max-w-[210mm] flex-wrap gap-x-5 gap-y-2 px-4 pb-2">
          <FontSelect label={t('Font chữ')} value={fonts.text.id} options={TEXT_FONTS} onChange={(text) => fonts.set({ text })} />
          <FontSelect label={t('Font công thức')} value={fonts.math.id} options={fonts.mathFonts} onChange={(math) => fonts.set({ math })} />
        </div>
        {fonts.own && fonts.own.name !== undefined && (
          <div className="mx-auto flex max-w-[210mm] flex-wrap items-center gap-x-3 gap-y-1 px-4 pb-2 text-sm">
            <label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-control px-3 font-semibold focus-within:outline-2 focus-within:outline-primary">
              {fonts.own.name ? t('Đổi tệp font') : t('Chọn tệp font')}
              <input
                type="file"
                accept=".otf,.ttf"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) void fonts.own?.choose(f);
                }}
              />
            </label>
            <p className="min-w-0 flex-1 basis-72 text-muted">
              {t('{0} Tệp chỉ lưu trong trình duyệt này, không gửi lên website.', fonts.own.name ? t('Đang dùng {0}.', fonts.own.name) : t('Chưa có tệp nên đang dùng font gần giống.'))}
            </p>
            {fonts.own.error && (
              <p role="alert" className="basis-full text-bad">
                {fonts.own.error}
              </p>
            )}
          </div>
        )}
        {fonts.failed && (
          <p role="alert" className="mx-auto max-w-[210mm] px-4 pb-2 text-sm text-bad">
            {t('Chưa tải được font công thức này nên đề đang dùng font LaTeX. Hãy kiểm tra mạng rồi tải lại trang.')}
          </p>
        )}
        <p className="mx-auto max-w-[210mm] px-4 pb-2 text-sm text-muted">
          {t('{0}Muốn tải file PDF: trong hộp thoại in, chọn máy in "Lưu dưới dạng PDF".', !canShowAnswers && answersNote ? answersNote + ' ' : '')}
        </p>
      </div>

      <FontKeyContext value={`${fonts.text.id} ${fonts.math.id}`}>
      <MathEngineContext value={fonts.engine ?? defaultMathEngine}>
        <article style={fonts.style} className="print-sheet mx-auto my-6 max-w-[210mm] bg-white p-5 sm:p-[14mm] text-[15px] leading-relaxed text-black shadow-lg print:my-0 print:max-w-none print:p-0 print:shadow-none">
          <header className="mb-5 border-b-2 border-black pb-3">
            <div className="flex items-start justify-between gap-4">
              <div>
                {kicker && <p className="text-sm font-bold tracking-wide">{kicker}</p>}
                <h1 className="text-xl font-bold leading-snug">{title}</h1>
                {description && <p className="mt-1 text-sm">{description}</p>}
              </div>
              <div className="shrink-0 text-right text-sm">
                {aside}
                {durationMin && <p>{t('Thời gian: {0} phút', durationMin)}</p>}
                <p className="tnum">{t('{0} câu', questions.length)}</p>
              </div>
            </div>
            <p className="mt-3 text-sm">
              {t('Họ và tên: ')}{studentName ? <b>{studentName}</b> : <span className="inline-block w-64 border-b border-dotted border-black" />}
              {subject && <span className="ml-6">{t('Nội dung: {0}', subject)}</span>}
            </p>
          </header>

          {numbered.map((sec) => (
            <section key={sec.type} className="mb-5">
              <h2 className="break-after-avoid font-bold">{sec.title}</h2>
              <p className="mb-3 break-after-avoid text-sm italic">{sec.hint}</p>
              <ol className="grid grid-cols-1 gap-4">
                {sec.items.map(({ q, n }) => (
                  <li key={q.id} className="print-avoid">
                    <PrintQuestion q={q} n={n} workspace={workspace} />
                  </li>
                ))}
              </ol>
            </section>
          ))}

          {canShowAnswers && withAnswers && <AnswerKey sections={numbered} />}
        </article>
      </MathEngineContext>
      </FontKeyContext>
    </div>
  );
}

function FontSelect({ label, value, options, onChange }: { label: string; value: string; options: { id: string; label: string }[]; onChange: (id: string) => void }) {
  return (
    <label className="flex min-w-0 flex-1 basis-72 items-center gap-2 text-sm">
      <span className="shrink-0">{label}</span>
      <Select value={value} onChange={(e) => onChange(e.target.value)} className="min-w-0">
        {options.map((f) => (
          <option key={f.id} value={f.id}>
            {f.label}
          </option>
        ))}
      </Select>
    </label>
  );
}

/** Ô đánh dấu vẽ bằng viền, vì ký tự ☐ không có trong mọi font */
const Box = () => <span className="ml-2 inline-block size-3 border border-black align-[-1px]" aria-hidden />;

function PrintQuestion({ q, n, workspace }: { q: SheetQuestion; n: number; workspace: boolean }) {
  return (
    <div>
      <div className="flex items-baseline gap-1.5">
        <b className="shrink-0 text-[17px]">{t('Câu {0}.', n)}</b>
        <div className="min-w-0 flex-1">
          <MathText source={q.content} figures={q.figures} />
        </div>
      </div>
      {q.type === 'mcq' && (
        <PrintOptions q={q} />
      )}
      {q.type === 'tf' && (
        <ol className="mt-1.5 grid gap-1 pl-6">
          {q.options.map((o, i) => (
            <li key={i} className="flex items-baseline gap-1.5">
              <b className="shrink-0 text-[17px]">{TF_LABELS[i]})</b>
              <div className="min-w-0 flex-1">
                <MathText source={o} figures={q.figures} />
              </div>
              <span className="shrink-0 whitespace-nowrap pl-3 text-sm"><Box />{t(' Đúng ')}<Box />{t(' Sai')}</span>
            </li>
          ))}
        </ol>
      )}
      {q.type === 'short' && (
        <div className="mt-2 flex items-center gap-2 pl-6 text-sm">
          {t('Đáp số:')}
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="inline-block size-7 border border-black" />
          ))}
        </div>
      )}
      {workspace && <div className="mt-2 ml-6 rounded border border-dashed border-gray-400" style={{ height: `${(q.workLines ?? workspaceLines(q)) * LINE_MM}mm` }} aria-hidden />}
    </div>
  );
}

function AnswerKey({ sections }: { sections: { type: QuestionType; items: { q: SheetQuestion; n: number }[] }[] }) {
  const all = sections.flatMap((s) => s.items);
  const ans = (q: SheetQuestion) =>
    !q.answer ? '' : q.answer.type === 'mcq' ? q.answer.value : q.answer.type === 'tf' ? q.answer.value.map((v, i) => `${TF_LABELS[i]}) ${v ? t('Đ') : t('S')}`).join('  ') : q.answer.value;
  return (
    <section className="print-break mt-8 border-t-2 border-black pt-4">
      <h2 className="mb-3 text-lg font-bold">{t('ĐÁP ÁN VÀ LỜI GIẢI')}</h2>
      <table className="mb-5 w-full border-collapse text-sm">
        <thead>
          <tr>
            <th className="border border-black px-2 py-1 text-left">{t('Câu')}</th>
            <th className="border border-black px-2 py-1 text-left">{t('Đáp án')}</th>
          </tr>
        </thead>
        <tbody>
          {all.map(({ q, n }) => (
            <tr key={q.id}>
              <td className="border border-black px-2 py-1 tnum">{n}</td>
              <td className="border border-black px-2 py-1 font-semibold">{ans(q)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ol className="grid gap-3">
        {all
          .filter(({ q }) => q.solution?.trim())
          .map(({ q, n }) => (
            <li key={q.id} className="print-avoid flex items-baseline gap-1.5">
              <b className="shrink-0 text-[17px]">{t('Câu {0}.', n)}</b>
              <div className="min-w-0 flex-1">
                <MathText source={q.solution ?? ''} figures={q.figures} />
              </div>
            </li>
          ))}
      </ol>
    </section>
  );
}
