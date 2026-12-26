// Soạn đề: trái là nguồn câu (theo đề cũ hoặc cả ngân hàng), phải là đề hiện tại (kéo thả hoặc nút lên/xuống, ô điểm từng câu).
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Books, Check, DotsSixVertical, PaperPlaneTilt, PencilSimple, Plus, Presentation, X, Files } from '../../components/icons';
import { DEFAULT_POINTS, TYPE_LABELS, validateExam, type Exam, type Question, type QuestionType, t } from '@toan12/shared';
import { api } from '../../lib/api';
import { fmtScore } from '../../lib/format';
import { useDebounced, useNoScroll } from '../../lib/hooks';
import { useUnsavedGuard } from '../../lib/unsaved';
import { Async, Button, Card, EmptyState, Field, FormErrors, IconButton, LinkButton, ListSkeleton, PageSkeleton, SectionTitle, Segmented, Select, TextArea, TextInput, cx } from '../../components/ui';
import { FILL_SCROLL, Page, Pager, PanelField, Slicer, useFitRows } from '../../components/layout';
import { QuestionView, TYPE_SHORT } from '../../components/QuestionView';
import { MathText } from '../../components/MathText';
import { Dialog } from '../../components/Dialog';
import { useToast } from '../../components/Toast';
import { ExamPicker, SourceSwitch, useExams, type QuestionSource } from '../../features/ExamPicker';
import { AssignDialog } from './AssignDialog';
import { SheetTargetBanner, useSheetTarget } from './SessionSheets';

const QuestionEditDialog = lazy(() => import('../../features/question-editor/QuestionEditDialog'));

