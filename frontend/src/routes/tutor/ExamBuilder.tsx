// Soạn đề: trái là ngân hàng câu, phải là đề hiện tại (kéo thả hoặc nút lên/xuống, ô điểm từng câu).
import { lazy, Suspense, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, DotsSixVertical, MagnifyingGlass, PaperPlaneTilt, PencilSimple, Plus, Presentation, X } from '@phosphor-icons/react';
import { DEFAULT_POINTS, TYPE_LABELS, validateExam, type Exam, type Question, type QuestionType } from '@toan12/shared';
import { api } from '../../lib/api';
import { fmtScore } from '../../lib/format';
import { useDebounced } from '../../lib/hooks';
import { useUnsavedGuard } from '../../lib/unsaved';
import { Async, Button, Card, Chip, EmptyState, Field, FilterChip, FormErrors, IconButton, LinkButton, ListSkeleton, PageHeader, PageSkeleton, Pagination, Select, TextArea, TextInput, cx } from '../../components/ui';
import { MathText } from '../../components/MathText';
import { useToast } from '../../components/Toast';
import { AssignDialog } from './AssignDialog';
import { SheetTargetBanner, useSheetTarget } from './SessionSheets';

const QuestionEditDialog = lazy(() => import('../../features/question-editor/QuestionEditDialog'));

interface Item {
  question: Question;
  points: number;
}

