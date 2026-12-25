// Ra đề nhanh: chọn học sinh và nội dung, thầy/cô xem / đổi / sửa từng câu rồi giao ngay trên cùng một trang.
// Hai nguồn câu: "Câu mới" sinh tức thì ngay trên trình duyệt (shared/generator, không dùng AI) và "Ngân hàng" câu đã có.
// Chưa có gì được tạo cho tới khi bấm Giao bài hoặc Chỉ lưu đề; câu mới lúc đó mới vào ngân hàng.
import { lazy, Suspense, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowsClockwise, Lightning, MagicWand, PaperPlaneTilt, PencilSimple, Trash } from '../../components/icons';
import { DEFAULT_POINTS, LEVEL_LABELS, TYPE_LABELS, validateExam, vnDate, type Level, type Question, type QuestionInput, type QuestionType } from '@toan12/shared';
import { GRADES, generateQuestions, subtopicsOf } from '@toan12/shared/generator';
import { api } from '../../lib/api';
import { fmtScore, fmtYmd, fromLocalInput } from '../../lib/format';
import { useUnsavedGuard } from '../../lib/unsaved';
import { Button, Card, Chip, EmptyState, Field, FormErrors, LinkButton, Segmented, Select, TextInput } from '../../components/ui';
import { FILL_SCROLL, NumberStrip, Page, PanelField } from '../../components/layout';
import { QuestionView, TYPE_SHORT } from '../../components/QuestionView';
import { useToast } from '../../components/Toast';
import { SheetTargetBanner, useSheetTarget } from './SessionSheets';
import { AssignFields, StudentPicker, assignedText, defaultAssignOptions, dueError, type AssignOptions } from '../../features/assign/AssignFields';

const QuestionEditDialog = lazy(() => import('../../features/question-editor/QuestionEditDialog'));
const TYPES: QuestionType[] = ['mcq', 'tf', 'short'];
type Source = 'new' | 'bank';
const GEN_TOPICS = new Set(GRADES.flatMap((g) => g.topics));
/** Cấu trúc đề thi tốt nghiệp: 12 + 4 + 6 câu, 10 điểm, 90 phút */
const MOCK = { mcq: '12', tf: '4', short: '6' };
const MAX_NEW = 100;
/** Câu vừa sinh chưa vào ngân hàng nên mang mã tạm */
let serial = 0;
const isNew = (q: Question) => q.id.startsWith('new:');
const asQuestion = (q: QuestionInput): Question => ({ ...q, subtopic: q.subtopic ?? '', id: `new:${++serial}`, createdAt: '', updatedAt: '' });
const asInput = ({ type, content, options, answer, solution, topic, subtopic, level, tags, figures }: Question): QuestionInput => ({ type, content, options, answer, solution, topic, subtopic, level, tags, figures });
const round2 = (n: number) => Math.round(n * 100) / 100;

