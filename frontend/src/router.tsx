import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router';
import { PageSkeleton } from './components/ui';
import { LoginPage, NotFoundPage, RootRedirect, SetupPage } from './routes/common/pages';

// Lazy-load theo cụm vai trò
const TutorApp = lazy(() => import('./routes/tutor/TutorApp'));
const StudentApp = lazy(() => import('./routes/student/StudentApp'));
const ParentApp = lazy(() => import('./routes/parent/ParentApp'));

const fallback = (
  <div className="mx-auto max-w-6xl p-6">
    <PageSkeleton />
  </div>
);

export const router = createBrowserRouter([
  { path: '/', element: <RootRedirect /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/setup', element: <SetupPage /> },
  {
    path: '/t/*',
    element: (
      <Suspense fallback={fallback}>
        <TutorApp />
      </Suspense>
    ),
  },
  {
    path: '/s/*',
    element: (
      <Suspense fallback={fallback}>
        <StudentApp />
      </Suspense>
    ),
  },
  {
    path: '/p/*',
    element: (
      <Suspense fallback={fallback}>
        <ParentApp />
      </Suspense>
    ),
  },
  { path: '*', element: <NotFoundPage /> },
]);
