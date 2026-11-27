// Trang in đề / phiếu học tập / phiếu bài tập: khổ A4, bấm "In / Lưu PDF" để in hoặc lưu file PDF.
// ?session=<id> điền tên học sinh + ngày học; ?kind=class|homework đặt tiêu đề phiếu.
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Printer } from '@phosphor-icons/react';
import { toPlainText, type Question, type QuestionType } from '@toan12/shared';
import { api } from '../../lib/api';
import { fmtYmd } from '../../lib/format';
import { Button, ErrorState, PageSkeleton, cx } from '../../components/ui';
import { MathText } from '../../components/MathText';
import { OPTION_LABELS, TF_LABELS } from '../../components/QuestionView';

const SECTIONS: { type: QuestionType; title: string; hint: string }[] = [
  { type: 'mcq', title: 'PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn', hint: 'Mỗi câu chỉ chọn một phương án.' },
  { type: 'tf', title: 'PHẦN II. Câu trắc nghiệm đúng sai', hint: 'Trong mỗi ý a), b), c), d) ở mỗi câu, chọn đúng hoặc sai.' },
  { type: 'short', title: 'PHẦN III. Câu trắc nghiệm trả lời ngắn', hint: 'Ghi đáp số vào các ô.' },
];
const KIND_TITLE: Record<string, string> = { class: 'PHIẾU HỌC TẬP', homework: 'PHIẾU BÀI TẬP' };

/** Số cột phương án theo độ dài: phương án ngắn xếp 4 cột như đề in thật. */
function optionCols(options: string[]): string {
  const len = Math.max(...options.map((o) => toPlainText(o).length));
  if (options.some((o) => o.includes('tikzpicture'))) return 'grid-cols-2';
  return len <= 22 ? 'grid-cols-4' : len <= 48 ? 'grid-cols-2' : 'grid-cols-1';
}

export default function PrintExam() {
  const { examId = '' } = useParams();
  const [params] = useSearchParams();
  const sessionId = params.get('session') ?? '';
  const kind = params.get('kind') ?? '';
  const exam = useQuery({ queryKey: ['exam', examId], queryFn: () => api.exams.get(examId) });
  const session = useQuery({ queryKey: ['session', sessionId], queryFn: () => api.sessions.get(sessionId), enabled: !!sessionId });
  const [withAnswers, setWithAnswers] = useState(params.get('answers') === '1');
  const [workspace, setWorkspace] = useState(kind === 'class');

  useEffect(() => {
    if (exam.data) document.title = exam.data.exam.title;
  }, [exam.data]);

  const numbered = useMemo(() => {
    let n = 0;
    const qs = exam.data?.exam.questions ?? [];
    return SECTIONS.map((s) => ({ ...s, items: qs.filter((x) => x.question.type === s.type).map((x) => ({ q: x.question, n: ++n })) })).filter((s) => s.items.length);
  }, [exam.data]);

  if (exam.isPending) return <div className="mx-auto max-w-3xl p-6"><PageSkeleton /></div>;
  if (exam.isError) return <div className="mx-auto max-w-xl p-6"><ErrorState message={exam.error.message} onRetry={() => void exam.refetch()} /></div>;
  const e = exam.data.exam;
  const s = session.data?.session;

  return (
    <div className="min-h-dvh bg-bg print:bg-white">
      <div className="no-print sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-[210mm] flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
          <Link to={sessionId ? '/t/sessions' : '/t/exams'} className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline">
            <ArrowLeft size={18} aria-hidden /> Quay lại
          </Link>
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={withAnswers} onChange={(ev) => setWithAnswers(ev.target.checked)} className="size-4 accent-[var(--primary)]" />
            Kèm đáp án, lời giải
          </label>
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={workspace} onChange={(ev) => setWorkspace(ev.target.checked)} className="size-4 accent-[var(--primary)]" />
            Chừa chỗ làm bài
          </label>
          <Button className="ml-auto" onClick={() => window.print()}>
            <Printer size={20} aria-hidden /> In / Lưu PDF
          </Button>
        </div>
        <p className="mx-auto max-w-[210mm] px-4 pb-2 text-xs text-muted">Muốn tải file PDF: trong hộp thoại in, chọn máy in "Lưu dưới dạng PDF" (Save as PDF).</p>
      </div>

      <article className="mx-auto my-6 max-w-[210mm] bg-white p-[14mm] text-[15px] leading-relaxed text-black shadow-lg print:my-0 print:max-w-none print:p-0 print:shadow-none">
        <header className="mb-5 border-b-2 border-black pb-3">
          <div className="flex items-start justify-between gap-4">
            <div>
              {KIND_TITLE[kind] && <p className="text-sm font-bold tracking-wide">{KIND_TITLE[kind]}</p>}
              <h1 className="text-xl font-bold leading-snug">{e.title}</h1>
              {e.description && <p className="mt-1 text-sm">{e.description}</p>}
            </div>
            <div className="shrink-0 text-right text-sm">
              {s && <p>Ngày {fmtYmd(s.date)}</p>}
              {e.durationMin && <p>Thời gian: {e.durationMin} phút</p>}
              <p className="tnum">{e.questionCount} câu</p>
            </div>
          </div>
          <p className="mt-3 text-sm">
            Họ và tên: {s ? <b>{s.studentName}</b> : <span className="inline-block w-64 border-b border-dotted border-black" />}
            {s?.topic && <span className="ml-6">Nội dung: {s.topic}</span>}
          </p>
        </header>

        {numbered.map((sec) => (
          <section key={sec.type} className="mb-5">
            <h2 className="font-bold">{sec.title}</h2>
            <p className="mb-3 text-sm italic">{sec.hint}</p>
            <ol className="grid gap-4">
              {sec.items.map(({ q, n }) => (
                <li key={q.id} className="print-avoid">
                  <PrintQuestion q={q} n={n} workspace={workspace} />
                </li>
              ))}
            </ol>
          </section>
        ))}

        {withAnswers && <AnswerKey sections={numbered} />}
      </article>
    </div>
  );
}

