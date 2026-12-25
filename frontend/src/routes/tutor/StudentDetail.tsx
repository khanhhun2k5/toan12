// Hồ sơ một học sinh: tiến độ, huy hiệu, gửi lời khen, biểu đồ, bài đã giao, buổi học.
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CaretLeft, Heart } from '@phosphor-icons/react';
import { api, type PraiseSticker } from '../../lib/api';
import { Async, Button, Card, Field, FormErrors, LinkButton, PageHeader, PageSkeleton, TextArea, cx } from '../../components/ui';
import { Dialog } from '../../components/Dialog';
import { OralReviews } from './OralReviews';
import { BadgesCard, Charts, ProgressCard } from '../../components/StudentInsights';
import { StudentAssignments, StudentSessions } from '../../components/lists';
import { PraiseList, STICKERS } from '../../components/Rewards';
import { useToast } from '../../components/Toast';

export default function StudentDetail() {
  const { id = '' } = useParams();
  const [praise, setPraise] = useState(false);
  const users = useQuery({ queryKey: ['users'], queryFn: () => api.users.list() });
  const progress = useQuery({ queryKey: ['progress', id], queryFn: () => api.progress(id) });
  const student = users.data?.students?.find((s) => s.id === id);

  return (
    <div className="grid gap-5">
      <div>
        <Link to="/t/students" className="mb-2 inline-flex items-center gap-1 font-semibold text-primary hover:underline">
          <CaretLeft size={16} aria-hidden /> Danh sách học sinh
        </Link>
        <PageHeader
          title={student?.displayName ?? 'Học sinh'}
          subtitle={[student?.school, student?.note].filter(Boolean).join(', ') || undefined}
          actions={
            <>
              <LinkButton to={`/t/quick?student=${id}`}>Ra đề cho học sinh này</LinkButton>
              <Button onClick={() => setPraise(true)}>
                <Heart size={20} weight="fill" aria-hidden /> Gửi lời khen
              </Button>
            </>
          }
        />
      </div>
      <OralReviews studentId={id} />
      <ProgressCard studentId={id} />
      <Charts studentId={id} />
      <div className="grid gap-4 lg:grid-cols-2">
        <BadgesCard studentId={id} />
        <Card>
          <h2 className="mb-3 text-lg font-semibold">Lời khen đã gửi</h2>
          <Async q={progress} skeleton={<PageSkeleton />}>
            {(p) => <PraiseList praises={p.praises} limit={5} />}
          </Async>
        </Card>
      </div>
      <section aria-labelledby="hw">
        <h2 id="hw" className="mb-3 text-lg font-semibold">
          Bài đã giao
        </h2>
        <StudentAssignments studentId={id} resultPath={(a) => `/t/result/${a}`} />
      </section>
      <section aria-labelledby="ss">
        <h2 id="ss" className="mb-3 text-lg font-semibold">
          Các buổi học
        </h2>
        <StudentSessions studentId={id} />
      </section>
      <PraiseDialog open={praise} studentId={id} onClose={() => setPraise(false)} />
    </div>
  );
}

function PraiseDialog({ open, studentId, onClose }: { open: boolean; studentId: string; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [sticker, setSticker] = useState<PraiseSticker>('star');
  const [message, setMessage] = useState('');
  const send = useMutation({
    mutationFn: () => api.praises.create({ studentId, message: message.trim(), sticker }),
    onSuccess: () => {
      toast.success('Đã gửi lời khen.');
      setMessage('');
      void qc.invalidateQueries({ queryKey: ['progress', studentId] });
      onClose();
    },
  });
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Gửi lời khen"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Huỷ
          </Button>
          <Button onClick={() => send.mutate()} loading={send.isPending} disabled={!message.trim()}>
            Gửi
          </Button>
        </>
      }
    >
      <Field label="Chọn biểu tượng" group>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Biểu tượng">
          {STICKERS.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={sticker === s.id}
              onClick={() => setSticker(s.id)}
              className={cx('flex min-h-16 w-20 flex-col items-center justify-center gap-1 rounded-xl border-2 text-sm transition active:scale-95', sticker === s.id ? 'border-primary bg-primary-soft' : 'border-line')}
            >
              <s.Icon size={28} weight="fill" className="text-reward" aria-hidden />
              {s.label}
            </button>
          ))}
        </div>
      </Field>
      <Field label="Lời nhắn" hint={`${message.length}/300 ký tự`}>
        <TextArea rows={3} maxLength={300} value={message} onChange={(e) => setMessage(e.target.value)} />
      </Field>
      <FormErrors error={send.error} />
    </Dialog>
  );
}
