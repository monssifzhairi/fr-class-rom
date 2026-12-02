import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  UserPlus,
  Search,
  Pencil,
  Trash2,
  KeyRound,
  Ban,
  CheckCircle2,
  Upload,
  AlertCircle,
  Users as UsersIcon,
  Copy,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Modal,
  Select,
  Textarea,
  useToasts,
  Toasts,
  PageHeader,
} from '@/components/ui';
import { generateTempPassword } from '@/lib/constants';
import type { ClassRoom, Profile, UserRole } from '@/lib/types';
import { cn } from '@/lib/utils';

interface CreatedCredential {
  username: string;
  display_name: string;
  temp_password: string;
}

async function callAdminFunction(action: string, payload: Record<string, unknown>) {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-users`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      apikey: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
    },
    body: JSON.stringify({ action, ...payload }),
  });
  const body = (await response.json().catch(() => ({}))) as {
    error?: string;
    user?: { id: string; username: string; display_name: string; role: string };
    temp_password?: string;
    created?: { user: { username: string; display_name: string }; temp_password: string }[];
    errors?: { username: string; error: string }[];
    ok?: boolean;
  };
  if (!response.ok) throw new Error(body.error ?? 'Erreur inconnue.');
  return body;
}

export function Users() {
  const { profile: me } = useAuth();
  const { t } = useLanguage();
  const { toasts, push } = useToasts();
  const [users, setUsers] = useState<Profile[]>([]);
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [deleting, setDeleting] = useState<Profile | null>(null);
  const [credentials, setCredentials] = useState<CreatedCredential[] | null>(null);
  const [resetTarget, setResetTarget] = useState<Profile | null>(null);
  const [resetPassword, setResetPassword] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [{ data: pData, error: pError }, { data: cData }] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('classes').select('*').order('created_at', { ascending: true }),
      ]);
      if (pError) throw new Error(pError.message);
      setUsers((pData ?? []) as Profile[]);
      setClasses((cData ?? []) as ClassRoom[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : t('errorGeneric'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (q && !u.display_name.toLowerCase().includes(q) && !u.username.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [users, search, roleFilter]);

  const className = (id: string | null) => classes.find((c) => c.id === id)?.name ?? '—';

  const handleToggleActive = async (user: Profile) => {
    try {
      await callAdminFunction('set_active', { user_id: user.id, is_active: !user.is_active });
      push(user.is_active ? t('disable') : t('enable'));
      void load();
    } catch (e) {
      push(e instanceof Error ? e.message : t('errorGeneric'), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await callAdminFunction('delete_user', { user_id: deleting.id });
      push(t('settingsSaved'));
      setDeleting(null);
      void load();
    } catch (e) {
      push(e instanceof Error ? e.message : t('errorGeneric'), 'error');
    }
  };

  const handleReset = async () => {
    if (!resetTarget) return;
    try {
      const body = await callAdminFunction('reset_password', {
        user_id: resetTarget.id,
        temp_password: resetPassword || undefined,
      });
      setCredentials([
        {
          username: resetTarget.username,
          display_name: resetTarget.display_name,
          temp_password: body.temp_password ?? '',
        },
      ]);
      setResetTarget(null);
      setResetPassword('');
    } catch (e) {
      push(e instanceof Error ? e.message : t('errorGeneric'), 'error');
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="flex flex-col gap-6">
      <Toasts toasts={toasts} />

      {/* Page header — editorial */}
      <PageHeader
        title={t('users')}
        subtitle={`${users.length} ${t('usersLower')}`}
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="btn-minimal" onClick={() => setBulkOpen(true)}>
              <Upload className="h-3.5 w-3.5" aria-hidden /> {t('bulkImport')}
            </Button>
            <Button onClick={() => setCreateOpen(true)} className="btn-primary-soft">
              <UserPlus className="h-3.5 w-3.5" aria-hidden /> {t('createUser')}
            </Button>
          </div>
        }
      />

      {/* Filters */}
      <div className="rounded-lg border border-border bg-surface p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute ps-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary" aria-hidden />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('search')}
              className="ps-10 input-hair"
              aria-label={t('search')}
            />
          </div>
          <Select
            label={t('role')}
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="sm:w-48"
            aria-label={t('role')}
          >
            <option value="all">{t('all')}</option>
            <option value="admin">{t('admin')}</option>
            <option value="teacher">{t('teacher')}</option>
            <option value="student">{t('student')}</option>
          </Select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-4 rounded-lg border border-border bg-surface p-8 text-center">
          <EmptyState icon={<UsersIcon className="h-6 w-6" aria-hidden />} title={t('noResults')} text={t('emptyStateText')} />
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-[11px] text-start">
                <thead>
                  <tr className="border-b border-border/60 text-[10px] uppercase tracking-wider text-text-tertiary">
                    <th className="px-4 py-3">{t('name')}</th>
                    <th className="px-4 py-3">{t('username')}</th>
                    <th className="px-4 py-3">{t('role')}</th>
                    <th className="px-4 py-3">{t('class')}</th>
                    <th className="px-4 py-3">{t('status')}</th>
                    <th className="px-4 py-3">{t('actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filtered.map((u) => (
                    <UserRow
                      key={u.id}
                      user={u}
                      classLabel={className(u.class_id)}
                      isSelf={u.id === me?.id}
                      onToggle={() => void handleToggleActive(u)}
                      onEdit={() => setEditing(u)}
                      onDelete={() => setDeleting(u)}
                      onReset={() => { setResetTarget(u); setResetPassword(generateTempPassword()); }}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-col gap-3 md:hidden">
            {filtered.map((u) => (
              <div
                key={u.id}
                className="rounded-lg border border-border bg-surface p-3 hover:bg-surface-alt transition-colors"
              >
                <div className="flex items-start gap-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface text-[9px] font-bold text-text-tertiary">
                    {u.display_name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-foreground">{u.display_name}</p>
                    <p className="text-[10px] text-text-tertiary">@{u.username}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <Badge className="bg-surface-alt text-text-tertiary border border-border/60">{t(u.role as UserRole)}</Badge>
                      <Badge className="bg-surface-alt text-text-tertiary border border-border/60">{u.is_active ? t('active') : t('inactive')}</Badge>
                    </div>
                  </div>
                </div>
                <UserActions
                  user={u}
                  isSelf={u.id === me?.id}
                  onToggle={() => void handleToggleActive(u)}
                  onEdit={() => setEditing(u)}
                  onDelete={() => setDeleting(u)}
                  onReset={() => { setResetTarget(u); setResetPassword(generateTempPassword()); }}
                />
              </div>
            ))}
          </div>
        </>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title={t('createUser')}>
        <CreateUserForm
          classes={classes}
          onCreated={(cred) => { setCreateOpen(false); setCredentials([cred]); void load(); }}
          onCancel={() => setCreateOpen(false)}
        />
      </Modal>

      <Modal open={bulkOpen} onClose={() => setBulkOpen(false)} title={t('bulkImport')}>
        <BulkImportForm
          classes={classes}
          onCreated={(creds) => { setBulkOpen(false); setCredentials(creds); void load(); }}
          onCancel={() => setBulkOpen(false)}
        />
      </Modal>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing ? `${t('editUser')} — ${editing.display_name}` : ''}>
        {editing && (
          <EditUserForm
            user={editing}
            classes={classes}
            onSaved={() => { setEditing(null); void load(); }}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title={t('confirmDelete')}>
        <div className="flex flex-col gap-3">
          <p className="text-sm text-text-tertiary">
            {t('confirmDeleteText')} « {deleting?.display_name} » (@{deleting?.username}) ?
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" className="btn-minimal" onClick={() => setDeleting(null)}>{t('cancel')}</Button>
            <Button variant="destructive" onClick={() => void handleDelete()}>{t('delete')}</Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!resetTarget} onClose={() => setResetTarget(null)} title={t('resetPassword')}>
        <div className="flex flex-col gap-3">
          <p className="text-sm text-text-tertiary">
            {resetTarget?.display_name} (@{resetTarget?.username})
          </p>
          <Input
            label={t('newTempPassword')}
            value={resetPassword}
            onChange={(e) => setResetPassword(e.target.value)}
            hint={t('tempPasswordHint')}
            className="input-hair"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" className="btn-minimal" onClick={() => setResetTarget(null)}>{t('cancel')}</Button>
            <Button onClick={() => void handleReset()}>{t('resetPassword')}</Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!credentials} onClose={() => setCredentials(null)} title={t('tempCredentials')}>
        {credentials && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/5 p-3 text-xs text-warning-foreground">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
              <p>{t('credentialsWarning')}</p>
            </div>
            <ul className="flex flex-col gap-2">
              {credentials.map((c) => (
                <li key={c.username} className="rounded-lg border border-border/60 bg-surface p-3">
                  <p className="font-bold text-foreground">
                    {c.display_name} <span className="font-normal text-text-tertiary">(@{c.username})</span>
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <code className="flex-1 rounded-lg border border-border/60 bg-surface-alt px-3 py-2 text-[11px] font-mono text-text-tertiary">
                      {c.temp_password}
                    </code>
                    <Button variant="outline" size="sm" className="btn-minimal" onClick={() => {
                      void navigator.clipboard.writeText(`${c.username} / ${c.temp_password}`);
                      push(t('copied'));
                    }}>
                      <Copy className="h-3.5 w-3.5" aria-hidden /> {t('copy')}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
            <Button onClick={() => setCredentials(null)} className="self-end btn-minimal">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> {t('confirm')}
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}

function UserRow({
  user,
  classLabel,
  isSelf,
  onToggle,
  onEdit,
  onDelete,
  onReset,
}: {
  user: Profile;
  classLabel: string;
  isSelf: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onReset: () => void;
}) {
  const { t } = useLanguage();
  return (
    <tr className="hover:bg-surface-alt transition-colors">
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface text-[9px] font-bold text-text-tertiary">
            {user.display_name.slice(0, 2).toUpperCase()}
          </div>
          <span className="font-semibold text-foreground">{user.display_name}</span>
        </div>
      </td>
      <td className="px-4 py-3 text-text-tertiary">@{user.username}</td>
      <td className="px-4 py-3"><Badge className="bg-surface-alt text-text-tertiary border border-border/60">{t(user.role as UserRole)}</Badge></td>
      <td className="px-4 py-3 text-text-tertiary">{classLabel}</td>
      <td className="px-4 py-3"><Badge className="bg-surface-alt text-text-tertiary border border-border/60">{user.is_active ? t('active') : t('inactive')}</Badge></td>
      <td className="px-4 py-3">
        <UserActions
          user={user}
          isSelf={isSelf}
          onToggle={onToggle}
          onEdit={onEdit}
          onDelete={onDelete}
          onReset={onReset}
          compact
        />
      </td>
    </tr>
  );
}

function UserActions({
  user,
  isSelf,
  onToggle,
  onEdit,
  onDelete,
  onReset,
  compact = false,
}: {
  user: Profile;
  isSelf: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onReset: () => void;
  compact?: boolean;
}) {
  const { t } = useLanguage();
  const btn =
    'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-text-tertiary hover:bg-surface-alt transition-colors';
  return (
    <div className={compact ? 'flex items-center gap-1' : 'mt-2 flex items-center gap-1 border-t border-border/60 pt-2'}>
      <button onClick={onEdit} className={btn} aria-label={`${t('edit')} ${user.display_name}`} title={t('edit')}>
        <Pencil className="h-3.5 w-3.5" aria-hidden />
      </button>
      <button
        onClick={onReset}
        className={btn}
        aria-label={`${t('resetPassword')} ${user.display_name}`}
        title={t('resetPassword')}
      >
        <KeyRound className="h-3.5 w-3.5" aria-hidden />
      </button>
      <button
        onClick={onToggle}
        disabled={isSelf}
        className={`${btn} disabled:cursor-not-allowed disabled:opacity-40`}
        aria-label={user.is_active ? `${t('disable')} ${user.display_name}` : `${t('enable')} ${user.display_name}`}
        title={user.is_active ? t('disable') : t('enable')}
      >
        {user.is_active ? <Ban className="h-3.5 w-3.5" aria-hidden /> : <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />}
      </button>
      <button
        onClick={onDelete}
        disabled={isSelf}
        className={`${btn} hover:bg-destructive/5 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-40`}
        aria-label={`${t('delete')} ${user.display_name}`}
        title={t('delete')}
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden />
      </button>
    </div>
  );
}

function CreateUserForm({
  classes,
  onCreated,
  onCancel,
}: {
  classes: ClassRoom[];
  onCreated: (c: CreatedCredential) => void;
  onCancel: () => void;
}) {
  const { t } = useLanguage();
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [classId, setClassId] = useState(classes[0]?.id ?? '');
  const [tempPassword, setTempPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    setError(null);
    if (!/^[a-z0-9._-]{3,30}$/.test(username.trim().toLowerCase())) {
      setError(t('usernameRules'));
      return;
    }
    if (!displayName.trim()) {
      setError('Le nom affiché est requis.');
      return;
    }
    setSaving(true);
    try {
      const body = await callAdminFunction('create_user', {
        username: username.trim().toLowerCase(),
        display_name: displayName.trim(),
        role,
        class_id: classId || null,
        temp_password: tempPassword || undefined,
      });
      onCreated({
        username: body.user?.username ?? username,
        display_name: body.user?.display_name ?? displayName,
        temp_password: body.temp_password ?? '',
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : t('errorGeneric'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Input label={t('username')} value={username} onChange={(e) => setUsername(e.target.value)} placeholder="eleve.dupont" hint={t('usernameRules')} className="input-hair" />
      <Input label={t('displayName')} value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Dupont Sara" className="input-hair" />
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label={t('role')} value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
          <option value="student">{t('student')}</option>
          <option value="teacher">{t('teacher')}</option>
          <option value="admin">{t('admin')}</option>
        </Select>
        <Select label={t('class')} value={classId} onChange={(e) => setClassId(e.target.value)}>
          <option value="">—</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
      </div>
      <Input
        label={t('newTempPassword')}
        value={tempPassword}
        onChange={(e) => setTempPassword(e.target.value)}
        placeholder={t('generate') + '…'}
        hint={t('tempPasswordHint')}
        className="input-hair"
      />
      {error && (
        <p className="rounded-lg border border-destructive/20 bg-destructive/5 p-2.5 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="outline" className="btn-minimal" onClick={onCancel}>{t('cancel')}</Button>
        <Button onClick={() => void handleCreate()} loading={saving} className="btn-primary-soft">
          <UserPlus className="h-3.5 w-3.5" aria-hidden /> {t('createAccount')}
        </Button>
      </div>
    </div>
  );
}

function BulkImportForm({
  classes,
  onCreated,
  onCancel,
}: {
  classes: ClassRoom[];
  onCreated: (c: CreatedCredential[]) => void;
  onCancel: () => void;
}) {
  const { t } = useLanguage();
  const { push } = useToasts();
  const [text, setText] = useState('');
  const [classId, setClassId] = useState(classes[0]?.id ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleImport = async () => {
    setError(null);
    const lines = text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split(',').map((p) => p.trim());
        return { username: parts[0] ?? '', display_name: parts[1] ?? parts[0] ?? '' };
      })
      .filter((u) => u.username);
    if (lines.length === 0) {
      setError('Aucune ligne valide.');
      return;
    }
    setSaving(true);
    try {
      const body = await callAdminFunction('create_users_bulk', {
        users: lines.map((u) => ({ ...u, role: 'student', class_id: classId || null })),
      });
      const created = (body.created ?? []).map((c) => ({
        username: c.user.username,
        display_name: c.user.display_name,
        temp_password: c.temp_password,
      }));
      const errors = body.errors ?? [];
      if (errors.length > 0) {
        push(`${errors.length} ${t('errorGeneric')}`, 'error');
      }
      if (created.length > 0) onCreated(created);
      else setError(errors[0]?.error ?? t('errorGeneric'));
    } catch (e) {
      setError(e instanceof Error ? e.message : t('errorGeneric'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-text-tertiary">{t('bulkHint')}</p>
      <Textarea
        label={t('bulkImport')}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={'eleve.dupont, Dupont Sara\neleve.martin, Martin Lina'}
        rows={6}
        className="input-hair"
      />
      <Select label={t('class')} value={classId} onChange={(e) => setClassId(e.target.value)}>
        <option value="">—</option>
        {classes.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </Select>
      {error && (
        <p className="rounded-lg border border-destructive/20 bg-destructive/5 p-2.5 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="outline" className="btn-minimal" onClick={onCancel}>{t('cancel')}</Button>
        <Button onClick={() => void handleImport()} loading={saving} className="btn-primary-soft">
          <Upload className="h-3.5 w-3.5" aria-hidden /> {t('importUsers')}
        </Button>
      </div>
    </div>
  );
}

function EditUserForm({
  user,
  classes,
  onSaved,
  onCancel,
}: {
  user: Profile;
  classes: ClassRoom[];
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { t } = useLanguage();
  const [displayName, setDisplayName] = useState(user.display_name);
  const [role, setRole] = useState<UserRole>(user.role);
  const [classId, setClassId] = useState(user.class_id ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    setError(null);
    setSaving(true);
    try {
      await callAdminFunction('update_profile', {
        user_id: user.id,
        display_name: displayName.trim(),
        role,
        class_id: classId || null,
      });
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : t('errorGeneric'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Input label={t('displayName')} value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="input-hair" />
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label={t('role')} value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
          <option value="student">{t('student')}</option>
          <option value="teacher">{t('teacher')}</option>
          <option value="admin">{t('admin')}</option>
        </Select>
        <Select label={t('class')} value={classId} onChange={(e) => setClassId(e.target.value)}>
          <option value="">—</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
      </div>
      {error && (
        <p className="rounded-lg border border-destructive/20 bg-destructive/5 p-2.5 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="outline" className="btn-minimal" onClick={onCancel}>{t('cancel')}</Button>
        <Button onClick={() => void handleSave()} loading={saving} className="btn-primary-soft">
          {t('save')}
        </Button>
      </div>
    </div>
  );
}
