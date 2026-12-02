import { useCallback, useEffect, useState } from 'react';
import { ScrollText } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useLanguage } from '@/contexts/LanguageContext';
import { Badge, EmptyState, ErrorState, LoadingState, PageHeader } from '@/components/ui';
import { formatDate } from '@/lib/constants';
import type { AuditLog, Profile } from '@/lib/types';

export function Audit() {
  const { t } = useLanguage();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [{ data: logData, error: logError }, { data: pData }] = await Promise.all([
        supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(200),
        supabase.from('profiles').select('id,display_name,username'),
      ]);
      if (logError) throw new Error(logError.message);
      setLogs((logData ?? []) as AuditLog[]);
      setProfiles((pData ?? []) as Profile[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : t('errorGeneric'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { void load(); }, [load]);

  const actorName = (id: string | null) => {
    if (!id) return '—';
    const p = profiles.find((x) => x.id === id);
    return p ? `${p.display_name} (@${p.username})` : id.slice(0, 8);
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="flex flex-col gap-6">
      {/* Page header — editorial */}
      <PageHeader
        title={t('audit')}
        subtitle={`${logs.length} ${t('auditActionLower')}`}
      />

      {logs.length === 0 ? (
        <div className="mt-4 rounded-lg border border-border bg-surface p-8 text-center">
          <EmptyState icon={<ScrollText className="h-6 w-6" aria-hidden />} title={t('emptyStateTitle')} text={t('emptyStateText')} />
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden md:block mt-4">
            <div className="overflow-x-auto">
              <table className="w-full text-[11px] text-start">
                <thead>
                  <tr className="border-b border-border/60 text-[10px] uppercase tracking-wider text-text-tertiary">
                    <th className="px-4 py-3">{t('auditDate')}</th>
                    <th className="px-4 py-3">{t('auditAction')}</th>
                    <th className="px-4 py-3">{t('auditActor')}</th>
                    <th className="px-4 py-3">{t('auditDetails')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-surface-alt transition-colors">
                      <td className="whitespace-nowrap px-4 py-3 text-text-tertiary">
                        {formatDate(log.created_at, true)}
                      </td>
                      <td className="px-4 py-3"><Badge className="bg-surface-alt text-text-tertiary border border-border/60">{log.action}</Badge></td>
                      <td className="px-4 py-3 font-semibold text-foreground">{actorName(log.actor_id)}</td>
                      <td className="max-w-md truncate px-4 py-3 text-[10px] text-text-tertiary">
                        {log.target_type ?? ''} {log.target_id ?? ''} · {JSON.stringify(log.details)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-col gap-3 md:hidden">
            {logs.map((log) => (
              <div
                key={log.id}
                className="rounded-lg border border-border bg-surface p-3 hover:bg-surface-alt transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge className="bg-surface-alt text-text-tertiary border border-border/60">{log.action}</Badge>
                  <span className="text-[10px] text-text-tertiary">{formatDate(log.created_at, true)}</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-foreground">{actorName(log.actor_id)}</p>
                <p className="mt-1 truncate text-[10px] text-text-tertiary">
                  {log.target_type ?? ''} {log.target_id ?? ''} · {JSON.stringify(log.details)}
                </p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