function PrintQuestion({ q, n, workspace }: { q: Question; n: number; workspace: boolean }) {
  return (
    <div>
      <div className="flex gap-1.5">
        <b className="shrink-0">Câu {n}.</b>
        <div className="min-w-0 flex-1">
          <MathText source={q.content} figures={q.figures} />
        </div>
      </div>
      {q.type === 'mcq' && (
        <ol className={cx('mt-1.5 grid gap-x-4 gap-y-1 pl-6', optionCols(q.options))}>
          {q.options.map((o, i) => (
            <li key={i} className="flex gap-1.5">
              <b className="shrink-0">{OPTION_LABELS[i]}.</b>
              <MathText source={o} figures={q.figures} />
            </li>
          ))}
        </ol>
      )}
      {q.type === 'tf' && (
        <ol className="mt-1.5 grid gap-1 pl-6">
          {q.options.map((o, i) => (
            <li key={i} className="flex items-start gap-1.5">
              <b className="shrink-0">{TF_LABELS[i]})</b>
              <div className="min-w-0 flex-1">
                <MathText source={o} figures={q.figures} />
              </div>
              <span className="shrink-0 whitespace-nowrap pl-3 text-sm">☐ Đúng &nbsp; ☐ Sai</span>
            </li>
          ))}
        </ol>
      )}
      {q.type === 'short' && (
        <div className="mt-2 flex items-center gap-2 pl-6 text-sm">
          Đáp số:
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="inline-block size-7 border border-black" />
          ))}
        </div>
      )}
      {workspace && <div className="mt-2 ml-6 h-28 rounded border border-dashed border-gray-400" aria-hidden />}
    </div>
  );
}

function AnswerKey({ sections }: { sections: { type: QuestionType; items: { q: Question; n: number }[] }[] }) {
  const all = sections.flatMap((s) => s.items);
  const ans = (q: Question) =>
    q.answer.type === 'mcq' ? q.answer.value : q.answer.type === 'tf' ? q.answer.value.map((v, i) => `${TF_LABELS[i]}) ${v ? 'Đ' : 'S'}`).join('  ') : q.answer.value;
  return (
    <section className="print-break mt-8 border-t-2 border-black pt-4">
      <h2 className="mb-3 text-lg font-bold">ĐÁP ÁN VÀ LỜI GIẢI</h2>
      <table className="mb-5 w-full border-collapse text-sm">
        <thead>
          <tr>
            <th className="border border-black px-2 py-1 text-left">Câu</th>
            <th className="border border-black px-2 py-1 text-left">Đáp án</th>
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
          .filter(({ q }) => q.solution.trim())
          .map(({ q, n }) => (
            <li key={q.id} className="print-avoid flex gap-1.5">
              <b className="shrink-0">Câu {n}.</b>
              <div className="min-w-0 flex-1">
                <MathText source={q.solution} figures={q.figures} />
              </div>
            </li>
          ))}
      </ol>
    </section>
  );
}
