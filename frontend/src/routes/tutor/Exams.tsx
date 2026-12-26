import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DotsThreeCircle, FileArrowUp, FilePlus, PaperPlaneTilt, PencilSimple, Presentation, Printer, Trash, Files } from '../../components/icons';
import { matchesSearch, type ExamSummary, t } from '@toan12/shared';
import { api } from '../../lib/api';
import { fmtDate, fmtScore } from '../../lib/format';
import { Async, Button, Card, EmptyState, IconButton, LinkButton, ListSkeleton, TextInput, cx } from '../../components/ui';
import { ConfirmDialog, Dialog } from '../../components/Dialog';
import { Fit, Page, PanelField, Slicer } from '../../components/layout';
import { useNoScroll } from '../../lib/hooks';
import { useToast } from '../../components/Toast';
import { AssignDialog } from './AssignDialog';

export function Exams() {
  const qc = useQueryClient();
  const toast = useToast();
  const [text, setText] = useState('');
  const [time, setTime] = useState<'' | 'limited' | 'free'>('');
  const [sort, setSort] = useState<'new' | 'name' | 'size'>('new');
  const fit = useNoScroll();
  const [del, setDel] = useState<ExamSummary | null>(null);
  const [assign, setAssign] = useState<ExamSummary | null>(null);
  const q = useQuery({ queryKey: ['exams', ''], queryFn: () => api.exams.list() });
  const remove = useMutation({
    mutationFn: (id: string) => api.exams.remove(id),
    onSuccess: () => {
      toast.success(t('Đã xoá đề.'));
      setDel(null);
      void qc.invalidateQueries({ queryKey: ['exams'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Page
      icon={Files}
      title={t('Đề')}
      actions={
        <>
          <LinkButton small to="/t/exams/new">
            <FilePlus size={18} aria-hidden />{t(' Ghép từ ngân hàng')}
          </LinkButton>
          <LinkButton small to="/t/import?mode=exam" variant="primary">
            <FileArrowUp size={18} aria-hidden />{t(' Nhập cả đề')}
          </LinkButton>
        </>
      }
      panel={{
        active: Number(!!text) + Number(!!time),
        onClear: () => {
          setText('');
          setTime('');
        },
        children: (
          <>
            <PanelField label={t('Tìm đề')}>
              <TextInput type="search" placeholder={t('Tên đề')} value={text} onChange={(e) => setText(e.target.value)} />
            </PanelField>
            <Slicer
              label={t('Thời gian làm bài')}
              value={time}
              onChange={setTime}
              options={[
                { value: '', label: t('Tất cả'), count: q.data?.exams.length },
                { value: 'limited', label: t('Có giới hạn'), count: q.data?.exams.filter((e) => e.durationMin).length },
                { value: 'free', label: t('Không giới hạn'), count: q.data?.exams.filter((e) => !e.durationMin).length },
              ]}
            />
            <Slicer
              label={t('Sắp xếp')}
              value={sort}
              onChange={setSort}
              options={[
                { value: 'new', label: t('Mới sửa trước') },
                { value: 'name', label: t('Theo tên') },
                { value: 'size', label: t('Nhiều câu trước') },
              ]}
            />
          </>
        ),
      }}
    >
      <Async
        q={q}
        skeleton={<ListSkeleton rows={6} className="h-12" />}
        isEmpty={(d) => d.exams.length === 0}
        empty={<EmptyState title={t('Chưa có đề nào')} hint={t('Dán cả đề LaTeX (câu hỏi tự vào ngân hàng) hoặc chọn câu từ ngân hàng để ghép đề.')} action={<div className="flex flex-wrap justify-center gap-2"><LinkButton to="/t/import?mode=exam" variant="primary">{t('Nhập cả đề')}</LinkButton><LinkButton to="/t/exams/new">{t('Ghép từ ngân hàng')}</LinkButton></div>} />}
      >
        {(d) => {
          const list = d.exams
            .filter((e) => matchesSearch(e.title + ' ' + e.description, text) && (!time || !!e.durationMin === (time === 'limited')))
            .sort((a, b) => (sort === 'name' ? a.title.localeCompare(b.title, 'vi', { numeric: true }) : sort === 'size' ? b.questionCount - a.questionCount : b.updatedAt.localeCompare(a.updatedAt)));
          if (!list.length) return <EmptyState title={t('Không có đề nào khớp')} hint={t('Thử từ khoá hoặc bộ lọc khác.')} />;
          return (
            <Card raised={false} className="flex min-w-0 flex-col !border-0 !bg-transparent !p-0 fit:min-h-0 fit:flex-1 fit:!border fit:!bg-surface fit:!px-3 fit:!py-1.5">
              <Fit remember="de" items={list} row={46} head={34} mobile={8} resetKey={text + time + sort} unit={t('đề')}>
                {(slice) =>
                  !fit ? (
                    <ul className="grid grid-cols-[minmax(0,1fr)] gap-2.5">
                      {slice.map((e) => (
                        <li key={e.id}>
                          <Card raised={false} className="flex items-center gap-1.5 !py-1.5 !pl-3.5 !pr-1.5">
                            <Link to={`/t/exams/${e.id}`} className="block min-w-0 flex-1 py-1">
                              <span className="block truncate font-semibold">{e.title}</span>
                              <span className="block truncate text-[13px] text-muted tnum">
                                {t('{0} câu, {1} điểm{2}', e.questionCount, fmtScore(e.maxScore), e.durationMin ? t(', {0} phút', e.durationMin) : '')}
                              </span>
                            </Link>
                            <PhoneActions e={e} onAssign={setAssign} onDelete={setDel} />
                          </Card>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <table className="w-full table-fixed text-left text-sm">
                      <thead className="text-xs text-muted">
                        <tr className="h-[34px]">
                          <th className="font-medium">{t('Tên đề')}</th>
                          <th className="w-16 font-medium">{t('Số câu')}</th>
                          <th className="w-16 font-medium">{t('Điểm')}</th>
                          <th className="w-32 font-medium">{t('Thời gian')}</th>
                          <th className="w-24 font-medium">{t('Sửa ngày')}</th>
                          <th className="w-68 font-medium">
                            <span className="sr-only">{t('Thao tác')}</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {slice.map((e) => (
                          <tr key={e.id} className="h-[46px] border-t border-line">
                            <td className="truncate pr-3">
                              <Link to={`/t/exams/${e.id}`} title={e.title} className="font-semibold hover:text-primary hover:underline">
                                {e.title}
                              </Link>
                            </td>
                            <td className="tnum">{e.questionCount}</td>
                            <td className="tnum">{fmtScore(e.maxScore)}</td>
                            <td className="truncate text-muted tnum">{e.durationMin ? t('{0} phút', e.durationMin) : t('Không giới hạn')}</td>
                            <td className="text-muted tnum">{fmtDate(e.updatedAt)}</td>
                            <td>
                              <ExamActions e={e} onAssign={setAssign} onDelete={setDel} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )
                }
              </Fit>
            </Card>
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
        title={t('Xoá đề?')}
        confirmLabel={t('Xoá')}
        message={t('Đề "{0}" sẽ bị ẩn. Các bài đã giao và đã làm vẫn được giữ nguyên.', del?.title ?? '')}
      />
    </Page>
  );
}

/** Điện thoại: giữ nút hay dùng nhất, các việc còn lại nằm trong hộp có tên rõ ràng */
function PhoneActions({ e, onAssign, onDelete }: { e: ExamSummary; onAssign: (e: ExamSummary) => void; onDelete: (e: ExamSummary) => void }) {
  const [open, setOpen] = useState(false);
  const row = 'flex min-h-12 w-full items-center gap-3 rounded-xl px-2 font-medium hover:bg-primary-soft';
  return (
    <>
      <Button small onClick={() => onAssign(e)} aria-label={t('Giao bài {0}', e.title)}>
        <PaperPlaneTilt size={16} aria-hidden />{t(' Giao')}
      </Button>
      <IconButton label={t('Việc khác với {0}', e.title)} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <DotsThreeCircle size={22} aria-hidden />
      </IconButton>
      <Dialog open={open} onClose={() => setOpen(false)} title={e.title}>
        <div className="grid">
          <Link to={`/t/exams/${e.id}`} className={row}>
            <PencilSimple size={20} className="text-primary" aria-hidden />{t(' Sửa đề')}
          </Link>
          <Link to={`/t/present/${e.id}`} className={row}>
            <Presentation size={20} className="text-primary" aria-hidden />{t(' Trình chiếu')}
          </Link>
          <Link to={`/t/print/${e.id}`} className={row}>
            <Printer size={20} className="text-primary" aria-hidden />{t(' In hoặc lưu PDF')}
          </Link>
          <button
            type="button"
            className={cx(row, 'text-bad')}
            onClick={() => {
              setOpen(false);
              onDelete(e);
            }}
          >
            <Trash size={20} aria-hidden />{t(' Xoá đề')}
          </button>
        </div>
      </Dialog>
    </>
  );
}

const ICON_LINK = 'inline-flex size-9 items-center justify-center rounded-lg hover:bg-primary-soft pointer-coarse:size-11';
function ExamActions({ e, onAssign, onDelete }: { e: ExamSummary; onAssign: (e: ExamSummary) => void; onDelete: (e: ExamSummary) => void }) {
  return (
    <div className="flex items-center justify-end gap-0.5">
      <Button small className="mr-1 !min-h-8 pointer-coarse:!min-h-11" onClick={() => onAssign(e)} aria-label={t('Giao bài {0}', e.title)}>
        <PaperPlaneTilt size={16} aria-hidden />{t(' Giao bài')}
      </Button>
      <Link to={`/t/present/${e.id}`} aria-label={t('Trình chiếu {0}', e.title)} title={t('Trình chiếu')} className={ICON_LINK}>
        <Presentation size={18} aria-hidden />
      </Link>
      <Link to={`/t/print/${e.id}`} aria-label={t('In hoặc lưu PDF {0}', e.title)} title={t('In / PDF')} className={ICON_LINK}>
        <Printer size={18} aria-hidden />
      </Link>
      <Link to={`/t/exams/${e.id}`} aria-label={t('Sửa {0}', e.title)} title={t('Sửa')} className={ICON_LINK}>
        <PencilSimple size={18} aria-hidden />
      </Link>
      <IconButton label={t('Xoá {0}', e.title)} className="!size-9 pointer-coarse:!size-11" onClick={() => onDelete(e)}>
        <Trash size={18} aria-hidden />
      </IconButton>
    </div>
  );
}