export default function QuickAssign() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [params] = useSearchParams();
  const [picked, setPicked] = useState<Set<string>>(() => new Set(params.get('student') ? [params.get('student')!] : []));
  const sheet = useSheetTarget();
  const [topic, setTopic] = useState(params.get('topic') ?? '');
  // Chủ đề được gợi ý từ dashboard có thể chỉ có trong ngân hàng
  const [source, setSource] = useState<Source>(() => (!topic || GEN_TOPICS.has(topic) ? 'new' : 'bank'));
  const [subtopic, setSubtopic] = useState('');
  const [level, setLevel] = useState<Level | ''>('');
  const [counts, setCounts] = useState<Record<QuestionType, string>>({ mcq: '6', tf: '2', short: '2' });
  const [items, setItems] = useState<Question[]>([]);
  const [reused, setReused] = useState<Set<string>>(new Set());
  const [title, setTitle] = useState<string | null>(null);
  const [duration, setDuration] = useState('');
  const [opts, setOpts] = useState<AssignOptions>(defaultAssignOptions);
  const [editing, setEditing] = useState<Question | null>(null);
  const [at, setAt] = useState(0);
  const pos = Math.min(at, Math.max(0, items.length - 1));
  const cur = items[pos];
  const guard = useUnsavedGuard(items.length > 0);
  /** Đề đã tạo ở lần bấm trước (giao lỗi vì mạng): lần sau cập nhật đề này, không tạo đề trùng. */
  const examId = useRef<string | null>(null);

  const topics = useQuery({ queryKey: ['question-topics'], queryFn: api.questions.topics });
  const info = topics.data?.topics.find((t) => t.topic === topic);
  const fresh = source === 'new';
  const autoTitle = topic ? `${subtopic || topic}, ${fmtYmd(vnDate())}` : fresh ? `Đề tổng hợp, ${fmtYmd(vnDate())}` : '';
  const name = title ?? autoTitle;
  const n = (t: QuestionType) => Math.max(0, Math.floor(Number(counts[t]) || 0));
  const wanted = TYPES.reduce((s, t) => s + n(t), 0);
  const base = { topic, subtopic, level: level || null, studentIds: [...picked] };

  const make = (want: Record<QuestionType, string>, from: { topic: string; subtopic: string }) => {
    const num = (t: QuestionType) => Math.max(0, Math.floor(Number(want[t]) || 0));
    const list = generateQuestions({ ...from, level: level || null, counts: { mcq: num('mcq'), tf: num('tf'), short: num('short') } });
    setItems(list.map(asQuestion));
    setReused(new Set());
    setAt(0);
    const lack = TYPES.reduce((s, t) => s + num(t), 0) - list.length;
    if (lack > 0) toast.error(`Nội dung này chỉ ra được ${list.length} câu khác nhau. Chọn thêm dạng bài hoặc mức độ để có thêm câu.`);
  };
  const mock = () => {
    setTopic('');
    setSubtopic('');
    setCounts(MOCK);
    setDuration('90');
    make(MOCK, { topic: '', subtopic: '' });
  };
  const changeSource = (s: Source) => {
    setSource(s);
    setSubtopic('');
    if (s === 'new' ? !GEN_TOPICS.has(topic) : !topics.data?.topics.some((t) => t.topic === topic)) setTopic('');
  };
  const swapNew = (q: Question) => {
    const [next] = generateQuestions({ topic: q.topic, subtopic: q.subtopic, level: q.level, counts: { mcq: 0, tf: 0, short: 0, [q.type]: 1 }, exclude: items.map((x) => x.content) });
    if (next) setItems((l) => l.map((x) => (x.id === q.id ? asQuestion(next) : x)));
    else toast.error('Không còn câu nào khác cùng dạng để đổi.');
  };

  const suggest = useMutation({
    mutationFn: () => api.exams.suggest({ ...base, counts: { mcq: n('mcq'), tf: n('tf'), short: n('short') } }),
    onSuccess: (r) => {
      setItems(r.questions);
      setAt(0);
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
      // Câu mới vào ngân hàng trước; đổi mã tạm ngay để lần bấm sau (nếu mất mạng giữa chừng) không lưu trùng
      const added = items.filter(isNew);
      if (added.length) {
        const { created } = await api.questions.bulk(added.map(asInput));
        const real = new Map(added.map((q, i) => [q.id, created[i]!]));
        setItems((l) => l.map((x) => real.get(x.id) ?? x));
        for (const q of v.value.questions) q.questionId = real.get(q.questionId)?.id ?? q.questionId;
      }
      const { exam } = examId.current ? await api.exams.update(examId.current, v.value) : await api.exams.create({ ...v.value, sheet });
      examId.current = exam.id;
      if (assign)
        await api.assignments.create({ examId: exam.id, studentIds: [...picked], kind: opts.kind, oralReview: opts.oralReview, allowPause: opts.allowPause, dueAt: fromLocalInput(opts.due), note: opts.note.trim() || undefined });
      return { assign, id: exam.id };
    },
    onSuccess: ({ assign, id }) => {
      for (const key of ['exams', 'exam', 'assignments', 'overview', 'questions', 'question-topics', 'sessions']) void qc.invalidateQueries({ queryKey: [key] });
      guard.release();
      toast.success(assign ? assignedText(picked.size, opts.due) : 'Đã lưu đề.');
      navigate(sheet ? '/t/sessions' : assign ? '/t/homework' : `/t/exams/${id}`);
    },
  });

  const points = round2(items.reduce((s, q) => s + DEFAULT_POINTS[q.type], 0));
  const blocked = !items.length ? 'Chọn câu cho đề trước.' : !picked.size ? 'Chọn ít nhất một học sinh.' : dueError(opts.due);

  return (
    <Page
      icon={Lightning}
      title="Ra đề nhanh"
      stickyActions
      actions={
        <>
          {blocked && <span className="text-sm text-muted max-lg:basis-full max-lg:text-center max-lg:text-[13px]">{blocked}</span>}
          <Button small variant="secondary" onClick={() => finish.mutate(false)} loading={finish.isPending && !finish.variables} disabled={!items.length || finish.isPending}>
            Chỉ lưu đề
          </Button>
          <Button small onClick={() => finish.mutate(true)} loading={finish.isPending && finish.variables} disabled={!!blocked || finish.isPending}>
            <PaperPlaneTilt size={18} aria-hidden /> Giao bài
          </Button>
        </>
      }
      panel={{
        title: 'Nội dung đề',
        icon: MagicWand,
        open: true,
        children: (
          <>
            <PanelField label="Nguồn câu">
              <Segmented label="Nguồn câu" small value={source} onChange={changeSource} options={[{ value: 'new', label: 'Câu mới' }, { value: 'bank', label: 'Ngân hàng' }]} />
            </PanelField>
            <PanelField label="Chủ đề">
              <Select value={topic} onChange={(e) => { setTopic(e.target.value); setSubtopic(''); }}>
                <option value="">{fresh ? 'Tổng hợp thi tốt nghiệp' : 'Chọn chủ đề'}</option>
                {fresh
                  ? GRADES.map((g) => (
                      <optgroup key={g.grade} label={g.grade}>
                        {g.topics.map((t) => <option key={t} value={t}>{t}</option>)}
                      </optgroup>
                    ))
                  : topics.data?.topics.map((t) => <option key={t.topic} value={t.topic}>{t.topic} ({t.count})</option>)}
              </Select>
            </PanelField>
            <div className="grid grid-cols-2 gap-2 fit:contents">
            <PanelField label="Dạng bài">
              <Select value={subtopic} onChange={(e) => setSubtopic(e.target.value)} disabled={fresh ? !topic : !info?.subtopics.length}>
                <option value="">Mọi dạng</option>
                {fresh ? topic && subtopicsOf(topic).map((s) => <option key={s} value={s}>{s}</option>) : info?.subtopics.map((s) => <option key={s.subtopic} value={s.subtopic}>{s.subtopic} ({s.count})</option>)}
              </Select>
            </PanelField>
            <PanelField label="Mức độ">
              <Select value={level} onChange={(e) => setLevel(e.target.value ? (Number(e.target.value) as Level) : '')}>
                <option value="">Mọi mức độ</option>
                {([1, 2, 3, 4] as Level[]).map((l) => <option key={l} value={l}>{LEVEL_LABELS[l]}</option>)}
              </Select>
            </PanelField>
            </div>
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Số câu">
              <p className="text-xs font-semibold text-muted col-span-3">Số câu</p>
              {TYPES.map((t) => (
                <label key={t} className="grid content-end gap-1 text-sm fit:text-xs">
                  {TYPE_SHORT[t]}
                  <span>
                    <TextInput type="number" min={0} max={50} inputMode="numeric" value={counts[t]} onChange={(e) => setCounts((c) => ({ ...c, [t]: e.target.value }))} className="fit:!min-h-9 fit:!px-2" />
                  </span>
                </label>
              ))}
            </div>
            {fresh ? (
              <>
                <Button small variant={items.length ? 'secondary' : 'primary'} onClick={() => make(counts, { topic, subtopic })} disabled={!wanted || wanted > MAX_NEW}>
                  <MagicWand size={18} aria-hidden /> {items.length ? 'Sinh đề khác' : `Sinh ${wanted} câu mới`}
                </Button>
                <Button small variant="secondary" onClick={mock} title="12 trắc nghiệm, 4 đúng/sai, 6 trả lời ngắn, 90 phút">
                  <Lightning size={18} aria-hidden /> Đề thi thử 22 câu
                </Button>
                <p className="text-xs text-muted">{wanted > MAX_NEW ? `Mỗi đề tối đa ${MAX_NEW} câu mới.` : 'Miễn phí, không dùng AI. Đáp án tính bằng công thức.'}</p>
              </>
            ) : (
              <>
                <Button small variant={items.length ? 'secondary' : 'primary'} onClick={() => suggest.mutate()} loading={suggest.isPending} disabled={!topic || !wanted}>
                  <MagicWand size={18} aria-hidden /> {items.length ? 'Chọn lại câu' : `Gợi ý ${wanted} câu`}
                </Button>
                <p className="text-xs text-muted">{topic ? 'Ưu tiên câu các em được chọn chưa từng làm.' : 'Chọn chủ đề để bắt đầu.'}</p>
              </>
            )}
            <FormErrors error={suggest.error} />
          </>
        ),
      }}
    >
      {sheet && <SheetTargetBanner />}
      <FormErrors error={finish.error} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 fit:min-h-0 fit:flex-1 fit:grid-cols-[minmax(0,1fr)_400px]">
        <Card className="flex min-w-0 flex-col fit:min-h-0">
          {!cur && !fresh && topics.data?.topics.length === 0 ? (
            <EmptyState title="Ngân hàng chưa có câu hỏi" hint="Chuyển sang Câu mới để sinh đề ngay, hoặc nhập đề có sẵn." action={<LinkButton to="/t/import?mode=exam" variant="primary">Nhập cả đề</LinkButton>} />
          ) : !cur ? (
            <EmptyState title="Chưa có câu nào" hint={`Chọn nội dung đề rồi bấm ${fresh ? 'Sinh câu mới' : 'Gợi ý'}. Câu sẽ hiện ở đây để thầy/cô xem, đổi hoặc sửa trước khi giao.`} />
          ) : (
            <>
              <div className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2">
                <NumberStrip at={pos} onAt={setAt} items={items.map((q, i) => ({ key: q.id, label: String(i + 1), tone: 'primary', hint: TYPE_LABELS[q.type].toLowerCase() }))} />
                <span className="text-sm text-muted tnum">
                  {items.length} câu, {fmtScore(points)} điểm
                </span>
              </div>
              <div className="mb-2 flex shrink-0 flex-wrap items-center gap-1.5 border-t border-line pt-2">
                <Chip tone="primary">{TYPE_SHORT[cur.type]}</Chip>
                <Chip>{LEVEL_LABELS[cur.level]}</Chip>
                <Chip>{cur.subtopic || cur.topic}</Chip>
                {reused.has(cur.id) && <Chip tone="warn">Đã giao trước đây</Chip>}
                <div className="ml-auto flex flex-wrap gap-1">
                  <Button small variant="ghost" onClick={() => (isNew(cur) ? swapNew(cur) : swap.mutate(cur))} loading={swap.isPending && swap.variables?.id === cur.id} disabled={swap.isPending} aria-label={`Đổi câu ${pos + 1}`}>
                    <ArrowsClockwise size={18} aria-hidden /> Đổi câu
                  </Button>
                  <Button small variant="ghost" onClick={() => setEditing(cur)} aria-label={`Sửa câu ${pos + 1}`}>
                    <PencilSimple size={18} aria-hidden /> Sửa
                  </Button>
                  <Button small variant="ghost" onClick={() => setItems((l) => l.filter((x) => x.id !== cur.id))} aria-label={`Bỏ câu ${pos + 1}`}>
                    <Trash size={18} aria-hidden /> Bỏ
                  </Button>
                </div>
              </div>
              <div key={cur.id} className={FILL_SCROLL}>
                <QuestionView q={cur} index={pos + 1} answer={cur.answer} hideMeta />
              </div>
            </>
          )}
        </Card>
        <Card className="grid content-start gap-2 short:gap-1 fit:min-h-0 fit:overflow-y-auto">
          <StudentPicker picked={picked} onChange={setPicked} />
          <div className="grid grid-cols-[minmax(0,1fr)_92px] gap-2">
            <Field label="Tên đề">
              <TextInput value={name} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
            </Field>
            <Field label="Số phút">
              <TextInput type="number" min={1} max={300} inputMode="numeric" placeholder="Tự do" title="Để trống nếu không giới hạn" value={duration} onChange={(e) => setDuration(e.target.value)} />
            </Field>
          </div>
          <AssignFields value={opts} onChange={setOpts} />
        </Card>
      </div>
      <Suspense fallback={null}>
        {editing && (
          <QuestionEditDialog
            initial={editing}
            title="Sửa câu hỏi"
            notice={isNew(editing) ? undefined : 'Câu này nằm trong ngân hàng. Sửa ở đây sẽ đổi ở mọi đề có câu này; bài học sinh đã bắt đầu làm vẫn giữ bản cũ.'}
            onClose={() => setEditing(null)}
            onSave={async (input) => {
              if (isNew(editing)) {
                setItems((l) => l.map((x) => (x.id === editing.id ? { ...x, ...input, subtopic: input.subtopic ?? '' } : x)));
                return;
              }
              const { question } = await api.questions.update(editing.id, input);
              setItems((l) => l.map((x) => (x.id === question.id ? question : x)));
              for (const key of ['questions', 'question', 'exam']) void qc.invalidateQueries({ queryKey: [key] });
              toast.success('Đã lưu câu hỏi.');
            }}
          />
        )}
      </Suspense>
      {guard.dialog}
    </Page>
  );
}
