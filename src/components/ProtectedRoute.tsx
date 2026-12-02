import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Layout } from './Layout';
import { LoadingState, ErrorState } from './ui';
import type { UserRole } from '../lib/types';
import { useLanguage } from '../contexts/LanguageContext';

export function ProtectedRoute({ roles }: { roles?: UserRole[] }) {
  const { session, profile, loading, configured, signOut } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  if (!configured) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background p-6">
        <ErrorState
          message="Configuration Supabase manquante. Définissez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY (voir README)."
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <LoadingState />
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!profile) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background p-6">
        <ErrorState message="Profil introuvable. Contactez l’administrateur de la classe." />
      </div>
    );
  }

  if (!profile.is_active) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background p-6">
        <ErrorState
          message={t('accountDisabled')}
          onRetry={() => void signOut()}
          retryLabel={t('logout')}
        />
      </div>
    );
  }

  if (profile.must_change_password && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }

  if (roles && !roles.includes(profile.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}

/** Role guard rendered inside an already-protected layout (no extra Layout). */
export function RoleGuard({ roles }: { roles: UserRole[] }) {
  const { profile, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <LoadingState />
      </div>
    );
  }
  if (!profile || !roles.includes(profile.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}

export function PublicRoute({ children }: { children: React.ReactNode }) {
  const { session, profile, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <LoadingState />
      </div>
    );
  }
  if (session && profile) {
    if (profile.must_change_password) return <Navigate to="/change-password" replace />;
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}
