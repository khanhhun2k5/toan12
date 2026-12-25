// Ra đề nhanh: chọn học sinh và nội dung, hệ thống gợi ý câu, thầy/cô xem / đổi / sửa từng câu rồi giao ngay
// trên cùng một trang. Chưa có gì được tạo cho tới khi bấm Giao bài hoặc Chỉ lưu đề.
import { lazy, Suspense, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowsClockwise, MagicWand, PaperPlaneTilt, PencilSimple, Trash } from '@phosphor-icons/react';
import { DEFAULT_POINTS, LEVEL_LABELS, TYPE_LABELS, validateExam, type Level, type Question, type QuestionType } from '@toan12/shared';
import { api } from '../../lib/api';
import { fmtScore, fromLocalInput } from '../../lib/format';
import { useUnsavedGuard } from '../../lib/unsaved';
import { Button, Card, Chip, EmptyState, Field, FormErrors, LinkButton, PageHeader, Select, TextInput } from '../../components/ui';
import { QuestionView } from '../../components/QuestionView';
import { useToast } from '../../components/Toast';
import { AssignFields, StudentPicker, defaultAssignOptions, dueError, type AssignOptions } from '../../features/assign/AssignFields';

const QuestionEditDialog = lazy(() => import('../../features/question-editor/QuestionEditDialog'));
const TYPES: QuestionType[] = ['mcq', 'tf', 'short'];
const round2 = (n: number) => Math.round(n * 100) / 100;

