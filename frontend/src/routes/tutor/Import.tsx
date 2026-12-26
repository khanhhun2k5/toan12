// Nhập nhanh nhiều câu từ mã LaTeX ex_test, xem trước, render hình hàng loạt rồi lưu.
// Hai chế độ: chỉ lưu vào ngân hàng, hoặc tạo đề luôn (câu vẫn vào ngân hàng, đề giữ đúng thứ tự câu).
import { lazy, Suspense, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Copy, Info, ListChecks, PencilSimple, Sparkle, Warning, XCircle, FileArrowUp } from '../../components/icons';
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
  locale,
  t,
} from '@toan12/shared';
import { api } from '../../lib/api';
import { renderTikz } from '../../lib/tikz';
import { Button, Card, Chip, EmptyState, Field, FormErrors, Segmented, Select, Tabs, TextArea, TextInput, cx } from '../../components/ui';
import { FILL_SCROLL, NumberStrip, Page, ScrollItems, scrollToItem } from '../../components/layout';
import { MathText } from '../../components/MathText';
import { QuestionView } from '../../components/QuestionView';
import { useToast } from '../../components/Toast';
import { useUnsavedGuard } from '../../lib/unsaved';
import { AiPanel } from './AiPanel';
import { PromptPanel } from './PromptPanel';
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
type Pane = 'help' | 'prompt' | 'ai' | 'result';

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
  const [pane, setPane] = useState<Pane>(params.get('ai') === '1' ? 'ai' : 'help');
  const [at, setAt] = useState(0);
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

  const guard = useUnsavedGuard(items.length > 0 || savedCount > 0 || (!!src.trim() && src !== EXAMPLE));

  const analyze = () => {
    const r = parseExTest(src, { topic: topic.trim(), subtopic: subtopic.trim(), level });
    setParsed(r);
    setItems(r.questions.map((q) => q.input));
    setAt(0);
    setPane('result');
    setProgress(null);
    saved.current = [];
    setSavedCount(0);
    if (!title.trim() && topic.trim()) setTitle(topic.trim());
  };

  /** Câu AI nối vào cuối danh sách xem trước (không xoá câu đã phân tích từ LaTeX). */
  const appendAi = (qs: QuestionInput[], dropped: number) => {
    const warn = t('AI soạn: kiểm tra lại đáp án');
    setParsed((p) => ({ questions: [...(p?.questions ?? []), ...qs.map((input) => ({ input, warnings: [warn] }))], errors: p?.errors ?? [] }));
    setItems((l) => [...l, ...qs]);
    if (qs.length) {
      setAt(items.length);
      requestAnimationFrame(() => scrollToItem(items.length));
      setPane('result');
    }
    if (!title.trim() && qs[0]?.topic) setTitle(qs[0].topic);
    if (qs.length) toast.success(t('AI đã soạn {0} câu{1}. Gia sư kiểm tra từng câu trước khi lưu.', qs.length, dropped ? t(', bỏ {0} câu sai định dạng', dropped) : ''));
    else toast.error(t('AI chưa soạn được câu hợp lệ, gia sư bấm sinh lại.'));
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
        if (!title.trim()) errs.push(t('Nhập tên đề.'));
        if (durationMin !== null && !(Number.isInteger(durationMin) && durationMin > 0 && durationMin <= 300))
          errs.push(t('Thời gian làm bài từ 1 đến 300 phút (để trống nếu không giới hạn).'));
        if (saved.current.length + items.length > LIMITS.examQuestions) errs.push(t('Một đề tối đa {0} câu.', LIMITS.examQuestions));
        if (errs.length) throw Object.assign(new Error(t('Thông tin đề chưa hợp lệ.')), { errors: errs });
      }
      const valid: QuestionInput[] = [];
      for (const q of items) {
        const hs = new Set(collectTikz(sourcesOf(q)).map((t) => t.hash));
        const figures = Object.fromEntries(Object.entries(q.figures).filter(([k]) => hs.has(k)));
        const v = validateQuestion({ ...q, figures });
        if (!v.ok) throw Object.assign(new Error(t('Một số câu chưa hợp lệ.')), { errors: v.errors });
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
            throw new Error(t('Đã lưu {0} câu, còn {1} câu chưa lưu được ({2}). Bấm lưu lại để tiếp tục.', done, valid.length - done, e instanceof Error ? e.message : t('lỗi')));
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
        sheet,
      });
      return { count: saved.current.length, examId: exam.exam.id };
    },
    onSuccess: ({ count, examId }) => {
      guard.release();
      void qc.invalidateQueries({ queryKey: ['questions'] });
      void qc.invalidateQueries({ queryKey: ['question-topics'] });
      saved.current = [];
      if (examId) {
        void qc.invalidateQueries({ queryKey: ['exams'] });
        if (sheet) {
          void qc.invalidateQueries({ queryKey: ['sessions'] });
          toast.success(t('Đã tạo phiếu {0} câu và gắn vào buổi học.', count));
          navigate('/t/sessions');
        } else {
          toast.success(t('Đã tạo đề {0} câu, các câu cũng đã vào ngân hàng.', count));
          navigate(`/t/exams/${examId}`);
        }
      } else {
        toast.success(t('Đã lưu {0} câu hỏi.', count));
        navigate('/t/questions');
      }
    },
  });

  const examPoints = round2(items.reduce((s, q) => s + DEFAULT_POINTS[q.type], 0));
  /** Câu đã vào ngân hàng nhưng tạo đề lỗi: nút lưu chỉ còn tạo đề. */
  const examRetry = mode === 'exam' && items.length === 0 && savedCount > 0;

  const missingFigs = pending.length;

  const pos = Math.min(at, Math.max(0, items.length - 1));

  return (
    <Page
      icon={FileArrowUp}
      title={mode === 'exam' ? t('Nhập cả đề từ LaTeX') : t('Nhập câu hỏi từ LaTeX')}
      stickyActions
      actions={
        <>
          {parsed && allTikz.size > 0 && (
            <Button small variant="secondary" onClick={() => void renderAll()} loading={rendering}>
              Render {missingFigs > 0 ? t('{0} hình còn thiếu', missingFigs) : t('lại hình')}
            </Button>
          )}
          <Button small onClick={() => save.mutate()} loading={save.isPending} disabled={items.length === 0 && !examRetry}>
            {examRetry ? t('Tạo đề từ {0} câu đã lưu', savedCount) : mode === 'exam' ? t('Tạo đề {0} câu', savedCount + items.length) : t('Lưu {0} câu', items.length)}
          </Button>
        </>
      }
    >
      {sheet && <SheetTargetBanner />}
      {save.error && <FormErrors error={save.error} />}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 fit:min-h-0 fit:flex-1 fit:grid-cols-2">
        <Card className="flex min-w-0 flex-col gap-2 fit:min-h-0">
          <label htmlFor="ma-latex" className="shrink-0 text-sm font-semibold">
            {t('Mã LaTeX (các khối \\begin{ex} ... \\end{ex})')}
          </label>
          <TextArea id="ma-latex" rows={14} value={src} onChange={(e) => setSrc(e.target.value)} className="resize-none font-mono !text-sm fit:min-h-0 fit:flex-1" spellCheck={false} />
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button small onClick={analyze} disabled={!src.trim() || savedCount > 0} title={savedCount > 0 ? t('Đã lưu một phần câu: hoàn tất lưu/tạo đề trước khi phân tích lại để tránh trùng câu.') : undefined}>
              {t('Phân tích')}
            </Button>
            <Button small variant="ghost" onClick={() => setSrc(EXAMPLE)}>
              {t('Điền ví dụ')}
            </Button>
            {savedCount > 0 && <span className="text-sm text-warn">{t('Đã lưu {0} câu vào ngân hàng, hoàn tất bước lưu trước khi phân tích lại.', savedCount)}</span>}
          </div>
        </Card>

        <div className="flex min-w-0 flex-col gap-3 fit:min-h-0">
        <Card className="grid shrink-0 grid-cols-2 items-end gap-2 sm:grid-cols-6">
          {!sheet && (
            <Field label={t('Lưu thành')} group className="col-span-2 sm:col-span-6">
              <Segmented
                small
                label={t('Lưu thành')}
                value={mode}
                onChange={setMode}
                options={[
                  { value: 'exam', label: t('Đề và ngân hàng') },
                  { value: 'bank', label: t('Chỉ ngân hàng') },
                ]}
              />
            </Field>
          )}
          {mode === 'exam' && (
            <>
              <Field label={t('Tên đề')} className="col-span-2 sm:col-span-3">
                <TextInput value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('Kiểm tra mặt cầu')} />
              </Field>
              <Field label={t('Ghi chú cho học sinh')} className="sm:col-span-2">
                <TextInput value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t('Không bắt buộc')} />
              </Field>
              <Field label={t('Số phút')}>
                <TextInput inputMode="numeric" value={duration} onChange={(e) => setDuration(e.target.value)} placeholder={t('Tự do')} title={t('Để trống nếu không giới hạn')} />
              </Field>
            </>
          )}
          <Field label={t('Chủ đề mặc định')} className="sm:col-span-2">
            <TextInput value={topic} onChange={(e) => setTopic(e.target.value)} />
          </Field>
          <Field label={t('Dạng bài mặc định')} className="sm:col-span-2">
            <TextInput value={subtopic} onChange={(e) => setSubtopic(e.target.value)} />
          </Field>
          <Field label={t('Mức độ')} className="col-span-2">
            <Select value={level} onChange={(e) => setLevel(Number(e.target.value) as Level)}>
              {([1, 2, 3, 4] as Level[]).map((l) => (
                <option key={l} value={l}>
                  {LEVEL_LABELS[l]}
                </option>
              ))}
            </Select>
          </Field>
        </Card>
        <Card className="flex min-w-0 flex-col gap-2 fit:min-h-0 fit:flex-1">
          <div className="shrink-0">
            <Tabs
              label={t('Khung bên phải')}
              value={pane}
              onChange={setPane}
              tabs={[
                { value: 'help', label: t('Cú pháp'), icon: Info },
                { value: 'prompt', label: t('Prompt mẫu'), icon: Copy },
                { value: 'ai', label: t('Sinh bằng AI'), icon: Sparkle },
                { value: 'result', label: parsed ? t('Kết quả ({0})', items.length) : t('Kết quả'), icon: ListChecks },
              ]}
            />
          </div>
          {pane === 'help' && (
            <div className={cx(FILL_SCROLL, 'grid content-start gap-2 text-sm leading-relaxed')}>
              <p><code className="font-mono">\choice{'{A}{B}{C}{D}'}</code>{t(' câu trắc nghiệm, đặt ')}<code className="font-mono">\True</code>{t(' trước phương án đúng.')}</p>
              <p><code className="font-mono">\choiceTF{'{..}{..}{..}{..}'}</code>{t(' câu đúng sai, ')}<code className="font-mono">\True</code>{t(' cho mệnh đề đúng.')}</p>
              <p><code className="font-mono">\shortans{'{-1,5}'}</code>{t(' câu trả lời ngắn, tối đa 4 ký tự.')}</p>
              <p><code className="font-mono">\loigiai{'{...}'}</code>{t(' lời giải (không bắt buộc).')}</p>
              <p className="text-muted">{t('Mức độ và chủ đề có thể ghi ngay sau \\begin{ex} dạng ')}<code className="font-mono">%[Mức độ: 3]</code>{t(' hoặc ')}<code className="font-mono">%[Chủ đề: Đạo hàm]</code>{t(', dạng bài ')}<code className="font-mono">%[Dạng: Tính đạo hàm]</code>.</p>
              {mode === 'exam' && <p className="text-muted">{t('Điểm mặc định: trắc nghiệm 0,25, đúng/sai 1, trả lời ngắn 0,5. Tạo đề xong, gia sư chỉnh điểm, đổi thứ tự và giao bài ngay trong trang sửa đề.')}</p>}
            </div>
          )}
          <div className={cx(FILL_SCROLL, pane !== 'prompt' && 'hidden')}>
            <PromptPanel initialKind={mode === 'exam' ? 'exam' : 'question'} />
          </div>
          {/* Giữ nguyên khung AI khi chuyển qua lại để không mất nội dung đang nhập hoặc lượt đang chạy */}
          <div className={cx(FILL_SCROLL, pane !== 'ai' && 'hidden')}>
            <AiPanel defaultTopic={topic} onGenerated={appendAi} />
          </div>
          {pane === 'result' &&
            (!parsed ? (
              <EmptyState title={t('Chưa có kết quả')} hint={t('Dán mã LaTeX rồi bấm Phân tích, hoặc sinh câu bằng AI.')} />
            ) : (
              <>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <NumberStrip at={pos} onAt={(i) => { setAt(i); scrollToItem(i); }} items={items.map((q, i) => ({ key: String(i), label: String(i + 1), tone: parsed.questions[i]?.warnings.length ? 'none' : 'primary', hint: parsed.questions[i]?.warnings.join(' ') || TYPE_LABELS[q.type].toLowerCase() }))} />
                  <span className="text-sm text-muted tnum" role="status">
                    {t('{0} câu{1}{2}{3}', items.length, mode === 'exam' ? t(', {0} điểm', examPoints.toLocaleString(locale())) : '', parsed.errors.length ? t(', {0} lỗi', parsed.errors.length) : '', progress && t(', đã render {0}/{1} hình{2}', progress.done, progress.total, progress.failed ? t(', {0} hình lỗi (có thể dán SVG khi sửa câu)', progress.failed) : ''))}
                  </span>
                </div>
                <ScrollItems
                  count={items.length}
                  onAt={setAt}
                  before={
                    <>
                      {parsed.errors.map((e, i) => (
                        <div key={i} className="mb-2 flex gap-2 rounded-xl border border-bad bg-bad-soft p-2.5 text-sm">
                          <XCircle size={20} weight="fill" className="shrink-0 text-bad" aria-hidden />
                          <div className="min-w-0">
                            <p className="font-semibold text-bad">{e.index ? t('Câu {0}: ', e.index) : ''}{e.message}</p>
                            {e.snippet && <p className="truncate font-mono text-xs text-muted">{e.snippet}</p>}
                          </div>
                        </div>
                      ))}
                    </>
                  }
                >
                  {(i) => {
                    const q = items[i]!;
                    return (
                      <div>
                        <div className="mb-2 flex flex-wrap items-center gap-1.5">
                          <Chip tone="primary">{TYPE_LABELS[q.type]}</Chip>
                          <Chip>{LEVEL_LABELS[q.level]}</Chip>
                          {q.topic && <Chip>{t(q.topic)}</Chip>}
                          {q.subtopic && <Chip>{t(q.subtopic)}</Chip>}
                          {parsed.questions[i]?.warnings.map((w) => (
                            <Chip key={w} tone="warn">
                              <Warning size={14} aria-hidden /> {w}
                            </Chip>
                          ))}
                          <Button small variant="secondary" className="ml-auto" disabled={save.isPending || rendering} onClick={() => setEditing(i)} aria-label={t('Sửa câu {0}', i + 1)}>
                            <PencilSimple size={16} aria-hidden />{t(' Sửa câu')}
                          </Button>
                        </div>
                        <QuestionView q={q} index={i + 1} answer={q.answer} hideMeta />
                        {q.solution.trim() && (
                          <div className="mt-3 rounded-xl bg-bg p-3">
                            <p className="mb-1 text-sm font-semibold text-muted">{t('Lời giải')}</p>
                            <MathText source={q.solution} figures={q.figures} />
                          </div>
                        )}
                      </div>
                    );
                  }}
                </ScrollItems>
              </>
            ))}
        </Card>
        </div>
      </div>
      <Suspense fallback={null}>
        {editing !== null && items[editing] && (
          <QuestionEditDialog
            initial={items[editing]}
            title={t('Sửa câu {0}', editing + 1)}
            onClose={() => setEditing(null)}
            onSave={(input) => {
              setItems((l) => l.map((x, j) => (j === editing ? input : x)));
              // Gia sư vừa tự xem và sửa câu này: chỉ còn nhắc nếu vẫn thiếu lời giải
              const warnings = input.solution.trim() ? [] : [t('Chưa có lời giải.')];
              setParsed((r) => (r ? { ...r, questions: r.questions.map((x, j) => (j === editing ? { ...x, warnings } : x)) } : r));
            }}
          />
        )}
      </Suspense>
      {guard.dialog}
    </Page>
  );
}
