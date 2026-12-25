// Nhập nhanh nhiều câu từ mã LaTeX ex_test, xem trước, render hình hàng loạt rồi lưu.
// Hai chế độ: chỉ lưu vào ngân hàng, hoặc tạo đề luôn (câu vẫn vào ngân hàng, đề giữ đúng thứ tự câu).
import { lazy, Suspense, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Info, PencilSimple, Sparkle, Warning, XCircle } from '@phosphor-icons/react';
import {
  DEFAULT_POINTS,
  LIMITS,
  LEVEL_LABELS,
  TYPE_LABELS,
  collectTikz,
  parseExTest,
  validateQuestion,
  type Level,
  type ParseResult,
  type QuestionInput,
} from '@toan12/shared';
import { api } from '../../lib/api';
import { renderTikz } from '../../lib/tikz';
import { Button, Card, Chip, Field, FormErrors, PageHeader, Segmented, Select, TextArea, TextInput } from '../../components/ui';
import { QuestionView } from '../../components/QuestionView';
import { useToast } from '../../components/Toast';
import { AiPanel } from './AiPanel';
import { SheetTargetBanner, useSheetTarget } from './SessionSheets';

const QuestionEditDialog = lazy(() => import('../../features/question-editor/QuestionEditDialog'));

const EXAMPLE = String.raw`\begin{ex}
Tính đạo hàm của hàm số $y=x^3-3x$.
\choice
{$3x^2-3$}
{\True $3x^2-3x$}
{$x^2-3$}
{$3x^2$}
\loigiai{Áp dụng $(x^n)'=nx^{n-1}$.}
\end{ex}`;

const sourcesOf = (q: QuestionInput) => [q.content, ...q.options, q.solution];
const round2 = (n: number) => Math.round(n * 100) / 100;

type Mode = 'bank' | 'exam';

