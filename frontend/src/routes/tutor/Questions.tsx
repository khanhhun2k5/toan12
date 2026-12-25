// Câu hỏi: mặc định đi từ đề (chọn đề đã kiểm tra rồi lấy câu ra); hoặc cả ngân hàng với bộ lọc chủ đề, dạng bài, mức độ...;
// danh sách bên trái, nội dung câu đang chọn bên phải. Chọn nhiều câu để tạo đề.
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, FileArrowUp, FilePlus, Files, PencilSimple, Plus, Sparkle, Trash, Books } from '../../components/icons';
import { LEVEL_LABELS, TYPE_LABELS, type Level, type Question, type QuestionType } from '@toan12/shared';
import { api } from '../../lib/api';
import { useDebounced, useNoScroll, useParamState } from '../../lib/hooks';
import { Async, Button, Card, Chip, EmptyState, IconButton, LinkButton, ListSkeleton, Select, TextInput, cx } from '../../components/ui';
import { ConfirmDialog } from '../../components/Dialog';
import { FILL_SCROLL, Page, Pager, PanelField, Slicer, useFitRows } from '../../components/layout';
import { QuestionView, TYPE_SHORT, TypeChip } from '../../components/QuestionView';
import { MathText } from '../../components/MathText';
import { useToast } from '../../components/Toast';
import { ExamPicker, SourceSwitch, useExams, type QuestionSource } from '../../features/ExamPicker';

const ROW = 58;
type Usage = '' | 'used' | 'unused';

