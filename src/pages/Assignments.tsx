import { useCallback, useEffect, useState } from 'react';
import {
  FileText,
  Plus,
  Pencil,
  Trash2,
  HardDrive,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  useToasts,
  Toasts,
} from '../components/ui';
import { AssignmentForm } from '../components/AssignmentForm';
import { formatDate, isOverdue, timeUntil } from '../lib/constants';
import type { Assignment, ClassRoom, Submission } from '../lib/types';
import { cn } from '../lib/utils';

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
    <div className="flex flex-col gap-4">
      <Toasts toasts={toasts} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink dark:text-ink-inverse sm:text-3xl">
            {t('assignments')}
          </h1>
          <p className="mt-1 text-sm text-ink-3 dark:text-ink-inverse-2">
            {assignments.length} {t('totalAssignments').toLowerCase()}
          </p>
        </div>
        {isStaff && (
          <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus className="h-4 w-4" aria-hidden /> {t('createAssignment')}
          </Button>
        )}
      </div>

      {assignments.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FileText className="h-6 w-6" aria-hidden />}
            title={t('noAssignments')}
            text={t('emptyStateText')}
            action={
              isStaff ? (
                <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
                  <Plus className="h-4 w-4" aria-hidden /> {t('createAssignment')}
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {assignments.map((a, i) => {
            const count = submissions.filter((s) => s.assignment_id === a.id).length;
            const closed = isOverdue(a.deadline);
            return (
              <Card key={a.id} className="group animate-fade-up p-0" style={{ animationDelay: `${i * 30}ms` }}>
                <div className="overflow-hidden rounded-xl border border-base-line bg-base dark:border-inverse-line dark:bg-inverse-2">
                  <div className="grid grid-cols-2 gap-0 px-4 py-4 sm:px-5 sm:py-5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <Badge tone={a.is_active ? (closed ? 'late' : 'submitted') : 'inactive'}>
                          {!a.is_active ? t('inactive') : closed ? t('closed') : t('open')}
                        </Badge>
                        {isStaff && (
                          <>
                            <button
                              onClick={() => { setEditing(a); setFormOpen(true); }}
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-3 hover:bg-base-2 dark:text-ink-inverse-2 dark:hover:bg-inverse-3"
                              aria-label={`${t('edit')} ${a.title}`}
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden />
                            </button>
                            <button
                              onClick={() => setDeleting(a)}
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-3 hover:bg-danger/10 hover:text-danger dark:text-ink-inverse-2 dark:hover:bg-danger/20"
                              aria-label={`${t('delete')} ${a.title}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden />
                            </button>
                          </>
                        )}
                      </div>
                      <h3 className="mt-2 font-display text-lg font-bold text-ink dark:text-ink-inverse tracking-tight" dir="auto">{a.title}</h3>
                      {a.description && (
                        <p className="mt-1 text-[11px] text-ink-3 dark:text-ink-inverse-2 line-clamp-2" dir="auto">{a.description}</p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <p className="text-[11px] font-bold text-ink dark:text-ink-inverse" dir="auto">{formatDate(a.deadline, true)}</p>
                      <span className={cn('text-[10px] font-medium', closed ? 'text-danger' : 'text-ink-3 dark:text-ink-inverse-2')}>
                        {closed ? t('closed') : timeUntil(a.deadline)}
                      </span>
                    </div>
                    <div className="flex items-end justify-end gap-2">
                      {isStaff && (
                        <p className="text-[10px] font-semibold text-ink-3 dark:text-ink-inverse-2 uppercase tracking-wider">{count} {t('totalSubmissions').toLowerCase()}</p>
                      )}
                    </div>
                  </div>
                  <div className="border-t border-base-line px-4 py-3 dark:border-inverse-line">
                    <div className="flex flex-wrap gap-x-2 gap-y-1 text-[10px] text-ink-3 dark:text-ink-inverse-2">
                      <span className="inline-flex items-center gap-1">
                        <HardDrive className="h-3 w-3" aria-hidden />
                        {a.max_file_size_mb} Mo
                      </span>
                      <span>{a.allowed_extensions.map((e) => `.${e}`).join(' ')}</span>
                    </div>
                  </div>
                </div>
              </Card>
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
          <p className="text-sm text-ink-3 dark:text-ink-inverse-2">
            {t('confirmDeleteText')} « {deleting?.title} »
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeleting(null)}>{t('cancel')}</Button>
            <Button variant="destructive" onClick={() => void handleDelete()}>{t('delete')}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

