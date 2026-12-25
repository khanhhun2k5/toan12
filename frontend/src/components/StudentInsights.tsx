// Khối động viên của một học sinh: cấp độ, chuỗi, thành tựu, lời khen. Thống kê nằm ở features/learning.
import { t } from '@toan12/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Async, Card, SectionTitle, Skeleton } from './ui';
import { Heart } from './icons';
import { AchievementCard, PraiseList, StreakFlame, XpBar } from './Rewards';

/** Cả mục khích lệ trong một màn hình */
export function RewardsBoard({ studentId, praiseTitle = t('Lời khen của gia sư') }: { studentId: string; praiseTitle?: string }) {
  const q = useQuery({ queryKey: ['progress', studentId], queryFn: () => api.progress(studentId) });
  return (
    <Async q={q} skeleton={<Skeleton className="h-48" />}>
      {(p) => (
        <>
          <Card className="grid shrink-0 gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-10">
            <XpBar progress={p} />
            <StreakFlame streak={p.streak} />
          </Card>
          <div className="grid gap-3 fit:min-h-0 fit:flex-1 fit:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <AchievementCard progress={p} className="fit:min-h-0" />
            <Card className="flex min-w-0 flex-col fit:min-h-0">
              <SectionTitle icon={Heart}>{praiseTitle}</SectionTitle>
              <PraiseList praises={p.praises} />
            </Card>
          </div>
        </>
      )}
    </Async>
  );
}
