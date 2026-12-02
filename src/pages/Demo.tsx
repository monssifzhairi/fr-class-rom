import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, ShieldCheck, GraduationCap, Play, Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui';
import { useTheme } from '@/contexts/ThemeContext';
import { cn } from '@/lib/utils';

interface DemoRole {
  id: 'admin' | 'teacher' | 'student';
  label: string;
  description: string;
  icon: React.ReactNode;
  accent: string;
}

const ROLES: DemoRole[] = [
  {
    id: 'student',
    label: 'Élève',
    description: 'Tableau de bord élève — exposés, dépôts, corrections',
    icon: <User className="h-5 w-5" aria-hidden />,
    accent: 'bg-primary/10 text-primary',
  },
  {
    id: 'teacher',
    label: 'Enseignant',
    description: 'Tableau de bord enseignant — soumissions, notes, exposés',
    icon: <GraduationCap className="h-5 w-5" aria-hidden />,
    accent: 'bg-primary/10 text-primary',
  },
  {
    id: 'admin',
    label: 'Administrateur',
    description: 'Tableau de bord admin — utilisateurs, classe, audit',
    icon: <ShieldCheck className="h-5 w-5" aria-hidden />,
    accent: 'bg-primary/10 text-primary',
  },
];

export function Demo() {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const [selectedRole, setSelectedRole] = useState<DemoRole['id'] | null>(null);

  const enterDemo = () => {
    if (!selectedRole) return;
    navigate(`/demo/${selectedRole}`);
  };

  return (
    <div className="min-h-dvh bg-background text-foreground flex flex-col">
      {/* Demo banner — clearly labeled */}
      <div className="border-b border-border/60 bg-background/80 backdrop-blur-md sticky top-0 z-40">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/5 px-3 py-2">
            <ShieldCheck className="h-4 w-4 text-warning-foreground" aria-hidden />
            <span className="text-xs font-bold text-warning-foreground uppercase tracking-wider">
              DEMO PRÉVIEW — DONNÉES LOCALES SIMULÉES
            </span>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-4">
        <div className="w-full max-w-2xl">
          <div className="text-center mb-10">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25 mx-auto mb-4">
              <Play className="h-8 w-8" aria-hidden />
            </div>
            <h1 className="font-display text-4xl font-extrabold tracking-tight text-foreground mb-2">
              MONSSIF CLASSROOM
            </h1>
            <p className="text-[10px] font-medium tracking-[0.15em] text-muted-foreground uppercase mb-6">
              MONSSIF // DIGITAL LAB
            </p>
            <p className="text-sm text-muted-foreground">
              Prévisualisez l’interface redessinée. Aucune donnée n’est envoyée à Supabase.
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-primary mb-4">
              Choisir un rôle
            </p>
            <div className="grid gap-3">
              {ROLES.map((role) => (
                <button
                  key={role.id}
                  onClick={() => setSelectedRole(role.id)}
                  className={cn(
                    'flex items-center gap-4 rounded-xl border px-4 py-4 text-left transition-colors',
                    selectedRole === role.id
                      ? 'border-primary bg-primary/10 text-primary-foreground'
                      : 'border-border text-muted-foreground hover:bg-accent/50 hover:text-foreground',
                  )}
                >
                  <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', role.accent)}>
                    {role.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-foreground">{role.label}</p>
                    <p className="text-[10px] text-muted-foreground">{role.description}</p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedRole(role.id);
                    }}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent/50"
                    aria-label={`Entrer démo ${role.label}`}
                  >
                    <Play className="h-4 w-4" aria-hidden />
                  </button>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 flex items-center justify-between gap-3">
            <button
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
              title="Basculer le thème"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
              <span>Thème : {theme === 'dark' ? 'Sombre' : 'Clair'}</span>
            </button>
            <p className="text-[10px] text-muted-foreground/60">
              Read-only · Aucune écriture en base
            </p>
          </div>

          <div className="mt-8">
            <Button
              onClick={enterDemo}
              disabled={!selectedRole}
              className="w-full"
            >
              {selectedRole ? `Entrer en démo — ${ROLES.find((r) => r.id === selectedRole)?.label}` : 'Sélectionnez un rôle'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
