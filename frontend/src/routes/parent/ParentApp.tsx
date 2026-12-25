import { t } from '@toan12/shared';
import { lazy } from 'react';
import { Route, Routes } from 'react-router';
import { UsersThree } from '../../components/icons';
import { AppShell, type NavItem } from '../../components/AppShell';
import { PageSkeleton } from '../../components/ui';
import { RequireRole } from '../../lib/auth';
import { NotFoundPage } from '../common/pages';
import { ChildDetail, Children } from './pages';

const Result = lazy(() => import('../student/Result'));

const PrintAssignment = lazy(() => import('./PrintAssignment'));

const NAV: NavItem[] = [{ to: '/p', label: t('Con của tôi'), icon: UsersThree, end: false }];

export default function ParentApp() {
  return (
    <Routes>
      <Route element={<RequireRole role="parent" fallback={<PageSkeleton />} />}>
        {/* Trang in khổ A4, không khung điều hướng */}
        <Route path="print/:assignmentId" element={<PrintAssignment />} />
        <Route element={<AppShell nav={NAV} roleLabel={t('Phụ huynh')} />}>
          <Route index element={<Children />} />
          <Route path="child/:id" element={<ChildDetail />} />
          <Route path="result/:attemptId" element={<Result backTo="/p" backLabel={t('Về trang con')} celebrate={false} />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
