// Ra đề nhanh: chọn học sinh và nội dung, gia sư xem / đổi / sửa từng câu rồi giao ngay trên cùng một trang.
// Hai nguồn câu: "Câu mới" sinh tức thì ngay trên trình duyệt (shared/generator, không dùng AI) và "Ngân hàng" câu đã có.
// Chưa có gì được tạo cho tới khi bấm Giao bài hoặc Chỉ lưu đề; câu mới lúc đó mới vào ngân hàng.
import { lazy, Suspense, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowsClockwise, Lightning, MagicWand, PaperPlaneTilt, PencilSimple, Trash } from '../../components/icons';
import { DEFAULT_POINTS, LEVEL_LABELS, TYPE_LABELS, validateExam, vnDate, type Level, type Question, type QuestionInput, type QuestionType, t } from '@toan12/shared';
import { GRADES, generateQuestions, subtopicsOf } from '@toan12/shared/generator';
import { api } from '../../lib/api';
import { fmtScore, fmtYmd, fromLocalInput } from '../../lib/format';
import { useUnsavedGuard } from '../../lib/unsaved';
import { Button, Card, Chip, EmptyState, Field, FormErrors, LinkButton, Segmented, Select, TextInput } from '../../components/ui';
import { NumberStrip, Page, ScrollItems, ScrollMore, scrollToItem } from '../../components/layout';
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
  const autoTitle = topic ? `${t(subtopic || topic)}, ${fmtYmd(vnDate())}` : fresh ? t('Đề tổng hợp, {0}', fmtYmd(vnDate())) : '';
  const name = title ?? autoTitle;
  const n = (t: QuestionType) => Math.max(0, Math.floor(Number(counts[t]) || 0));
  const wanted = TYPES.reduce((s, t) => s + n(t), 0);
  const base = { topic, subtopic, level: level || null, studentIds: [...picked] };

  const make = (want: Record<QuestionType, string>, from: { topic: string; subtopic: string }) => {
    const num = (t: QuestionType) => Math.max(0, Math.floor(Number(want[t]) || 0));
    const list = generateQuestions({ ...from, level: level || null, counts: { mcq: num('mcq'), tf: num('tf'), short: num('short') } });
    const old = items;
    const oldReused = reused;
    setItems(list.map(asQuestion));
    if (old.length)
      toast.success(t('Đã thay {0} câu cũ bằng đề mới.', old.length), () => {
        setItems(old);
        setReused(oldReused);
      });
    setReused(new Set());
    setAt(0);
    requestAnimationFrame(() => scrollToItem(0));
    const lack = TYPES.reduce((s, t) => s + num(t), 0) - list.length;
    if (lack > 0) toast.error(t('Nội dung này chỉ ra được {0} câu khác nhau. Chọn thêm dạng bài hoặc mức độ để có thêm câu.', list.length));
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
  const drop = (q: Question, i: number) => {
    setItems((l) => l.filter((x) => x.id !== q.id));
    toast.success(t('Đã bỏ câu {0}.', i + 1), () => setItems((l) => (l.some((x) => x.id === q.id) ? l : [...l.slice(0, i), q, ...l.slice(i)])));
  };
  const swapNew = (q: Question) => {
    const [next] = generateQuestions({ topic: q.topic, subtopic: q.subtopic, level: q.level, counts: { mcq: 0, tf: 0, short: 0, [q.type]: 1 }, exclude: items.map((x) => x.content) });
    if (next) setItems((l) => l.map((x) => (x.id === q.id ? asQuestion(next) : x)));
    else toast.error(t('Không còn câu nào khác cùng dạng để đổi.'));
  };

  const suggest = useMutation({
    mutationFn: () => api.exams.suggest({ ...base, counts: { mcq: n('mcq'), tf: n('tf'), short: n('short') } }),
    onSuccess: (r) => {
      setItems(r.questions);
      setAt(0);
      requestAnimationFrame(() => scrollToItem(0));
      setReused(new Set(r.reusedIds));
      const short = TYPES.filter((ty) => (r.shortage[ty] ?? 0) > 0).map((ty) => t('{0} câu {1}', r.shortage[ty], TYPE_LABELS[ty].toLowerCase()));
      if (short.length) toast.error(t('Ngân hàng còn thiếu {0} cho nội dung này.', short.join(', ')));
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
    onError: () => toast.error(t('Ngân hàng không còn câu nào khác cùng dạng để đổi.')),
  });

  const finish = useMutation({
    mutationFn: async (assign: boolean) => {
      const v = validateExam({
        title: name,
        description: '',
        durationMin: duration.trim() === '' ? null : Number(duration),
        questions: items.map((q) => ({ questionId: q.id, points: DEFAULT_POINTS[q.type] })),
      });
      if (!v.ok) throw Object.assign(new Error(t('Đề chưa hợp lệ.')), { errors: v.errors });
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
      toast.success(assign ? assignedText(picked.size, opts.due) : t('Đã lưu đề.'));
      navigate(sheet ? '/t/sessions' : assign ? '/t/homework' : `/t/exams/${id}`);
    },
  });

  const points = round2(items.reduce((s, q) => s + DEFAULT_POINTS[q.type], 0));
  const blocked = !items.length ? t('Chọn câu cho đề trước.') : !picked.size ? t('Chọn ít nhất một học sinh.') : dueError(opts.due);

  return (
    <Page
      icon={Lightning}
      title={t('Ra đề nhanh')}
      stickyActions
      actions={
        <>
          {blocked && <span className="text-sm text-muted max-lg:basis-full max-lg:text-center max-lg:text-sm">{blocked}</span>}
          <Button small variant="secondary" onClick={() => finish.mutate(false)} loading={finish.isPending && !finish.variables} disabled={!items.length || finish.isPending}>
            {t('Chỉ lưu đề')}
          </Button>
          <Button small onClick={() => finish.mutate(true)} loading={finish.isPending && finish.variables} disabled={!!blocked || finish.isPending}>
            <PaperPlaneTilt size={18} aria-hidden />{t(' Giao bài')}
          </Button>
        </>
      }
    >
      {sheet && <SheetTargetBanner />}
      <FormErrors error={finish.error} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 fit:min-h-0 fit:flex-1 fit:grid-cols-[minmax(0,1fr)_360px] min-[1240px]:fit:grid-cols-[minmax(0,1fr)_292px_352px]">
        <Card className="flex min-w-0 flex-col fit:min-h-0">
          {!cur && !fresh && topics.data?.topics.length === 0 ? (
            <EmptyState title={t('Ngân hàng chưa có câu hỏi')} hint={t('Chuyển sang Câu mới để sinh đề ngay, hoặc nhập đề có sẵn.')} action={<LinkButton to="/t/import?mode=exam" variant="primary">{t('Nhập cả đề')}</LinkButton>} />
          ) : !cur ? (
            <EmptyState title={t('Chưa có câu nào')} hint={t('Chọn nội dung đề rồi bấm {0}. Câu sẽ hiện ở đây để gia sư xem, đổi hoặc sửa trước khi giao.', fresh ? t('Sinh câu mới') : t('Gợi ý'))} />
          ) : (
            <>
              <div className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2">
                <NumberStrip at={pos} onAt={(i) => { setAt(i); scrollToItem(i); }} items={items.map((q, i) => ({ key: q.id, label: String(i + 1), tone: 'primary', hint: TYPE_LABELS[q.type].toLowerCase() }))} />
                <span className="text-sm text-muted tnum">
                  {t('{0} câu, {1} điểm', items.length, fmtScore(points))}
                </span>
              </div>
              <ScrollItems count={items.length} onAt={setAt}>
                {(i) => {
                  const q = items[i]!;
                  return (
                    <>
                      <div className="mb-2 flex shrink-0 flex-wrap items-center gap-1.5">
                        <Chip tone="primary">{TYPE_SHORT[q.type]}</Chip>
                        <Chip>{LEVEL_LABELS[q.level]}</Chip>
                        <Chip>{t(q.subtopic || q.topic)}</Chip>
                        {reused.has(q.id) && <Chip tone="warn">{t('Đã giao trước đây')}</Chip>}
                        <div className="ml-auto flex flex-wrap gap-1">
                          <Button small variant="ghost" onClick={() => (isNew(q) ? swapNew(q) : swap.mutate(q))} loading={swap.isPending && swap.variables?.id === q.id} disabled={swap.isPending} aria-label={t('Đổi câu {0}', i + 1)}>
                            <ArrowsClockwise size={18} aria-hidden />{t(' Đổi câu')}
                          </Button>
                          <Button small variant="ghost" onClick={() => setEditing(q)} aria-label={t('Sửa câu {0}', i + 1)}>
                            <PencilSimple size={18} aria-hidden />{t(' Sửa')}
                          </Button>
                          <Button small variant="ghost" onClick={() => drop(q, i)} aria-label={t('Bỏ câu {0}', i + 1)}>
                            <Trash size={18} aria-hidden />{t(' Bỏ')}
                          </Button>
                        </div>
                      </div>
                      <QuestionView q={q} index={i + 1} answer={q.answer} hideMeta />
                    </>
                  );
                }}
              </ScrollItems>
            </>
          )}
        </Card>
        {/* Màn hình vừa: hai thẻ chồng nhau và cuộn chung; đủ rộng thì đứng cạnh nhau, không phải cuộn */}
        <div className="contents fit:grid fit:min-h-0 fit:content-start fit:gap-3 fit:overflow-y-auto min-[1240px]:fit:contents">
        <Card className="grid content-start gap-2.5 phone:order-first min-[1240px]:fit:min-h-0 min-[1240px]:fit:overflow-y-auto">
          <h2 className="font-semibold">{t('Nội dung đề')}</h2>
          <Field label={t('Nguồn câu')} group>
            <Segmented label={t('Nguồn câu')} small value={source} onChange={changeSource} options={[{ value: 'new', label: t('Câu mới') }, { value: 'bank', label: t('Ngân hàng') }]} />
          </Field>
          <Field label={t('Chủ đề')}>
            <Select value={topic} onChange={(e) => { setTopic(e.target.value); setSubtopic(''); }}>
              <option value="">{fresh ? t('Tổng hợp thi tốt nghiệp') : t('Chọn chủ đề')}</option>
              {fresh
                ? GRADES.map((g) => (
                    <optgroup key={g.grade} label={t(g.grade)}>
                      {g.topics.map((x) => <option key={x} value={x}>{t(x)}</option>)}
                    </optgroup>
                  ))
                : topics.data?.topics.map((x) => <option key={x.topic} value={x.topic}>{t(x.topic)} ({x.count})</option>)}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-2">
          <Field label={t('Dạng bài')}>
            <Select className="fit:!pl-2.5 fit:!pr-1" value={subtopic} onChange={(e) => setSubtopic(e.target.value)} disabled={fresh ? !topic : !info?.subtopics.length}>
              <option value="">{t('Mọi dạng')}</option>
              {fresh ? topic && subtopicsOf(topic).map((s) => <option key={s} value={s}>{t(s)}</option>) : info?.subtopics.map((s) => <option key={s.subtopic} value={s.subtopic}>{t(s.subtopic)} ({s.count})</option>)}
            </Select>
          </Field>
          <Field label={t('Mức độ')}>
            <Select className="fit:!pl-2.5 fit:!pr-1" value={level} onChange={(e) => setLevel(e.target.value ? (Number(e.target.value) as Level) : '')}>
              <option value="">{t('Mọi mức độ')}</option>
              {([1, 2, 3, 4] as Level[]).map((l) => <option key={l} value={l}>{LEVEL_LABELS[l]}</option>)}
            </Select>
          </Field>
          </div>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label={t('Số câu')}>
            <p className="text-xs font-semibold text-muted col-span-3">{t('Số câu')}</p>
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
                <MagicWand size={18} aria-hidden /> {items.length ? t('Sinh đề khác') : t('Sinh {0} câu mới', wanted)}
              </Button>
              <Button small variant="secondary" onClick={mock} title={t('12 trắc nghiệm, 4 đúng/sai, 6 trả lời ngắn, 90 phút')}>
                <Lightning size={18} aria-hidden />{t(' Đề thi thử 22 câu')}
              </Button>
              <p className="text-xs text-muted">{wanted > MAX_NEW ? t('Mỗi đề tối đa {0} câu mới.', MAX_NEW) : t('Miễn phí, không dùng AI. Đáp án tính bằng công thức.')}</p>
            </>
          ) : (
            <>
              <Button small variant={items.length ? 'secondary' : 'primary'} onClick={() => suggest.mutate()} loading={suggest.isPending} disabled={!topic || !wanted}>
                <MagicWand size={18} aria-hidden /> {items.length ? t('Chọn lại câu') : t('Gợi ý {0} câu', wanted)}
              </Button>
              <p className="text-xs text-muted">{topic ? t('Ưu tiên câu các em được chọn chưa từng làm.') : t('Chọn chủ đề để bắt đầu.')}</p>
            </>
          )}
          <FormErrors error={suggest.error} />
          <ScrollMore />
        </Card>
        <Card className="grid content-start gap-2 short:gap-1 min-[1240px]:fit:min-h-0 min-[1240px]:fit:overflow-y-auto">
          <h2 className="font-semibold">{t('Giao bài')}</h2>
          <StudentPicker picked={picked} onChange={setPicked} />
          <div className="grid grid-cols-[minmax(0,1fr)_92px] gap-2">
            <Field label={t('Tên đề')}>
              <TextInput value={name} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
            </Field>
            <Field label={t('Số phút')}>
              <TextInput type="number" min={1} max={300} inputMode="numeric" placeholder={t('Tự do')} title={t('Để trống nếu không giới hạn')} value={duration} onChange={(e) => setDuration(e.target.value)} />
            </Field>
          </div>
          <AssignFields value={opts} onChange={setOpts} />
          <ScrollMore />
        </Card>
        <ScrollMore className="min-[1240px]:fit:hidden" />
        </div>
      </div>
      <Suspense fallback={null}>
        {editing && (
          <QuestionEditDialog
            initial={editing}
            title={t('Sửa câu hỏi')}
            notice={isNew(editing) ? undefined : t('Câu này nằm trong ngân hàng. Sửa ở đây sẽ đổi ở mọi đề có câu này; bài học sinh đã bắt đầu làm vẫn giữ bản cũ.')}
            onClose={() => setEditing(null)}
            onSave={async (input) => {
              if (isNew(editing)) {
                setItems((l) => l.map((x) => (x.id === editing.id ? { ...x, ...input, subtopic: input.subtopic ?? '' } : x)));
                return;
              }
              const { question } = await api.questions.update(editing.id, input);
              setItems((l) => l.map((x) => (x.id === question.id ? question : x)));
              for (const key of ['questions', 'question', 'exam']) void qc.invalidateQueries({ queryKey: [key] });
              toast.success(t('Đã lưu câu hỏi.'));
            }}
          />
        )}
      </Suspense>
      {guard.dialog}
    </Page>
  );
}