export function Questions() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [text, setText] = useState('');
  const [type, setType] = useState<QuestionType | ''>('');
  const [level, setLevel] = useState<Level | ''>('');
  const [topic, setTopic] = useState('');
  /** null = mọi dạng bài; '~' = chưa phân dạng */
  const [subtopic, setSubtopic] = useState<string | null>(null);
  const [usage, setUsage] = useState<Usage>('');
  const [student, setStudent] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const fit = useNoScroll();
  const { ref, rows } = useFitRows(ROW, 0, 10);
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState<Map<string, Question>>(new Map());
  const [del, setDel] = useState<Question | null>(null);
  const search = useDebounced(text, 250);

  const [sourceParam, setSource] = useParamState('nguon', 'exam');
  const [examId, setExamId] = useParamState('de');
  const exams = useExams();
  // Chưa có đề nào thì chỉ còn cách xem cả ngân hàng
  const source: QuestionSource = sourceParam === 'bank' || exams.data?.exams.length === 0 ? 'bank' : 'exam';
  const byExam = source === 'exam';
  // Máy tính: mở sẵn đề mới nhất. Điện thoại: chọn đề trước, câu hiện sau.
  const exam = byExam ? (exams.data?.exams.find((e) => e.id === examId) ?? (fit ? exams.data?.exams[0] : undefined)) : undefined;

  const params = byExam ? { examId: exam?.id, page, pageSize: rows } : { q: search, type, level, topic, subtopic: subtopic ?? undefined, usage, notDoneBy: student, page, pageSize: rows };
  const list = useQuery({ queryKey: ['questions', params], queryFn: () => api.questions.list(params), enabled: rows > 0 && (!byExam || !!exam), placeholderData: keepPreviousData });
  const topics = useQuery({ queryKey: ['question-topics'], queryFn: api.questions.topics });
  const students = useQuery({ queryKey: ['students'], queryFn: api.users.students });
  const topicInfo = topics.data?.topics.find((t) => t.topic === topic);
  const classified = topicInfo ? topicInfo.subtopics.reduce((n, x) => n + x.count, 0) : 0;
  const unclassified = topicInfo ? topicInfo.count - classified : 0;
  const activeFilters = [type, level, topic, subtopic, usage, student].filter(Boolean).length;
  const pages = list.data ? Math.max(1, Math.ceil(list.data.total / list.data.pageSize)) : 1;
  useEffect(() => {
    if (list.data && page > pages) setPage(pages);
  }, [list.data, page, pages]);
  const shown = list.data?.items.find((x) => x.id === open) ?? list.data?.items[0];
  const filtered = byExam || !!(search || type || level || topic || usage || student);

  const remove = useMutation({
    mutationFn: (id: string) => api.questions.remove(id),
    onSuccess: () => {
      toast.success('Đã xoá câu hỏi.');
      setDel(null);
      void qc.invalidateQueries({ queryKey: ['questions'] });
      void qc.invalidateQueries({ queryKey: ['question-topics'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const reset = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };
  const toggle = (q: Question) =>
    setPicked((m) => {
      const n = new Map(m);
      if (n.has(q.id)) n.delete(q.id);
      else n.set(q.id, q);
      return n;
    });

  const chooseExam = (id: string) => {
    setExamId(id);
    setPage(1);
    setOpen(null);
  };
  /** Chọn (hoặc bỏ chọn) mọi câu của đề đang mở, kể cả câu ở trang khác */
  const pickAll = useMutation({
    mutationFn: (id: string) => api.questions.list({ examId: id, pageSize: 100 }),
    onSuccess: ({ items }) =>
      setPicked((m) => {
        const n = new Map(m);
        const all = items.every((x) => n.has(x.id));
        for (const x of items) {
          if (all) n.delete(x.id);
          else n.set(x.id, x);
        }
        return n;
      }),
    onError: (e: Error) => toast.error(e.message),
  });
  const picker = <ExamPicker exams={exams} value={exam?.id} onChange={(e) => chooseExam(e.id)} />;

  return (
    <Page
      icon={Books}
      title="Câu hỏi"
      tabs={
        !!exams.data?.exams.length && (
          <SourceSwitch
            value={source}
            onChange={(v) => {
              setSource(v);
              setPage(1);
              setOpen(null);
            }}
          />
        )
      }
      actions={
        <>
          <LinkButton small to="/t/import?ai=1">
            <Sparkle size={18} aria-hidden /> Sinh bằng AI
          </LinkButton>
          <LinkButton small to="/t/import">
            <FileArrowUp size={18} aria-hidden /> Nhập từ LaTeX
          </LinkButton>
          <LinkButton small to="/t/questions/new" variant="primary">
            <Plus size={18} aria-hidden /> Soạn câu mới
          </LinkButton>
        </>
      }
      panel={byExam ? { title: 'Chọn đề', icon: Files, phone: false, fill: true, children: picker } : {
        active: activeFilters + Number(!!text),
        onClear: () => {
          setText('');
          setType('');
          setLevel('');
          setTopic('');
          setSubtopic(null);
          setUsage('');
          setStudent('');
          setPage(1);
        },
        children: (
          <>
            <PanelField label="Tìm câu hỏi">
              <TextInput type="search" placeholder="Không cần gõ dấu" value={text} onChange={(e) => reset(setText)(e.target.value)} />
            </PanelField>
            <PanelField label="Chủ đề">
              <Select
                value={topic}
                onChange={(e) => {
                  reset(setTopic)(e.target.value);
                  setSubtopic(null);
                }}
              >
                <option value="">Tất cả chủ đề</option>
                {topics.data?.topics.map((t) => (
                  <option key={t.topic} value={t.topic}>
                    {t.topic} ({t.count})
                  </option>
                ))}
              </Select>
            </PanelField>
            {topicInfo && (
              <PanelField label="Dạng bài">
                <Select value={subtopic ?? ''} onChange={(e) => reset(setSubtopic)(e.target.value || null)}>
                  <option value="">Tất cả ({topicInfo.count})</option>
                  {topicInfo.subtopics.map((st) => (
                    <option key={st.subtopic} value={st.subtopic}>
                      {st.subtopic} ({st.count})
                    </option>
                  ))}
                  {unclassified > 0 && <option value="~">Chưa phân dạng ({unclassified})</option>}
                </Select>
              </PanelField>
            )}
            <Slicer label="Loại câu" cols={2} value={type} onChange={reset(setType)} options={[{ value: '' as QuestionType | '', label: 'Tất cả' }, ...(Object.keys(TYPE_LABELS) as QuestionType[]).map((t) => ({ value: t, label: TYPE_SHORT[t] }))]} />
            <PanelField label="Mức độ">
              <Select value={level} onChange={(e) => reset(setLevel)(e.target.value ? (Number(e.target.value) as Level) : '')}>
                <option value="">Tất cả mức độ</option>
                {([1, 2, 3, 4] as Level[]).map((l) => (
                  <option key={l} value={l}>
                    {LEVEL_LABELS[l]}
                  </option>
                ))}
              </Select>
            </PanelField>
            <PanelField label="Trong đề">
              <Select value={usage} onChange={(e) => reset(setUsage)(e.target.value as Usage)}>
                <option value="">Tất cả</option>
                <option value="unused">Chưa dùng trong đề nào</option>
                <option value="used">Đã dùng trong đề</option>
              </Select>
            </PanelField>
            <PanelField label="Chưa từng giao cho">
              <Select value={student} onChange={(e) => reset(setStudent)(e.target.value)}>
                <option value="">Không lọc theo học sinh</option>
                {students.data?.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.displayName}
                  </option>
                ))}
              </Select>
            </PanelField>
          </>
        ),
      }}
    >
      {picked.size > 0 && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-primary bg-primary-soft px-3 py-1.5">
          <span className="font-semibold">Đã chọn {picked.size} câu</span>
          <div className="flex gap-2">
            <Button variant="ghost" small onClick={() => setPicked(new Map())}>
              Bỏ chọn
            </Button>
            <Button small onClick={() => navigate('/t/exams/new', { state: { questions: [...picked.values()] } })}>
              <FilePlus size={18} aria-hidden /> Tạo đề từ các câu đã chọn
            </Button>
          </div>
        </div>
      )}
      {byExam && !exam && picker}
      <div className={cx('grid grid-cols-[minmax(0,1fr)] gap-3 fit:min-h-0 fit:flex-1 fit:grid-cols-2', byExam && !exam && 'phone:hidden')} aria-busy={list.isFetching}>
        <Card raised={fit} className="flex min-w-0 flex-col !border-0 !bg-transparent !p-0 fit:min-h-0 fit:!border fit:!bg-surface fit:!p-2">
          {exam && (
            <div className="flex shrink-0 items-center gap-2 pb-2 fit:border-b fit:border-line fit:px-2 fit:pb-1.5">
              <div className="min-w-0 flex-1 leading-tight">
                <h2 className="truncate font-semibold" title={exam.title}>
                  {exam.title}
                </h2>
                <p className="text-xs text-muted tnum">{exam.questionCount} câu</p>
              </div>
              <Button small variant="secondary" className="fit:hidden" onClick={() => chooseExam('')}>
                Đổi đề
              </Button>
              <Button small variant="secondary" className="shrink-0 fit:!min-h-8" loading={pickAll.isPending} onClick={() => pickAll.mutate(exam.id)}>
                Chọn cả đề
              </Button>
            </div>
          )}
          <div ref={ref} className="min-w-0 fit:min-h-0 fit:flex-1 fit:overflow-hidden">
            <Async
              q={list}
              skeleton={<ListSkeleton rows={6} className="h-12" />}
              isEmpty={(d) => d.items.length === 0}
              empty={
                <EmptyState
                  title={byExam ? 'Đề này không còn câu nào trong ngân hàng' : filtered ? 'Không có câu nào khớp bộ lọc' : 'Chưa có câu hỏi nào'}
                  hint={byExam ? 'Các câu của đề đã bị xoá. Chọn đề khác.' : filtered ? 'Thử bỏ bớt bộ lọc hoặc đổi từ khoá.' : 'Soạn câu đầu tiên, nhập nhanh từ mã LaTeX ex_test hoặc sinh bằng AI.'}
                  action={
                    <div className="flex flex-wrap justify-center gap-2">
                      <LinkButton to="/t/questions/new" variant="primary">Soạn câu mới</LinkButton>
                      <LinkButton to="/t/import">Nhập từ LaTeX</LinkButton>
                    </div>
                  }
                />
              }
            >
              {(d) => (
                <ul className={cx('grid grid-cols-[minmax(0,1fr)] gap-2.5 fit:gap-0', list.isPlaceholderData && 'opacity-60')}>
                  {d.items.map((q) => {
                    const box = <input type="checkbox" checked={picked.has(q.id)} onChange={() => toggle(q)} aria-label="Chọn câu này" className="size-6 shrink-0 accent-[var(--primary)]" />;
                    if (!fit)
                      return (
                        <li key={q.id}>
                          <Card raised={false} className={cx('flex gap-3 !p-3', picked.has(q.id) && 'border-primary')}>
                            {box}
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[13px] text-muted">
                                <b className="font-semibold text-primary">{q.position ? `Câu ${q.position}, ${TYPE_SHORT[q.type].toLowerCase()}` : TYPE_SHORT[q.type]}</b>, {[LEVEL_LABELS[q.level], q.subtopic || q.topic].filter(Boolean).join(', ')}
                              </p>
                              <MathText source={q.content} figures={q.figures} clamp={2} lazy />
                              <div className="flex items-center justify-between gap-2">
                                <span className={cx('text-[13px]', q.usedIn?.length ? 'text-muted' : 'text-good')}>{q.usedIn?.length ? `Đã dùng trong ${q.usedIn.length} đề` : 'Chưa dùng'}</span>
                                <span className="-mb-1.5 -mr-1.5 flex">
                                  <Link to={`/t/questions/${q.id}`} aria-label="Sửa câu hỏi" className="inline-flex size-11 items-center justify-center rounded-xl text-primary">
                                    <PencilSimple size={18} aria-hidden />
                                  </Link>
                                  <IconButton label="Xoá câu hỏi" onClick={() => setDel(q)}>
                                    <Trash size={18} aria-hidden />
                                  </IconButton>
                                </span>
                              </div>
                            </div>
                          </Card>
                        </li>
                      );
                    const on = q.id === shown?.id;
                    return (
                      <li key={q.id} className={cx('relative flex h-[58px] items-center gap-2.5 overflow-hidden rounded-lg border-b border-line px-2', on ? 'bg-primary-soft' : 'hover:bg-bg')}>
                        <span className="relative z-10 flex">{box}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs text-muted">
                            <b className="font-semibold text-primary">{q.position ? `Câu ${q.position}, ${TYPE_SHORT[q.type].toLowerCase()}` : TYPE_SHORT[q.type]}</b>, {[LEVEL_LABELS[q.level], q.topic, q.subtopic].filter(Boolean).join(', ')}
                          </p>
                          <div className="h-7 overflow-hidden" inert>
                            <MathText source={q.content} figures={q.figures} clamp={2} lazy className="!text-[15px] !leading-7" />
                          </div>
                        </div>
                        <button type="button" className="absolute inset-0 rounded-lg" aria-current={on ? 'true' : undefined} aria-label={`Xem câu ${TYPE_SHORT[q.type].toLowerCase()}, ${q.subtopic || q.topic || 'chưa phân loại'}`} onClick={() => setOpen(q.id)} />
                      </li>
                    );
                  })}
                </ul>
              )}
            </Async>
          </div>
          {list.data && list.data.total > 0 && <Pager page={Math.min(page, pages)} pages={pages} onPage={setPage} label={`${list.data.total} câu`} />}
        </Card>
        {fit && shown && (
          <Card className="flex min-h-0 min-w-0 flex-col">
            <div className="flex shrink-0 items-start justify-between gap-2">
              <Tags q={shown} />
              <Tools q={shown} onDelete={setDel} />
            </div>
            <div key={shown.id} className={FILL_SCROLL}>
              <QuestionView q={shown} answer={shown.answer} hideMeta />
              {shown.solution.trim() && (
                <div className="mt-3 rounded-xl bg-bg p-3">
                  <p className="mb-1 text-sm font-semibold text-muted">Lời giải</p>
                  <MathText source={shown.solution} figures={shown.figures} />
                </div>
              )}
            </div>
            <UsageLine usedIn={shown.usedIn} />
          </Card>
        )}
      </div>

      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        onConfirm={() => del && remove.mutate(del.id)}
        loading={remove.isPending}
        danger
        title="Xoá câu hỏi?"
        confirmLabel="Xoá"
        message="Câu hỏi sẽ bị ẩn khỏi ngân hàng. Các bài đã làm không bị ảnh hưởng."
      />
    </Page>
  );
}

