import { useCallback, useEffect, useState } from 'react';
import { FileText, Plus, Pencil, Trash2, CalendarClock, HardDrive } from 'lucide-react';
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

  useEffect(() => {
    void load();
  }, [load]);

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
    <div className="flex flex-col gap-5">
      <Toasts toasts={toasts} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink dark:text-white sm:text-3xl">
            {t('assignments')}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {assignments.length} {t('totalAssignments').toLowerCase()}
          </p>
        </div>
        {isStaff && (
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden /> {t('createAssignment')}
          </Button>
        )}
      </div>

      {assignments.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FileText className="h-8 w-8" aria-hidden />}
            title={t('noAssignments')}
            text={t('emptyStateText')}
            action={
              isStaff ? (
                <Button
                  onClick={() => {
                    setEditing(null);
                    setFormOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" aria-hidden /> {t('createAssignment')}
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {assignments.map((a, i) => {
            const count = submissions.filter((s) => s.assignment_id === a.id).length;
            const closed = isOverdue(a.deadline);
            return (
              <Card key={a.id} className="animate-fade-up p-5" >
                <div className="flex flex-col gap-3" style={{ animationDelay: `${i * 40}ms` }}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                      <FileText className="h-6 w-6" aria-hidden />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge tone={a.is_active ? (closed ? 'late' : 'submitted') : 'inactive'}>
                        {!a.is_active ? t('inactive') : closed ? t('closed') : t('open')}
                      </Badge>
                      {isStaff && (
                        <>
                          <button
                            onClick={() => {
                              setEditing(a);
                              setFormOpen(true);
                            }}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-night-3"
                            aria-label={`${t('edit')} ${a.title}`}
                          >
                            <Pencil className="h-4 w-4" aria-hidden />
                          </button>
                          <button
                            onClick={() => setDeleting(a)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-500/10"
                            aria-label={`${t('delete')} ${a.title}`}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-ink dark:text-white" dir="auto">
                      {a.title}
                    </h3>
                    {a.description && (
                      <p className="mt-1 line-clamp-3 text-sm text-slate-500 dark:text-slate-400" dir="auto">
                        {a.description}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarClock className="h-4 w-4" aria-hidden />
                      {formatDate(a.deadline, true)}
                      {a.deadline && <span>({timeUntil(a.deadline)})</span>}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <HardDrive className="h-4 w-4" aria-hidden />
                      {a.max_file_size_mb} Mo · {a.allowed_extensions.map((e) => `.${e}`).join(' ')}
                    </span>
                  </div>
                  {isStaff && (
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {count} {t('totalSubmissions').toLowerCase()}
                    </p>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `${t('edit')} — ${editing.title}` : t('createAssignment')}
      >
        <AssignmentForm
          assignment={editing}
          classes={classes}
          defaultClassId={profile?.class_id ?? undefined}
          onSaved={() => {
            setFormOpen(false);
            setEditing(null);
            void load();
          }}
          onCancel={() => {
            setFormOpen(false);
            setEditing(null);
          }}
        />
      </Modal>

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title={t('confirmDelete')}>
        <div className="flex flex-col gap-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {t('confirmDeleteText')} « {deleting?.title} » — {t('confirmDeleteText')}
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeleting(null)}>
              {t('cancel')}
            </Button>
            <Button variant="danger" onClick={() => void handleDelete()}>
              {t('delete')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
