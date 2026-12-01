import { useCallback, useEffect, useState } from 'react';
import { School, Plus, Pencil, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../contexts/LanguageContext';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Modal,
  Textarea,
  useToasts,
  Toasts,
} from '../components/ui';
import { formatDate } from '../lib/constants';
import type { ClassRoom, Profile } from '../lib/types';

export function Classes() {
  const { t } = useLanguage();
  const { toasts, push } = useToasts();
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ClassRoom | null>(null);
  const [deleting, setDeleting] = useState<ClassRoom | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [{ data: cData, error: cError }, { data: pData }] = await Promise.all([
        supabase.from('classes').select('*').order('created_at', { ascending: true }),
        supabase.from('profiles').select('id,class_id'),
      ]);
      if (cError) throw new Error(cError.message);
      setClasses((cData ?? []) as ClassRoom[]);
      setProfiles((pData ?? []) as Profile[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : t('errorGeneric'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { void load(); }, [load]);

  const handleDelete = async () => {
    if (!deleting) return;
    const { error: dbError } = await supabase.from('classes').delete().eq('id', deleting.id);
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
            {t('classes')}
          </h1>
          <p className="mt-1 text-sm text-ink-3 dark:text-ink-inverse-2">
            {classes.length} {t('classes').toLowerCase()}
          </p>
        </div>
        <Button
          onClick={() => { setEditing(null); setFormOpen(true); }}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden /> {t('newClass')}
        </Button>
      </div>

      {classes.length === 0 ? (
        <Card>
          <EmptyState
            icon={<School className="h-6 w-6" aria-hidden />}
            title={t('emptyStateTitle')}
            text={t('emptyStateText')}
            action={
              <Button
                onClick={() => { setEditing(null); setFormOpen(true); }}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden /> {t('newClass')}
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {classes.map((c, i) => {
            const memberCount = profiles.filter((p) => p.class_id === c.id).length;
            return (
              <Card key={c.id} className="group animate-fade-up p-0" style={{ animationDelay: `${i * 30}ms` }}>
                <div className="overflow-hidden rounded-xl border border-base-line bg-base dark:border-inverse-line dark:bg-inverse-2">
                  <div className="grid grid-cols-2 gap-0 px-4 py-4 sm:px-5 sm:py-5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          onClick={() => { setEditing(c); setFormOpen(true); }}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-3 hover:bg-base-2 dark:text-ink-inverse-2 dark:hover:bg-inverse-3"
                          aria-label={`${t('edit')} ${c.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden />
                        </button>
                        <button
                          onClick={() => setDeleting(c)}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-3 hover:bg-danger/10 hover:text-danger dark:text-ink-inverse-2 dark:hover:bg-danger/20"
                          aria-label={`${t('delete')} ${c.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden />
                        </button>
                      </div>
                      <h3 className="mt-2 font-display text-lg font-bold text-ink dark:text-ink-inverse tracking-tight" dir="auto">{c.name}</h3>
                      {c.description && (
                        <p className="mt-1 text-[11px] text-ink-3 dark:text-ink-inverse-2 line-clamp-2" dir="auto">{c.description}</p>
                      )}
                    </div>
                    <div className="flex items-end justify-end gap-2">
                      <p className="text-[10px] font-bold text-ink dark:text-ink-inverse">{memberCount}</p>
                      <span className="text-[10px] text-ink-3 dark:text-ink-inverse-2">{t('fileCount')}</span>
                    </div>
                  </div>
                  <div className="border-t border-base-line px-4 py-3 dark:border-inverse-line">
                    <p className="text-[10px] text-ink-3 dark:text-ink-inverse-2">{t('createdOn')} {formatDate(c.created_at)}</p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? `${t('edit')} — ${editing.name}` : t('newClass')}>
        <ClassForm
          classRoom={editing}
          onSaved={() => { setFormOpen(false); setEditing(null); void load(); }}
          onCancel={() => { setFormOpen(false); setEditing(null); }}
        />
      </Modal>

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title={t('confirmDelete')}>
        <div className="flex flex-col gap-3">
          <p className="text-sm text-ink-3 dark:text-ink-inverse-2">
            {t('confirmDeleteText')} « {deleting?.name} » ?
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

function ClassForm({
  classRoom,
  onSaved,
  onCancel,
}: {
  classRoom: ClassRoom | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { t } = useLanguage();
  const [name, setName] = useState(classRoom?.name ?? '');
  const [description, setDescription] = useState(classRoom?.description ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    setError(null);
    if (!name.trim()) {
      setError('Le nom est requis.');
      return;
    }
    setSaving(true);
    try {
      if (classRoom) {
        const { error: dbError } = await supabase
          .from('classes')
          .update({ name: name.trim(), description: description.trim() || null })
          .eq('id', classRoom.id);
        if (dbError) throw new Error(dbError.message);
      } else {
        const { error: dbError } = await supabase
          .from('classes')
          .insert({ name: name.trim(), description: description.trim() || null });
        if (dbError) throw new Error(dbError.message);
      }
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : t('errorGeneric'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Input label={t('className')} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. 1ère année — Groupe A" />
      <Textarea label={t('description')} value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
      {error && (
        <p className="rounded-lg bg-danger-light p-2.5 text-sm text-danger dark:bg-danger/20 dark:text-danger/400" role="alert">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>{t('cancel')}</Button>
        <Button onClick={() => void handleSave()} loading={saving}>
          {classRoom ? t('save') : t('create')}
        </Button>
      </div>
    </div>
  );
}
