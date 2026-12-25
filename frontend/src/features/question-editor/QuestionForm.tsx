// Form soạn một câu hỏi, dùng chung cho trang soạn câu, sửa nhanh trong đề và xem trước khi nhập/AI.
// Mặc định là soạn trực quan; "Mã LaTeX" dành cho thầy/cô quen gõ mã. Hai chế độ sửa cùng một nội dung.
import { useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { LEVEL_LABELS, TYPE_LABELS, collectTikz, isValidShortAnswer, validateQuestion, type Level, type QuestionInput, type QuestionType } from '@toan12/shared';
import { api } from '../../lib/api';
import { Card, Chip, Field, Segmented, Select, TextArea, TextInput } from '../../components/ui';
import { MathText } from '../../components/MathText';
import { QuestionView } from '../../components/QuestionView';
import { FiguresPanel } from './FiguresPanel';
import { RichEditor, TIKZ_SAMPLE } from './RichEditor';
import { blankForm, toFormState, toQuestionInput, type QuestionFormState } from './formModel';

type Mode = 'visual' | 'latex';
const MODE_KEY = 'toan12:editor-mode';
const readMode = (): Mode => {
  try {
    return localStorage.getItem(MODE_KEY) === 'latex' ? 'latex' : 'visual';
  } catch {
    return 'visual';
  }
};

const SNIPPETS: { label: string; text: string; caret: number }[] = [
  { label: '$ $', text: '$  $', caret: 2 },
  { label: '\\frac', text: '\\frac{}{}', caret: 6 },
  { label: '\\sqrt', text: '\\sqrt{}', caret: 6 },
  { label: '\\int', text: '\\int_{}^{} \\mathrm{d}x', caret: 6 },
  { label: 'TikZ mẫu', text: TIKZ_SAMPLE, caret: TIKZ_SAMPLE.length },
];

export function useQuestionForm(initial?: QuestionInput) {
  const [f, setF] = useState<QuestionFormState>(() => (initial ? toFormState(initial) : blankForm()));
  const [dirty, setDirty] = useState(false);
  const set = <K extends keyof QuestionFormState>(k: K, v: QuestionFormState[K]) => {
    setDirty(true);
    setF((s) => ({ ...s, [k]: v }));
  };
  const setOption = (i: number, v: string) => {
    setDirty(true);
    setF((s) => ({ ...s, options: s.options.map((o, j) => (j === i ? v : o)) }));
  };
  const tikz = useMemo(() => collectTikz([f.content, ...(f.type === 'short' ? [] : f.options), f.solution]), [f.content, f.options, f.solution, f.type]);
  const input = useMemo(() => toQuestionInput(f, new Set(tikz.map((t) => t.hash))), [f, tikz]);
  return { f, set, setOption, tikz, input, dirty, missingFigures: tikz.filter((t) => !f.figures[t.hash]).length, validate: () => validateQuestion(input) };
}
export type QuestionFormApi = ReturnType<typeof useQuestionForm>;

export function QuestionForm({ form }: { form: QuestionFormApi }) {
  const { f, set, setOption, tikz } = form;
  const [mode, setModeState] = useState<Mode>(readMode);
  const setMode = (m: Mode) => {
    setModeState(m);
    try {
      localStorage.setItem(MODE_KEY, m);
    } catch {
      /* chỉ là ghi nhớ lựa chọn */
    }
  };
  const visual = mode === 'visual';
  const topics = useQuery({ queryKey: ['question-topics'], queryFn: api.questions.topics });
  const lists = useRef('dl' + Math.random().toString(36).slice(2, 8)).current;

  // ----- Chèn nhanh ở chế độ mã -----
  const lastField = useRef<HTMLTextAreaElement | HTMLInputElement | null>(null);
  const insert = (text: string, caret: number) => {
    const el = lastField.current;
    const field = el?.dataset.field;
    if (!el?.isConnected || !field) return set('content', f.content + text);
    const start = el.selectionStart ?? el.value.length;
    const next = el.value.slice(0, start) + text + el.value.slice(el.selectionEnd ?? start);
    if (field === 'content') set('content', next);
    else if (field === 'solution') set('solution', next);
    else setOption(Number(field.slice(3)), next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + caret, start + caret);
    });
  };
  const remember = (e: React.FocusEvent<HTMLTextAreaElement | HTMLInputElement>) => (lastField.current = e.currentTarget);

  return (
    <div className="grid min-w-0 gap-4">
      <Card className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <Field label="Dạng câu" group>
            <Segmented label="Dạng câu" value={f.type} onChange={(v) => set('type', v)} options={(Object.keys(TYPE_LABELS) as QuestionType[]).map((t) => ({ value: t, label: TYPE_LABELS[t] }))} />
          </Field>
          <Field label="Cách soạn" group>
            <Segmented
              label="Cách soạn"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'visual', label: 'Trực quan' },
                { value: 'latex', label: 'Mã LaTeX' },
              ]}
            />
          </Field>
        </div>

        <div>
          <span className="mb-1.5 block text-sm font-medium">Nội dung câu hỏi</span>
          {visual ? (
            <>
              <RichEditor label="Nội dung câu hỏi" value={f.content} onChange={(v) => set('content', v)} figures={f.figures} placeholder="Gõ nội dung câu hỏi" describedBy={lists + '-help'} />
              <p id={lists + '-help'} className="mt-1 text-sm text-muted">Bấm vào công thức để sửa. Bấm nút Công thức hoặc Ctrl+M để chèn công thức mới.</p>
            </>
          ) : (
            <>
              <div className="mb-1.5 flex flex-wrap gap-1.5" role="toolbar" aria-label="Chèn nhanh">
                {SNIPPETS.map((s) => (
                  <button key={s.label} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => insert(s.text, s.caret)} className="min-h-10 rounded-lg border border-control bg-bg px-2.5 font-mono text-sm hover:bg-primary-soft">
                    {s.label}
                  </button>
                ))}
              </div>
              <TextArea data-field="content" onFocus={remember} aria-label="Nội dung câu hỏi" rows={7} value={f.content} onChange={(e) => set('content', e.target.value)} className="font-mono text-sm" spellCheck={false} />
              <p className="mt-1 text-sm text-muted">Dùng $...$ cho công thức trong dòng, $$...$$ cho công thức riêng một dòng.</p>
            </>
          )}
        </div>

        {f.type !== 'short' && (
          <fieldset className="grid min-w-0 gap-2.5">
            <legend className="mb-1.5 text-sm font-medium">{f.type === 'mcq' ? 'Bốn phương án (chọn ô tròn cho đáp án đúng)' : 'Bốn mệnh đề (đánh dấu mệnh đề đúng)'}</legend>
            {f.options.map((o, i) => {
              const name = f.type === 'mcq' ? `Phương án ${'ABCD'[i]}` : `Mệnh đề ${'abcd'[i]}`;
              return (
                <div key={i} className="flex min-w-0 items-center gap-2">
                  <span className="w-6 shrink-0 text-center font-bold text-muted">{(f.type === 'mcq' ? 'ABCD' : 'abcd')[i]}</span>
                  {visual ? (
                    <RichEditor compact label={name} value={o} onChange={(v) => setOption(i, v)} figures={f.figures} />
                  ) : (
                    <TextInput data-field={'opt' + i} onFocus={remember} aria-label={name} value={o} onChange={(e) => setOption(i, e.target.value)} className="font-mono !text-sm" spellCheck={false} />
                  )}
                  {f.type === 'mcq' ? (
                    <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
                      <input type="radio" name={lists + '-mcq'} checked={f.mcq === 'ABCD'[i]} onChange={() => set('mcq', 'ABCD'[i] as 'A' | 'B' | 'C' | 'D')} aria-label={`Đáp án đúng là ${'ABCD'[i]}`} className="size-5 accent-[var(--good)]" />
                    </label>
                  ) : (
                    <label className="flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 text-sm">
                      <input type="checkbox" checked={!!f.tf[i]} onChange={(e) => set('tf', f.tf.map((x, j) => (j === i ? e.target.checked : x)))} className="size-5 accent-[var(--good)]" />
                      Đúng
                    </label>
                  )}
                </div>
              );
            })}
          </fieldset>
        )}

        {f.type === 'short' && (
          <Field label="Đáp án (tối đa 4 ký tự: số, dấu - và dấu ,)" error={f.short && !isValidShortAnswer(f.short) ? 'Đáp án phải điền được vào 4 ô, ví dụ 12 hoặc -1,5.' : null}>
            <TextInput value={f.short} onChange={(e) => set('short', e.target.value)} className="max-w-40 !text-lg font-bold" maxLength={8} inputMode="text" />
          </Field>
        )}

        <div>
          <span className="mb-1.5 block text-sm font-medium">Lời giải</span>
          {visual ? (
            <RichEditor label="Lời giải" value={f.solution} onChange={(v) => set('solution', v)} figures={f.figures} placeholder="Không bắt buộc" />
          ) : (
            <TextArea data-field="solution" onFocus={remember} aria-label="Lời giải" rows={5} value={f.solution} onChange={(e) => set('solution', e.target.value)} className="font-mono text-sm" spellCheck={false} />
          )}
        </div>
      </Card>

      {tikz.length > 0 && <FiguresPanel tikz={tikz} figures={f.figures} onChange={(fg) => set('figures', fg)} />}

      <Card className="grid gap-4 sm:grid-cols-2">
        <Field label="Chủ đề">
          <TextInput list={lists + '-t'} value={f.topic} onChange={(e) => set('topic', e.target.value)} maxLength={120} />
        </Field>
        <datalist id={lists + '-t'}>
          {topics.data?.topics.map((t) => (
            <option key={t.topic} value={t.topic} />
          ))}
        </datalist>
        <Field label="Dạng bài">
          <TextInput list={lists + '-s'} value={f.subtopic} onChange={(e) => set('subtopic', e.target.value)} maxLength={120} placeholder="Ví dụ: Tìm tâm mặt cầu" />
        </Field>
        <datalist id={lists + '-s'}>
          {topics.data?.topics.find((t) => t.topic === f.topic.trim())?.subtopics.map((st) => <option key={st.subtopic} value={st.subtopic} />)}
        </datalist>
        <Field label="Mức độ">
          <Select value={f.level} onChange={(e) => set('level', Number(e.target.value) as Level)}>
            {([1, 2, 3, 4] as Level[]).map((l) => (
              <option key={l} value={l}>
                {LEVEL_LABELS[l]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Thẻ (cách nhau bằng dấu phẩy)">
          <TextInput value={f.tags} onChange={(e) => set('tags', e.target.value)} />
        </Field>
      </Card>
    </div>
  );
}

export function QuestionPreview({ form }: { form: QuestionFormApi }) {
  const { f, input } = form;
  return (
    <Card className="grid gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Xem trước</h2>
        <Chip>Như học sinh thấy</Chip>
      </div>
      {f.content.trim() ? <QuestionView q={input} index={1} answer={input.answer} /> : <p className="rounded-xl border border-dashed border-line p-6 text-center text-muted">Gõ nội dung câu hỏi để xem trước ngay tại đây.</p>}
      {f.solution.trim() && (
        <div className="rounded-xl bg-bg p-3">
          <p className="mb-1 text-sm font-semibold text-muted">Lời giải</p>
          <MathText source={f.solution} figures={input.figures} />
        </div>
      )}
    </Card>
  );
}