const ROW = 56;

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
  /** Điện thoại: xem đề hoặc ngân hàng, mỗi lần một bên */
  const [view, setView] = useState<'exam' | 'bank'>(seedItems.length ? 'exam' : 'bank');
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
  const fit = useNoScroll();
  const { ref, rows } = useFitRows(ROW, 6, 8);
  const [sourceChoice, setSourceChoice] = useState<QuestionSource>('exam');
  const [fromId, setFromId] = useState('');
  const allExams = useExams();
  // Không lấy câu từ chính đề đang sửa
  const exams = { ...allExams, data: allExams.data && { exams: allExams.data.exams.filter((e) => e.id !== savedId) } } as typeof allExams;
  const source: QuestionSource = sourceChoice === 'bank' || exams.data?.exams.length === 0 ? 'bank' : 'exam';
  const byExam = source === 'exam';
  const from = byExam ? (exams.data?.exams.find((e) => e.id === fromId) ?? (fit ? exams.data?.exams[0] : undefined)) : undefined;
  const chooseExam = (id: string) => {
    setFromId(id);
    setPage(1);
  };
  const [preview, setPreview] = useState<Question | null>(null);
  const params = byExam ? { examId: from?.id, page, pageSize: rows } : { q: search, type, topic, usage: unused ? ('unused' as const) : ('' as const), page, pageSize: rows };
  const bank = useQuery({ queryKey: ['questions', params], queryFn: () => api.questions.list(params), enabled: rows > 0 && (!byExam || !!from), placeholderData: keepPreviousData });
  const pages = bank.data ? Math.max(1, Math.ceil(bank.data.total / bank.data.pageSize)) : 1;
  useEffect(() => {
    if (bank.data && page > pages) setPage(pages);
  }, [bank.data, page, pages]);
  /** Câu vừa thêm: lật tới trang có câu đó */
  const [reveal, setReveal] = useState<number>();
  const list = useRef<HTMLDivElement>(null);
  // Vừa thêm câu: cuộn danh sách tới câu đó
  useEffect(() => {
    if (reveal !== undefined) list.current?.querySelectorAll('li')[reveal]?.scrollIntoView({ block: 'nearest' });
  }, [reveal]);

  const inExam = useMemo(() => new Set(items.map((i) => i.question.id)), [items]);
  const total = round2(items.reduce((s, i) => s + i.points, 0));

  const add = (question: Question) => {
    setItems((l) => (l.some((i) => i.question.id === question.id) ? l : [...l, { question, points: DEFAULT_POINTS[question.type] }]));
    setReveal(items.length);
  };
  const addAll = useMutation({
    mutationFn: (id: string) => api.questions.list({ examId: id, pageSize: 100 }),
    onSuccess: (r) => setItems((l) => [...l, ...r.items.filter((x) => !l.some((i) => i.question.id === x.id)).map((question) => ({ question, points: DEFAULT_POINTS[question.type] }))]),
    onError: (e: Error) => toast.error(e.message),
  });
  const picker = <ExamPicker exams={exams} value={from?.id} onChange={(e) => chooseExam(e.id)} />;
  const remove = (i: number) => {
    const gone = items[i]!;
    setItems((l) => l.filter((_, j) => j !== i));
    toast.success(t('Đã bỏ câu {0}.', i + 1), () => setItems((l) => (l.some((x) => x.question.id === gone.question.id) ? l : [...l.slice(0, i), gone, ...l.slice(i)])));
  };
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
      if (!v.ok) throw Object.assign(new Error(t('Đề chưa hợp lệ.')), { errors: v.errors });
      return savedId ? api.exams.update(savedId, v.value) : api.exams.create({ ...v.value, sheet });
    },
    onSuccess: (r, { thenAssign }) => {
      setErrors(null);
      setSavedId(r.exam.id);
      setSaved(current);
      toast.success(t('Đã lưu đề.'));
      if (!exam) guard.release();
      void qc.invalidateQueries({ queryKey: ['exams'] });
      void qc.invalidateQueries({ queryKey: ['exam', r.exam.id] });
      if (!exam && sheet) {
        void qc.invalidateQueries({ queryKey: ['sessions'] });
        toast.success(t('Đã gắn phiếu vào buổi học.'));
        navigate('/t/sessions');
      } else if (!exam) navigate(`/t/exams/${r.exam.id}`, { replace: true, state: { assign: thenAssign } });
      else if (thenAssign) setAssign(true);
    },
    onError: (e: Error & { errors?: string[] }) => setErrors(e.errors?.length ? e.errors : [e.message]),
  });

  return (
    <Page
      icon={Files}
      title={exam ? t('Sửa đề') : t('Tạo đề mới')}
      back={{ to: '/t/exams', label: t('Danh sách đề') }}
      panel={byExam ? { title: t('Lấy câu từ đề'), icon: Files, phone: false, fill: true, children: picker } : {
        title: t('Lọc ngân hàng'),
        active: Number(!!text) + Number(!!topic) + Number(!!type) + Number(unused),
        onClear: () => {
          setText('');
          setTopic('');
          setType('');
          setUnused(false);
          setPage(1);
        },
        children: (
          <>
            <PanelField label={t('Tìm câu')}>
              <TextInput type="search" placeholder={t('Không cần gõ dấu')} value={text} onChange={(e) => { setText(e.target.value); setPage(1); }} />
            </PanelField>
            <PanelField label={t('Chủ đề')}>
              <Select value={topic} onChange={(e) => { setTopic(e.target.value); setPage(1); }}>
                <option value="">{t('Tất cả chủ đề')}</option>
                {topics.data?.topics.map((x) => (
                  <option key={x.topic} value={x.topic}>
                    {t(x.topic)} ({x.count})
                  </option>
                ))}
              </Select>
            </PanelField>
            <Slicer label={t('Loại câu')} value={type} onChange={(v) => { setType(v); setPage(1); }} options={[{ value: '' as QuestionType | '', label: t('Tất cả') }, ...(Object.keys(TYPE_LABELS) as QuestionType[]).map((t) => ({ value: t, label: TYPE_SHORT[t] }))]} />
            <Slicer label={t('Trong đề')} value={unused ? 'unused' : ''} onChange={(v) => { setUnused(v === 'unused'); setPage(1); }} options={[{ value: '', label: t('Tất cả') }, { value: 'unused', label: t('Chưa dùng trong đề') }]} />
          </>
        ),
      }}
      stickyActions
      actions={
          <>
            {savedId && (
              <LinkButton small to={`/t/present/${savedId}`}>
                <Presentation size={18} aria-hidden />{t(' Trình chiếu')}
              </LinkButton>
            )}
            {sheet && !exam ? (
              <Button small onClick={() => save.mutate({ thenAssign: false })} loading={save.isPending}>
                {t('Lưu phiếu')}
              </Button>
            ) : (
              <>
                <Button small variant="secondary" onClick={() => save.mutate({ thenAssign: false })} loading={save.isPending && !save.variables.thenAssign} disabled={save.isPending || (!!savedId && !dirty)}>
                  {savedId && !dirty ? t('Đã lưu') : t('Lưu đề')}
                </Button>
                <Button small onClick={() => (savedId && !dirty ? setAssign(true) : save.mutate({ thenAssign: true }))} loading={save.isPending && save.variables.thenAssign} disabled={save.isPending}>
                  <PaperPlaneTilt size={20} aria-hidden /> {savedId && !dirty ? t('Giao bài') : t('Lưu và giao bài')}
                </Button>
              </>
            )}
          </>
        }
    >
      {sheet && !exam && <SheetTargetBanner />}
      {errors && <FormErrors error={{ errors }} />}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 fit:min-h-0 fit:flex-1 fit:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="grid fit:hidden">
          <Segmented small label={t('Đang xem')} value={view} onChange={setView} options={[{ value: 'exam', label: t('Đề ({0} câu)', items.length) }, { value: 'bank', label: t('Thêm câu') }]} />
        </div>
        {/* Ngân hàng câu */}
        <Card className={cx('flex min-w-0 flex-col fit:min-h-0', view !== 'bank' && 'phone:hidden')}>
          <SectionTitle icon={Books} action={!!exams.data?.exams.length && <SourceSwitch value={source} onChange={(v) => { setSourceChoice(v); setPage(1); }} />}>
            {t('Lấy câu')}
          </SectionTitle>
          {byExam && !from && picker}
          {from && (
            <div className="mb-1.5 flex shrink-0 items-center gap-2">
              <p className="min-w-0 flex-1 truncate text-sm font-semibold" title={from.title}>
                {from.title}
              </p>
              <Button small variant="ghost" className="fit:hidden" onClick={() => chooseExam('')}>
                {t('Đổi đề')}
              </Button>
              <Button small variant="ghost" className="shrink-0 text-primary fit:!min-h-8" loading={addAll.isPending} onClick={() => addAll.mutate(from.id)}>
                <Plus size={16} aria-hidden />{t(' Thêm cả đề')}
              </Button>
            </div>
          )}
          <div ref={ref} className={cx('min-w-0 fit:min-h-0 fit:flex-1 fit:overflow-hidden', byExam && !from && 'phone:hidden')}>
            <Async q={bank} skeleton={<ListSkeleton rows={4} className="h-14" />} isEmpty={(d) => d.items.length === 0} empty={<EmptyState title={t('Không tìm thấy câu nào')} hint={t('Đổi từ khoá hoặc soạn thêm câu mới.')} />}>
              {(d) => (
                <ul className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
                  {d.items.map((qq) => {
                    const used = inExam.has(qq.id);
                    return (
                      <li key={qq.id} className={cx('flex items-center gap-2 rounded-xl border border-line px-2.5 py-2 fit:h-14 fit:py-0', used && 'bg-bg')}>
                        <Brief q={qq} fit={fit} onOpen={() => setPreview(qq)} />
                        <Button small variant={used ? 'ghost' : 'secondary'} className="shrink-0 !px-2.5" disabled={used} title={used ? undefined : t('Thêm vào đề')} onClick={() => add(qq)} aria-label={used ? t('Đã có trong đề') : t('Thêm vào đề')}>
                          {used ? <Check size={18} aria-hidden /> : <Plus size={18} aria-hidden />}
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Async>
          </div>
          {bank.data && bank.data.total > 0 && <Pager page={Math.min(page, pages)} pages={pages} onPage={setPage} label={t('{0} câu', bank.data.total)} />}
        </Card>

        {/* Đề hiện tại */}
        <Card className={cx('flex min-w-0 flex-col gap-2 fit:min-h-0', view !== 'exam' && 'phone:hidden')}>
          <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_92px] gap-2 fit:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_92px]">
            <Field label={t('Tên đề')}>
              <TextInput value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
            </Field>
            <Field label={t('Mô tả')} className="order-3 col-span-2 fit:order-none fit:col-span-1">
              <TextArea rows={1} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} className="!min-h-11 resize-none fit:h-10 fit:!min-h-10 fit:py-1.5" />
            </Field>
            <Field label={t('Số phút')}>
              <TextInput type="number" min={1} max={300} inputMode="numeric" placeholder={t('Tự do')} title={t('Để trống nếu không giới hạn')} value={duration} onChange={(e) => setDuration(e.target.value)} />
            </Field>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">
              {t('Câu trong đề ({0}) ', items.length)}<span className="text-sm font-normal text-muted tnum">{t('tổng {0} điểm', fmtScore(total))}</span>
            </h2>
            <Button small variant="secondary" onClick={spread} disabled={!items.length}>
              {t('Chia đều thang 10')}
            </Button>
          </div>
          {items.length === 0 ? (
            <EmptyState title={t('Đề chưa có câu nào')} hint={t('Thêm câu từ ngân hàng câu hỏi.')} />
          ) : (
            <div ref={list} className={FILL_SCROLL}>
              <ol className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
                {items.map((it, i) => {
                  return (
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
                      className={cx('flex flex-wrap items-center gap-x-1.5 gap-y-1 rounded-xl border border-line bg-surface px-2 py-2 fit:h-14 fit:flex-nowrap fit:py-0', dragFrom === i && 'opacity-50')}
                    >
                      <span className="cursor-grab text-muted" aria-hidden>
                        <DotsSixVertical size={18} />
                      </span>
                      <span className="w-6 shrink-0 font-bold text-primary tnum">{i + 1}.</span>
                      <Brief q={it.question} fit={fit} onOpen={() => setPreview(it.question)} />
                      <div className="ml-auto flex shrink-0 items-center">
                        <label className="flex items-center gap-1 text-sm text-muted">
                          <span className="sr-only">{t('Điểm câu {0}', i + 1)}</span>
                          <input type="number" min={0.05} max={10} step={0.05} value={it.points} onChange={(e) => setPoints(i, Number(e.target.value))} className="h-9 w-16 rounded-lg border border-control bg-surface px-1.5 text-right tnum pointer-coarse:h-11" />
                          {t('đ')}
                        </label>
                        <IconButton label={t('Sửa câu {0}', i + 1)} className={TOOL} onClick={() => setEditing(it.question)}>
                          <PencilSimple size={16} aria-hidden />
                        </IconButton>
                        <IconButton label={t('Chuyển câu {0} lên', i + 1)} className={TOOL} disabled={i === 0} onClick={() => move(i, i - 1)}>
                          <ArrowUp size={16} aria-hidden />
                        </IconButton>
                        <IconButton label={t('Chuyển câu {0} xuống', i + 1)} className={TOOL} disabled={i === items.length - 1} onClick={() => move(i, i + 1)}>
                          <ArrowDown size={16} aria-hidden />
                        </IconButton>
                        <IconButton label={t('Bỏ câu {0} khỏi đề', i + 1)} className={TOOL} onClick={() => remove(i)}>
                          <X size={16} aria-hidden />
                        </IconButton>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </Card>
      </div>
      <Suspense fallback={null}>
        {editing && (
          <QuestionEditDialog
            initial={editing}
            title={t('Sửa câu hỏi')}
            notice={t('Câu này nằm trong ngân hàng. Sửa ở đây sẽ đổi ở mọi đề có câu này; bài học sinh đã bắt đầu làm vẫn giữ bản cũ.')}
            onClose={() => setEditing(null)}
            onSave={async (input) => {
              const { question } = await api.questions.update(editing.id, input);
              setItems((l) => l.map((x) => (x.question.id === question.id ? { ...x, question } : x)));
              for (const key of ['questions', 'question', 'exam']) void qc.invalidateQueries({ queryKey: [key] });
              toast.success(t('Đã lưu câu hỏi.'));
            }}
          />
        )}
      </Suspense>
      <Dialog
        open={!!preview}
        onClose={() => setPreview(null)}
        wide
        title={preview?.position ? t('Câu {0}', preview.position) : t('Xem câu hỏi')}
        footer={
          preview && (
            <Button
              disabled={inExam.has(preview.id)}
              onClick={() => {
                add(preview);
                setPreview(null);
              }}
            >
              {inExam.has(preview.id) ? t('Đã có trong đề') : t('Thêm vào đề')}
            </Button>
          )
        }
      >
        {preview && <QuestionView q={preview} answer={preview.answer} />}
      </Dialog>
      {guard.dialog}
      <AssignDialog exam={assign && savedId ? { id: savedId, title } : null} onClose={() => setAssign(false)} />
    </Page>
  );
}

const TOOL = '!size-8 pointer-coarse:!size-11';
/** Câu hỏi rút gọn trong danh sách: loại câu, dạng bài và dòng đầu của đề */
function Brief({ q, fit, onOpen }: { q: Question; fit: boolean; onOpen: () => void }) {
  return (
    <div className="relative min-w-0 flex-1 basis-40 rounded-lg hover:bg-primary-soft fit:basis-0" title={t('Bấm để xem cả câu')}>
      <button type="button" aria-label={t('Xem câu {0}', q.position ?? TYPE_SHORT[q.type].toLowerCase())} onClick={onOpen} className="absolute inset-0 z-10 rounded-lg" />
      <p className="truncate text-xs text-muted">
        <b className="font-semibold text-primary">{q.position ? t('Câu {0}, {1}', q.position, TYPE_SHORT[q.type].toLowerCase()) : TYPE_SHORT[q.type]}</b>
        {(q.subtopic || q.topic) && `, ${t(q.subtopic || q.topic)}`}
      </p>
      <div className="fit:h-7 fit:overflow-hidden">
        <MathText source={q.content} figures={q.figures} clamp={fit ? undefined : 2} lazy className="!text-[15px] !leading-7" />
      </div>
    </div>
  );
}
