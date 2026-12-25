// Khung "Prompt mẫu" trong trang Nhập: soạn câu prompt để thầy/cô dán vào AI bên ngoài, rồi dán mã LaTeX nhận được vào ô bên trái.
import { useId, useState } from 'react';
import { LEVEL_LABELS, t, type Level, type QuestionType } from '@toan12/shared';
import { GRADES, subtopicsOf } from '@toan12/shared/generator';
import { DEFAULT_COUNTS, buildPrompt } from '@toan12/shared/prompts';
import { CheckCircle, Copy } from '../../components/icons';
import { Button, Field, Segmented, Select, TextArea, TextInput } from '../../components/ui';
import { useCopy } from '../../lib/hooks';

const MAX = 30;

export function PromptPanel({ initialKind }: { initialKind: 'exam' | 'question' }) {
  const [kind, setKind] = useState(initialKind);
  const [topic, setTopic] = useState('');
  const [subtopic, setSubtopic] = useState('');
  const [level, setLevel] = useState<Level | 0>(0);
  const [type, setType] = useState<QuestionType>('mcq');
  const [counts, setCounts] = useState(DEFAULT_COUNTS);
  const [notes, setNotes] = useState('');
  const { copied, copy } = useCopy();
  const topics = useId();
  const forms = useId();
  const empty = kind === 'exam' && counts.mcq + counts.tf + counts.short === 0;
  const prompt = empty ? '' : buildPrompt({ kind, topic, subtopic, level: level || null, type, counts, notes });

  const count = (k: QuestionType, label: string) => (
    <Field label={label}>
      <TextInput type="number" inputMode="numeric" min={0} max={MAX} value={counts[k]} onChange={(e) => setCounts((c) => ({ ...c, [k]: Math.max(0, Math.min(MAX, Math.floor(Number(e.target.value) || 0))) }))} />
    </Field>
  );

  return (
    <div className="grid grid-cols-1 gap-3">
      <p className="text-sm text-muted">{t('Sao chép câu prompt, gửi cho ChatGPT, Gemini hoặc Claude, rồi dán mã LaTeX nhận được vào ô Mã LaTeX và bấm Phân tích.')}</p>
      <div>
        <Segmented label={t('Sinh cả đề hay một câu')} small value={kind} onChange={setKind} options={[{ value: 'exam', label: t('Cả đề') }, { value: 'question', label: t('Một câu') }]} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t('Chủ đề')}>
          <TextInput list={topics} value={topic} onChange={(e) => { setTopic(e.target.value); setSubtopic(''); }} maxLength={120} placeholder={t('Để trống: tổng hợp lớp 12')} />
          <datalist id={topics}>{GRADES.flatMap((g) => g.topics).map((x) => <option key={x} value={x} />)}</datalist>
        </Field>
        <Field label={t('Dạng bài (không bắt buộc)')}>
          <TextInput list={forms} value={subtopic} onChange={(e) => setSubtopic(e.target.value)} maxLength={120} />
          <datalist id={forms}>{subtopicsOf(topic.trim()).map((x) => <option key={x} value={x} />)}</datalist>
        </Field>
      </div>
      <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-4">
        {kind === 'exam' ? (
          <>
            {count('mcq', t('Trắc nghiệm'))}
            {count('tf', t('Đúng/sai'))}
            {count('short', t('Trả lời ngắn'))}
          </>
        ) : (
          <Field label={t('Dạng câu')} className="sm:col-span-2">
            <Select value={type} onChange={(e) => setType(e.target.value as QuestionType)}>
              <option value="mcq">{t('Trắc nghiệm')}</option>
              <option value="tf">{t('Đúng/sai')}</option>
              <option value="short">{t('Trả lời ngắn')}</option>
            </Select>
          </Field>
        )}
        <Field label={t('Mức độ')} className={kind === 'question' ? 'sm:col-span-2' : undefined}>
          <Select value={level} onChange={(e) => setLevel(Number(e.target.value) as Level | 0)}>
            <option value={0}>{t('Tự động')}</option>
            {([1, 2, 3, 4] as Level[]).map((l) => (
              <option key={l} value={l}>
                {LEVEL_LABELS[l]}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label={t('Yêu cầu thêm (không bắt buộc)')}>
        <TextInput value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} placeholder={t('Ví dụ: có 1 câu bài toán thực tế; tránh số quá lẻ')} />
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => void copy(prompt)} disabled={empty}>
          {copied ? <CheckCircle size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
          {copied ? t('Đã sao chép') : t('Sao chép prompt')}
        </Button>
        <span className="text-sm text-warn">{t('AI có thể ra đáp án sai, thầy/cô kiểm tra từng câu trước khi lưu.')}</span>
      </div>
      <TextArea aria-label={t('Nội dung prompt')} rows={12} readOnly value={prompt} className="font-mono !text-xs" spellCheck={false} />
    </div>
  );
}
