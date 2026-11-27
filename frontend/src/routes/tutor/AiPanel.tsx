// Khung "Sinh bằng AI" (Gemini) trong trang Nhập: câu sinh ra được đưa vào khung xem trước để gia sư kiểm tra.
import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Sparkle, WarningCircle } from '@phosphor-icons/react';
import { LEVEL_LABELS, type Level, type QuestionInput } from '@toan12/shared';
import { api } from '../../lib/api';
import { Button, Card, Field, FormErrors, Select, TextArea, TextInput } from '../../components/ui';

const MAX = 20;

export function AiPanel({ defaultTopic, onGenerated }: { defaultTopic: string; onGenerated: (qs: QuestionInput[], dropped: number) => void }) {
  const status = useQuery({ queryKey: ['ai-status'], queryFn: api.ai.status, staleTime: 30_000 });
  const topics = useQuery({ queryKey: ['question-topics'], queryFn: api.questions.topics });
  const [topic, setTopic] = useState(defaultTopic);
  const [subtopic, setSubtopic] = useState('');
  const [level, setLevel] = useState<Level>(2);
  const [mcq, setMcq] = useState(4);
  const [tf, setTf] = useState(2);
  const [short, setShort] = useState(2);
  const [notes, setNotes] = useState('');
  const total = mcq + tf + short;

  const gen = useMutation({
    mutationFn: () => api.ai.generate({ topic: topic.trim(), subtopic: subtopic.trim(), level, counts: { mcq, tf, short }, notes: notes.trim() }),
    onSuccess: (r) => {
      onGenerated(r.questions, r.dropped);
      void status.refetch();
    },
    onError: () => void status.refetch(),
  });

  const s = status.data;
  const left = s ? Math.max(0, s.limit - s.used) : null;
  const count = (label: string, v: number, set: (n: number) => void) => (
    <Field label={label}>
      <TextInput type="number" inputMode="numeric" min={0} max={MAX} value={v} onChange={(e) => set(Math.max(0, Math.min(MAX, Math.floor(Number(e.target.value) || 0))))} />
    </Field>
  );

  if (s && !s.configured)
    return (
      <Card className="grid gap-2">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Sparkle size={22} weight="fill" className="text-primary" aria-hidden /> Sinh câu hỏi bằng AI
        </h2>
        <p>Chưa bật: cần khoá Gemini (miễn phí tại Google AI Studio). Chạy lệnh sau trong thư mục backend rồi deploy lại:</p>
        <code className="rounded-lg bg-bg px-3 py-2 font-mono text-sm">npx wrangler secret put GEMINI_API_KEY</code>
      </Card>
    );

  return (
    <Card className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Sparkle size={22} weight="fill" className="text-primary" aria-hidden /> Sinh câu hỏi bằng AI
        </h2>
        {s && (
          <span className="text-sm text-muted tnum">
            {s.model}, còn {left}/{s.limit} lượt hôm nay
          </span>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Chủ đề">
          <TextInput list="ai-topic-list" value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={120} placeholder="Ví dụ: Phương trình mặt cầu" />
          <datalist id="ai-topic-list">
            {topics.data?.topics.map((t) => <option key={t.topic} value={t.topic} />)}
          </datalist>
        </Field>
        <Field label="Dạng bài (không bắt buộc)">
          <TextInput list="ai-sub-list" value={subtopic} onChange={(e) => setSubtopic(e.target.value)} maxLength={120} placeholder="Ví dụ: Tìm tâm và bán kính" />
          <datalist id="ai-sub-list">
            {topics.data?.topics.find((t) => t.topic === topic.trim())?.subtopics.map((st) => <option key={st.subtopic} value={st.subtopic} />)}
          </datalist>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {count('Trắc nghiệm', mcq, setMcq)}
        {count('Đúng/sai', tf, setTf)}
        {count('Trả lời ngắn', short, setShort)}
        <Field label="Mức độ">
          <Select value={level} onChange={(e) => setLevel(Number(e.target.value) as Level)}>
            {([1, 2, 3, 4] as Level[]).map((l) => (
              <option key={l} value={l}>
                {LEVEL_LABELS[l]}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Yêu cầu thêm (không bắt buộc)">
        <TextArea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} placeholder="Ví dụ: có 1 câu bài toán thực tế; tránh số quá lẻ" />
      </Field>
      <p className="flex gap-2 text-sm text-warn">
        <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" aria-hidden />
        AI có thể ra đáp án sai. Câu sinh ra chưa được lưu: thầy/cô đọc lại từng câu, sửa nếu cần rồi mới lưu.
      </p>
      {gen.error && <FormErrors error={gen.error} />}
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => gen.mutate()} loading={gen.isPending} disabled={!topic.trim() || total < 1 || total > MAX || left === 0}>
          <Sparkle size={18} aria-hidden /> Sinh {total} câu
        </Button>
        {total > MAX && <span className="text-sm text-bad">Mỗi lần tối đa {MAX} câu.</span>}
        {gen.isPending && <span className="text-sm text-muted">AI đang soạn, thường mất 20 đến 60 giây...</span>}
      </div>
    </Card>
  );
}
