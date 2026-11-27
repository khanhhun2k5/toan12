import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import './index.css';
import { ApiError, setUnauthorizedHandler } from './lib/api';
import { AuthProvider, ME_KEY } from './lib/auth';
import { applyStoredTheme } from './lib/hooks';
import { ToastProvider } from './components/Toast';
import { router } from './router';

applyStoredTheme();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // Không thử lại với lỗi 4xx (đa số là lỗi logic, không phải mạng)
      retry: (count, err) => !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2,
    },
  },
});

// 401: xoá cache user và chuyển về /login
setUnauthorizedHandler(() => {
  queryClient.setQueryData(ME_KEY, null);
  const p = window.location.pathname;
  if (p !== '/login' && p !== '/setup') void router.navigate('/login', { replace: true });
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
);
