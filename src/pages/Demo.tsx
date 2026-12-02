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
}

const ROLES: DemoRole[] = [
  {
    id: 'student',
    label: 'Élève',
    description: 'Tableau de bord élève — exposés, dépôts, corrections',
    icon: <User className="h-5 w-5" aria-hidden />,
  },
  {
    id: 'teacher',
    label: 'Enseignant',
    description: 'Tableau de bord enseignant — soumissions, notes, exposés',
    icon: <GraduationCap className="h-5 w-5" aria-hidden />,
  },
  {
    id: 'admin',
    label: 'Administrateur',
    description: 'Tableau de bord admin — utilisateurs, classe, audit',
    icon: <ShieldCheck className="h-5 w-5" aria-hidden />,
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
    <div className="bg-surface min-h-dvh text-foreground flex flex-col">
      {/* Demo banner — clearly labeled */}
      <div className="border-b border-border/60 bg-surface/80 backdrop-blur-md sticky top-0 z-40">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/5 px-3 py-2">
            <ShieldCheck className="h-4 w-4 text-warning-foreground" aria-hidden />
            <span className="text-[10px] font-bold text-warning-foreground uppercase tracking-wider">
              DEMO PRÉVIEW — DONNÉES LOCALES SIMULÉES
            </span>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-start px-6 py-12 sm:py-16">
        <div className="w-full max-w-2xl">
          <div className="text-center mb-10">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/20 mx-auto mb-4">
              <span className="text-[10px] font-display font-black tracking-tighter">
                M
              </span>
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground mb-2 sm:text-4xl">
              MONSSIF CLASSROOM
            </h1>
            <p className="text-[10px] font-medium tracking-[0.15em] text-text-tertiary uppercase mb-6">
              monssif // atelier
            </p>
            <p className="text-sm text-text-secondary">
              Prévisualisez l’interface redessinée. Aucune donnée n’est envoyée à Supabase.
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-[9px] font-bold uppercase tracking-widest text-text-tertiary mb-4">
              Choisir un rôle
            </p>
            <div className="grid gap-3">
              {ROLES.map((role) => (
                <button
                  key={role.id}
                  onClick={() => setSelectedRole(role.id)}
                  className={cn(
                    'flex items-center gap-4 rounded-lg border px-4 py-4 text-left transition-colors',
                    selectedRole === role.id
                      ? 'border-primary bg-primary/10 text-primary-foreground'
                      : 'border-border/60 text-text-tertiary hover:bg-surface-alt hover:text-foreground',
                  )}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-surface">
                    {role.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-foreground">{role.label}</p>
                    <p className="text-[10px] text-text-tertiary">{role.description}</p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedRole(role.id);
                    }}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-text-tertiary hover:bg-surface-alt transition-colors"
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
              className="flex items-center gap-2 rounded-lg border border-border/60 px-3 py-2 text-[10px] font-semibold text-text-tertiary hover:text-foreground transition-colors"
              title="Basculer le thème"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
              <span>Thème : {theme === 'dark' ? 'Sombre' : 'Clair'}</span>
            </button>
            <p className="text-[10px] text-text-tertiary/60">
              Read-only · Aucune écriture en base
            </p>
          </div>

          <div className="mt-8">
            <Button
              onClick={enterDemo}
              disabled={!selectedRole}
              className="w-full btn-primary-soft"
            >
              {selectedRole ? `Entrer en démo — ${ROLES.find((r) => r.id === selectedRole)?.label}` : 'Sélectionnez un rôle'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
