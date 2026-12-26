// Form soạn một câu hỏi, dùng chung cho trang soạn câu, sửa nhanh trong đề và xem trước khi nhập/AI.
// Mặc định là soạn trực quan; "Mã LaTeX" dành cho gia sư quen gõ mã. Hai chế độ sửa cùng một nội dung.
import { useId, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { LEVEL_LABELS, TYPE_LABELS, collectTikz, isValidShortAnswer, validateQuestion, type Level, type QuestionInput, type QuestionType, t } from '@toan12/shared';
import { api } from '../../lib/api';
import { FILL_CARD, FILL_SCROLL } from '../../components/layout';
import { Card, Chip, Field, InfoTip, Segmented, Select, Tabs, TextArea, TextInput, cx } from '../../components/ui';
import { MathText } from '../../components/MathText';
import { QuestionView, TYPE_SHORT } from '../../components/QuestionView';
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
  { label: t('TikZ mẫu'), text: TIKZ_SAMPLE, caret: TIKZ_SAMPLE.length },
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

type Part = 'question' | 'solution' | 'figures' | 'meta';

/** meta: thêm mục Phân loại (trong hộp thoại, nơi không có dải trái) */
export function QuestionForm({ form, meta }: { form: QuestionFormApi; meta?: boolean }) {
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
  const [picked, setPart] = useState<Part>('question');
  // Xoá hình cuối cùng khi đang ở mục Hình thì quay về đề bài
  const part: Part = picked === 'figures' && !tikz.length ? 'question' : picked;
  const pane = (p: Part) => cx('min-w-0', part !== p && 'hidden');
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
    <div className={cx(FILL_CARD, 'min-w-0 gap-3')}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <Tabs
          label={t('Phần của câu hỏi')}
          value={part}
          onChange={setPart}
          tabs={[
            { value: 'question', label: t('Đề bài') },
            { value: 'solution', label: f.solution.trim() ? t('Lời giải') : t('Lời giải (trống)') },
            ...(tikz.length ? [{ value: 'figures' as const, label: t('Hình ({0})', tikz.length) }] : []),
            ...(meta ? [{ value: 'meta' as const, label: t('Phân loại') }] : []),
          ]}
        />
        <Segmented
          small
          label={t('Cách soạn')}
          value={mode}
          onChange={setMode}
          options={[
            { value: 'visual', label: t('Trực quan') },
            { value: 'latex', label: t('Mã LaTeX') },
          ]}
        />
      </div>
      {!visual && (part === 'question' || part === 'solution') && (
        <div className="flex shrink-0 flex-wrap items-center gap-1.5" role="toolbar" aria-label={t('Chèn nhanh')}>
          {SNIPPETS.map((s) => (
            <button key={s.label} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => insert(s.text, s.caret)} className="min-h-9 rounded-lg border border-control bg-bg px-2.5 font-mono text-sm hover:bg-primary-soft pointer-coarse:min-h-11">
              {s.label}
            </button>
          ))}
          <InfoTip text={t('Dùng $...$ cho công thức trong dòng, $$...$$ cho công thức riêng một dòng.')} />
        </div>
      )}
      <div className={FILL_SCROLL}>
      <div className={cx(pane('question'), part === 'question' && 'grid grid-cols-1 gap-3')}>
        <Segmented small label={t('Dạng câu')} value={f.type} onChange={(v) => set('type', v)} options={(Object.keys(TYPE_LABELS) as QuestionType[]).map((t) => ({ value: t, label: TYPE_SHORT[t] }))} />
        <div>
          {visual ? (
            <>
              <RichEditor label={t('Nội dung câu hỏi')} value={f.content} onChange={(v) => set('content', v)} figures={f.figures} placeholder={t('Gõ nội dung câu hỏi')} describedBy={lists + '-help'} />
              <p id={lists + '-help'} className="mt-1 text-xs text-muted">{t('Bấm vào công thức để sửa. Bấm nút Công thức hoặc Ctrl+M để chèn công thức mới.')}</p>
            </>
          ) : (
            <TextArea data-field="content" onFocus={remember} aria-label={t('Nội dung câu hỏi')} rows={5} value={f.content} onChange={(e) => set('content', e.target.value)} className="font-mono text-sm" spellCheck={false} />
          )}
        </div>

        {f.type !== 'short' && (
          <fieldset className="grid min-w-0 gap-2.5">
            <legend className="mb-1.5 text-sm font-medium">{f.type === 'mcq' ? t('Bốn phương án (chọn ô tròn cho đáp án đúng)') : t('Bốn mệnh đề (đánh dấu mệnh đề đúng)')}</legend>
            <div className="grid gap-2 xl:grid-cols-2">
            {f.options.map((o, i) => {
              const name = f.type === 'mcq' ? t('Phương án {0}', 'ABCD'[i]) : t('Mệnh đề {0}', 'abcd'[i]);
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
                      <input type="radio" name={lists + '-mcq'} checked={f.mcq === 'ABCD'[i]} onChange={() => set('mcq', 'ABCD'[i] as 'A' | 'B' | 'C' | 'D')} aria-label={t('Đáp án đúng là {0}', 'ABCD'[i])} className="size-5 accent-[var(--good)]" />
                    </label>
                  ) : (
                    <label className="flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 text-sm">
                      <input type="checkbox" checked={!!f.tf[i]} onChange={(e) => set('tf', f.tf.map((x, j) => (j === i ? e.target.checked : x)))} className="size-5 accent-[var(--good)]" />
                      {t('Đúng')}
                    </label>
                  )}
                </div>
              );
            })}
            </div>
          </fieldset>
        )}

        {f.type === 'short' && (
          <Field label={t('Đáp án (tối đa 4 ký tự: số, dấu - và dấu ,)')} error={f.short && !isValidShortAnswer(f.short) ? t('Đáp án phải điền được vào 4 ô, ví dụ 12 hoặc -1,5.') : null}>
            <TextInput value={f.short} onChange={(e) => set('short', e.target.value)} className="max-w-40 !text-base font-bold" maxLength={8} inputMode="text" />
          </Field>
        )}

      </div>
      <div className={pane('solution')}>
        {visual ? (
          <RichEditor label={t('Lời giải')} value={f.solution} onChange={(v) => set('solution', v)} figures={f.figures} placeholder={t('Không bắt buộc')} />
        ) : (
          <TextArea data-field="solution" onFocus={remember} aria-label={t('Lời giải')} rows={10} value={f.solution} onChange={(e) => set('solution', e.target.value)} className="font-mono text-sm" spellCheck={false} />
        )}
      </div>
      <div className={pane('figures')}>{tikz.length > 0 && <FiguresPanel tikz={tikz} figures={f.figures} onChange={(fg) => set('figures', fg)} />}</div>
      {meta && (
        <div className={cx(pane('meta'), part === 'meta' && 'grid gap-3 sm:grid-cols-2')}>
          <QuestionMeta form={form} />
        </div>
      )}
      </div>
    </div>
  );
}

