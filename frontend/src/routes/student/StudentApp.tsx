import { lazy } from 'react';
import { Route, Routes } from 'react-router';
import { ChartLineUp, House, ListChecks } from '@phosphor-icons/react';
import { AppShell, type NavItem } from '../../components/AppShell';
import { PageSkeleton } from '../../components/ui';
import { RequireRole } from '../../lib/auth';
import { api } from '../../lib/api';
import { NotFoundPage } from '../common/pages';
import { Assignments, StudentHome, StudentStatsPage } from './pages';

const DoExam = lazy(() => import('./DoExam'));
const Result = lazy(() => import('./Result'));

const NAV: NavItem[] = [
  { to: '/s', label: 'Trang chủ', icon: House, end: true },
  { to: '/s/assignments', label: 'Bài tập', icon: ListChecks, prefetch: (qc) => void qc.prefetchQuery({ queryKey: ['assignments', {}], queryFn: () => api.assignments.list() }) },
  { to: '/s/stats', label: 'Thống kê', icon: ChartLineUp },
];

export default function StudentApp() {
  return (
    <Routes>
      <Route element={<RequireRole role="student" fallback={<PageSkeleton />} />}>
        {/* Trang làm bài tập trung, không có khung điều hướng */}
        <Route path="do/:assignmentId" element={<DoExam />} />
        <Route element={<AppShell nav={NAV} roleLabel="Học sinh" />}>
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
