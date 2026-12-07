import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Bookmark, Download, Mail, Printer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useInstitutions, usePeople, useZones } from '@/hooks/use-api-queries';
import { useCampaigns, useEvents, useExpenses } from '@/hooks/use-phase3-queries';
import { usePermissions } from '@/hooks/use-permissions';
import { formatDate } from '@/lib/calendar';
import { computeInstitutionCompleteness } from '@/lib/completeness';
import { exportExcel, exportFileName } from '@/lib/export';
import { formatMoney } from '@/lib/money';
import { maskPhone } from '@/lib/phone';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

type ReportId =
  | 'registry_summary'
  | 'land_ownership'
  | 'leadership_directory'
  | 'fundraising_summary'
  | 'zakat_statement'
  | 'events_summary'
  | 'data_completeness';

const REPORTS: ReportId[] = [
  'registry_summary',
  'land_ownership',
  'leadership_directory',
  'fundraising_summary',
  'zakat_statement',
  'events_summary',
  'data_completeness',
];

export default function ReportsPage() {
  const { t, i18n } = useTranslation();
  const { can } = usePermissions();
  const locale = i18n.language === 'en' ? 'en' : 'am';

  const [activeReport, setActiveReport] = useState<ReportId>('registry_summary');
  const [zoneId, setZoneId] = useState('all');
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleEmail, setScheduleEmail] = useState('');

  const { data: zones = [] } = useZones();
  const { data: masjids } = useInstitutions({ type: 'masjid', pageSize: 200 });
  const { data: people } = usePeople({ pageSize: 200 });
  const { data: campaigns } = useCampaigns({ pageSize: 100 });
  const { data: expenses } = useExpenses({ pageSize: 100 });
  const { data: events } = useEvents({ pageSize: 100 });

  const canViewContact = can('person.view_contact');

  const reportData = useMemo(() => {
    const insts = (masjids?.items ?? []).filter((i) => zoneId === 'all' || i.zoneId === zoneId);
    const camps = (campaigns?.items ?? []).filter((c) => zoneId === 'all' || c.zoneId === zoneId);

    if (activeReport === 'registry_summary') {
      const rows = zones.map((z) => {
        const zInsts = (masjids?.items ?? []).filter((i) => i.zoneId === z.id);
        return {
          label: locale === 'en' ? z.nameEn : z.nameAm,
          count: zInsts.length,
          cols: [locale === 'en' ? z.nameEn : z.nameAm, zInsts.length],
        };
      });
      return {
        headers: [t('registry.columns.zone'), t('nav.items.masjids')],
        rows,
      };
    }

    if (activeReport === 'land_ownership') {
      const statuses = ['has_map', 'no_map', 'waqf', 'purchased', 'rented', 'disputed', 'ordered_to_demolish'];
      const rows = statuses.map((s) => {
        const matched = insts.filter((i) => i.landStatus === s || i.status === s);
        const area = matched.reduce((sum, i) => sum + (i.areaSqm ?? 0), 0);
        return {
          label: t(`registry.landStatuses.${s}`, { defaultValue: t(`status.${s}`) }),
          count: matched.length,
          cols: [
            t(`registry.landStatuses.${s}`, { defaultValue: t(`status.${s}`) }),
            matched.length,
            area,
          ],
        };
      });
      return {
        headers: [t('masjids.columns.landHolding'), t('table.total', { count: insts.length }), t('masjids.columns.area')],
        rows,
      };
    }

    if (activeReport === 'leadership_directory') {
      const rows = (people?.items ?? []).map((p) => ({
        label: p.fullName,
        count: p.positions.length,
        cols: [
          p.fullName,
          p.positions.map((pos) => pos.title).join(', ') || '—',
          canViewContact ? (p.phone ? maskPhone(p.phone) : '—') : '—',
        ],
      }));
      return {
        headers: [t('people.fields.fullName'), t('people.fields.positions'), t('people.fields.phone')],
        rows,
      };
    }

    if (activeReport === 'fundraising_summary' || activeReport === 'zakat_statement') {
      const filtered = activeReport === 'zakat_statement' ? camps.filter((c) => c.fundType === 'zakat') : camps;
      const rows = filtered.map((c) => {
        const spent = (expenses?.items ?? [])
          .filter((e) => e.campaignId === c.id)
          .reduce((s, e) => s + e.amount, 0);
        return {
          label: c.titleAm,
          count: c.raisedAmount,
          cols: [
            c.titleAm,
            t(`fundTypes.${c.fundType}`),
            formatMoney(c.raisedAmount),
            formatMoney(spent),
            formatMoney(Math.max(0, c.raisedAmount - spent)),
          ],
        };
      });
      return {
        headers: [
          t('campaigns.fields.title'),
          t('campaigns.fields.fundType'),
          t('campaigns.raised'),
          t('expenses.spent'),
          t('expenses.balance'),
        ],
        rows,
      };
    }

    if (activeReport === 'events_summary') {
      const rows = (events?.items ?? []).map((ev) => ({
        label: ev.titleAm,
        count: ev.registeredCount,
        cols: [
          ev.titleAm,
          ev.registeredCount,
          ev.isPaid && ev.price ? formatMoney(ev.price * ev.registeredCount) : t('status.free'),
        ],
      }));
      return {
        headers: [t('campaigns.fields.title'), t('nav.items.registrations'), t('campaigns.raised')],
        rows,
      };
    }

    // data_completeness
    const rows = insts.slice(0, 25).map((i) => {
      const comp = computeInstitutionCompleteness(i, i.documentCount ?? 0);
      return {
        label: i.nameAm,
        count: comp.percent,
        fixHref: `/registry/masjids/${i.id}/edit`,
        cols: [i.nameAm, `${comp.percent}%`, comp.missing.join(', ') || '—'],
      };
    });
    return {
      headers: [t('masjids.columns.name'), t('registry.columns.completeness'), t('registry.filters.missingData')],
      rows,
    };
  }, [activeReport, zoneId, zones, masjids, people, campaigns, expenses, events, locale, t, canViewContact]);

  const now = new Date();

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('nav.items.reports')}
        actions={
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                localStorage.setItem('majlis-saved-report', JSON.stringify({ activeReport, zoneId }));
                toast.success(t('table.saved'));
              }}
            >
              <Bookmark className="h-4 w-4" />
              {t('table.saveView')}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setScheduleOpen(true)}>
              <Mail className="h-4 w-4" />
              {t('reports.scheduleEmail')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                void exportExcel(
                  exportFileName(activeReport, 'xlsx'),
                  reportData.headers,
                  reportData.rows.map((r) => r.cols),
                  activeReport,
                )
              }
            >
              <Download className="h-4 w-4" />
              {t('table.exportExcel')}
            </Button>
            <Button type="button" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              {t('registry.detail.print')}
            </Button>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 print:hidden">
        {REPORTS.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveReport(id)}
            className={`rounded-lg border p-3 text-left transition-colors ${
              activeReport === id ? 'border-primary bg-primary/5' : 'bg-card hover:bg-muted/40'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-semibold">
              <BarChart3 className="h-4 w-4 text-primary" />
              <span>{t(`reports.types.${id}`)}</span>
            </div>
          </button>
        ))}
      </div>

      <div className="hidden border-b pb-3 print:block">
        <p className="text-lg font-bold">{t('app.name')}</p>
        <p className="text-sm font-semibold">{t(`reports.types.${activeReport}`)}</p>
        <p className="text-xs text-muted-foreground">
          {formatDate(now, 'ethiopian', locale)} · {formatDate(now, 'gregorian', locale)}
        </p>
      </div>

      <div className="flex items-center gap-3 print:hidden">
        <Select value={zoneId} onValueChange={setZoneId}>
          <SelectTrigger className="w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('scope.allZones')}</SelectItem>
            {zones.map((z) => (
              <SelectItem key={z.id} value={z.id}>{locale === 'en' ? z.nameEn : z.nameAm}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card className="p-4">
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={reportData.rows.slice(0, 10)}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#0F5B4D" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-muted">
            <tr>
              {reportData.headers.map((h) => (
                <th key={h} className="px-3 py-2 text-left font-semibold">{h}</th>
              ))}
              {activeReport === 'data_completeness' && <th className="px-3 py-2 text-right print:hidden" />}
            </tr>
          </thead>
          <tbody className="divide-y">
            {reportData.rows.map((r, idx) => (
              <tr key={idx}>
                {r.cols.map((c, ci) => (
                  <td key={ci} className="px-3 py-2">{String(c)}</td>
                ))}
                {activeReport === 'data_completeness' &&
                  'fixHref' in r &&
                  typeof r.fixHref === 'string' && (
                    <td className="px-3 py-2 text-right print:hidden">
                      <Link to={r.fixHref} className="font-medium text-primary hover:underline">
                        {t('dashboard.attention.fix')}
                      </Link>
                    </td>
                  )}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('reports.scheduleEmail')}</DialogTitle>
          </DialogHeader>
          <Input
            type="email"
            value={scheduleEmail}
            onChange={(e) => setScheduleEmail(e.target.value)}
            placeholder="council@amhara-islamic.org"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setScheduleOpen(false)}>{t('common.cancel')}</Button>
            <Button
              onClick={() => {
                setScheduleOpen(false);
                toast.success(t('reports.scheduledToast'));
              }}
            >
              {t('common.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