export default function QuickAssign() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [params] = useSearchParams();
  const [picked, setPicked] = useState<Set<string>>(() => new Set(params.get('student') ? [params.get('student')!] : []));
  const [topic, setTopic] = useState('');
  const [subtopic, setSubtopic] = useState('');
  const [level, setLevel] = useState<Level | ''>('');
  const [counts, setCounts] = useState<Record<QuestionType, string>>({ mcq: '6', tf: '2', short: '2' });
  const [items, setItems] = useState<Question[]>([]);
  const [reused, setReused] = useState<Set<string>>(new Set());
  const [title, setTitle] = useState<string | null>(null);
  const [duration, setDuration] = useState('');
  const [opts, setOpts] = useState<AssignOptions>(defaultAssignOptions);
  const [editing, setEditing] = useState<Question | null>(null);
  const guard = useUnsavedGuard(items.length > 0);
  /** Đề đã tạo ở lần bấm trước (giao lỗi vì mạng): lần sau cập nhật đề này, không tạo đề trùng. */
  const examId = useRef<string | null>(null);

  const topics = useQuery({ queryKey: ['question-topics'], queryFn: api.questions.topics });
  const info = topics.data?.topics.find((t) => t.topic === topic);
  const autoTitle = topic ? `${subtopic || topic}, ${new Date().toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}` : '';
  const name = title ?? autoTitle;
  const n = (t: QuestionType) => Math.max(0, Math.floor(Number(counts[t]) || 0));
  const wanted = TYPES.reduce((s, t) => s + n(t), 0);
  const base = { topic, subtopic, level: level || null, studentIds: [...picked] };

  const suggest = useMutation({
    mutationFn: () => api.exams.suggest({ ...base, counts: { mcq: n('mcq'), tf: n('tf'), short: n('short') } }),
    onSuccess: (r) => {
      setItems(r.questions);
      setReused(new Set(r.reusedIds));
      const short = TYPES.filter((t) => (r.shortage[t] ?? 0) > 0).map((t) => `${r.shortage[t]} câu ${TYPE_LABELS[t].toLowerCase()}`);
      if (short.length) toast.error(`Ngân hàng còn thiếu ${short.join(', ')} cho nội dung này.`);
    },
  });
  const swap = useMutation({
    mutationFn: async (q: Question) => {
      const counts = { mcq: 0, tf: 0, short: 0, [q.type]: 1 };
      return { old: q, r: await api.exams.suggest({ ...base, counts, exclude: items.map((x) => x.id) }) };
    },
    onSuccess: ({ old, r }) => {
      const next = r.questions[0];
      if (!next) return;
      setItems((l) => l.map((x) => (x.id === old.id ? next : x)));
      if (r.reusedIds.length) setReused((s) => new Set([...s, ...r.reusedIds]));
    },
    onError: () => toast.error('Ngân hàng không còn câu nào khác cùng dạng để đổi.'),
  });

  const finish = useMutation({
    mutationFn: async (assign: boolean) => {
      const v = validateExam({
        title: name,
        description: '',
        durationMin: duration.trim() === '' ? null : Number(duration),
        questions: items.map((q) => ({ questionId: q.id, points: DEFAULT_POINTS[q.type] })),
      });
      if (!v.ok) throw Object.assign(new Error('Đề chưa hợp lệ.'), { errors: v.errors });
      const { exam } = examId.current ? await api.exams.update(examId.current, v.value) : await api.exams.create(v.value);
      examId.current = exam.id;
      if (assign)
        await api.assignments.create({ examId: exam.id, studentIds: [...picked], kind: opts.kind, oralReview: opts.oralReview, allowPause: opts.allowPause, dueAt: fromLocalInput(opts.due), note: opts.note.trim() || undefined });
      return { assign, id: exam.id };
    },
    onSuccess: ({ assign, id }) => {
      for (const key of ['exams', 'exam', 'assignments', 'overview', 'questions']) void qc.invalidateQueries({ queryKey: [key] });
      guard.release();
      toast.success(assign ? `Đã giao bài cho ${picked.size} học sinh.` : 'Đã lưu đề.');
      navigate(assign ? '/t/homework' : `/t/exams/${id}`);
    },
  });

  const points = round2(items.reduce((s, q) => s + DEFAULT_POINTS[q.type], 0));
  const blocked = !items.length ? 'Chọn câu cho đề trước.' : !picked.size ? 'Chọn ít nhất một học sinh.' : dueError(opts.due);

  return (
    <div>
      <PageHeader title="Ra đề nhanh" subtitle="Chọn học sinh và nội dung, xem lại câu rồi giao ngay trên trang này." />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="grid min-w-0 gap-5">
          <Card className="grid gap-4">
            <h2 className="text-lg font-semibold">1. Nội dung</h2>
            {topics.data && topics.data.topics.length === 0 ? (
              <EmptyState title="Ngân hàng chưa có câu hỏi" hint="Nhập đề có sẵn hoặc soạn vài câu trước, sau đó quay lại đây." action={<LinkButton to="/t/import?mode=exam" variant="primary">Nhập cả đề</LinkButton>} />
            ) : (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Chủ đề">
                    <Select value={topic} onChange={(e) => { setTopic(e.target.value); setSubtopic(''); }}>
                      <option value="">Chọn chủ đề</option>
                      {topics.data?.topics.map((t) => <option key={t.topic} value={t.topic}>{t.topic} ({t.count})</option>)}
                    </Select>
                  </Field>
                  <Field label="Dạng bài">
                    <Select value={subtopic} onChange={(e) => setSubtopic(e.target.value)} disabled={!info?.subtopics.length}>
                      <option value="">Mọi dạng</option>
                      {info?.subtopics.map((s) => <option key={s.subtopic} value={s.subtopic}>{s.subtopic} ({s.count})</option>)}
                    </Select>
                  </Field>
                  <Field label="Mức độ">
                    <Select value={level} onChange={(e) => setLevel(e.target.value ? (Number(e.target.value) as Level) : '')}>
                      <option value="">Mọi mức độ</option>
                      {([1, 2, 3, 4] as Level[]).map((l) => <option key={l} value={l}>{LEVEL_LABELS[l]}</option>)}
                    </Select>
                  </Field>
                </div>
                <div className="grid grid-cols-3 gap-3 sm:max-w-lg">
                  {TYPES.map((t) => (
                    <Field key={t} label={TYPE_LABELS[t]}>
                      <TextInput type="number" min={0} max={50} inputMode="numeric" value={counts[t]} onChange={(e) => setCounts((c) => ({ ...c, [t]: e.target.value }))} />
                    </Field>
                  ))}
                </div>
                <FormErrors error={suggest.error} />
                <div className="flex flex-wrap items-center gap-3">
                  <Button variant={items.length ? 'secondary' : 'primary'} onClick={() => suggest.mutate()} loading={suggest.isPending} disabled={!topic || !wanted}>
                    <MagicWand size={20} aria-hidden /> {items.length ? 'Chọn lại toàn bộ câu' : `Gợi ý ${wanted} câu`}
                  </Button>
                  <p className="text-sm text-muted">{topic ? 'Ưu tiên câu các em được chọn chưa từng làm.' : 'Chọn chủ đề để bắt đầu.'}</p>
                </div>
              </>
            )}
          </Card>

          <section aria-labelledby="review" className="grid gap-3">
            <h2 id="review" className="text-lg font-semibold">
              2. Xem lại câu {items.length > 0 && <span className="text-base font-normal text-muted tnum">({items.length} câu, {fmtScore(points)} điểm)</span>}
            </h2>
            {items.length === 0 && <EmptyState title="Chưa có câu nào" hint="Các câu được gợi ý sẽ hiện ở đây để thầy/cô xem, đổi hoặc sửa trước khi giao." />}
            <ol className="grid gap-3">
              {items.map((q, i) => (
                <li key={q.id}>
                  <Card raised={false}>
                    <div className="mb-2 flex flex-wrap items-center gap-1.5">
                      <Chip tone="primary">{TYPE_LABELS[q.type]}</Chip>
                      <Chip>{LEVEL_LABELS[q.level]}</Chip>
                      {reused.has(q.id) && <Chip tone="warn">Đã giao trước đây</Chip>}
                      <div className="ml-auto flex flex-wrap gap-1">
                        <Button small variant="ghost" onClick={() => swap.mutate(q)} loading={swap.isPending && swap.variables?.id === q.id} disabled={swap.isPending} aria-label={`Đổi câu ${i + 1}`}>
                          <ArrowsClockwise size={18} aria-hidden /> Đổi câu
                        </Button>
                        <Button small variant="ghost" onClick={() => setEditing(q)} aria-label={`Sửa câu ${i + 1}`}>
                          <PencilSimple size={18} aria-hidden /> Sửa
                        </Button>
                        <Button small variant="ghost" onClick={() => setItems((l) => l.filter((x) => x.id !== q.id))} aria-label={`Bỏ câu ${i + 1}`}>
                          <Trash size={18} aria-hidden /> Bỏ
                        </Button>
                      </div>
                    </div>
                    <QuestionView q={q} index={i + 1} answer={q.answer} hideMeta />
                  </Card>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <Card className="grid gap-4 lg:sticky lg:top-20">
          <h2 className="text-lg font-semibold">3. Giao bài</h2>
          <StudentPicker picked={picked} onChange={setPicked} />
          <Field label="Tên đề">
            <TextInput value={name} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
          </Field>
          <Field label="Thời gian làm bài (phút)" hint="Để trống nếu không giới hạn.">
            <TextInput type="number" min={1} max={300} inputMode="numeric" value={duration} onChange={(e) => setDuration(e.target.value)} className="max-w-40" />
          </Field>
          <AssignFields value={opts} onChange={setOpts} />
          <FormErrors error={finish.error} />
          {blocked && <p className="text-sm text-muted">{blocked}</p>}
          <div className="grid gap-2">
            <Button onClick={() => finish.mutate(true)} loading={finish.isPending && finish.variables} disabled={!!blocked || finish.isPending}>
              <PaperPlaneTilt size={20} aria-hidden /> Giao bài
            </Button>
            <Button variant="secondary" onClick={() => finish.mutate(false)} loading={finish.isPending && !finish.variables} disabled={!items.length || finish.isPending}>
              Chỉ lưu đề, giao sau
            </Button>
          </div>
        </Card>
      </div>
      <Suspense fallback={null}>
        {editing && (
          <QuestionEditDialog
            initial={editing}
            title="Sửa câu hỏi"
            notice="Câu này nằm trong ngân hàng. Sửa ở đây sẽ đổi ở mọi đề có câu này; bài học sinh đã bắt đầu làm vẫn giữ bản cũ."
            onClose={() => setEditing(null)}
            onSave={async (input) => {
              const { question } = await api.questions.update(editing.id, input);
              setItems((l) => l.map((x) => (x.id === question.id ? question : x)));
              for (const key of ['questions', 'question', 'exam']) void qc.invalidateQueries({ queryKey: [key] });
              toast.success('Đã lưu câu hỏi.');
            }}
          />
        )}
      </Suspense>
      {guard.dialog}
    </div>
  );
}
