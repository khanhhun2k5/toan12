import { t } from '@toan12/shared';
import { lazy } from 'react';
import { Route, Routes } from 'react-router';
import { ChartLineUp, House, ListChecks } from '../../components/icons';
import { AppShell, type NavItem } from '../../components/AppShell';
import { PageSkeleton } from '../../components/ui';
import { RequireRole } from '../../lib/auth';
import { api } from '../../lib/api';
import { NotFoundPage } from '../common/pages';
import { Assignments, StudentHome, StudentStatsPage } from './pages';

const DoExam = lazy(() => import('./DoExam'));
const Result = lazy(() => import('./Result'));

const NAV: NavItem[] = [
  { to: '/s', label: t('Trang chủ'), icon: House, end: true },
  { to: '/s/assignments', label: t('Bài tập'), icon: ListChecks, prefetch: (qc) => void qc.prefetchQuery({ queryKey: ['assignments', {}], queryFn: () => api.assignments.list() }) },
  { to: '/s/stats', label: t('Kết quả'), icon: ChartLineUp },
];

export default function StudentApp() {
  return (
    <Routes>
      <Route element={<RequireRole role="student" fallback={<PageSkeleton />} />}>
        {/* Trang làm bài tập trung, không có khung điều hướng */}
        <Route path="do/:assignmentId" element={<DoExam />} />
        <Route element={<AppShell nav={NAV} roleLabel={t('Học sinh')} />}>
          <Route index element={<StudentHome />} />
          <Route path="assignments" element={<Assignments />} />
          <Route path="stats" element={<StudentStatsPage />} />
          <Route path="result/:attemptId" element={<Result />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
