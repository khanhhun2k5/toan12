// Soạn / sửa câu hỏi: form bên trái, xem trước như học sinh thấy bên phải. Hình TikZ render ngay trên trình duyệt.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ImageSquare, Warning } from '@phosphor-icons/react';
import {
  LEVEL_LABELS,
  TYPE_LABELS,
  collectTikz,
  isValidShortAnswer,
  validateQuestion,
  type AnswerKey,
  type FigureMap,
  type Level,
  type Question,
  type QuestionInput,
  type QuestionType,
} from '@toan12/shared';
import { api } from '../../lib/api';
import { renderTikz } from '../../lib/tikz';
import { Async, Button, Card, Chip, Field, FormErrors, PageHeader, PageSkeleton, Segmented, Select, TextArea, TextInput, cx } from '../../components/ui';
import { ConfirmDialog } from '../../components/Dialog';
import { MathText, sanitizeSvg } from '../../components/MathText';
import { QuestionView } from '../../components/QuestionView';
import { useToast } from '../../components/Toast';

const TIKZ_SAMPLE = '\\begin{tikzpicture}\n  \\draw[->] (-0.5,0) -- (4,0) node[right] {$x$};\n  \\draw[->] (0,-0.5) -- (0,3) node[above] {$y$};\n  \\draw[thick,blue] (0,0) parabola (3,2.5);\n\\end{tikzpicture}';
const SNIPPETS: { label: string; text: string; caret: number }[] = [
  { label: '$ $', text: '$  $', caret: 2 },
  { label: '\\frac', text: '\\frac{}{}', caret: 6 },
  { label: '\\sqrt', text: '\\sqrt{}', caret: 6 },
  { label: '\\int', text: '\\int_{}^{} \\mathrm{d}x', caret: 6 },
  { label: 'TikZ mẫu', text: TIKZ_SAMPLE, caret: TIKZ_SAMPLE.length },
];

interface Form {
  type: QuestionType;
  content: string;
  options: string[];
  mcq: 'A' | 'B' | 'C' | 'D';
  tf: boolean[];
  short: string;
  solution: string;
  topic: string;
  subtopic: string;
  level: Level;
  tags: string;
  figures: FigureMap;
}

const blank = (): Form => ({ type: 'mcq', content: '', options: ['', '', '', ''], mcq: 'A', tf: [false, false, false, false], short: '', solution: '', topic: '', subtopic: '', level: 2, tags: '', figures: {} });

function fromQuestion(q: Question): Form {
  const f = blank();
  f.type = q.type;
  f.content = q.content;
  f.options = q.options.length === 4 ? [...q.options] : ['', '', '', ''];
  if (q.answer.type === 'mcq') f.mcq = q.answer.value;
  if (q.answer.type === 'tf') f.tf = [...q.answer.value];
  if (q.answer.type === 'short') f.short = q.answer.value;
  f.solution = q.solution;
  f.topic = q.topic;
  f.subtopic = q.subtopic ?? '';
  f.level = q.level;
  f.tags = q.tags.join(', ');
  f.figures = { ...q.figures };
  return f;
}

function toAnswer(f: Form): AnswerKey {
  if (f.type === 'mcq') return { type: 'mcq', value: f.mcq };
  if (f.type === 'tf') return { type: 'tf', value: [!!f.tf[0], !!f.tf[1], !!f.tf[2], !!f.tf[3]] };
  return { type: 'short', value: f.short.trim() };
}

function toInput(f: Form, keepHashes: Set<string>): QuestionInput {
  const figures: FigureMap = {};
  for (const [k, v] of Object.entries(f.figures)) if (keepHashes.has(k)) figures[k] = v;
  return {
    type: f.type,
    content: f.content,
    options: f.type === 'short' ? [] : f.options,
    answer: toAnswer(f),
    solution: f.solution,
    topic: f.topic.trim(),
    subtopic: f.subtopic.trim(),
    level: f.level,
    tags: f.tags.split(',').map((t) => t.trim()).filter(Boolean),
    figures,
  };
}

export default function QuestionEditor() {
  const { id } = useParams();
  const q = useQuery({ queryKey: ['question', id], queryFn: () => api.questions.get(id!), enabled: !!id });
  if (!id) return <Editor initial={blank()} />;
  return (
    <Async q={q} skeleton={<PageSkeleton />}>
      {(d) => <Editor initial={fromQuestion(d.question)} id={id} />}
    </Async>
  );
}

