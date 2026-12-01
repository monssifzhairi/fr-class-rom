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

  useEffect(() => {
    void load();
  }, [load]);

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
    <div className="flex flex-col gap-5">
      <Toasts toasts={toasts} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink dark:text-white sm:text-3xl">
            {t('classes')}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {classes.length} {t('classes').toLowerCase()}
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" aria-hidden /> {t('newClass')}
        </Button>
      </div>

      {classes.length === 0 ? (
        <Card>
          <EmptyState
            icon={<School className="h-8 w-8" aria-hidden />}
            title={t('emptyStateTitle')}
            text={t('emptyStateText')}
            action={
              <Button
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-4 w-4" aria-hidden /> {t('newClass')}
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {classes.map((c, i) => {
            const memberCount = profiles.filter((p) => p.class_id === c.id).length;
            return (
              <Card key={c.id} className="animate-fade-up p-5" >
                <div className="flex flex-col gap-3" style={{ animationDelay: `${i * 40}ms` }}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                      <School className="h-6 w-6" aria-hidden />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          setEditing(c);
                          setFormOpen(true);
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-night-3"
                        aria-label={`${t('edit')} ${c.name}`}
                      >
                        <Pencil className="h-4 w-4" aria-hidden />
                      </button>
                      <button
                        onClick={() => setDeleting(c)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-500/10"
                        aria-label={`${t('delete')} ${c.name}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-ink dark:text-white" dir="auto">
                      {c.name}
                    </h3>
                    {c.description && (
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400" dir="auto">
                        {c.description}
                      </p>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {memberCount} {t('users').toLowerCase()} · {t('createdOn')} {formatDate(c.created_at)}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? `${t('edit')} — ${editing.name}` : t('newClass')}>
        <ClassForm
          classRoom={editing}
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
            {t('confirmDeleteText')} « {deleting?.name} » ?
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
    <div className="flex flex-col gap-4">
      <Input label={t('className')} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. 1ère année — Groupe A" />
      <Textarea label={t('description')} value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300" role="alert">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          {t('cancel')}
        </Button>
        <Button onClick={() => void handleSave()} loading={saving}>
          {classRoom ? t('save') : t('create')}
        </Button>
      </div>
    </div>
  );
}