export default function ImportPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const mode: Mode = params.get('mode') === 'exam' ? 'exam' : 'bank';
  const setMode = (m: Mode) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p);
        if (m === 'exam') n.set('mode', 'exam');
        else n.delete('mode');
        return n;
      },
      { replace: true },
    );
  const [aiOpen, setAiOpen] = useState(params.get('ai') === '1');
  const sheet = useSheetTarget();
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState('90');
  const [description, setDescription] = useState('');
  /** Câu đã lưu vào ngân hàng (id + dạng câu) ở lần bấm trước, để thử lại không tạo trùng câu. */
  const saved = useRef<{ id: string; type: QuestionInput['type'] }[]>([]);
  const [savedCount, setSavedCount] = useState(0);
  const [src, setSrc] = useState('');
  const [topic, setTopic] = useState('');
  const [subtopic, setSubtopic] = useState('');
  const [level, setLevel] = useState<Level>(2);
  const [parsed, setParsed] = useState<ParseResult | null>(null);
  const [items, setItems] = useState<QuestionInput[]>([]);
  const [progress, setProgress] = useState<{ done: number; total: number; failed: number } | null>(null);
  const cancel = useRef(false);
  const [editing, setEditing] = useState<number | null>(null);

  const analyze = () => {
    const r = parseExTest(src, { topic: topic.trim(), subtopic: subtopic.trim(), level });
    setParsed(r);
    setItems(r.questions.map((q) => q.input));
    setProgress(null);
    saved.current = [];
    setSavedCount(0);
    if (!title.trim() && topic.trim()) setTitle(topic.trim());
  };

  /** Câu AI nối vào cuối danh sách xem trước (không xoá câu đã phân tích từ LaTeX). */
  const appendAi = (qs: QuestionInput[], dropped: number) => {
    const warn = 'AI soạn: kiểm tra lại đáp án';
    setParsed((p) => ({ questions: [...(p?.questions ?? []), ...qs.map((input) => ({ input, warnings: [warn] }))], errors: p?.errors ?? [] }));
    setItems((l) => [...l, ...qs]);
    if (!title.trim() && qs[0]?.topic) setTitle(qs[0].topic);
    if (qs.length) toast.success(`AI đã soạn ${qs.length} câu${dropped ? `, bỏ ${dropped} câu sai định dạng` : ''}. Kéo xuống để kiểm tra.`);
    else toast.error('AI chưa soạn được câu hợp lệ, thầy/cô bấm sinh lại.');
  };

  // Các hình cần render (không trùng hash) trên toàn bộ danh sách
  const allTikz = new Map<string, string>();
  for (const q of items) for (const t of collectTikz(sourcesOf(q))) allTikz.set(t.hash, t.code);
  const pendingMap = new Map<string, string>();
  for (const q of items) for (const t of collectTikz(sourcesOf(q))) if (!q.figures[t.hash]) pendingMap.set(t.hash, t.code);
  const pending = [...pendingMap];
  const [rendering, setRendering] = useState(false);

  const renderAll = async () => {
    cancel.current = false;
    setRendering(true);
    const todo = pending;
    let failed = 0;
    setProgress({ done: 0, total: todo.length, failed: 0 });
    for (let i = 0; i < todo.length; i++) {
      if (cancel.current) break;
      const [hash, code] = todo[i]!;
      try {
        const svg = await renderTikz(code);
        setItems((list) => list.map((q) => (collectTikz(sourcesOf(q)).some((t) => t.hash === hash) ? { ...q, figures: { ...q.figures, [hash]: svg } } : q)));
      } catch {
        failed++;
      }
      setProgress({ done: i + 1, total: todo.length, failed });
    }
    setRendering(false);
  };

  const save = useMutation({
    mutationFn: async (): Promise<{ count: number; examId: string | null }> => {
      const durationMin = duration.trim() === '' ? null : Number(duration);
      if (mode === 'exam') {
        const errs: string[] = [];
        if (!title.trim()) errs.push('Nhập tên đề.');
        if (durationMin !== null && !(Number.isInteger(durationMin) && durationMin > 0 && durationMin <= 300))
          errs.push('Thời gian làm bài từ 1 đến 300 phút (để trống nếu không giới hạn).');
        if (saved.current.length + items.length > LIMITS.examQuestions) errs.push(`Một đề tối đa ${LIMITS.examQuestions} câu.`);
        if (errs.length) throw Object.assign(new Error('Thông tin đề chưa hợp lệ.'), { errors: errs });
      }
      const valid: QuestionInput[] = [];
      for (const q of items) {
        const hs = new Set(collectTikz(sourcesOf(q)).map((t) => t.hash));
        const figures = Object.fromEntries(Object.entries(q.figures).filter(([k]) => hs.has(k)));
        const v = validateQuestion({ ...q, figures });
        if (!v.ok) throw Object.assign(new Error('Một số câu chưa hợp lệ.'), { errors: v.errors });
        valid.push(v.value);
      }
      // Chia lô theo cả số câu (≤ 100) và dung lượng (≤ 1,5 MB, máy chủ nhận tối đa 2 MB/lần)
      // vì hình SVG có thể lớn. Lô nào lưu xong thì bỏ khỏi danh sách để lần thử lại không tạo trùng.
      const MAX_BYTES = 1_500_000;
      const batches: QuestionInput[][] = [];
      let cur: QuestionInput[] = [];
      let bytes = 0;
      for (const q of valid) {
        const size = new Blob([JSON.stringify(q)]).size;
        if (cur.length && (cur.length >= 100 || bytes + size > MAX_BYTES)) {
          batches.push(cur);
          cur = [];
          bytes = 0;
        }
        cur.push(q);
        bytes += size;
      }
      if (cur.length) batches.push(cur);
      let done = 0;
      for (const b of batches) {
        try {
          const res = await api.questions.bulk(b);
          saved.current = [...saved.current, ...res.created.map((q) => ({ id: q.id, type: q.type }))];
          setSavedCount(saved.current.length);
        } catch (e) {
          if (done > 0) {
            setItems((list) => list.slice(done));
            // Cảnh báo đánh chỉ số theo danh sách câu: cắt cùng nhau để không lệch câu.
            setParsed((r) => (r ? { ...r, questions: r.questions.slice(done) } : r));
            throw new Error(`Đã lưu ${done} câu, còn ${valid.length - done} câu chưa lưu được (${e instanceof Error ? e.message : 'lỗi'}). Bấm lưu lại để tiếp tục.`);
          }
          throw e;
        }
        done += b.length;
      }
      setItems([]);
      if (mode === 'bank') return { count: saved.current.length, examId: null };

      // Tạo đề từ đúng các câu vừa lưu, theo thứ tự trong mã LaTeX, điểm mặc định theo dạng câu (thang THPT).
      // Lỗi ở bước này: câu đã nằm trong ngân hàng, bấm lại chỉ tạo đề, không lưu câu lần nữa.
      const exam = await api.exams.create({
        title: title.trim(),
        description: description.trim(),
        durationMin,
        questions: saved.current.map((q) => ({ questionId: q.id, points: DEFAULT_POINTS[q.type] })),
        sheet: sheet.sheetRef,
      });
      return { count: saved.current.length, examId: exam.exam.id };
    },
    onSuccess: ({ count, examId }) => {
      void qc.invalidateQueries({ queryKey: ['questions'] });
      void qc.invalidateQueries({ queryKey: ['question-topics'] });
      saved.current = [];
      if (examId) {
        void qc.invalidateQueries({ queryKey: ['exams'] });
        if (sheet.target) {
          void qc.invalidateQueries({ queryKey: ['sessions'] });
          toast.success(`Đã tạo ${sheet.label.toLowerCase()} ${count} câu và gắn vào buổi học.`);
          navigate('/t/sessions');
        } else {
          toast.success(`Đã tạo đề ${count} câu, các câu cũng đã vào ngân hàng.`);
          navigate(`/t/exams/${examId}`);
        }
      } else {
        toast.success(`Đã lưu ${count} câu hỏi.`);
        navigate('/t/questions');
      }
    },
  });

  const examPoints = round2(items.reduce((s, q) => s + DEFAULT_POINTS[q.type], 0));
  /** Câu đã vào ngân hàng nhưng tạo đề lỗi: nút lưu chỉ còn tạo đề. */
  const examRetry = mode === 'exam' && items.length === 0 && savedCount > 0;

  const missingFigs = pending.length;

  return (
    <div className="grid gap-5">
      {sheet.target && <SheetTargetBanner label={sheet.label} />}
      <PageHeader
        title={mode === 'exam' ? 'Nhập cả đề từ LaTeX' : 'Nhập câu hỏi từ LaTeX'}
        subtitle={
          mode === 'exam'
            ? 'Dán nguyên đề ex_test: hệ thống tạo đề đúng thứ tự câu và tự tách từng câu vào ngân hàng.'
            : 'Dán mã ex_test, hệ thống tách thành từng câu để thầy/cô kiểm tra trước khi lưu vào ngân hàng.'
        }
        actions={
          !sheet.target && (
          <Segmented
            label="Chế độ nhập"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'exam', label: 'Tạo đề + ngân hàng' },
              { value: 'bank', label: 'Chỉ vào ngân hàng' },
            ]}
          />
          )
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_320px] lg:items-start">
        <Card className="grid gap-4">
          {mode === 'exam' && (
            <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
              <Field label="Tên đề">
                <TextInput value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ví dụ: Kiểm tra Phương trình mặt cầu" />
              </Field>
              <Field label="Thời gian (phút)">
                <TextInput inputMode="numeric" value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="Không giới hạn" />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Ghi chú cho học sinh (không bắt buộc)">
                  <TextInput value={description} onChange={(e) => setDescription(e.target.value)} />
                </Field>
              </div>
            </div>
          )}
          <Field label="Mã LaTeX (các khối \begin{ex} ... \end{ex})">
            <TextArea rows={14} value={src} onChange={(e) => setSrc(e.target.value)} className="font-mono !text-sm" spellCheck={false} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Chủ đề mặc định">
              <TextInput value={topic} onChange={(e) => setTopic(e.target.value)} />
            </Field>
            <Field label="Dạng bài mặc định">
              <TextInput value={subtopic} onChange={(e) => setSubtopic(e.target.value)} />
            </Field>
            <Field label="Mức độ mặc định">
              <Select value={level} onChange={(e) => setLevel(Number(e.target.value) as Level)}>
                {([1, 2, 3, 4] as Level[]).map((l) => (
                  <option key={l} value={l}>
                    {LEVEL_LABELS[l]}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={analyze} disabled={!src.trim() || savedCount > 0} title={savedCount > 0 ? 'Đã lưu một phần câu: hoàn tất lưu/tạo đề trước khi phân tích lại để tránh trùng câu.' : undefined}>
              Phân tích
            </Button>
            {savedCount > 0 && <span className="self-center text-sm text-warn">Đã lưu {savedCount} câu vào ngân hàng, hoàn tất bước lưu trước khi phân tích lại.</span>}
            <Button variant="ghost" onClick={() => setSrc(EXAMPLE)}>
              Điền ví dụ
            </Button>
            {!aiOpen && (
              <Button variant="secondary" onClick={() => setAiOpen(true)}>
                <Sparkle size={18} aria-hidden /> Sinh bằng AI
              </Button>
            )}
          </div>
        </Card>

        <Card className="grid gap-2 text-sm">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Info size={20} aria-hidden /> Cú pháp nhanh
          </h2>
          <p><code className="font-mono">\choice{'{A}{B}{C}{D}'}</code> câu trắc nghiệm, đặt <code className="font-mono">\True</code> trước phương án đúng.</p>
          <p><code className="font-mono">\choiceTF{'{..}{..}{..}{..}'}</code> câu đúng sai, <code className="font-mono">\True</code> cho mệnh đề đúng.</p>
          <p><code className="font-mono">\shortans{'{-1,5}'}</code> câu trả lời ngắn, tối đa 4 ký tự.</p>
          <p><code className="font-mono">\loigiai{'{...}'}</code> lời giải (không bắt buộc).</p>
          <p className="text-muted">Mức độ và chủ đề có thể ghi ngay sau \begin{'{ex}'} dạng <code className="font-mono">%[Mức độ: 3]</code> hoặc <code className="font-mono">%[Chủ đề: Đạo hàm]</code>, dạng bài <code className="font-mono">%[Dạng: Tính đạo hàm]</code>.</p>
        </Card>
      </div>

      {aiOpen && <AiPanel defaultTopic={topic} onGenerated={appendAi} />}

      {parsed && (
        <section aria-labelledby="preview" className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="preview" className="text-xl font-bold">
              Kết quả: {items.length} câu hợp lệ{parsed.errors.length ? `, ${parsed.errors.length} lỗi` : ''}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {allTikz.size > 0 && (
                <Button variant="secondary" onClick={() => void renderAll()} loading={rendering}>
                  Render {missingFigs > 0 ? `${missingFigs} hình còn thiếu` : 'lại hình'}
                </Button>
              )}
              <Button onClick={() => save.mutate()} loading={save.isPending} disabled={items.length === 0 && !examRetry}>
                {examRetry ? `Tạo đề từ ${savedCount} câu đã lưu` : mode === 'exam' ? `Tạo đề ${savedCount + items.length} câu` : `Lưu ${items.length} câu`}
              </Button>
            </div>
          </div>
          {progress && (
            <p role="status" className="text-sm text-muted tnum">
              Đã render {progress.done}/{progress.total} hình{progress.failed ? `, ${progress.failed} hình lỗi (có thể dán SVG khi sửa từng câu)` : ''}.
            </p>
          )}
          {mode === 'exam' && items.length > 0 && (
            <p className="text-sm text-muted tnum">
              Điểm mặc định: trắc nghiệm 0,25, đúng/sai 1, trả lời ngắn 0,5. Tổng {examPoints.toLocaleString('vi-VN')} điểm.
              Sau khi tạo, thầy/cô có thể chỉnh điểm, đổi thứ tự, giao bài ngay trong trình sửa đề.
            </p>
          )}
          {save.error && <FormErrors error={save.error} />}

          {parsed.errors.map((e, i) => (
            <Card key={i} raised={false} className="flex gap-3 border-bad !bg-bad-soft !p-3.5">
              <XCircle size={22} weight="fill" className="mt-0.5 shrink-0 text-bad" aria-hidden />
              <div className="min-w-0">
                <p className="font-semibold text-bad">{e.index ? `Câu ${e.index}: ` : ''}{e.message}</p>
                {e.snippet && <p className="truncate font-mono text-xs text-muted">{e.snippet}</p>}
              </div>
            </Card>
          ))}

          {items.map((q, i) => (
            <Card key={i}>
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <Chip tone="primary">{TYPE_LABELS[q.type]}</Chip>
                <Chip>{LEVEL_LABELS[q.level]}</Chip>
                {q.topic && <Chip>{q.topic}</Chip>}
                {q.subtopic && <Chip>{q.subtopic}</Chip>}
                {parsed.questions[i]?.warnings.map((w) => (
                  <Chip key={w} tone="warn">
                    <Warning size={14} aria-hidden /> {w}
                  </Chip>
                ))}
                <Button small variant="secondary" className="ml-auto" disabled={save.isPending || rendering} onClick={() => setEditing(i)} aria-label={`Sửa câu ${i + 1}`}>
                  <PencilSimple size={18} aria-hidden /> Sửa câu
                </Button>
              </div>
              <QuestionView q={q} index={i + 1} answer={q.answer} hideMeta />
            </Card>
          ))}
        </section>
      )}
      <Suspense fallback={null}>
        {editing !== null && items[editing] && (
          <QuestionEditDialog
            initial={items[editing]}
            title={`Sửa câu ${editing + 1}`}
            onClose={() => setEditing(null)}
            onSave={(input) => {
              setItems((l) => l.map((x, j) => (j === editing ? input : x)));
              // Thầy/cô vừa tự xem và sửa câu này: chỉ còn nhắc nếu vẫn thiếu lời giải
              const warnings = input.solution.trim() ? [] : ['Chưa có lời giải.'];
              setParsed((r) => (r ? { ...r, questions: r.questions.map((x, j) => (j === editing ? { ...x, warnings } : x)) } : r));
            }}
          />
        )}
      </Suspense>
    </div>
  );
}
