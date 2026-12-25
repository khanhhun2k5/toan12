// Phiếu của buổi học: phiếu học tập (làm trên lớp) và phiếu bài tập (về nhà). Mỗi phiếu là một đề:
// in / lưu PDF, sửa, giao online (phiếu bài tập), gỡ. Thêm phiếu: tạo nhanh từ ngân hàng, chọn đề có sẵn, hoặc soạn mới.
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardText, FileArrowUp, FilePlus, Lightning, PaperPlaneTilt, Plus, Printer, Sparkle, X } from '../../components/icons';
import { LEVEL_LABELS, type Level, type Session, type SessionSheet } from '@toan12/shared';
import { api } from '../../lib/api';
import { fmtYmd } from '../../lib/format';
import { Button, Field, FormErrors, IconButton, Segmented, Select, TextInput } from '../../components/ui';
import { Dialog } from '../../components/Dialog';
import { useToast } from '../../components/Toast';
import { AssignDialog } from './AssignDialog';

export type SheetSlot = 'class' | 'homework';
export const SLOT_LABEL: Record<SheetSlot, string> = { class: 'Phiếu học tập', homework: 'Phiếu bài tập' };
const SLOT_FIELD = { class: 'classExamId', homework: 'homeworkExamId' } as const;

export function SessionSheets({ s }: { s: Session }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [adding, setAdding] = useState<SheetSlot | null>(null);
  const [assign, setAssign] = useState<SessionSheet | null>(null);
  const detach = useMutation({
    mutationFn: (slot: SheetSlot) => api.sessions.setSheets(s.id, { [SLOT_FIELD[slot]]: null }),
    onSuccess: () => {
      toast.success('Đã gỡ phiếu khỏi buổi học (đề vẫn còn trong mục Đề).');
      void qc.invalidateQueries({ queryKey: ['sessions'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const slot = (k: SheetSlot, sheet: SessionSheet | null) => (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-bg px-3 py-2">
      <ClipboardText size={18} className="shrink-0 text-muted" aria-hidden />
      <span className="text-sm text-muted">{SLOT_LABEL[k]}:</span>
      {sheet ? (
        <>
          <Link to={`/t/exams/${sheet.examId}`} className="min-w-0 truncate font-medium hover:underline">
            {sheet.title}
          </Link>
          <span className="ml-auto flex items-center gap-1">
            <Link
              to={`/t/print/${sheet.examId}?session=${s.id}&kind=${k}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-primary hover:bg-primary-soft"
            >
              <Printer size={18} aria-hidden /> In / PDF
            </Link>
            {k === 'homework' && (
              <Button variant="ghost" small onClick={() => setAssign(sheet)}>
                <PaperPlaneTilt size={18} aria-hidden /> Giao online
              </Button>
            )}
            <IconButton label={`Gỡ ${SLOT_LABEL[k].toLowerCase()}`} className="!size-9" onClick={() => detach.mutate(k)}>
              <X size={18} aria-hidden />
            </IconButton>
          </span>
        </>
      ) : (
        <Button variant="ghost" small className="ml-auto" onClick={() => setAdding(k)}>
          <Plus size={18} aria-hidden /> Thêm phiếu
        </Button>
      )}
    </div>
  );

  return (
    <div className="mt-1 grid gap-2 md:grid-cols-2 fit:grid-cols-1">
      {slot('class', s.classSheet)}
      {slot('homework', s.homeworkSheet)}
      <AddSheetDialog key={adding ?? 'none'} session={s} slot={adding} onClose={() => setAdding(null)} />
      <AssignDialog exam={assign ? { id: assign.examId, title: assign.title } : null} onClose={() => setAssign(null)} preset={{ studentId: s.studentId, kind: 'homework' }} />
    </div>
  );
}

type Way = 'auto' | 'existing' | 'new';

function AddSheetDialog({ session, slot, onClose }: { session: Session; slot: SheetSlot | null; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();
  const [way, setWay] = useState<Way>('auto');
  const topics = useQuery({ queryKey: ['question-topics'], queryFn: api.questions.topics, enabled: !!slot });
  const exams = useQuery({ queryKey: ['exams', ''], queryFn: () => api.exams.list(), enabled: !!slot && way === 'existing' });
  const [topic, setTopic] = useState('');
  const [subtopic, setSubtopic] = useState('');
  const [level, setLevel] = useState<Level | ''>('');
  const [mcq, setMcq] = useState(6);
  const [tf, setTf] = useState(2);
  const [short, setShort] = useState(2);
  const [examId, setExamId] = useState('');
  const label = slot ? SLOT_LABEL[slot] : '';
  const defaultTitle = `${label} ${fmtYmd(session.date)}${session.topic ? `: ${session.topic}` : ''}`;
  const [title, setTitle] = useState('');
  // Mặc định theo chủ đề buổi học nếu ngân hàng có chủ đề đó
  const t = topic || (topics.data?.topics.some((x) => x.topic === session.topic) ? session.topic : '');
  const info = topics.data?.topics.find((x) => x.topic === t);

  const done = (msg: string) => {
    toast.success(msg);
    void qc.invalidateQueries({ queryKey: ['sessions'] });
    void qc.invalidateQueries({ queryKey: ['exams'] });
    void qc.invalidateQueries({ queryKey: ['questions'] });
    onClose();
  };

  const attach = (id: string) => api.sessions.setSheets(session.id, { [SLOT_FIELD[slot!]]: id });

  const auto = useMutation({
    mutationFn: async () => {
      const r = await api.exams.auto({
        title: (title || defaultTitle).trim(),
        topic: t,
        subtopic: subtopic || undefined,
        level: level || null,
        studentId: session.studentId,
        counts: { mcq, tf, short },
        sheet: { sessionId: session.id, slot: slot! },
      });
      return r;
    },
    onSuccess: (r) => {
      const missing = r.shortage.mcq + r.shortage.tf + r.shortage.short;
      done(
        `Đã tạo ${label.toLowerCase()} ${r.exam.questionCount} câu` +
          (missing ? `, ngân hàng còn thiếu ${missing} câu` : '') +
          (r.reused ? `, có ${r.reused} câu học sinh đã gặp` : '') +
          '.',
      );
    },
  });
  const pick = useMutation({ mutationFn: () => attach(examId), onSuccess: () => done(`Đã gắn ${label.toLowerCase()} vào buổi học.`) });

  const back = `session=${session.id}&slot=${slot}`;
  const count = (lbl: string, v: number, set: (n: number) => void) => (
    <Field label={lbl}>
      <TextInput type="number" inputMode="numeric" min={0} max={50} value={v} onChange={(e) => set(Math.max(0, Math.min(50, Math.floor(Number(e.target.value) || 0))))} />
    </Field>
  );

  return (
    <Dialog
      open={!!slot}
      onClose={onClose}
      title={`Thêm ${label.toLowerCase()}`}
      wide
      footer={
        way === 'auto' ? (
          <Button onClick={() => auto.mutate()} loading={auto.isPending} disabled={!t || mcq + tf + short < 1}>
            <Lightning size={18} aria-hidden /> Tạo phiếu {mcq + tf + short} câu
          </Button>
        ) : way === 'existing' ? (
          <Button onClick={() => pick.mutate()} loading={pick.isPending} disabled={!examId}>
            Gắn vào buổi học
          </Button>
        ) : undefined
      }
    >
      <p className="text-sm text-muted">
        Buổi {fmtYmd(session.date)} của {session.studentName}
        {session.topic ? `, nội dung: ${session.topic}` : ''}.
      </p>
      <Segmented
        label="Cách tạo phiếu"
        value={way}
        onChange={setWay}
        options={[
          { value: 'auto', label: 'Tạo nhanh từ ngân hàng' },
          { value: 'existing', label: 'Chọn đề có sẵn' },
          { value: 'new', label: 'Soạn mới' },
        ]}
      />

      {way === 'auto' && (
        <div className="grid grid-cols-1 gap-4">
          <Field label="Tên phiếu">
            <TextInput value={title} onChange={(e) => setTitle(e.target.value)} placeholder={defaultTitle} maxLength={200} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Chủ đề">
              <Select
                value={t}
                onChange={(e) => {
                  setTopic(e.target.value);
                  setSubtopic('');
                }}
              >
                <option value="">Chọn chủ đề</option>
                {topics.data?.topics.map((x) => (
                  <option key={x.topic} value={x.topic}>
                    {x.topic} ({x.count})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Dạng bài">
              <Select value={subtopic} onChange={(e) => setSubtopic(e.target.value)} disabled={!info?.subtopics.length}>
                <option value="">Mọi dạng</option>
                {info?.subtopics.map((x) => (
                  <option key={x.subtopic} value={x.subtopic}>
                    {x.subtopic} ({x.count})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Mức độ">
              <Select value={level} onChange={(e) => setLevel(e.target.value ? (Number(e.target.value) as Level) : '')}>
                <option value="">Mọi mức độ</option>
                {([1, 2, 3, 4] as Level[]).map((l) => (
                  <option key={l} value={l}>
                    {LEVEL_LABELS[l]}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {count('Trắc nghiệm', mcq, setMcq)}
            {count('Đúng/sai', tf, setTf)}
            {count('Trả lời ngắn', short, setShort)}
          </div>
          <p className="text-sm text-muted">Câu được chọn ngẫu nhiên, ưu tiên câu {session.studentName} chưa từng được giao. Sau khi tạo có thể sửa trong mục Đề.</p>
          {topics.data && !topics.data.topics.length && <p className="text-sm text-warn">Ngân hàng chưa có câu nào. Hãy nhập câu hỏi hoặc sinh bằng AI trước.</p>}
          {auto.error && <FormErrors error={auto.error} />}
        </div>
      )}

      {way === 'existing' && (
        <div className="grid gap-3">
          <Field label="Đề / phiếu đã soạn">
            <Select value={examId} onChange={(e) => setExamId(e.target.value)}>
              <option value="">Chọn đề</option>
              {exams.data?.exams.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.title} ({x.questionCount} câu)
                </option>
              ))}
            </Select>
          </Field>
          {pick.error && <FormErrors error={pick.error} />}
        </div>
      )}

      {way === 'new' && (
        <div className="grid gap-3 sm:grid-cols-3">
          <NewWay icon={<FilePlus size={24} aria-hidden />} title="Ghép từ ngân hàng" hint="Tự chọn từng câu" onClick={() => navigate(`/t/exams/new?${back}`)} />
          <NewWay icon={<FileArrowUp size={24} aria-hidden />} title="Dán LaTeX" hint="Nhập cả phiếu ex_test" onClick={() => navigate(`/t/import?mode=exam&${back}`)} />
          <NewWay icon={<Sparkle size={24} aria-hidden />} title="Sinh bằng AI" hint="Gemini soạn, thầy/cô duyệt" onClick={() => navigate(`/t/import?mode=exam&ai=1&${back}`)} />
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
 * Trang soạn đề mở từ "Thêm phiếu > Soạn mới" mang theo ?session=<id>&slot=class|homework.
 * Lưu xong thì gắn đề vào buổi học và quay về trang Buổi học.
 */
export function useSheetTarget() {
  const [params] = useSearchParams();
  const sessionId = params.get('session') ?? '';
  const raw = params.get('slot');
  const slot: SheetSlot | null = raw === 'class' || raw === 'homework' ? raw : null;
  const target = sessionId && slot ? { sessionId, slot } : null;
  /** Gửi kèm khi tạo đề: máy chủ gắn đề vào buổi trong cùng transaction. */
  return { target, label: slot ? SLOT_LABEL[slot] : '', sheetRef: target ?? undefined };
}

export function SheetTargetBanner({ label }: { label: string }) {
  return (
    <p className="flex items-center gap-2 rounded-xl bg-primary-soft px-4 py-2.5 text-sm">
      <ClipboardText size={18} className="text-primary" aria-hidden />
      Đang soạn <b>{label.toLowerCase()}</b> cho một buổi học. Lưu xong, phiếu tự gắn vào buổi đó.
    </p>
  );
}