export default function ExamBuilder() {
  const { id } = useParams();
  const loc = useLocation();
  const q = useQuery({ queryKey: ['exam', id], queryFn: () => api.exams.get(id!), enabled: !!id });
  const state = loc.state as { questions?: Question[]; assign?: boolean } | null;
  const seed = state?.questions;
  if (!id) return <Builder seedItems={(seed ?? []).map((question) => ({ question, points: DEFAULT_POINTS[question.type] }))} />;
  return (
    <Async q={q} skeleton={<PageSkeleton />}>
      {(d) => <Builder key={d.exam.id} exam={d.exam} openAssign={state?.assign} seedItems={d.exam.questions.map((x) => ({ question: x.question, points: x.points }))} />}
    </Async>
  );
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Dấu vân tay nội dung đề, để biết có thay đổi chưa lưu */
const snapshot = (title: string, description: string, duration: string, items: Item[]) => JSON.stringify([title, description, duration, items.map((i) => [i.question.id, i.points])]);

function Builder({ exam, seedItems, openAssign }: { exam?: Exam; seedItems: Item[]; openAssign?: boolean }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [title, setTitle] = useState(exam?.title ?? '');
  const [description, setDescription] = useState(exam?.description ?? '');
  const [duration, setDuration] = useState(exam?.durationMin ? String(exam.durationMin) : '');
  const [items, setItems] = useState<Item[]>(seedItems);
  const [errors, setErrors] = useState<string[] | null>(null);
  const [assign, setAssign] = useState(!!openAssign);
  const [editing, setEditing] = useState<Question | null>(null);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [savedId, setSavedId] = useState<string | undefined>(exam?.id);
  const [saved, setSaved] = useState(() => snapshot(title, description, duration, exam ? seedItems : []));
  const current = snapshot(title, description, duration, items);
  const dirty = current !== saved;
  const guard = useUnsavedGuard(dirty);

  // Ngân hàng câu
  const [text, setText] = useState('');
  const [type, setType] = useState<QuestionType | ''>('');
  const [topic, setTopic] = useState('');
  const [unused, setUnused] = useState(false);
  const topics = useQuery({ queryKey: ['question-topics'], queryFn: api.questions.topics });
  const [page, setPage] = useState(1);
  const search = useDebounced(text, 250);
  const params = { q: search, type, topic, usage: unused ? ('unused' as const) : ('' as const), page, pageSize: 8 };
  const bank = useQuery({ queryKey: ['questions', params], queryFn: () => api.questions.list(params), placeholderData: keepPreviousData });

  const inExam = useMemo(() => new Set(items.map((i) => i.question.id)), [items]);
  const total = round2(items.reduce((s, i) => s + i.points, 0));

  const add = (question: Question) => setItems((l) => (l.some((i) => i.question.id === question.id) ? l : [...l, { question, points: DEFAULT_POINTS[question.type] }]));
  const remove = (i: number) => setItems((l) => l.filter((_, j) => j !== i));
  const move = (from: number, to: number) =>
    setItems((l) => {
      if (to < 0 || to >= l.length || from === to) return l;
      const n = [...l];
      const [x] = n.splice(from, 1);
      n.splice(to, 0, x!);
      return n;
    });
  const setPoints = (i: number, v: number) => setItems((l) => l.map((x, j) => (j === i ? { ...x, points: v } : x)));
  /** Chia đều tổng 10 điểm; câu cuối nhận phần dư để tổng đúng 10 */
  const spread = () =>
    setItems((l) => {
      if (!l.length) return l;
      const each = Math.floor((10 / l.length) * 100) / 100;
      return l.map((x, i) => ({ ...x, points: i === l.length - 1 ? round2(10 - each * (l.length - 1)) : each }));
    });

  const sheet = useSheetTarget();
  const save = useMutation({
    mutationFn: async (_: { thenAssign: boolean }) => {
      const v = validateExam({
        title,
        description,
        durationMin: duration.trim() === '' ? null : Number(duration),
        questions: items.map((i) => ({ questionId: i.question.id, points: i.points })),
      });
      if (!v.ok) throw Object.assign(new Error('Đề chưa hợp lệ.'), { errors: v.errors });
      return savedId ? api.exams.update(savedId, v.value) : api.exams.create({ ...v.value, sheet: sheet.sheetRef });
    },
    onSuccess: (r, { thenAssign }) => {
      setErrors(null);
      setSavedId(r.exam.id);
      setSaved(current);
      toast.success('Đã lưu đề.');
      if (!exam) guard.release();
      void qc.invalidateQueries({ queryKey: ['exams'] });
      void qc.invalidateQueries({ queryKey: ['exam', r.exam.id] });
      if (!exam && sheet.target) {
        void qc.invalidateQueries({ queryKey: ['sessions'] });
        toast.success(`Đã gắn ${sheet.label.toLowerCase()} vào buổi học.`);
        navigate('/t/sessions');
      } else if (!exam) navigate(`/t/exams/${r.exam.id}`, { replace: true, state: { assign: thenAssign } });
      else if (thenAssign) setAssign(true);
    },
    onError: (e: Error & { errors?: string[] }) => setErrors(e.errors?.length ? e.errors : [e.message]),
  });

  return (
    <div>
      {sheet.target && !exam && <SheetTargetBanner label={sheet.label} />}
      <PageHeader
        title={exam ? 'Sửa đề' : 'Tạo đề mới'}
        actions={
          <>
            {savedId && (
              <LinkButton to={`/t/present/${savedId}`}>
                <Presentation size={20} aria-hidden /> Trình chiếu
              </LinkButton>
            )}
            {sheet.target && !exam ? (
              <Button onClick={() => save.mutate({ thenAssign: false })} loading={save.isPending}>
                Lưu phiếu
              </Button>
            ) : (
              <>
                <Button variant="secondary" onClick={() => save.mutate({ thenAssign: false })} loading={save.isPending && !save.variables.thenAssign} disabled={save.isPending || (!!savedId && !dirty)}>
                  {savedId && !dirty ? 'Đã lưu' : 'Lưu đề'}
                </Button>
                <Button onClick={() => (savedId && !dirty ? setAssign(true) : save.mutate({ thenAssign: true }))} loading={save.isPending && save.variables.thenAssign} disabled={save.isPending}>
                  <PaperPlaneTilt size={20} aria-hidden /> {savedId && !dirty ? 'Giao bài' : 'Lưu và giao bài'}
                </Button>
              </>
            )}
          </>
        }
      />
      {errors && (
        <div className="mb-4">
          <FormErrors error={{ errors }} />
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        {/* Ngân hàng câu */}
        <Card className="grid gap-3">
          <h2 className="text-lg font-semibold">Ngân hàng câu hỏi</h2>
          <div className="relative">
            <MagnifyingGlass size={20} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
            <TextInput type="search" aria-label="Tìm câu hỏi" placeholder="Tìm câu (không cần gõ dấu)" value={text} onChange={(e) => { setText(e.target.value); setPage(1); }} className="!pl-11" />
          </div>
          <Field label="Chủ đề">
            <Select value={topic} onChange={(e) => { setTopic(e.target.value); setPage(1); }}>
              <option value="">Tất cả chủ đề</option>
              {topics.data?.topics.map((t) => (
                <option key={t.topic} value={t.topic}>
                  {t.topic} ({t.count})
                </option>
              ))}
            </Select>
          </Field>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc câu hỏi">
            <FilterChip active={type === ''} onClick={() => { setType(''); setPage(1); }}>Tất cả</FilterChip>
            {(Object.keys(TYPE_LABELS) as QuestionType[]).map((t) => (
              <FilterChip key={t} active={type === t} onClick={() => { setType(type === t ? '' : t); setPage(1); }}>
                {TYPE_LABELS[t]}
              </FilterChip>
            ))}
            <FilterChip active={unused} onClick={() => { setUnused((u) => !u); setPage(1); }}>Chưa dùng trong đề nào</FilterChip>
          </div>
          <Async q={bank} skeleton={<ListSkeleton rows={4} className="h-20" />} isEmpty={(d) => d.items.length === 0} empty={<EmptyState title="Không tìm thấy câu nào" hint="Đổi từ khoá hoặc soạn thêm câu mới." />}>
            {(d) => (
              <>
                <ul className="grid gap-2">
                  {d.items.map((qq) => {
                    const used = inExam.has(qq.id);
                    return (
                      <li key={qq.id} className={cx('flex items-start gap-2 rounded-xl border border-line p-2.5', used && 'bg-bg')}>
                        <div className="min-w-0 flex-1">
                          <Chip tone="primary" className="mb-1">{TYPE_LABELS[qq.type]}</Chip>
                          <MathText source={qq.content} figures={qq.figures} clamp={2} lazy className="!text-base !leading-7" />
                        </div>
                        <Button small variant={used ? 'ghost' : 'secondary'} disabled={used} onClick={() => add(qq)} aria-label={used ? 'Đã có trong đề' : 'Thêm vào đề'}>
                          {used ? 'Đã thêm' : <><Plus size={16} aria-hidden /> Thêm</>}
                        </Button>
                      </li>
                    );
                  })}
                </ul>
                <Pagination page={d.page} pageSize={d.pageSize} total={d.total} onPage={setPage} />
              </>
            )}
          </Async>
        </Card>

        {/* Đề hiện tại */}
        <div className="grid gap-4 lg:sticky lg:top-20">
          <Card className="grid gap-3">
            <Field label="Tên đề">
              <TextInput value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
            </Field>
            <Field label="Mô tả">
              <TextArea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} />
            </Field>
            <Field label="Thời gian làm bài (phút)" hint="Để trống nếu không giới hạn.">
              <TextInput type="number" min={1} max={300} inputMode="numeric" value={duration} onChange={(e) => setDuration(e.target.value)} className="max-w-40" />
            </Field>
          </Card>
          <Card className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">
                Câu trong đề ({items.length}) <span className="text-base font-normal text-muted tnum">tổng {fmtScore(total)} điểm</span>
              </h2>
              <Button small variant="secondary" onClick={spread} disabled={!items.length}>
                Chia đều thang 10
              </Button>
            </div>
            {items.length === 0 ? (
              <EmptyState title="Đề chưa có câu nào" hint="Bấm Thêm ở ngân hàng câu hỏi bên cạnh." />
            ) : (
              <ol className="grid gap-2">
                {items.map((it, i) => (
                  <li
                    key={it.question.id}
                    draggable
                    onDragStart={() => setDragFrom(i)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragFrom !== null) move(dragFrom, i);
                      setDragFrom(null);
                    }}
                    onDragEnd={() => setDragFrom(null)}
                    className={cx('flex flex-wrap items-start gap-2 rounded-xl border border-line bg-surface p-2.5 sm:flex-nowrap', dragFrom === i && 'opacity-50')}
                  >
                    <span className="mt-1 cursor-grab text-muted" aria-hidden>
                      <DotsSixVertical size={20} />
                    </span>
                    <span className="mt-0.5 w-8 shrink-0 font-bold text-primary tnum">{i + 1}.</span>
                    <div className="min-w-0 flex-1 basis-40">
                      <Chip className="mb-1">{TYPE_LABELS[it.question.type]}</Chip>
                      <MathText source={it.question.content} figures={it.question.figures} clamp={2} lazy className="!text-base !leading-7" />
                    </div>
                    <div className="ml-auto flex shrink-0 items-center gap-1 sm:flex-col sm:items-end">
                      <label className="flex items-center gap-1 text-sm text-muted">
                        <span className="sr-only">Điểm câu {i + 1}</span>
                        <input
                          type="number"
                          min={0.05}
                          max={10}
                          step={0.05}
                          value={it.points}
                          onChange={(e) => setPoints(i, Number(e.target.value))}
                          className="h-10 w-20 rounded-lg border border-control bg-surface px-2 text-right tnum"
                        />
                        đ
                      </label>
                      <div className="flex">
                        <IconButton label={`Sửa câu ${i + 1}`} onClick={() => setEditing(it.question)}>
                          <PencilSimple size={18} aria-hidden />
                        </IconButton>
                        <IconButton label="Chuyển lên" disabled={i === 0} onClick={() => move(i, i - 1)}>
                          <ArrowUp size={16} aria-hidden />
                        </IconButton>
                        <IconButton label="Chuyển xuống" disabled={i === items.length - 1} onClick={() => move(i, i + 1)}>
                          <ArrowDown size={16} aria-hidden />
                        </IconButton>
                        <IconButton label="Bỏ khỏi đề" onClick={() => remove(i)}>
                          <X size={16} aria-hidden />
                        </IconButton>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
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
              setItems((l) => l.map((x) => (x.question.id === question.id ? { ...x, question } : x)));
              for (const key of ['questions', 'question', 'exam']) void qc.invalidateQueries({ queryKey: [key] });
              toast.success('Đã lưu câu hỏi.');
            }}
          />
        )}
      </Suspense>
      {guard.dialog}
      <AssignDialog exam={assign && savedId ? { id: savedId, title } : null} onClose={() => setAssign(false)} />
    </div>
  );
}