function Tags({ q }: { q: Question }) {
  return (
    <div className="mb-1.5 flex min-w-0 flex-wrap items-center gap-1.5">
      <TypeChip type={q.type} />
      <Chip>{LEVEL_LABELS[q.level]}</Chip>
      {q.topic && <Chip>{q.topic}</Chip>}
      {q.subtopic && <Chip>{q.subtopic}</Chip>}
    </div>
  );
}
function Tools({ q, onDelete }: { q: Question; onDelete: (q: Question) => void }) {
  return (
    <div className="flex shrink-0 items-center gap-1">
      <LinkButton small to={`/t/questions/${q.id}`} aria-label="Sửa câu hỏi">
        <PencilSimple size={16} aria-hidden /> Sửa
      </LinkButton>
      <IconButton label="Xoá câu hỏi" className="!size-9 pointer-coarse:!size-11" onClick={() => onDelete(q)}>
        <Trash size={18} aria-hidden />
      </IconButton>
    </div>
  );
}

/** Các đề đang chứa câu này, để thầy/cô khỏi phải nhớ câu đã dùng chưa. */
function UsageLine({ usedIn }: { usedIn: Question['usedIn'] }) {
  if (!usedIn) return null;
  if (usedIn.length === 0)
    return (
      <p className="mt-2 flex items-center gap-1.5 text-sm text-good">
        <CheckCircle size={16} weight="fill" aria-hidden /> Chưa dùng trong đề nào
      </p>
    );
  const shown = usedIn.slice(0, 3);
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm">
      <span className="inline-flex items-center gap-1.5 font-medium text-warn">
        <Files size={16} weight="fill" aria-hidden /> Đã dùng trong {usedIn.length} đề:
      </span>
      {shown.map((u, i) => (
        <span key={u.examId}>
          <Link to={`/t/exams/${u.examId}`} className="inline-block py-1 text-primary hover:underline">
            {u.title}
          </Link>
          {i < shown.length - 1 && ','}
        </span>
      ))}
      {usedIn.length > shown.length && <span className="text-muted">và {usedIn.length - shown.length} đề khác</span>}
    </p>
  );
}
