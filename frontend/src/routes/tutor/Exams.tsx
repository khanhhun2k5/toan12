import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, FileArrowUp, FilePlus, MagnifyingGlass, PaperPlaneTilt, PencilSimple, Presentation, Printer, Trash } from '@phosphor-icons/react';
import { matchesSearch, type ExamSummary } from '@toan12/shared';
import { api } from '../../lib/api';
import { fmtDate, fmtScore } from '../../lib/format';
import { Async, Button, Card, EmptyState, IconButton, LinkButton, ListSkeleton, PageHeader, TextInput } from '../../components/ui';
import { ConfirmDialog } from '../../components/Dialog';
import { useToast } from '../../components/Toast';
import { AssignDialog } from './AssignDialog';

export function Exams() {
  const qc = useQueryClient();
  const toast = useToast();
  const [text, setText] = useState('');
  const [del, setDel] = useState<ExamSummary | null>(null);
  const [assign, setAssign] = useState<ExamSummary | null>(null);
  const q = useQuery({ queryKey: ['exams', ''], queryFn: () => api.exams.list() });
  const remove = useMutation({
    mutationFn: (id: string) => api.exams.remove(id),
    onSuccess: () => {
      toast.success('Đã xoá đề.');
      setDel(null);
      void qc.invalidateQueries({ queryKey: ['exams'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader
        title="Đề"
        subtitle="Các đề đã soạn, giao bài hoặc trình chiếu khi dạy."
        actions={
          <div className="flex flex-wrap gap-2">
            <LinkButton to="/t/exams/new">
              <FilePlus size={20} aria-hidden /> Ghép từ ngân hàng
            </LinkButton>
            <LinkButton to="/t/import?mode=exam" variant="primary">
              <FileArrowUp size={20} aria-hidden /> Nhập cả đề
            </LinkButton>
          </div>
        }
      />
      <div className="relative mb-4">
        <MagnifyingGlass size={20} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
        <TextInput type="search" aria-label="Tìm đề" placeholder="Tìm theo tên đề" value={text} onChange={(e) => setText(e.target.value)} className="!pl-11" />
      </div>
      <Async
        q={q}
        skeleton={<ListSkeleton rows={3} className="h-24" />}
        isEmpty={(d) => d.exams.length === 0}
        empty={<EmptyState title="Chưa có đề nào" hint="Dán cả đề LaTeX (câu hỏi tự vào ngân hàng) hoặc chọn câu từ ngân hàng để ghép đề." action={<div className="flex flex-wrap justify-center gap-2"><LinkButton to="/t/import?mode=exam" variant="primary">Nhập cả đề</LinkButton><LinkButton to="/t/exams/new">Ghép từ ngân hàng</LinkButton></div>} />}
      >
        {(d) => {
          const list = d.exams.filter((e) => matchesSearch(e.title + ' ' + e.description, text));
          if (!list.length) return <EmptyState title="Không có đề nào khớp" hint="Thử từ khoá khác." />;
          return (
            <ul className="grid gap-3">
              {list.map((e) => (
                <li key={e.id}>
                  <Card className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <Link to={`/t/exams/${e.id}`} className="text-lg font-semibold hover:text-primary hover:underline">
                        {e.title}
                      </Link>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-muted tnum">
                        <span>{e.questionCount} câu</span>
                        <span>Tổng {fmtScore(e.maxScore)} điểm</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock size={14} aria-hidden /> {e.durationMin ? `${e.durationMin} phút` : 'Không giới hạn'}
                        </span>
                        <span>Sửa {fmtDate(e.updatedAt)}</span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button small onClick={() => setAssign(e)}>
                        <PaperPlaneTilt size={18} aria-hidden /> Giao bài
                      </Button>
                      <LinkButton to={`/t/present/${e.id}`} small>
                        <Presentation size={18} aria-hidden /> Trình chiếu
                      </LinkButton>
                      <LinkButton to={`/t/print/${e.id}`} small>
                        <Printer size={18} aria-hidden /> In / PDF
                      </LinkButton>
                      <Link to={`/t/exams/${e.id}`} aria-label="Sửa đề" title="Sửa" className="inline-flex size-10 items-center justify-center rounded-xl hover:bg-primary-soft">
                        <PencilSimple size={20} aria-hidden />
                      </Link>
                      <IconButton label="Xoá đề" onClick={() => setDel(e)}>
                        <Trash size={20} aria-hidden />
                      </IconButton>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          );
        }}
      </Async>
      <AssignDialog exam={assign} onClose={() => setAssign(null)} />
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        onConfirm={() => del && remove.mutate(del.id)}
        loading={remove.isPending}
        danger
        title="Xoá đề?"
        confirmLabel="Xoá"
        message={`Đề "${del?.title ?? ''}" sẽ bị ẩn. Các bài đã giao và đã làm vẫn được giữ nguyên.`}
      />
    </div>
  );
}
