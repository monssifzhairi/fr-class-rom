import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { supabase } from '../lib/supabase';
import { ALLOWED_EXTENSIONS, DEFAULT_MAX_FILE_SIZE_MB } from '../lib/constants';
import { Button, Input, Textarea, Select, useToasts, Toasts } from './ui';
import type { Assignment, ClassRoom } from '../lib/types';
import { useLanguage } from '@/contexts/LanguageContext';

export function AssignmentForm({
  assignment,
  classes,
  defaultClassId,
  onSaved,
  onCancel,
}: {
  assignment?: Assignment | null;
  classes: ClassRoom[];
  defaultClassId?: string;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { t } = useLanguage();
  const { toasts, push } = useToasts();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [classId, setClassId] = useState(defaultClassId ?? classes[0]?.id ?? '');
  const [deadline, setDeadline] = useState('');
  const [maxSize, setMaxSize] = useState(DEFAULT_MAX_FILE_SIZE_MB);
  const [extensions, setExtensions] = useState<string[]>([...ALLOWED_EXTENSIONS]);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (assignment) {
      setTitle(assignment.title);
      setDescription(assignment.description ?? '');
      setClassId(assignment.class_id);
      setDeadline(assignment.deadline ? assignment.deadline.slice(0, 16) : '');
      setMaxSize(assignment.max_file_size_mb);
      setExtensions(assignment.allowed_extensions);
      setIsActive(assignment.is_active);
    }
  }, [assignment]);

  const toggleExtension = (ext: string) => {
    setExtensions((prev) => (prev.includes(ext) ? prev.filter((e) => e !== ext) : [...prev, ext]));
  };

  const handleSave = async () => {
    setError(null);
    if (!title.trim()) {
      setError(t('assignmentTitleRequired'));
      return;
    }
    if (!classId) {
      setError(t('selectClass'));
      return;
    }
    if (extensions.length === 0) {
      setError(t('selectExtension'));
      return;
    }
    if (maxSize < 1 || maxSize > 500) {
      setError(t('maxSizeRange'));
      return;
    }
    setSaving(true);
    const payload = {
      class_id: classId,
      title: title.trim(),
      description: description.trim() || null,
      deadline: deadline ? new Date(deadline).toISOString() : null,
      max_file_size_mb: maxSize,
      allowed_extensions: extensions,
      is_active: isActive,
    };
    try {
      if (assignment) {
        const { error: dbError } = await supabase.from('assignments').update(payload).eq('id', assignment.id);
        if (dbError) throw new Error(dbError.message);
        push(t('assignmentUpdated'));
      } else {
        const { data: { user } } = await supabase.auth.getUser();
        const { error: dbError } = await supabase
          .from('assignments')
          .insert({ ...payload, created_by: user?.id ?? null });
        if (dbError) throw new Error(dbError.message);
        push(t('assignmentCreated'));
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
      <Toasts toasts={toasts} />
      <Input label={t('assignmentTitle')} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('assignmentTitlePlaceholder')} />
      <Textarea
        label={t('description')}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder={t('descriptionPlaceholder')}
        rows={3}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label={t('class')} value={classId} onChange={(e) => setClassId(e.target.value)}>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Input
          label={t('deadline')}
          type="datetime-local"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
        />
      </div>
      <Input
        label={t('maxFileSize')}
        type="number"
        min={1}
        max={500}
        value={maxSize}
        onChange={(e) => setMaxSize(Number(e.target.value))}
        hint={t('maxFileSizeHint')}
      />
      <div>
        <p className="mb-2 text-sm font-semibold text-foreground">{t('allowedExtensions')}</p>
        <div className="flex flex-wrap gap-2">
          {ALLOWED_EXTENSIONS.map((ext) => {
            const selected = extensions.includes(ext);
            return (
              <button
                key={ext}
                type="button"
                onClick={() => toggleExtension(ext)}
                aria-pressed={selected}
                className={cn(
                  'rounded-full px-3 py-1.5 text-xs font-bold uppercase transition-colors border',
                  selected
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-secondary text-secondary-foreground border-border hover:bg-accent/50',
                )}
              >
                .{ext}
              </button>
            );
          })}
        </div>
      </div>
      <label className="flex items-center gap-3 text-sm font-medium text-foreground">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
          className="h-5 w-5 rounded border-border accent-primary"
        />
        {t('assignmentActive')}
      </label>
      {error && (
        <p className="rounded-xl bg-destructive/5 p-2.5 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onCancel}>
          {t('cancel')}
        </Button>
        <Button onClick={handleSave} loading={saving}>
          {assignment ? t('save') : t('createAssignment')}
        </Button>
      </div>
    </div>
  );
}
