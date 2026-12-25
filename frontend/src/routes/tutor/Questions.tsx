// Ngân hàng câu hỏi: tìm kiếm không dấu, lọc theo chủ đề → dạng bài, đã dùng/chưa dùng, học sinh chưa làm;
// mỗi câu hiện các đề đang chứa nó. Chọn nhiều câu để tạo đề.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, FileArrowUp, FilePlus, Files, FunnelSimple, MagnifyingGlass, PencilSimple, Plus, Sparkle, Trash } from '@phosphor-icons/react';
import { LEVEL_LABELS, TYPE_LABELS, type Level, type Question, type QuestionType } from '@toan12/shared';
import { api } from '../../lib/api';
import { useDebounced } from '../../lib/hooks';
import { Async, Button, Card, Chip, EmptyState, FilterChip, IconButton, LinkButton, ListSkeleton, PageHeader, Pagination, Segmented, Select, TextInput, cx } from '../../components/ui';
import { ConfirmDialog } from '../../components/Dialog';
import { MathText } from '../../components/MathText';
import { useToast } from '../../components/Toast';

const PAGE_SIZE = 20;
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
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState<Map<string, Question>>(new Map());
  const [del, setDel] = useState<Question | null>(null);
  const search = useDebounced(text, 250);

  const params = { q: search, type, level, topic, subtopic: subtopic ?? undefined, usage, notDoneBy: student, page, pageSize: PAGE_SIZE };
  const list = useQuery({ queryKey: ['questions', params], queryFn: () => api.questions.list(params), placeholderData: keepPreviousData });
  const topics = useQuery({ queryKey: ['question-topics'], queryFn: api.questions.topics });
  const students = useQuery({ queryKey: ['students'], queryFn: api.users.students });
  const topicInfo = topics.data?.topics.find((t) => t.topic === topic);
  const classified = topicInfo ? topicInfo.subtopics.reduce((n, x) => n + x.count, 0) : 0;
  const unclassified = topicInfo ? topicInfo.count - classified : 0;
  const activeFilters = [type, level, topic, subtopic, usage, student].filter(Boolean).length;
  const filtered = !!(search || type || level || topic || usage || student);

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

  return (
    <div>
      <PageHeader
        title="Câu hỏi"
        subtitle="Ngân hàng câu hỏi của thầy/cô."
        actions={
          <>
            <LinkButton to="/t/import?ai=1">
              <Sparkle size={20} aria-hidden /> Sinh bằng AI
            </LinkButton>
            <LinkButton to="/t/import">
              <FileArrowUp size={20} aria-hidden /> Nhập từ LaTeX
            </LinkButton>
            <LinkButton to="/t/questions/new" variant="primary">
              <Plus size={20} aria-hidden /> Soạn câu mới
            </LinkButton>
          </>
        }
      />

      <div className="relative mb-3">
        <MagnifyingGlass size={22} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
        <TextInput
          type="search"
          aria-label="Tìm câu hỏi"
          placeholder="Tìm theo nội dung, chủ đề, dạng bài, thẻ (không cần gõ dấu)"
          value={text}
          onChange={(e) => reset(setText)(e.target.value)}
          className="!min-h-14 !pl-12 !text-lg"
        />
      </div>

      <div className="mb-3 flex gap-2 md:hidden">
        <Button variant="secondary" className="flex-1" aria-expanded={showFilters} aria-controls="bo-loc" onClick={() => setShowFilters((s) => !s)}>
          <FunnelSimple size={20} aria-hidden /> Bộ lọc{activeFilters > 0 && ` (${activeFilters})`}
        </Button>
      </div>
      <div id="bo-loc" className={cx('mb-4 gap-3 md:grid', showFilters ? 'grid' : 'hidden')}>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="grid gap-1">
            <span className="text-sm text-muted">Chủ đề</span>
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
          </label>
          <label className="grid gap-1">
            <span className="text-sm text-muted">Học sinh chưa được giao câu này</span>
            <Select value={student} onChange={(e) => reset(setStudent)(e.target.value)}>
              <option value="">Không lọc theo học sinh</option>
              {students.data?.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.displayName}
                </option>
              ))}
            </Select>
          </label>
        </div>

        {topicInfo && (topicInfo.subtopics.length > 0 || subtopic !== null) && (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo dạng bài">
            <span className="w-20 text-sm text-muted">Dạng bài</span>
            <FilterChip active={subtopic === null} onClick={() => reset(setSubtopic)(null)}>
              Tất cả ({topicInfo.count})
            </FilterChip>
            {topicInfo.subtopics.map((st) => (
              <FilterChip key={st.subtopic} active={subtopic === st.subtopic} onClick={() => reset(setSubtopic)(subtopic === st.subtopic ? null : st.subtopic)}>
                {st.subtopic} ({st.count})
              </FilterChip>
            ))}
            {unclassified > 0 && (
              <FilterChip active={subtopic === '~'} onClick={() => reset(setSubtopic)(subtopic === '~' ? null : '~')}>
                Chưa phân dạng ({unclassified})
              </FilterChip>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo dạng câu">
          <span className="w-20 text-sm text-muted">Loại câu</span>
          <FilterChip active={type === ''} onClick={() => reset(setType)('')}>Tất cả</FilterChip>
          {(Object.keys(TYPE_LABELS) as QuestionType[]).map((t) => (
            <FilterChip key={t} active={type === t} onClick={() => reset(setType)(type === t ? '' : t)}>
              {TYPE_LABELS[t]}
            </FilterChip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo mức độ">
          <span className="w-20 text-sm text-muted">Mức độ</span>
          <FilterChip active={level === ''} onClick={() => reset(setLevel)('')}>Tất cả</FilterChip>
          {([1, 2, 3, 4] as Level[]).map((l) => (
            <FilterChip key={l} active={level === l} onClick={() => reset(setLevel)(level === l ? '' : l)}>
              {LEVEL_LABELS[l]}
            </FilterChip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 text-sm text-muted">Trong đề</span>
          <Segmented
            small
            label="Lọc câu đã dùng trong đề"
            value={usage}
            onChange={(v) => reset(setUsage)(v)}
            options={[
              { value: '', label: 'Tất cả' },
              { value: 'unused', label: 'Chưa dùng' },
              { value: 'used', label: 'Đã dùng' },
            ]}
          />
        </div>
      </div>

      {picked.size > 0 && (
        <div className="sticky top-16 z-20 mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary bg-primary-soft px-4 py-2.5">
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

      <div aria-busy={list.isFetching}>
        <Async
          q={list}
          skeleton={<ListSkeleton rows={4} className="h-32" />}
          isEmpty={(d) => d.items.length === 0}
          empty={
            <EmptyState
              title={filtered ? 'Không có câu nào khớp bộ lọc' : 'Chưa có câu hỏi nào'}
              hint={filtered ? 'Thử bỏ bớt bộ lọc hoặc đổi từ khoá.' : 'Soạn câu đầu tiên, nhập nhanh từ mã LaTeX ex_test hoặc sinh bằng AI.'}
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
            <>
              <p className="mb-2 text-sm text-muted tnum">{d.total} câu</p>
              <ul className={cx('grid gap-3', list.isPlaceholderData && 'opacity-60')}>
                {d.items.map((q) => {
                  const on = picked.has(q.id);
                  return (
                    <li key={q.id}>
                      <Card className={cx('flex gap-3', on && 'border-primary')}>
                        <input type="checkbox" checked={on} onChange={() => toggle(q)} aria-label="Chọn câu này" className="mt-1.5 size-5 shrink-0 accent-[var(--primary)]" />
                        <div className="min-w-0 flex-1">
                          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                            <Chip tone="primary">{TYPE_LABELS[q.type]}</Chip>
                            <Chip>{LEVEL_LABELS[q.level]}</Chip>
                            {q.topic && <Chip>{q.topic}</Chip>}
                            {q.subtopic && <Chip>{q.subtopic}</Chip>}
                          </div>
                          <MathText source={q.content} figures={q.figures} clamp={3} lazy />
                          <UsageLine usedIn={q.usedIn} />
                        </div>
                        <div className="flex shrink-0 flex-col gap-1">
                          <Link to={`/t/questions/${q.id}`} aria-label="Sửa câu hỏi" title="Sửa" className="inline-flex size-10 items-center justify-center rounded-xl hover:bg-primary-soft">
                            <PencilSimple size={20} aria-hidden />
                          </Link>
                          <IconButton label="Xoá câu hỏi" onClick={() => setDel(q)}>
                            <Trash size={20} aria-hidden />
                          </IconButton>
                        </div>
                      </Card>
                    </li>
                  );
                })}
              </ul>
              <Pagination page={d.page} pageSize={d.pageSize} total={d.total} onPage={setPage} />
            </>
          )}
        </Async>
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
          <Link to={`/t/exams/${u.examId}`} className="text-primary hover:underline">
            {u.title}
          </Link>
          {i < shown.length - 1 && ','}
        </span>
      ))}
      {usedIn.length > shown.length && <span className="text-muted">và {usedIn.length - shown.length} đề khác</span>}
    </p>
  );
}
