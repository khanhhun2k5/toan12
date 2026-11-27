// Khối thống kê một học sinh: tiến độ + 5 biểu đồ + huy hiệu. Dùng cho học sinh, phụ huynh, gia sư.
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Async, Card, Skeleton } from './ui';
import { BadgeGrid, PraiseList, StreakFlame, XpBar } from './Rewards';
import { ScoreLineChart } from './charts/ScoreLineChart';
import { TypeBars } from './charts/TypeBars';
import { TopicBars } from './charts/TopicBars';
import { HomeworkDonut } from './charts/HomeworkDonut';
import { MonthlyBars } from './charts/MonthlyBars';

function ChartCard({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <Card className={className}>
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {children}
    </Card>
  );
}

export function ProgressCard({ studentId }: { studentId: string }) {
  const q = useQuery({ queryKey: ['progress', studentId], queryFn: () => api.progress(studentId) });
  return (
    <Async q={q} skeleton={<Skeleton className="h-36" />}>
      {(p) => (
        <Card className="grid gap-5 md:grid-cols-2 md:items-center">
          <XpBar progress={p} />
          <StreakFlame streak={p.streak} />
        </Card>
      )}
    </Async>
  );
}

export function Charts({ studentId }: { studentId: string }) {
  const q = useQuery({ queryKey: ['stats', studentId], queryFn: () => api.stats.student(studentId, 6) });
  return (
    <Async
      q={q}
      skeleton={
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-72 md:col-span-2" />
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
      }
    >
      {(s) => (
        <div className="grid gap-4 md:grid-cols-2">
          <ChartCard title="Điểm từng bài" className="md:col-span-2">
            <ScoreLineChart timeline={s.timeline} />
            <p className="mt-2 text-sm text-muted">Đường nét đứt là điểm trung bình 3 bài gần nhất. Vùng xanh nhạt là 8 điểm trở lên.</p>
          </ChartCard>
          <ChartCard title="Theo dạng câu">
            <TypeBars byType={s.byType} />
          </ChartCard>
          <ChartCard title="Theo chủ đề">
            <TopicBars byTopic={s.byTopic} />
          </ChartCard>
          <ChartCard title="Bài về nhà">
            <HomeworkDonut homework={s.homework} />
          </ChartCard>
          <ChartCard title="Buổi học theo tháng">
            <MonthlyBars monthly={s.monthly} />
          </ChartCard>
        </div>
      )}
    </Async>
  );
}

export function BadgesCard({ studentId }: { studentId: string }) {
  const q = useQuery({ queryKey: ['progress', studentId], queryFn: () => api.progress(studentId) });
  return (
    <Async q={q} skeleton={<Skeleton className="h-48" />}>
      {(p) => (
        <Card>
          <h2 className="mb-3 text-lg font-semibold">Huy hiệu</h2>
          <BadgeGrid earned={p.badges} />
        </Card>
      )}
    </Async>
  );
}

export function PraisesCard({ studentId, title = 'Lời khen của gia sư' }: { studentId: string; title?: string }) {
  const q = useQuery({ queryKey: ['progress', studentId], queryFn: () => api.progress(studentId) });
  return (
    <Async q={q} skeleton={<Skeleton className="h-32" />}>
      {(p) => (
        <Card>
          <h2 className="mb-3 text-lg font-semibold">{title}</h2>
          <PraiseList praises={p.praises} limit={5} />
        </Card>
      )}
    </Async>
  );
}

/** Tổng quan đầy đủ */
export function StudentInsights({ studentId, withPraises }: { studentId: string; withPraises?: boolean }) {
  return (
    <div className="grid gap-4">
      <ProgressCard studentId={studentId} />
      <Charts studentId={studentId} />
      <div className="grid gap-4 lg:grid-cols-2">
        <BadgesCard studentId={studentId} />
        {withPraises && <PraisesCard studentId={studentId} />}
      </div>
    </div>
  );
}
