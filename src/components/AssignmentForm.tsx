import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { ALLOWED_EXTENSIONS, DEFAULT_MAX_FILE_SIZE_MB } from '../lib/constants';
import { Button, Input, Textarea, Select, useToasts, Toasts } from './ui';
import type { Assignment, ClassRoom } from '../lib/types';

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
      setError('Le titre est requis.');
      return;
    }
    if (!classId) {
      setError('Sélectionnez une classe.');
      return;
    }
    if (extensions.length === 0) {
      setError('Sélectionnez au moins un format de fichier.');
      return;
    }
    if (maxSize < 1 || maxSize > 500) {
      setError('La taille max doit être entre 1 et 500 Mo.');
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
        push('Exposé mis à jour.');
      } else {
        const { data: { user } } = await supabase.auth.getUser();
        const { error: dbError } = await supabase
          .from('assignments')
          .insert({ ...payload, created_by: user?.id ?? null });
        if (dbError) throw new Error(dbError.message);
        push('Exposé créé.');
      }
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur inconnue.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Toasts toasts={toasts} />
      <Input label="Titre de l’exposé" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. Exposé sur l’eau" />
      <Textarea
        label="Description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Consignes, plan attendu, sources…"
        rows={3}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Classe" value={classId} onChange={(e) => setClassId(e.target.value)}>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Input
          label="Date limite"
          type="datetime-local"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
        />
      </div>
      <Input
        label="Taille max par fichier (Mo)"
        type="number"
        min={1}
        max={500}
        value={maxSize}
        onChange={(e) => setMaxSize(Number(e.target.value))}
        hint="Limite par fichier pour cet exposé."
      />
      <div>
        <p className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Extensions autorisées</p>
        <div className="flex flex-wrap gap-2">
          {ALLOWED_EXTENSIONS.map((ext) => {
            const selected = extensions.includes(ext);
            return (
              <button
                key={ext}
                type="button"
                onClick={() => toggleExtension(ext)}
                aria-pressed={selected}
                className={`rounded-full px-3 py-1.5 text-xs font-bold uppercase transition-colors ${
                  selected
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-night-3 dark:text-slate-300 dark:hover:bg-slate-700/60'
                }`}
              >
                .{ext}
              </button>
            );
          })}
        </div>
      </div>
      <label className="flex items-center gap-3 text-sm font-medium text-slate-700 dark:text-slate-200">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
          className="h-5 w-5 rounded border-line accent-brand-600"
        />
        Exposé actif (les élèves peuvent déposer)
      </label>
      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300" role="alert">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onCancel}>
          Annuler
        </Button>
        <Button onClick={handleSave} loading={saving}>
          {assignment ? 'Enregistrer' : 'Créer l’exposé'}
        </Button>
      </div>
    </div>
  );
}
