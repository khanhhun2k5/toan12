import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Role, User } from '@toan12/shared';
import { api, ApiError } from './api';

interface AuthCtx {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

export const ME_KEY = ['me'] as const;

/** Xoá cache dữ liệu của phiên cũ nhưng giữ query ['me'] mà AuthProvider đang theo dõi
 * (qc.clear() sẽ tách observer khỏi query, khiến setQueryData không cập nhật được giao diện). */
function resetSessionCache(qc: ReturnType<typeof useQueryClient>, user: User | null) {
  qc.cancelQueries();
  qc.removeQueries({ predicate: (q) => q.queryKey[0] !== ME_KEY[0] });
  qc.setQueryData(ME_KEY, user);
}

export function homeFor(role: Role): string {
  return role === 'tutor' ? '/t' : role === 'student' ? '/s' : '/p';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ME_KEY,
    queryFn: async () => {
      try {
        return (await api.auth.me()).user;
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null;
        throw e;
      }
    },
    staleTime: 5 * 60_000,
    retry: false,
  });

  const login = useCallback(
    async (username: string, password: string) => {
      const { user } = await api.auth.login({ username, password });
      resetSessionCache(qc, user);
      return user;
    },
    [qc],
  );
  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } finally {
      resetSessionCache(qc, null);
    }
  }, [qc]);

  const value = useMemo<AuthCtx>(
    () => ({ user: q.data ?? null, loading: q.isPending, login, logout }),
    [q.data, q.isPending, login, logout],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth phải nằm trong AuthProvider');
  return v;
}

/** Trang yêu cầu đăng nhập đúng vai trò; sai vai trò thì về trang của vai trò đó. */
export function RequireRole({ role, fallback }: { role: Role; fallback: ReactNode }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <>{fallback}</>;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  if (user.role !== role) return <Navigate to={homeFor(user.role)} replace />;
  return <Outlet />;
}
