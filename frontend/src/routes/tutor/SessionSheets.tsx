// Phiếu của buổi học: mỗi phiếu là một đề, buổi nào cũng thêm được nhiều phiếu, không phân loại.
// Mỗi phiếu có hạn nộp và kết quả nếu đã giao; in / lưu PDF, giao bài, gỡ.
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardText, FileArrowUp, FilePlus, Lightning, MagicWand, PaperPlaneTilt, Plus, Printer, Sparkle, X } from '../../components/icons';
import { LEVEL_LABELS, STATUS_LABELS, matchesSearch, type Level, type Session, type SessionSheet, t } from '@toan12/shared';
import { api } from '../../lib/api';
import { fmtDate, fmtDateTime, fmtScore, fmtYmd } from '../../lib/format';
import { Button, EmptyState, ErrorState, Field, FormErrors, IconButton, ListSkeleton, Segmented, Select, TextInput, cx } from '../../components/ui';
import { Dialog } from '../../components/Dialog';
import { useToast } from '../../components/Toast';
import { useExams } from '../../features/ExamPicker';
import { AssignDialog } from './AssignDialog';

const TOOL = '!size-8 pointer-coarse:!size-11';

export function SessionSheets({ s }: { s: Session }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [assign, setAssign] = useState<SessionSheet | null>(null);
  const detach = useMutation({
    mutationFn: (examId: string) => api.sessions.removeSheet(s.id, examId),
    onSuccess: () => {
      toast.success(t('Đã gỡ phiếu khỏi buổi học (đề vẫn còn trong mục Đề).'));
      void qc.invalidateQueries({ queryKey: ['sessions'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <section aria-label={t('Phiếu của buổi học')} className="grid gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">{t('Phiếu')}{s.sheets.length > 0 && ` (${s.sheets.length})`}</h3>
        <Button variant="secondary" small className="!min-h-8 !px-2.5 pointer-coarse:!min-h-11" onClick={() => setAdding(true)}>
          <Plus size={16} aria-hidden />{t(' Thêm phiếu')}
        </Button>
      </div>
      {s.sheets.length > 0 && (
        <ul className="grid gap-1.5">
          {s.sheets.map((x) => (
            <li key={x.examId} className="flex min-w-0 items-center gap-2 rounded-xl bg-bg py-1.5 pl-2.5 pr-1">
              <ClipboardText size={18} className="shrink-0 text-primary" aria-hidden />
              <div className="min-w-0 flex-1 leading-tight">
                <Link to={`/t/exams/${x.examId}`} title={x.title} className="block truncate text-sm font-medium hover:underline">
                  {x.title}
                </Link>
                <SheetStatus a={x.assignment} studentId={s.studentId} />
              </div>
              <div className="flex shrink-0">
                <IconButton label={`${x.assignment ? t('Giao lại') : t('Giao bài')}: ${x.title}`} className={cx(TOOL, 'text-primary')} onClick={() => setAssign(x)}>
                  <PaperPlaneTilt size={18} aria-hidden />
                </IconButton>
                <Link to={`/t/print/${x.examId}?session=${s.id}`} aria-label={t('In hoặc lưu PDF: {0}', x.title)} title={t('In hoặc lưu PDF')} className={cx('inline-flex items-center justify-center rounded-xl hover:bg-primary-soft', 'size-8 pointer-coarse:size-11')}>
                  <Printer size={18} aria-hidden />
                </Link>
                <IconButton label={t('Gỡ phiếu: {0}', x.title)} className={TOOL} disabled={detach.isPending} onClick={() => detach.mutate(x.examId)}>
                  <X size={18} aria-hidden />
                </IconButton>
              </div>
            </li>
          ))}
        </ul>
      )}
      {adding && <AddSheetDialog session={s} onClose={() => setAdding(false)} />}
      <AssignDialog exam={assign ? { id: assign.examId, title: assign.title } : null} onClose={() => setAssign(null)} preset={{ studentId: s.studentId, kind: 'homework' }} />
    </section>
  );
}

function SheetStatus({ a, studentId }: { a: SessionSheet['assignment']; studentId: string }) {
  if (!a) return <p className="text-xs text-muted">{t('Chưa giao')}</p>;
  const due = a.dueAt ? t('Hạn {0}', fmtDateTime(a.dueAt)) : t('Không có hạn');
  const result = a.score10 !== null ? t('{0}, {1} điểm', STATUS_LABELS[a.status].toLowerCase(), fmtScore(a.score10)) : STATUS_LABELS[a.status].toLowerCase();
  return (
    <Link to={a.score10 !== null && a.attemptId ? `/t/result/${a.attemptId}` : `/t/homework?hs=${studentId}`} className={cx('block text-xs tnum hover:underline', a.status === 'overdue' ? 'font-semibold text-bad' : 'text-muted')}>
      {due}, {result}
    </Link>
  );
}

type Way = 'existing' | 'auto' | 'new';

function AddSheetDialog({ session, onClose }: { session: Session; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();
  const [way, setWay] = useState<Way>('existing');
  const topics = useQuery({ queryKey: ['question-topics'], queryFn: api.questions.topics, enabled: way === 'auto' });
  const exams = useExams();
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [topic, setTopic] = useState('');
  const [subtopic, setSubtopic] = useState('');
  const [level, setLevel] = useState<Level | ''>('');
  const [mcq, setMcq] = useState(6);
  const [tf, setTf] = useState(2);
  const [short, setShort] = useState(2);
  const defaultTitle = t('Phiếu {0}{1}', fmtYmd(session.date), session.topic ? `: ${t(session.topic)}` : '');
  const [title, setTitle] = useState('');
  // Mặc định theo chủ đề buổi học nếu ngân hàng có chủ đề đó
  const chosen = topic || (topics.data?.topics.some((x) => x.topic === session.topic) ? session.topic : '');
  const info = topics.data?.topics.find((x) => x.topic === chosen);

  const done = (msg: string) => {
    toast.success(msg);
    void qc.invalidateQueries({ queryKey: ['sessions'] });
    void qc.invalidateQueries({ queryKey: ['exams'] });
    void qc.invalidateQueries({ queryKey: ['questions'] });
    onClose();
  };

  const auto = useMutation({
    mutationFn: () =>
      api.exams.auto({
        title: (title || defaultTitle).trim().slice(0, 200),
        topic: chosen,
        subtopic: subtopic || undefined,
        level: level || null,
        studentId: session.studentId,
        counts: { mcq, tf, short },
        sheet: { sessionId: session.id },
      }),
    onSuccess: (r) => {
      const missing = r.shortage.mcq + r.shortage.tf + r.shortage.short;
      done(t('Đã tạo phiếu {0} câu', r.exam.questionCount) + (missing ? t(', ngân hàng còn thiếu {0} câu', missing) : '') + (r.reused ? t(', có {0} câu học sinh đã gặp', r.reused) : '') + '.');
    },
  });
  const pick = useMutation({ mutationFn: () => api.sessions.addSheets(session.id, [...picked]), onSuccess: () => done(t('Đã thêm {0} phiếu vào buổi học.', picked.size)) });

  const attached = new Set(session.sheets.map((x) => x.examId));
  const list = (exams.data?.exams ?? []).filter((x) => !attached.has(x.id) && matchesSearch(x.title, search));
  const toggle = (id: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (!n.delete(id)) n.add(id);
      return n;
    });

  const back = `session=${session.id}`;
  const count = (lbl: string, v: number, set: (n: number) => void) => (
    <Field label={lbl}>
      <TextInput type="number" inputMode="numeric" min={0} max={50} value={v} onChange={(e) => set(Math.max(0, Math.min(50, Math.floor(Number(e.target.value) || 0))))} />
    </Field>
  );

  return (
    <Dialog
      open
      onClose={onClose}
      title={t('Thêm phiếu')}
      wide
      footer={
        way === 'auto' ? (
          <Button onClick={() => auto.mutate()} loading={auto.isPending} disabled={!chosen || mcq + tf + short < 1}>
            <Lightning size={18} aria-hidden />{t(' Tạo phiếu {0} câu', mcq + tf + short)}
          </Button>
        ) : way === 'existing' ? (
          <Button onClick={() => pick.mutate()} loading={pick.isPending} disabled={!picked.size}>
            {picked.size ? t('Thêm {0} phiếu', picked.size) : t('Chọn đề để thêm')}
          </Button>
        ) : undefined
      }
    >
      <p className="text-sm text-muted">
        {t('Buổi {0} của {1}{2}.', fmtYmd(session.date), session.studentName, session.topic ? t(', chủ đề: {0}', t(session.topic)) : '')}
      </p>
      <Segmented
        label={t('Cách thêm phiếu')}
        value={way}
        onChange={setWay}
        options={[
          { value: 'existing', label: t('Đề có sẵn') },
          { value: 'auto', label: t('Tạo nhanh') },
          { value: 'new', label: t('Soạn mới') },
        ]}
      />

      {way === 'existing' && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <TextInput type="search" aria-label={t('Tìm theo tên đề')} placeholder={t('Tên đề, không cần dấu')} value={search} onChange={(e) => setSearch(e.target.value)} />
          {exams.isPending ? (
            <ListSkeleton rows={4} className="h-10" />
          ) : exams.isError ? (
            <ErrorState message={exams.error.message} onRetry={() => void exams.refetch()} />
          ) : !list.length ? (
            <EmptyState title={t('Không có đề nào khớp')} hint={t('Đổi từ khoá, hoặc tạo phiếu mới.')} />
          ) : (
            <ul className="h-72 overflow-y-auto rounded-xl border border-line">
              {list.map((x) => (
                <li key={x.id} className="border-b border-line last:border-0">
                  <label className={cx('flex min-h-11 cursor-pointer items-center gap-3 px-3', picked.has(x.id) ? 'bg-primary-soft' : 'hover:bg-bg')}>
                    <input type="checkbox" checked={picked.has(x.id)} onChange={() => toggle(x.id)} className="size-5 shrink-0 accent-[var(--primary)]" />
                    <span className="min-w-0 flex-1 truncate font-medium" title={x.title}>
                      {x.title}
                    </span>
                    <span className="shrink-0 text-xs text-muted tnum">
                      {t('{0} câu, {1}', x.questionCount, fmtDate(x.updatedAt))}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          {pick.error && <FormErrors error={pick.error} />}
        </div>
      )}

      {way === 'auto' && (
        <div className="grid grid-cols-1 gap-4">
          <Field label={t('Tên phiếu')}>
            <TextInput value={title} onChange={(e) => setTitle(e.target.value)} placeholder={defaultTitle} maxLength={200} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={t('Chủ đề')}>
              <Select
                value={chosen}
                onChange={(e) => {
                  setTopic(e.target.value);
                  setSubtopic('');
                }}
              >
                <option value="">{t('Chọn chủ đề')}</option>
                {topics.data?.topics.map((x) => (
                  <option key={x.topic} value={x.topic}>
                    {t(x.topic)} ({x.count})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t('Dạng bài')}>
              <Select value={subtopic} onChange={(e) => setSubtopic(e.target.value)} disabled={!info?.subtopics.length}>
                <option value="">{t('Mọi dạng')}</option>
                {info?.subtopics.map((x) => (
                  <option key={x.subtopic} value={x.subtopic}>
                    {t(x.subtopic)} ({x.count})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t('Mức độ')}>
              <Select value={level} onChange={(e) => setLevel(e.target.value ? (Number(e.target.value) as Level) : '')}>
                <option value="">{t('Mọi mức độ')}</option>
                {([1, 2, 3, 4] as Level[]).map((l) => (
                  <option key={l} value={l}>
                    {LEVEL_LABELS[l]}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {count(t('Trắc nghiệm'), mcq, setMcq)}
            {count(t('Đúng/sai'), tf, setTf)}
            {count(t('Trả lời ngắn'), short, setShort)}
          </div>
          <p className="text-sm text-muted">{t('Câu được chọn ngẫu nhiên, ưu tiên câu {0} chưa từng được giao. Sau khi tạo có thể sửa trong mục Đề.', session.studentName)}</p>
          {topics.data && !topics.data.topics.length && <p className="text-sm text-warn">{t('Ngân hàng chưa có câu nào. Hãy sang mục Soạn mới và chọn Sinh đề mới.')}</p>}
          {auto.error && <FormErrors error={auto.error} />}
        </div>
      )}

      {way === 'new' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <NewWay icon={<MagicWand size={24} aria-hidden />} title={t('Sinh đề mới')} hint={t('26 chủ đề, có ngay, không dùng AI')} onClick={() => navigate(`/t/quick?student=${session.studentId}&${back}`)} />
          <NewWay icon={<FilePlus size={24} aria-hidden />} title={t('Ghép từ đề cũ')} hint={t('Tự chọn từng câu')} onClick={() => navigate(`/t/exams/new?${back}`)} />
          <NewWay icon={<FileArrowUp size={24} aria-hidden />} title={t('Dán LaTeX')} hint={t('Nhập cả phiếu ex_test')} onClick={() => navigate(`/t/import?mode=exam&${back}`)} />
          <NewWay icon={<Sparkle size={24} aria-hidden />} title={t('Sinh bằng AI')} hint={t('Gemini soạn, thầy/cô duyệt')} onClick={() => navigate(`/t/import?mode=exam&ai=1&${back}`)} />
        </div>
      )}
    </Dialog>
  );
}

function NewWay({ icon, title, hint, onClick }: { icon: React.ReactNode; title: string; hint: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="grid gap-1 rounded-2xl border border-line p-4 text-left transition hover:border-primary hover:bg-primary-soft active:scale-[0.98]">
      <span className="text-primary">{icon}</span>
      <span className="font-semibold">{title}</span>
      <span className="text-sm text-muted">{hint}</span>
    </button>
  );
}

/**
 * Trang soạn đề mở từ "Thêm phiếu > Soạn mới" mang theo ?session=<id>.
 * Máy chủ gắn đề vào buổi trong cùng transaction khi lưu; sau đó quay về trang Buổi học.
 */
export function useSheetTarget(): { sessionId: string } | undefined {
  const [params] = useSearchParams();
  const sessionId = params.get('session');
  return sessionId ? { sessionId } : undefined;
}

export function SheetTargetBanner() {
  return (
    <p className="flex items-center gap-2 rounded-xl bg-primary-soft px-4 py-2.5 text-sm">
      <ClipboardText size={18} className="text-primary" aria-hidden />
      {t('Đang soạn phiếu cho một buổi học. Lưu xong, phiếu tự gắn vào buổi đó.')}
    </p>
  );
}