/** Chủ đề, dạng bài, mức độ, thẻ */
export function QuestionMeta({ form }: { form: QuestionFormApi }) {
  const { f, set } = form;
  const topics = useQuery({ queryKey: ['question-topics'], queryFn: api.questions.topics });
  const lists = useId();
  return (
    <>
        <Field label={t('Chủ đề')}>
          <TextInput list={lists + '-t'} value={f.topic} onChange={(e) => set('topic', e.target.value)} maxLength={120} />
        </Field>
        <datalist id={lists + '-t'}>
          {topics.data?.topics.map((t) => (
            <option key={t.topic} value={t.topic} />
          ))}
        </datalist>
        <Field label={t('Dạng bài')}>
          <TextInput list={lists + '-s'} value={f.subtopic} onChange={(e) => set('subtopic', e.target.value)} maxLength={120} placeholder={t('Ví dụ: Tìm tâm mặt cầu')} />
        </Field>
        <datalist id={lists + '-s'}>
          {topics.data?.topics.find((t) => t.topic === f.topic.trim())?.subtopics.map((st) => <option key={st.subtopic} value={st.subtopic} />)}
        </datalist>
        <Field label={t('Mức độ')}>
          <Select value={f.level} onChange={(e) => set('level', Number(e.target.value) as Level)}>
            {([1, 2, 3, 4] as Level[]).map((l) => (
              <option key={l} value={l}>
                {LEVEL_LABELS[l]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t('Thẻ (cách nhau bằng dấu phẩy)')}>
          <TextInput value={f.tags} onChange={(e) => set('tags', e.target.value)} />
        </Field>
    </>
  );
}

export function QuestionPreview({ form }: { form: QuestionFormApi }) {
  const { f, input } = form;
  return (
    <Card className="flex min-w-0 flex-col gap-2 fit:min-h-0 fit:flex-1">
      <div className="flex shrink-0 items-center justify-between">
        <h2 className="font-semibold">{t('Xem trước')}</h2>
        <Chip>{t('Như học sinh thấy')}</Chip>
      </div>
      <div className={cx(FILL_SCROLL, 'grid content-start gap-3')}>
      {f.content.trim() ? <QuestionView q={input} index={1} answer={input.answer} /> : <p className="rounded-xl border border-dashed border-line p-6 text-center text-muted">{t('Gõ nội dung câu hỏi để xem trước ngay tại đây.')}</p>}
      {f.solution.trim() && (
        <div className="rounded-xl bg-bg p-3">
          <p className="mb-1 text-sm font-semibold text-muted">{t('Lời giải')}</p>
          <MathText source={f.solution} figures={input.figures} />
        </div>
      )}
      </div>
    </Card>
  );
}
