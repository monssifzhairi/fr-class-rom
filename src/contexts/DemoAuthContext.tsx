import { createContext, useContext, type ReactNode } from 'react';

interface DemoAuthContextValue {
  profile: {
    id: string;
    username: string;
    display_name: string;
    role: 'admin' | 'teacher' | 'student';
    class_id: string | null;
    is_active: boolean;
  };
  signOut: () => void;
  loading: boolean;
  session: { user: { id: string } } | null;
  changePassword: (password: string) => Promise<{ error: string | null }>;
  refreshProfile: () => Promise<void>;
}

const DemoAuthContext = createContext<DemoAuthContextValue | null>(null);

/**
 * DemoAuthContext — provides mock profile data for demo previews.
 * No Supabase calls, no authentication, no database writes.
 * Completely isolated from production auth.
 */
export function DemoAuthProvider({
  children,
  role,
}: {
  children: ReactNode;
  role: 'admin' | 'teacher' | 'student';
}) {
  const mockProfile = {
    id: `demo-${role}`,
    username: role === 'admin' ? 'admin.demo' : role === 'teacher' ? 'prof.demo' : 'eleve.demo',
    display_name:
      role === 'admin' ? 'Administrateur Démo' : role === 'teacher' ? 'Professeur Démo' : 'Élève Démo',
    role,
    class_id: role === 'student' ? 'classe-demo-1' : null,
    is_active: true,
  };

  const signOut = () => {
    window.location.href = '/demo';
  };

  const changePassword = async () => ({ error: null });
  const refreshProfile = async () => {};

  return (
    <DemoAuthContext.Provider
      value={{
        profile: mockProfile,
        signOut,
        loading: false,
        session: { user: { id: mockProfile.id } },
        changePassword,
        refreshProfile,
      }}
    >
      {children}
    </DemoAuthContext.Provider>
  );
}

export function useDemoAuth(): DemoAuthContextValue {
  const ctx = useContext(DemoAuthContext);
  if (!ctx) throw new Error('useDemoAuth must be used within DemoAuthProvider');
  return ctx;
}
