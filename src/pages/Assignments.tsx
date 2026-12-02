import { useCallback, useEffect, useState } from 'react';
import {
  FileText,
  Plus,
  Pencil,
  Trash2,
  HardDrive,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  useToasts,
  Toasts,
  TallyStrip,
  PageHeader,
} from '@/components/ui';
import { Link } from 'react-router-dom';
import { AssignmentForm } from '@/components/AssignmentForm';
import { formatDate, isOverdue, timeUntil } from '@/lib/constants';
import type { Assignment, ClassRoom, Submission } from '@/lib/types';
import { cn } from '@/lib/utils';

export function Assignments() {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const { toasts, push } = useToasts();
  const isStaff = profile?.role === 'admin' || profile?.role === 'teacher';
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Assignment | null>(null);
  const [deleting, setDeleting] = useState<Assignment | null>(null);

  const load = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError(null);
    try {
      const [{ data: aData, error: aError }, { data: cData }, { data: sData }] = await Promise.all([
        supabase.from('assignments').select('*').order('deadline', { ascending: true, nullsFirst: false }),
        supabase.from('classes').select('*').order('created_at', { ascending: true }),
        supabase.from('submissions').select('id,assignment_id'),
      ]);
      if (aError) throw new Error(aError.message);
      setAssignments((aData ?? []) as Assignment[]);
      setClasses((cData ?? []) as ClassRoom[]);
      setSubmissions((sData ?? []) as Submission[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : t('errorGeneric'));
    } finally {
      setLoading(false);
    }
  }, [profile, t]);

  useEffect(() => { void load(); }, [load]);

  const handleDelete = async () => {
    if (!deleting) return;
    const { error: dbError } = await supabase.from('assignments').delete().eq('id', deleting.id);
    if (dbError) {
      push(dbError.message, 'error');
      return;
    }
    push(t('settingsSaved'));
    setDeleting(null);
    void load();
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="flex flex-col gap-6">
      <Toasts toasts={toasts} />

      {/* Page header — editorial */}
      <PageHeader
        title={t('assignments')}
        subtitle={`${assignments.length} ${t('totalAssignmentsLower')}`}
        action={
          isStaff && (
            <Button onClick={() => { setEditing(null); setFormOpen(true); }} className="btn-primary-soft">
              <Plus className="h-4 w-4" aria-hidden /> {t('createAssignment')}
            </Button>
          )
        }
      />

      {assignments.length === 0 ? (
        <div className="mt-4 rounded-lg border border-border bg-surface p-8 text-center">
          <EmptyState
            icon={<FileText className="h-6 w-6" aria-hidden />}
            title={t('noAssignments')}
            text={t('emptyStateText')}
            action={
              isStaff ? (
                <Button onClick={() => { setEditing(null); setFormOpen(true); }} className="btn-primary-soft">
                  <Plus className="h-4 w-4" aria-hidden /> {t('createAssignment')}
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {assignments.map((a, i) => {
            const count = submissions.filter((s) => s.assignment_id === a.id).length;
            const closed = isOverdue(a.deadline);
            const statusTone = !a.is_active ? 'secondary' : closed ? 'destructive' : 'success';
            const statusLabel = !a.is_active ? t('inactive') : closed ? t('closed') : t('open');

            return (
              <div
                key={a.id}
                className={cn(
                  'overflow-hidden rounded-lg border border-border bg-surface transition-colors group animate-slide-up',
                  i > 0 && 'mt-4',
                )}
                style={{ animationDelay: `${i * 30}ms` }}
              >
                <div className="grid grid-cols-2 gap-0 px-4 py-4 sm:px-6 sm:py-5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        className={cn(
                          statusTone === 'destructive' ? 'bg-destructive/10 text-destructive border border-destructive/20' :
                          statusTone === 'success' ? 'bg-success/10 text-success border border-success/20' :
                          'bg-surface-alt text-text-tertiary border border-border/60',
                        )}
                      >
                        {statusLabel}
                      </Badge>
                      {isStaff && (
                        <>
                          <button
                            onClick={(e) => { e.stopPropagation(); setEditing(a); setFormOpen(true); }}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-text-tertiary hover:bg-surface-alt transition-colors"
                            aria-label={`${t('edit')} ${a.title}`}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); setDeleting(a); }}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-text-tertiary hover:bg-destructive/5 hover:text-destructive transition-colors"
                            aria-label={`${t('delete')} ${a.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden />
                          </button>
                        </>
                      )}
                    </div>
                    <h3 className="mt-2 font-display text-lg font-bold text-foreground tracking-tight">{a.title}</h3>
                    {a.description && (
                      <p className="mt-1 text-[11px] text-text-tertiary line-clamp-2">{a.description}</p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <p className="text-[11px] font-bold text-foreground tabular-nums">{formatDate(a.deadline, true)}</p>
                    <span className={cn('text-[10px] font-medium', closed ? 'text-destructive' : 'text-text-tertiary')}>
                      {closed ? t('closed') : timeUntil(a.deadline)}
                    </span>
                  </div>
                  <div className="flex items-end justify-end gap-2">
                    {isStaff && (
                      <p className="text-[10px] font-semibold text-text-tertiary uppercase tracking-wider tabular-nums">
                        {count} {t('totalSubmissionsLower')}
                      </p>
                    )}
                  </div>
                </div>
                <div className="border-t border-border/60 px-4 py-3">
                  <div className="flex flex-wrap gap-x-2 gap-y-1 text-[10px] text-text-tertiary">
                    <span className="inline-flex items-center gap-1">
                      <HardDrive className="h-3 w-3" aria-hidden />
                      {a.max_file_size_mb} Mo
                    </span>
                    <span>{a.allowed_extensions.map((e) => `.${e}`).join(' ')}</span>
                  </div>
                </div>
                {!isStaff && (
                  <Link to={`/assignments/${a.id}`} className="block">
                    <span className="absolute inset-0" />
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? `${t('edit')} — ${editing.title}` : t('createAssignment')}>
        <AssignmentForm
          assignment={editing}
          classes={classes}
          defaultClassId={profile?.class_id ?? undefined}
          onSaved={() => { setFormOpen(false); setEditing(null); void load(); }}
          onCancel={() => { setFormOpen(false); setEditing(null); }}
        />
      </Modal>

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title={t('confirmDelete')}>
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            {t('confirmDeleteText')} « {deleting?.title} »
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" className="btn-minimal" onClick={() => setDeleting(null)}>{t('cancel')}</Button>
            <Button variant="destructive" onClick={() => void handleDelete()}>{t('delete')}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