function Editor({ initial, id }: { initial: Form; id?: string }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [f, setF] = useState<Form>(initial);
  const [errors, setErrors] = useState<string[] | null>(null);
  const [warnFigs, setWarnFigs] = useState(false);
  const topics = useQuery({ queryKey: ['question-topics'], queryFn: api.questions.topics });

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((s) => ({ ...s, [k]: v }));
  const setOpt = (i: number, v: string) => setF((s) => ({ ...s, options: s.options.map((o, j) => (j === i ? v : o)) }));

  const tikz = useMemo(() => collectTikz([f.content, ...(f.type === 'short' ? [] : f.options), f.solution]), [f.content, f.options, f.solution, f.type]);
  const hashes = useMemo(() => new Set(tikz.map((t) => t.hash)), [tikz]);
  const missing = tikz.filter((t) => !f.figures[t.hash]);

  /** Chèn đoạn mã vào ô đang focus (nội dung / lời giải / phương án) tại vị trí con trỏ. */
  const insert = (text: string, caret: number) => {
    const el = document.activeElement as HTMLTextAreaElement | HTMLInputElement | null;
    const field = el?.dataset.field;
    if (!el || !field) {
      toast.error('Bấm vào ô nội dung, phương án hoặc lời giải trước.');
      return;
    }
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? start;
    const next = el.value.slice(0, start) + text + el.value.slice(end);
    if (field === 'content') set('content', next);
    else if (field === 'solution') set('solution', next);
    else if (field.startsWith('opt')) setOpt(Number(field.slice(3)), next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + caret, start + caret);
    });
  };

  const save = useMutation({
    mutationFn: (input: QuestionInput) => (id ? api.questions.update(id, input) : api.questions.create(input)),
    onSuccess: () => {
      toast.success('Đã lưu câu hỏi.');
      void qc.invalidateQueries({ queryKey: ['questions'] });
      void qc.invalidateQueries({ queryKey: ['question'] });
      void qc.invalidateQueries({ queryKey: ['question-topics'] });
      navigate('/t/questions');
    },
    onError: (e: Error & { errors?: string[] }) => setErrors(e.errors?.length ? e.errors : [e.message]),
  });

  const submit = (force = false) => {
    const input = toInput(f, hashes);
    const v = validateQuestion(input);
    if (!v.ok) {
      setErrors(v.errors);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!force && missing.length) {
      setWarnFigs(true);
      return;
    }
    setErrors(null);
    setWarnFigs(false);
    save.mutate(v.value);
  };

  const preview = useMemo(() => toInput(f, hashes), [f, hashes]);

  return (
    <div>
      <PageHeader
        title={id ? 'Sửa câu hỏi' : 'Soạn câu hỏi mới'}
        actions={
          <>
            <Button variant="secondary" onClick={() => navigate('/t/questions')}>
              Huỷ
            </Button>
            <Button onClick={() => submit()} loading={save.isPending}>
              Lưu câu hỏi
            </Button>
          </>
        }
      />
      {errors && (
        <div className="mb-4">
          <FormErrors error={{ errors }} />
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <div className="grid gap-4">
          <Card className="grid gap-4">
            <Field label="Dạng câu" group>
              <Segmented
                label="Dạng câu"
                value={f.type}
                onChange={(v) => set('type', v)}
                options={(Object.keys(TYPE_LABELS) as QuestionType[]).map((t) => ({ value: t, label: TYPE_LABELS[t] }))}
              />
            </Field>

            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium">Nội dung câu hỏi</span>
                <div className="flex flex-wrap gap-1.5" role="toolbar" aria-label="Chèn nhanh">
                  {SNIPPETS.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => insert(s.text, s.caret)}
                      className="min-h-8 rounded-lg border border-line bg-bg px-2.5 font-mono text-sm hover:bg-primary-soft active:scale-[0.98]"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <TextArea data-field="content" aria-label="Nội dung câu hỏi" rows={7} value={f.content} onChange={(e) => set('content', e.target.value)} className="font-mono text-sm" spellCheck={false} />
              <p className="mt-1 text-sm text-muted">Dùng $...$ cho công thức trong dòng, $$...$$ cho công thức riêng một dòng.</p>
            </div>

            {f.type !== 'short' && (
              <fieldset className="grid gap-2.5">
                <legend className="mb-1.5 text-sm font-medium">{f.type === 'mcq' ? 'Bốn phương án (chọn ô tròn cho đáp án đúng)' : 'Bốn mệnh đề (đánh dấu mệnh đề đúng)'}</legend>
                {f.options.map((o, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="w-6 shrink-0 text-center font-bold text-muted">{f.type === 'mcq' ? 'ABCD'[i] : 'abcd'[i]}</span>
                    <TextInput data-field={'opt' + i} aria-label={f.type === 'mcq' ? `Phương án ${'ABCD'[i]}` : `Mệnh đề ${'abcd'[i]}`} value={o} onChange={(e) => setOpt(i, e.target.value)} className="font-mono !text-sm" spellCheck={false} />
                    {f.type === 'mcq' ? (
                      <input type="radio" name="mcq" checked={f.mcq === 'ABCD'[i]} onChange={() => set('mcq', 'ABCD'[i] as 'A' | 'B' | 'C' | 'D')} aria-label={`Đáp án đúng là ${'ABCD'[i]}`} className="size-5 shrink-0 accent-[var(--good)]" />
                    ) : (
                      <label className="flex shrink-0 items-center gap-1.5 text-sm">
                        <input type="checkbox" checked={!!f.tf[i]} onChange={(e) => set('tf', f.tf.map((x, j) => (j === i ? e.target.checked : x)))} className="size-5 accent-[var(--good)]" />
                        Đúng
                      </label>
                    )}
                  </div>
                ))}
              </fieldset>
            )}

            {f.type === 'short' && (
              <Field label="Đáp án (tối đa 4 ký tự: số, dấu - và dấu ,)" error={f.short && !isValidShortAnswer(f.short) ? 'Đáp án phải điền được vào 4 ô, ví dụ 12 hoặc -1,5.' : null}>
                <TextInput value={f.short} onChange={(e) => set('short', e.target.value)} className="max-w-40 !text-lg font-bold" maxLength={8} inputMode="text" />
              </Field>
            )}

            <div>
              <span className="mb-1.5 block text-sm font-medium">Lời giải</span>
              <TextArea data-field="solution" aria-label="Lời giải" rows={5} value={f.solution} onChange={(e) => set('solution', e.target.value)} className="font-mono text-sm" spellCheck={false} />
            </div>
          </Card>

          <Card className="grid gap-4 sm:grid-cols-2">
            <Field label="Chủ đề">
              <TextInput list="topic-list" value={f.topic} onChange={(e) => set('topic', e.target.value)} maxLength={120} />
              <datalist id="topic-list">
                {topics.data?.topics.map((t) => (
                  <option key={t.topic} value={t.topic} />
                ))}
              </datalist>
            </Field>
            <Field label="Dạng bài">
              <TextInput list="subtopic-list" value={f.subtopic} onChange={(e) => set('subtopic', e.target.value)} maxLength={120} placeholder="Ví dụ: Viết phương trình mặt cầu biết tâm và bán kính" />
              <datalist id="subtopic-list">
                {topics.data?.topics
                  .find((t) => t.topic === f.topic.trim())
                  ?.subtopics.map((st) => <option key={st.subtopic} value={st.subtopic} />)}
              </datalist>
            </Field>
            <Field label="Mức độ">
              <Select value={f.level} onChange={(e) => set('level', Number(e.target.value) as Level)}>
                {([1, 2, 3, 4] as Level[]).map((l) => (
                  <option key={l} value={l}>
                    {LEVEL_LABELS[l]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Thẻ (cách nhau bằng dấu phẩy)" className="sm:col-span-2">
              <TextInput value={f.tags} onChange={(e) => set('tags', e.target.value)} />
            </Field>
          </Card>

          {tikz.length > 0 && <FiguresPanel tikz={tikz} figures={f.figures} onChange={(fg) => set('figures', fg)} />}
        </div>

        <div className="lg:sticky lg:top-20">
          <Card className="grid gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Xem trước</h2>
              <Chip>Như học sinh thấy</Chip>
            </div>
            {f.content.trim() ? (
              <QuestionView q={preview} index={1} answer={preview.answer} />
            ) : (
              <p className="rounded-xl border border-dashed border-line p-6 text-center text-muted">Gõ nội dung câu hỏi để xem trước ngay tại đây.</p>
            )}
            {f.solution.trim() && (
              <div className="rounded-xl bg-bg p-3">
                <p className="mb-1 text-sm font-semibold text-muted">Lời giải</p>
                <MathText source={f.solution} figures={preview.figures} />
              </div>
            )}
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={warnFigs}
        onClose={() => setWarnFigs(false)}
        onConfirm={() => submit(true)}
        loading={save.isPending}
        title="Còn hình chưa render"
        confirmLabel="Vẫn lưu"
        cancelLabel="Quay lại sửa"
        message={`Có ${missing.length} hình TikZ chưa được render. Học sinh sẽ chỉ thấy khung "Hình chưa được render". Thầy/cô có muốn lưu luôn không?`}
      />
    </div>
  );
}

function FiguresPanel({ tikz, figures, onChange }: { tikz: { hash: string; code: string }[]; figures: FigureMap; onChange: (f: FigureMap) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<Record<string, string>>({});
  const [paste, setPaste] = useState<Record<string, string | undefined>>({});
  const alive = useRef(true);
  useEffect(() => () => void (alive.current = false), []);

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
            <pre className="max-h-24 overflow-auto rounded-lg bg-bg p-2 font-mono text-xs">{t.code}</pre>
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
              <p role="alert" className={cx('text-sm text-bad')}>
                {err[t.hash]}
              </p>
            )}
          </div>
        );
      })}
    </Card>
  );
}
