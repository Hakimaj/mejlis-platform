import { Fragment, useState } from 'react';
import { ChevronDown, ChevronRight, Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuditLogs } from '@/hooks/use-phase4-queries';
import { exportCsv, exportFileName } from '@/lib/export';
import { PageHeader } from '@/components/common/PageHeader';
import { DateText } from '@/components/common/DateText';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export default function AuditLogPage() {
  const { t } = useTranslation();
  const [action, setAction] = useState('');
  const [entityType, setEntityType] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data, isLoading } = useAuditLogs({
    action: action || undefined,
    entityType: entityType || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('nav.items.audit')}
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              exportCsv(
                exportFileName('audit-log', 'csv'),
                ['Timestamp', 'User', 'Action', 'Entity', 'ID'],
                (data?.items ?? []).map((l) => [l.createdAt, l.userName, l.action, l.entityType, l.entityId]),
              )
            }
          >
            <Download className="h-4 w-4" />
            {t('table.export')}
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2 rounded-lg border bg-card p-3 text-xs">
        <Input
          value={action}
          onChange={(e) => setAction(e.target.value)}
          placeholder={t('audit.actionFilter')}
          className="h-8 w-44 text-xs"
        />
        <Input
          value={entityType}
          onChange={(e) => setEntityType(e.target.value)}
          placeholder={t('audit.entityFilter')}
          className="h-8 w-36 text-xs"
        />
        <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="h-8 w-36 text-xs" />
        <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="h-8 w-36 text-xs" />
      </div>

      {isLoading ? (
        <LoadingSkeleton variant="table" />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted">
              <tr>
                <th className="w-8 px-2 py-2" />
                <th className="px-3 py-2 text-left">{t('donations.date')}</th>
                <th className="px-3 py-2 text-left">{t('audit.user')}</th>
                <th className="px-3 py-2 text-left">{t('audit.action')}</th>
                <th className="px-3 py-2 text-left">{t('audit.entity')}</th>
                <th className="px-3 py-2 text-left">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(data?.items ?? []).map((log) => {
                const open = expandedId === log.id;
                return (
                  <Fragment key={log.id}>
                    <tr className="hover:bg-muted/40">
                      <td className="px-2 py-2">
                        <button
                          type="button"
                          onClick={() => setExpandedId(open ? null : log.id)}
                          aria-label={t('common.show')}
                        >
                          {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                        </button>
                      </td>
                      <td className="px-3 py-2"><DateText value={log.createdAt} withTime /></td>
                      <td className="px-3 py-2 font-medium">{log.userName}</td>
                      <td className="px-3 py-2">
                        <Badge variant="outline" className="font-mono text-[10px]">{log.action}</Badge>
                      </td>
                      <td className="px-3 py-2">{log.entityType} · {log.entityId}</td>
                      <td className="px-3 py-2 text-muted-foreground">{log.ip ?? '—'}</td>
                    </tr>
                    {open && (
                      <tr className="bg-muted/20">
                        <td colSpan={6} className="px-4 py-3">
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                              <p className="font-semibold text-muted-foreground">{t('approvals.before')}</p>
                              <pre className="mt-1 whitespace-pre-wrap">{JSON.stringify(log.before ?? {}, null, 2)}</pre>
                            </div>
                            <div>
                              <p className="font-semibold text-primary">{t('approvals.after')}</p>
                              <pre className="mt-1 whitespace-pre-wrap">{JSON.stringify(log.after ?? {}, null, 2)}</pre>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
