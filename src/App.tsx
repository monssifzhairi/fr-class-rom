import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { ProtectedRoute, PublicRoute, RoleGuard } from './components/ProtectedRoute';
import { LoadingState, EmptyState, Button } from './components/ui';
import { MonssifIntro } from './components/MonssifIntro';
import { PageTransition } from './components/PageTransition';
import { Login } from './pages/Login';
import { ForceChangePassword } from './pages/ForceChangePassword';
import { StudentDashboard } from './pages/StudentDashboard';
import { TeacherDashboard } from './pages/TeacherDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { Assignments } from './pages/Assignments';
import { AssignmentDetail } from './pages/AssignmentDetail';
import { Submissions } from './pages/Submissions';
import { Users } from './pages/Users';
import { Classes } from './pages/Classes';
import { Audit } from './pages/Audit';
import { Settings } from './pages/Settings';
import { Demo } from './pages/Demo';
import { DemoStudent } from './pages/DemoStudent';
import { DemoTeacher } from './pages/DemoTeacher';
import { DemoAdmin } from './pages/DemoAdmin';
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

function AppInner() {
  const [introComplete, setIntroComplete] = useState(false);
  const { loading: authLoading } = useAuth();

  const authResolved = !authLoading;

  // Complete intro when auth loading resolves — whether or not a session exists.
  // Unauthenticated users fall through to the Login page via PublicRoute.
  // No artificial delays; the intro only lasts while auth is being restored.
  useEffect(() => {
    if (authResolved && !introComplete) {
      setIntroComplete(true);
    }
  }, [authResolved, introComplete]);

  const showIntro = !introComplete;

  return (
    <div className="relative min-h-dvh bg-background">
      <MonssifIntro
        visible={showIntro}
        onFinish={() => setIntroComplete(true)}
        isReady={authResolved}
      />

      {!showIntro && (
        <PageTransition>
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
            {/* Demo preview routes — public, no Supabase auth, mock data only */}
            <Route path="/demo" element={<Demo />} />
            <Route path="/demo/student" element={<DemoStudent />} />
            <Route path="/demo/teacher" element={<DemoTeacher />} />
            <Route path="/demo/admin" element={<DemoAdmin />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardRouter />} />
              <Route path="/assignments" element={<Assignments />} />
              <Route path="/assignments/:id" element={<AssignmentDetail />} />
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
        </PageTransition>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppInner />
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}