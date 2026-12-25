// Hồ sơ một học sinh: kết quả, bài đã giao, buổi học, khích lệ. Mỗi mục gọn trong một màn hình, đổi học sinh ở dải trái.
import { t, tMany } from '@toan12/shared';
import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck, ChartLineUp, ClipboardText, Heart, Lightning, Medal, Question as ChatIcon } from '../../components/icons';
import { api, type PraiseSticker } from '../../lib/api';
import { Button, Field, FormErrors, LinkButton, Select, Tabs, TextArea, cx } from '../../components/ui';
import { Dialog } from '../../components/Dialog';
import { OralReviews } from './OralReviews';
import { LearningDashboard } from '../../features/learning/LearningDashboard';
import { StudentPanel, usePanelState } from '../../features/learning/StudentPanel';
import { Page, PanelField } from '../../components/layout';
import { RewardsBoard } from '../../components/StudentInsights';
import { StudentAssignments } from '../../components/lists';
import { StudentSessions } from '../../components/StudentSessions';
import { STICKERS } from '../../components/Rewards';
import { useToast } from '../../components/Toast';

const TABS = [
  { value: 'overview', label: t('Kết quả'), icon: ChartLineUp },
  { value: 'homework', label: t('Bài đã giao'), icon: ClipboardText },
  { value: 'sessions', label: tMany('Buổi học'), icon: CalendarCheck },
  { value: 'rewards', label: t('Khích lệ'), icon: Medal },
  { value: 'oral', label: t('Hỏi lại'), icon: ChatIcon },
] as const;
type Tab = (typeof TABS)[number]['value'];

export default function StudentDetail() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab: Tab = TABS.find((t) => t.value === params.get('tab'))?.value ?? 'overview';
  const setTab = (t: Tab) => setParams(t === 'overview' ? {} : { tab: t }, { replace: true });
  const [praise, setPraise] = useState(false);
  const users = useQuery({ queryKey: ['users'], queryFn: () => api.users.list() });
  const oral = useQuery({ queryKey: ['oral-reviews', id], queryFn: () => api.oralReviews.list(id) });
  const student = users.data?.students?.find((s) => s.id === id);
  const state = usePanelState(tab);
  const asked = oral.data?.reviews.length ?? 0;

  return (
    <Page
      title={student?.displayName ?? t('Học sinh')}
      back={{ to: '/t/students', label: t('Danh sách học sinh') }}
      // Chưa có câu nào để hỏi lại thì không hiện mục này
      tabs={<Tabs value={tab} onChange={setTab} label={t('Hồ sơ học sinh')} tabs={TABS.filter((t) => t.value !== 'oral' || asked > 0 || tab === 'oral')} />}
      actions={
        <>
          <Button small variant="secondary" onClick={() => setPraise(true)}>
            <Heart size={18} aria-hidden />{t(' Khen')}
          </Button>
          <LinkButton small variant="primary" to={`/t/quick?student=${id}`}>
            <Lightning size={18} aria-hidden />{t(' Ra đề')}
          </LinkButton>
        </>
      }
      panel={{
        ...state,
        children: (
          <>
            <PanelField label={t('Học sinh')}>
              <Select value={id} onChange={(e) => navigate(`/t/students/${e.target.value}${tab === 'overview' ? '' : `?tab=${tab}`}`)}>
                {!student && <option value={id}>{t('Học sinh')}</option>}
                {users.data?.students?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.displayName}
                  </option>
                ))}
              </Select>
            </PanelField>
            <StudentPanel tab={tab} studentId={id} />
            {(student?.school || student?.note) && (
              <div className="grid gap-0.5 border-t border-line pt-2.5 text-xs text-muted short:hidden">
                {student.school && <p>{student.school}</p>}
                {student.note && <p>{student.note}</p>}
              </div>
            )}
          </>
        ),
      }}
    >
      {tab === 'overview' && <LearningDashboard key={id} studentId={id} viewer="tutor" resultPath={(a) => `/t/result/${a}`} />}
      {tab === 'homework' && <StudentAssignments studentId={id} resultPath={(a) => `/t/result/${a}`} />}
      {tab === 'sessions' && <StudentSessions studentId={id} />}
      {tab === 'rewards' && <RewardsBoard studentId={id} praiseTitle={t('Lời khen đã gửi')} />}
      {tab === 'oral' && <OralReviews studentId={id} />}
      <PraiseDialog open={praise} studentId={id} onClose={() => setPraise(false)} />
    </Page>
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
      toast.success(t('Đã gửi lời khen.'));
      setMessage('');
      void qc.invalidateQueries({ queryKey: ['progress', studentId] });
      onClose();
    },
  });
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('Gửi lời khen')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('Huỷ')}
          </Button>
          <Button onClick={() => send.mutate()} loading={send.isPending} disabled={!message.trim()}>
            {t('Gửi')}
          </Button>
        </>
      }
    >
      <Field label={t('Chọn biểu tượng')} group>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t('Biểu tượng')}>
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
      <Field label={t('Lời nhắn')} hint={t('{0}/300 ký tự', message.length)}>
        <TextArea rows={3} maxLength={300} value={message} onChange={(e) => setMessage(e.target.value)} />
      </Field>
      <FormErrors error={send.error} />
    </Dialog>
  );
}
