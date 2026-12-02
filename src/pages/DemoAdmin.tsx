import { Link } from 'react-router-dom';
import { Users, FileText, ClipboardCheck, HardDrive, UserCircle } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useDemoAuth } from '@/contexts/DemoAuthContext';
import { Button, TallyStrip, useToasts, Toasts } from '@/components/ui';
import { formatBytes, formatDate } from '@/lib/constants';

interface DemoProfile {
  id: string;
  username: string;
  display_name: string;
  role: 'admin' | 'teacher' | 'student';
  class_id: string | null;
  is_active: boolean;
}

interface DemoAuditLog {
  id: string;
  action: string;
  actor_id: string | null;
  target_type: string | null;
  target_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

const MOCK_PROFILES: DemoProfile[] = [
  { id: 'p1', username: 'admin.demo', display_name: 'Administrateur Démo', role: 'admin', class_id: null, is_active: true },
  { id: 'p2', username: 'prof.demo', display_name: 'Professeur Démo', role: 'teacher', class_id: 'classe-demo-1', is_active: true },
  { id: 'p3', username: 'eleve.dupont', display_name: 'Dupont Sara', role: 'student', class_id: 'classe-demo-1', is_active: true },
  { id: 'p4', username: 'eleve.martin', display_name: 'Martin Lina', role: 'student', class_id: 'classe-demo-1', is_active: true },
  { id: 'p5', username: 'eleve.bernard', display_name: 'Bernard Thomas', role: 'student', class_id: 'classe-demo-1', is_active: true },
  { id: 'p6', username: 'eleve.petit', display_name: 'Petit Chloé', role: 'student', class_id: 'classe-demo-1', is_active: true },
  { id: 'p7', username: 'eleve.robert', display_name: 'Robert Lucas', role: 'student', class_id: 'classe-demo-1', is_active: true },
];

const MOCK_AUDIT: DemoAuditLog[] = [
  { id: 'log-1', action: 'create_user', actor_id: 'p1', target_type: 'profile', target_id: 'p3', details: { username: 'eleve.dupont' }, created_at: '2026-12-01T09:15:00Z' },
  { id: 'log-2', action: 'submit_assignment', actor_id: 'p3', target_type: 'submission', target_id: 'sub-3', details: { assignment: 'L’Étranger' }, created_at: '2026-12-02T14:15:00Z' },
  { id: 'log-3', action: 'update_profile', actor_id: 'p4', target_type: 'profile', target_id: 'p4', details: { display_name: 'Martin Lina' }, created_at: '2026-11-28T11:30:00Z' },
  { id: 'log-4', action: 'grade_submission', actor_id: 'p2', target_type: 'submission', target_id: 'sub-1', details: { grade: 16 }, created_at: '2026-12-01T16:45:00Z' },
  { id: 'log-5', action: 'create_assignment', actor_id: 'p2', target_type: 'assignment', target_id: 'a1', details: { title: 'Exposé sur l’eau' }, created_at: '2026-11-15T10:00:00Z' },
];

export function DemoAdmin() {
  useDemoAuth();
  const { t } = useLanguage();
  const { toasts, push } = useToasts();

  const byRole = (role: string) => MOCK_PROFILES.filter((p) => p.role === role).length;
  const submissionCount = MOCK_PROFILES.filter((p) => p.role === 'student').length * 2;
  const fileCount = 12;
  const storageBytes = 14500000;

  const userSub = `${byRole('student')} ${t('studentLower')} · ${byRole('teacher')} ${t('teacherLower')}`;
  const storageSub = `${fileCount} ${t('filesLower')}`;

  const roles = ['admin', 'teacher', 'student'] as const;

  const handleCreateUser = () => {
    push('Création d’utilisateur — simulation uniquement.', 'info');
  };

  return (
    <div className="flex flex-col gap-5">
      <Toasts toasts={toasts} />

      {/* Page header */}
      <div className="border-b border-border/60 pb-3 mb-1">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
          <div className="flex flex-col gap-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {t('dashboard')}
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
              {t('admin')} · {t('dashboard')}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/demo" className="text-sm font-medium text-foreground hover:text-primary transition-colors">
              ← {t('goHome')}
            </Link>
          </div>
        </div>
      </div>

      {/* Tally Strip */}
      <TallyStrip
        items={[
          { label: t('users'), value: MOCK_PROFILES.length, sub: userSub, icon: <Users className="h-4 w-4" aria-hidden />, tone: 'default' },
          { label: t('totalAssignments'), value: 3, sub: t('openAssignmentsSub'), icon: <FileText className="h-4 w-4" aria-hidden />, tone: 'default' },
          { label: t('totalSubmissions'), value: submissionCount, sub: t('totalSubmissionsLower'), icon: <ClipboardCheck className="h-4 w-4" aria-hidden />, tone: 'success' },
          { label: t('storageUsed'), value: formatBytes(storageBytes), sub: storageSub, icon: <HardDrive className="h-4 w-4" aria-hidden />, tone: 'warning' },
        ]}
      />

      {/* Role distribution */}
      <section className="flex flex-col gap-2">
        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          {t('usersByRole')}
        </p>
        <div className="flex gap-2">
          {roles.map((role) => (
            <div key={role} className="flex items-center gap-2 rounded-lg border border-border bg-secondary/40 px-3 py-2">
              <UserCircle className="h-4 w-4 text-primary" aria-hidden />
              <span className="text-sm font-medium text-foreground">{t(role as 'admin' | 'teacher' | 'student')}</span>
              <span className="font-display text-sm font-extrabold text-accent-foreground tabular-nums">
                {byRole(role)}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Recent activity — editorial timeline */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            {t('recentActivity')}
          </p>
        </div>

        <ul className="relative space-y-2">
          {MOCK_AUDIT.map((log, i) => (
            <li key={log.id} className={`relative ps-8 py-2 ${MOCK_AUDIT.length - 1 === i ? 'pb-1' : ''}`}>
              <span className="absolute top-3 start-0 h-2 w-2 rounded-full bg-primary" aria-hidden />
              <div className="flex items-end gap-2">
                <span className="shrink-0 text-[9px] font-bold text-muted-foreground whitespace-nowrap">
                  {formatDate(log.created_at, true)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{log.action}</p>
                  <p className="truncate text-sm font-semibold text-foreground">
                    {log.target_type ?? ''}{log.target_id ? ` · ${log.target_id.slice(0, 8)}…` : ''}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Bottom actions */}
      <div className="mt-3 flex items-center gap-2 pt-3 border-t border-border">
        <button onClick={handleCreateUser} className="flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-accent/50 transition-colors">
          <Users className="h-3.5 w-3.5" aria-hidden /> {t('createUser')}
        </button>
        <Link to="/demo/assignments" onClick={(e) => { e.preventDefault(); push('Simulation — création d\'exposé désactivée en démo.', 'info'); }}>
          <Button variant="outline" size="sm">
            <FileText className="h-3.5 w-3.5" aria-hidden /> {t('createAssignment')}
          </Button>
        </Link>
      </div>
    </div>
  );
}
