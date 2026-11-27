// Ngân hàng câu hỏi: tìm kiếm không dấu, lọc, chọn nhiều câu để tạo đề.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileArrowUp, FilePlus, MagnifyingGlass, PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import { LEVEL_LABELS, TYPE_LABELS, type Level, type Question, type QuestionType } from '@toan12/shared';
import { api } from '../../lib/api';
import { useDebounced } from '../../lib/hooks';
import { Async, Button, Card, Chip, EmptyState, FilterChip, IconButton, LinkButton, ListSkeleton, PageHeader, Pagination, TextInput, cx } from '../../components/ui';
import { ConfirmDialog } from '../../components/Dialog';
import { MathText } from '../../components/MathText';
import { useToast } from '../../components/Toast';

const PAGE_SIZE = 20;

export function Questions() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [text, setText] = useState('');
  const [type, setType] = useState<QuestionType | ''>('');
  const [level, setLevel] = useState<Level | ''>('');
  const [topic, setTopic] = useState('');
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState<Map<string, Question>>(new Map());
  const [del, setDel] = useState<Question | null>(null);
  const search = useDebounced(text, 250);

  const params = { q: search, type, level, topic, page, pageSize: PAGE_SIZE };
  const list = useQuery({ queryKey: ['questions', params], queryFn: () => api.questions.list(params), placeholderData: keepPreviousData });
  const topics = useQuery({ queryKey: ['question-topics'], queryFn: api.questions.topics });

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
          placeholder="Tìm theo nội dung, chủ đề, thẻ (không cần gõ dấu)"
          value={text}
          onChange={(e) => reset(setText)(e.target.value)}
          className="!min-h-14 !pl-12 !text-lg"
        />
      </div>

      <div className="mb-4 grid gap-2">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo dạng câu">
          <span className="w-16 text-sm text-muted">Dạng</span>
          <FilterChip active={type === ''} onClick={() => reset(setType)('')}>Tất cả</FilterChip>
          {(Object.keys(TYPE_LABELS) as QuestionType[]).map((t) => (
            <FilterChip key={t} active={type === t} onClick={() => reset(setType)(type === t ? '' : t)}>
              {TYPE_LABELS[t]}
            </FilterChip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo mức độ">
          <span className="w-16 text-sm text-muted">Mức độ</span>
          <FilterChip active={level === ''} onClick={() => reset(setLevel)('')}>Tất cả</FilterChip>
          {([1, 2, 3, 4] as Level[]).map((l) => (
            <FilterChip key={l} active={level === l} onClick={() => reset(setLevel)(level === l ? '' : l)}>
              {LEVEL_LABELS[l]}
            </FilterChip>
          ))}
        </div>
        {topics.data && topics.data.topics.length > 0 && (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo chủ đề">
            <span className="w-16 text-sm text-muted">Chủ đề</span>
            <FilterChip active={topic === ''} onClick={() => reset(setTopic)('')}>Tất cả</FilterChip>
            {topics.data.topics.slice(0, 14).map((t) => (
              <FilterChip key={t.topic} active={topic === t.topic} onClick={() => reset(setTopic)(topic === t.topic ? '' : t.topic)}>
                {t.topic || 'Chưa phân loại'} ({t.count})
              </FilterChip>
            ))}
          </div>
        )}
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
              title={search || type || level || topic ? 'Không có câu nào khớp bộ lọc' : 'Chưa có câu hỏi nào'}
              hint={search || type || level || topic ? 'Thử bỏ bớt bộ lọc hoặc đổi từ khoá.' : 'Soạn câu đầu tiên hoặc nhập nhanh từ mã LaTeX ex_test.'}
              action={
                <div className="flex gap-2">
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
                          </div>
                          <MathText source={q.content} figures={q.figures} clamp={3} lazy />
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
