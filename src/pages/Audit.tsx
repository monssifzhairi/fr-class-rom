import { useCallback, useEffect, useState } from 'react';
import { ScrollText } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useLanguage } from '@/contexts/LanguageContext';
import { Badge, Card, EmptyState, ErrorState, LoadingState } from '@/components/ui';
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
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {t('audit')}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {logs.length} {t('auditAction').toLowerCase()}
        </p>
      </div>

      {logs.length === 0 ? (
        <Card>
          <EmptyState icon={<ScrollText className="h-6 w-6" aria-hidden />} title={t('emptyStateTitle')} text={t('emptyStateText')} />
        </Card>
      ) : (
        <>
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-[11px] text-start">
                <thead>
                  <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground border-border text-muted-foreground">
                    <th className="px-4 py-3">{t('auditDate')}</th>
                    <th className="px-4 py-3">{t('auditAction')}</th>
                    <th className="px-4 py-3">{t('auditActor')}</th>
                    <th className="px-4 py-3">{t('auditDetails')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-accent/50">
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {formatDate(log.created_at, true)}
                      </td>
                      <td className="px-4 py-3"><Badge className="bg-secondary text-secondary-foreground border border-border">{log.action}</Badge></td>
                      <td className="px-4 py-3 font-semibold text-foreground" dir="auto">{actorName(log.actor_id)}</td>
                      <td className="max-w-md truncate px-4 py-3 text-[10px] text-muted-foreground">
                        {log.target_type ?? ''} {log.target_id ?? ''} · {JSON.stringify(log.details)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="flex flex-col gap-2 md:hidden">
            {logs.map((log) => (
              <Card key={log.id} className="p-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge className="bg-secondary text-secondary-foreground border border-border">{log.action}</Badge>
                  <span className="text-[10px] text-muted-foreground">{formatDate(log.created_at, true)}</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-foreground" dir="auto">{actorName(log.actor_id)}</p>
                <p className="mt-1 truncate text-[10px] text-muted-foreground">
                  {log.target_type ?? ''} {log.target_id ?? ''} · {JSON.stringify(log.details)}
                </p>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
