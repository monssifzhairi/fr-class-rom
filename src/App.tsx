import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { ProtectedRoute, PublicRoute, RoleGuard } from './components/ProtectedRoute';
import { LoadingState, EmptyState, Button } from './components/ui';
import { MonssifIntro } from './components/MonssifIntro';
import { Login } from './pages/Login';
import { ForceChangePassword } from './pages/ForceChangePassword';
import { StudentDashboard } from './pages/StudentDashboard';
import { TeacherDashboard } from './pages/TeacherDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { Assignments } from './pages/Assignments';
import { Submissions } from './pages/Submissions';
import { Users } from './pages/Users';
import { Classes } from './pages/Classes';
import { Audit } from './pages/Audit';
import { Settings } from './pages/Settings';
import { FileSearch } from 'lucide-react';

function DashboardRouter() {
  const { profile, loading } = useAuth();
  if (loading) return <LoadingState />;
  if (!profile) return <LoadingState />;
  if (profile.role === 'admin') return <AdminDashboard />;
  if (profile.role === 'teacher') return <TeacherDashboard />;
  return <StudentDashboard />;
}

function ForceChangeGuard() {
  const { session, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <LoadingState />
      </div>
    );
  }
  if (!session) return <Navigate to="/login" replace />;
  return <ForceChangePassword />;
}

function NotFound() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <EmptyState
        icon={<FileSearch className="h-8 w-8" aria-hidden />}
        title="Page introuvable"
        text="La page que vous cherchez n’existe pas ou a été déplacée."
        action={
          <a href="/dashboard">
            <Button>Retour à l’accueil</Button>
          </a>
        }
      />
    </div>
  );
}

export default function App() {
  const [introComplete, setIntroComplete] = useState(false);
  const { loading: authLoading, session, profile } = useAuth();

  // Mark intro complete once auth has resolved and a short brand moment has passed
  useEffect(() => {
    if (!authLoading && session && profile && !introComplete) {
      const timer = setTimeout(() => setIntroComplete(true), 1200);
      return () => clearTimeout(timer);
    }
  }, [authLoading, session, profile, introComplete]);

  const showIntro = !introComplete && (!authLoading || !session || !profile);

  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
            <div className="relative min-h-dvh bg-background">
              <MonssifIntro visible={showIntro} onFinish={() => setIntroComplete(true)} />

              {!showIntro && (
                <Routes>
                  <Route
                    path="/login"
                    element={
                      <PublicRoute>
                        <Login />
                      </PublicRoute>
                    }
                  />
                  <Route path="/change-password" element={<ForceChangeGuard />} />
                  <Route element={<ProtectedRoute />}>
                    <Route path="/" element={<Navigate to="/dashboard" replace />} />
                    <Route path="/dashboard" element={<DashboardRouter />} />
                    <Route path="/assignments" element={<Assignments />} />
                    <Route element={<RoleGuard roles={['admin', 'teacher']} />}>
                      <Route path="/submissions" element={<Submissions />} />
                    </Route>
                    <Route element={<RoleGuard roles={['admin']} />}>
                      <Route path="/users" element={<Users />} />
                      <Route path="/classes" element={<Classes />} />
                      <Route path="/audit" element={<Audit />} />
                    </Route>
                    <Route path="/settings" element={<Settings />} />
                    <Route path="*" element={<NotFound />} />
                  </Route>
                </Routes>
              )}
            </div>
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
