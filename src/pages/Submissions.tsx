import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  Download,
  Eye,
  CheckCircle2,
  AlertTriangle,
  Clock3,
  Archive,
  MessageSquare,
  Users,
  Star,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Modal,
  Select,
  Textarea,
  useToasts,
  Toasts,
} from '@/components/ui';
import { FilePreview } from '@/components/FilePreview';
import { FileIcon } from '@/components/FileIcon';
import { formatBytes, formatDate, isOverdue } from '@/lib/constants';
import { downloadFile } from '@/lib/upload';
import { downloadAsZip } from '@/lib/zip';
import type { Assignment, Submission, SubmissionFile, Feedback, Profile } from '@/lib/types';
import { cn } from '@/lib/utils';

type Filter = 'all' | 'submitted' | 'reviewed' | 'late' | 'missing';

export function Submissions() {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const { toasts, push } = useToasts();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [files, setFiles] = useState<SubmissionFile[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [students, setStudents] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [assignmentFilter, setAssignmentFilter] = useState<string>('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [detail, setDetail] = useState<Submission | null>(null);
  const [previewFile, setPreviewFile] = useState<SubmissionFile | null>(null);
  const [zipping, setZipping] = useState(false);

  const load = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError(null);
    try {
      const classId = profile.class_id ?? '';
      const seeAllClasses = profile.role === 'admin';
      let assignmentsQuery = supabase
        .from('assignments')
        .select('*')
        .order('created_at', { ascending: false });
      let studentsQuery = supabase.from('profiles').select('*').eq('role', 'student');
      if (!seeAllClasses) {
        assignmentsQuery = assignmentsQuery.eq('class_id', classId);
        studentsQuery = studentsQuery.eq('class_id', classId);
      }
      const [{ data: aData, error: aError }, { data: sData }, { data: stData }] =
        await Promise.all([
          assignmentsQuery,
          supabase.from('submissions').select('*').order('submitted_at', { ascending: false }),
          studentsQuery,
        ]);
      if (aError) throw new Error(aError.message);
      const classAssignments = (aData ?? []) as Assignment[];
      const classAssignmentIds = new Set(classAssignments.map((a) => a.id));
      const subs = ((sData ?? []) as Submission[]).filter((s) =>
        classAssignmentIds.has(s.assignment_id),
      );
      setAssignments(classAssignments);
      setSubmissions(subs);
      setStudents((stData ?? []) as Profile[]);
      const ids = subs.map((s) => s.id);
      if (ids.length > 0) {
        const [{ data: fData }, { data: fbData }] = await Promise.all([
          supabase.from('submission_files').select('*').in('submission_id', ids),
          supabase.from('feedback').select('*').in('submission_id', ids),
        ]);
        setFiles((fData ?? []) as SubmissionFile[]);
        setFeedbacks((fbData ?? []) as Feedback[]);
      } else {
        setFiles([]);
        setFeedbacks([]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t('errorGeneric'));
    } finally {
      setLoading(false);
    }
  }, [profile, t]);

  useEffect(() => { void load(); }, [load]);

  const studentById = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);
  const assignmentById = useMemo(() => new Map(assignments.map((a) => [a.id, a])), [assignments]);
  const filesBySubmission = useMemo(() => {
    const map = new Map<string, SubmissionFile[]>();
    for (const f of files) {
      const list = map.get(f.submission_id) ?? [];
      list.push(f);
      map.set(f.submission_id, list);
    }
    return map;
  }, [files]);
  const feedbackBySubmission = useMemo(() => new Map(feedbacks.map((f) => [f.submission_id, f])), [feedbacks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return submissions.filter((s) => {
      if (assignmentFilter !== 'all' && s.assignment_id !== assignmentFilter) return false;
      if (filter === 'missing') return false;
      if (filter === 'submitted' && s.status !== 'submitted') return false;
      if (filter === 'reviewed' && s.status !== 'reviewed') return false;
      if (filter === 'late' && s.status !== 'late') return false;
      if (q) {
        const studentName = (studentById.get(s.student_id)?.display_name ?? '').toLowerCase();
        const title = (assignmentById.get(s.assignment_id)?.title ?? '').toLowerCase();
        if (!studentName.includes(q) && !title.includes(q)) return false;
      }
      return true;
    });
  }, [submissions, search, filter, assignmentFilter, studentById, assignmentById]);

  const missingRows = useMemo(() => {
    const rows: { student: Profile; assignment: Assignment }[] = [];
    const targetAssignments = (
      assignmentFilter === 'all'
        ? assignments
        : assignments.filter((a) => a.id === assignmentFilter)
    ).filter((a) => a.is_active);
    for (const a of targetAssignments) {
      const submittedIds = new Set(submissions.filter((s) => s.assignment_id === a.id).map((s) => s.student_id));
      for (const st of students) {
        if (!submittedIds.has(st.id)) rows.push({ student: st, assignment: a });
      }
    }
    return rows;
  }, [assignments, submissions, students, assignmentFilter]);

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map((s) => s.id)));
  };

  const handleZip = async () => {
    const items = filtered
      .filter((s) => selected.has(s.id))
      .flatMap((s) =>
        (filesBySubmission.get(s.id) ?? []).map((file) => ({
          file,
          folderName: `${studentById.get(s.student_id)?.display_name ?? s.student_id} — ${assignmentById.get(s.assignment_id)?.title ?? ''}`,
        })),
      );
    if (items.length === 0) {
      push(t('noFile'), 'error');
      return;
    }
    setZipping(true);
    try {
      await downloadAsZip(items, `monssif-submissions-${new Date().toISOString().slice(0, 10)}.zip`, (done, total) => {
        push(`${done}/${total}…`, 'info');
      });
      push(t('zipReady'));
    } catch (e) {
      push(e instanceof Error ? e.message : t('errorGeneric'), 'error');
    } finally {
      setZipping(false);
    }
  };

  const handleDownload = async (file: SubmissionFile) => {
    try {
      await downloadFile(file.file_path, file.file_name);
    } catch {
      push(t('errorGeneric'), 'error');
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="flex flex-col gap-5">
      <Toasts toasts={toasts} />

      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {t('submissions')}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {filtered.length} {t('totalSubmissionsLower')} · {missingRows.length} {t('missingLower')}
        </p>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute ps-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`${t('search')} ${t('byStudent')} / ${t('byTopic')}`}
              className="ps-10"
              aria-label={t('search')}
              dir="ltr"
            />
          </div>
          <Select
            label={t('byTopic')}
            value={assignmentFilter}
            onChange={(e) => setAssignmentFilter(e.target.value)}
            className="lg:w-64"
            aria-label={t('byTopic')}
          >
            <option value="all">{t('all')}</option>
            {assignments.map((a) => (
              <option key={a.id} value={a.id}>{a.title}</option>
            ))}
          </Select>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('filterBy')}>
            {(['all', 'submitted', 'reviewed', 'late', 'missing'] as Filter[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                aria-pressed={filter === f}
                className={cn(
                  'rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider transition-colors border',
                  filter === f
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-secondary text-secondary-foreground border-border hover:bg-accent/50',
                )}
              >
                {f === 'all' ? t('all') : t(f as 'submitted' | 'reviewed' | 'late' | 'missing')}
              </button>
            ))}
          </div>
        </div>
        {selected.size > 0 && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-border bg-accent/5 px-3 py-2">
            <span className="text-sm font-bold text-primary">{selected.size} {t('selected')}</span>
            <Button size="sm" onClick={handleZip} loading={zipping}>
              <Archive className="h-3.5 w-3.5" aria-hidden /> {t('downloadZip')}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
              {t('cancel')}
            </Button>
          </div>
        )}
      </Card>

      {/* Content */}
      {filtered.length === 0 && missingRows.length === 0 ? (
        <Card>
          <EmptyState title={t('noResults')} text={t('emptyStateText')} />
        </Card>
      ) : (
        <>
          {/* Desktop table */}
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-[11px] text-start">
                <thead>
                  <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground border-border text-muted-foreground">
                    <th className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={filtered.length > 0 && selected.size === filtered.length}
                        onChange={toggleSelectAll}
                        className="h-3.5 w-3.5 accent-primary"
                        aria-label={t('selectAll')}
                      />
                    </th>
                    <th className="px-4 py-3">{t('studentName')}</th>
                    <th className="px-4 py-3">{t('topic')}</th>
                    <th className="px-4 py-3">{t('submittedAt')}</th>
                    <th className="px-4 py-3">{t('status')}</th>
                    <th className="px-4 py-3">{t('grade')}</th>
                    <th className="px-4 py-3">{t('actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((s) => {
                    const student = studentById.get(s.student_id);
                    const assignment = assignmentById.get(s.assignment_id);
                    return (
                      <tr key={s.id} className="hover:bg-accent/50">
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selected.has(s.id)}
                            onChange={() => toggleSelect(s.id)}
                            className="h-3.5 w-3.5 accent-primary"
                            aria-label={student?.display_name ?? ''}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-[9px] font-bold">
                              {(student?.display_name ?? '?').slice(0, 2).toUpperCase()}
                            </div>
                            <span className="font-semibold text-foreground" dir="auto">{student?.display_name ?? '—'}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground" dir="auto">{assignment?.title ?? '—'}</td>
                        <td className="px-4 py-3 text-muted-foreground">{formatDate(s.submitted_at, true)}</td>
                        <td className="px-4 py-3">
                          <Badge className={s.status === 'reviewed' ? 'bg-primary/10 text-primary-foreground border border-primary/20' : s.status === 'late' ? 'bg-destructive/10 text-destructive border border-destructive/20' : 'bg-secondary text-secondary-foreground border border-border'}>
                            {t(s.status as 'submitted' | 'reviewed' | 'late')}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 font-semibold text-foreground">{s.grade !== null ? `${s.grade} / 20` : '—'}</td>
                        <td className="px-4 py-3">
                          <Button variant="ghost" size="sm" onClick={() => setDetail(s)}>
                            <Eye className="h-3.5 w-3.5" aria-hidden /> {t('viewDetails')}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile cards */}
          <div className="flex flex-col gap-2 md:hidden">
            {filtered.map((s) => {
              const student = studentById.get(s.student_id);
              const assignment = assignmentById.get(s.assignment_id);
              return (
                <Card key={s.id} className="p-3">
                  <div className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      checked={selected.has(s.id)}
                      onChange={() => toggleSelect(s.id)}
                      className="mt-1 h-3.5 w-3.5 accent-primary"
                      aria-label={student?.display_name ?? ''}
                    />
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-[9px] font-bold">
                      {(student?.display_name ?? '?').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-foreground" dir="auto">{student?.display_name ?? '—'}</p>
                      <p className="truncate text-[10px] text-muted-foreground" dir="auto">{assignment?.title ?? '—'}</p>
                      <p className="mt-0.5 text-[10px] text-muted-foreground">{formatDate(s.submitted_at, true)}</p>
                    </div>
                    <Badge className="bg-secondary text-secondary-foreground border border-border">
                      {t(s.status as 'submitted' | 'reviewed' | 'late')}
                    </Badge>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-sm font-semibold text-foreground">{s.grade !== null ? `${s.grade} / 20` : '—'}</span>
                    <Button variant="outline" size="sm" onClick={() => setDetail(s)}>
                      <Eye className="h-3.5 w-3.5" aria-hidden /> {t('viewDetails')}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Missing */}
          {(filter === 'all' || filter === 'missing') && missingRows.length > 0 && (
            <Card>
              <div className="flex items-center gap-2 px-5 pt-4 pb-2">
                <Users className="h-4 w-4 text-destructive" aria-hidden />
                <h2 className="font-display text-lg font-bold text-foreground">{t('missingList')} ({missingRows.length})</h2>
              </div>
              <ul className="divide-y divide-border">
                {missingRows.slice(0, 20).map((row, i) => (
                  <li key={`${row.student.id}-${row.assignment.id}-${i}`} className="flex items-center gap-2.5 px-5 py-2.5">
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-[9px] font-bold text-muted-foreground">
                      {row.student.display_name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground" dir="auto">{row.student.display_name}</p>
                      <p className="truncate text-[10px] text-muted-foreground" dir="auto">{row.assignment.title}</p>
                    </div>
                    <Badge className={isOverdue(row.assignment.deadline) ? 'bg-destructive/10 text-destructive border border-destructive/20' : 'bg-secondary text-secondary-foreground border border-border'}>
                      {isOverdue(row.assignment.deadline) ? t('late') : t('missing')}
                    </Badge>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}

      {/* Detail modal */}
      <Modal open={!!detail} onClose={() => setDetail(null)} title={t('viewDetails')} maxWidth="max-w-3xl">
        {detail && (
          <SubmissionDetail
            submission={detail}
            student={studentById.get(detail.student_id)}
            assignment={assignmentById.get(detail.assignment_id)}
            files={filesBySubmission.get(detail.id) ?? []}
            feedback={feedbackBySubmission.get(detail.id) ?? null}
            onSaved={() => { void load(); setDetail(null); }}
            onPreview={setPreviewFile}
            onDownload={handleDownload}
          />
        )}
      </Modal>

      <Modal open={!!previewFile} onClose={() => setPreviewFile(null)} title={previewFile?.file_name ?? ''} maxWidth="max-w-3xl">
        {previewFile && <FilePreview file={previewFile} />}
      </Modal>
    </div>
  );
}

function SubmissionDetail({
  submission,
  student,
  assignment,
  files,
  feedback,
  onSaved,
  onPreview,
  onDownload,
}: {
  submission: Submission;
  student?: Profile;
  assignment?: Assignment;
  files: SubmissionFile[];
  feedback: Feedback | null;
  onSaved: () => void;
  onPreview: (f: SubmissionFile) => void;
  onDownload: (f: SubmissionFile) => void;
}) {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const { push } = useToasts();
  const [grade, setGrade] = useState<string>(feedback?.grade?.toString() ?? submission.grade?.toString() ?? '');
  const [comment, setComment] = useState<string>(feedback?.comment ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (markReviewed: boolean) => {
    if (!profile) return;
    setError(null);
    const gradeNum = grade.trim() === '' ? null : Number(grade);
    if (gradeNum !== null && (Number.isNaN(gradeNum) || gradeNum < 0 || gradeNum > 20)) {
      setError('La note doit être entre 0 et 20.');
      return;
    }
    setSaving(true);
    try {
      const { error: subError } = await supabase
        .from('submissions')
        .update({ grade: gradeNum, status: markReviewed ? 'reviewed' : submission.status })
        .eq('id', submission.id);
      if (subError) throw new Error(subError.message);

      const { error: fbError } = await supabase.from('feedback').upsert(
        { submission_id: submission.id, teacher_id: profile.id, comment: comment.trim() || null, grade: gradeNum },
        { onConflict: 'submission_id' },
      );
      if (fbError) throw new Error(fbError.message);
      push(t('settingsSaved'));
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : t('errorGeneric'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-[11px] font-bold">
          {(student?.display_name ?? '?').slice(0, 2).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-bold text-foreground tracking-tight" dir="auto">{student?.display_name ?? '—'}</p>
          <p className="text-sm text-muted-foreground" dir="auto">{assignment?.title ?? '—'}</p>
          <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-muted-foreground">
            <Clock3 className="h-3 w-3" aria-hidden /> {t('submittedOn')} {formatDate(submission.submitted_at, true)}
          </p>
        </div>
        <Badge className={submission.status === 'reviewed' ? 'bg-primary/10 text-primary-foreground border border-primary/20' : submission.status === 'late' ? 'bg-destructive/10 text-destructive border border-destructive/20' : 'bg-secondary text-secondary-foreground border border-border'}>
          {t(submission.status as 'submitted' | 'reviewed' | 'late')}
        </Badge>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-bold text-foreground">{t('files')} ({files.length})</h3>
        {files.length === 0 ? (
          <p className="rounded-xl bg-secondary px-4 py-6 text-center text-sm text-muted-foreground">{t('noFile')}</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {files.map((file) => (
              <li key={file.id} className="flex items-center gap-2 rounded-xl bg-secondary px-3 py-2">
                <FileIcon extension={file.file_extension} mimeType={file.mime_type} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground" dir="auto">{file.file_name}</p>
                  <p className="text-[10px] text-muted-foreground">{formatBytes(file.file_size)}</p>
                </div>
                <button onClick={() => onPreview(file)} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent/50" aria-label={`${t('preview')} ${file.file_name}`}>
                  <Eye className="h-3.5 w-3.5" aria-hidden />
                </button>
                <button onClick={() => onDownload(file)} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent/50" aria-label={`${t('download')} ${file.file_name}`}>
                  <Download className="h-3.5 w-3.5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-xl border border-border p-4">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-foreground">
          <Star className="h-3.5 w-3.5" aria-hidden /> {t('review')}
        </h3>
        <div className="flex flex-col gap-2">
          <Input label={t('gradeOutOf')} type="number" min={0} max={20} step="0.5" value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="15.5" />
          <Textarea label={t('feedback')} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t('feedbackPlaceholder')} rows={4} />
          {error && (
            <p className="rounded-xl bg-destructive/5 p-2.5 text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => void handleSave(false)} loading={saving}>
              <MessageSquare className="h-3.5 w-3.5" aria-hidden /> {t('saveReview')}
            </Button>
            <Button onClick={() => void handleSave(true)} loading={saving}>
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> {t('markReviewed')}
            </Button>
          </div>
        </div>
      </div>

      {feedback && (
        <p className="flex items-center gap-1 text-[10px] text-muted-foreground">
          <AlertTriangle className="h-3 w-3" aria-hidden /> {t('updatedOn')} {formatDate(feedback.updated_at, true)}
        </p>
      )}
    </div>
  );
}
