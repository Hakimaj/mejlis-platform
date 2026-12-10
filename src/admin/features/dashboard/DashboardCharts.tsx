import { useState } from 'react';
import { Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { FundType } from '@/types';
import type { DashboardSummary } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FundTypeChip } from '@/components/common/FundTypeChip';
import { formatMoney } from '@/lib/money';
import { useUiStore } from '@/stores/ui';

const FUNDS: FundType[] = ['zakat', 'sadaqah', 'waqf', 'emergency', 'membership'];

const LIGHT_PALETTE: Record<FundType, string> = {
  zakat: '#0b7a56',
  sadaqah: '#1b6fa8',
  waqf: '#9a7524',
  emergency: '#b42318',
  membership: '#6750a4',
};

const DARK_PALETTE: Record<FundType, string> = {
  zakat: '#3fbd95',
  sadaqah: '#5cace8',
  waqf: '#d6ac4c',
  emergency: '#ef7a72',
  membership: '#b69df8',
};

const compactNumber = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

interface DashboardChartsProps {
  data: DashboardSummary;
}

export function DashboardCharts({ data }: DashboardChartsProps) {
  const { t, i18n } = useTranslation();
  const theme = useUiStore((state) => state.theme);
  const [stacked, setStacked] = useState(false);
  const locale = i18n.language === 'en' ? 'en' : 'am';
  const palette = theme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
  const primaryBar = theme === 'dark' ? '#4fbf9d' : '#0f5b4d';

  const fundData = data.fundsOverTime.map((point) => ({
    ...point,
    label: locale === 'en' ? point.labelEn : point.labelAm,
  }));

  const zoneData = data.masjidsByZone.map((zone) => ({
    ...zone,
    label: locale === 'en' ? zone.nameEn : zone.nameAm,
  }));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
          <div>
            <CardTitle>{t('dashboard.charts.fundsOverTime')}</CardTitle>
            <CardDescription>{t('dashboard.charts.fundsSubtitle')}</CardDescription>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => setStacked((s) => !s)}>
            {stacked ? t('dashboard.charts.lineMode') : t('dashboard.charts.stackedMode')}
          </Button>
        </CardHeader>
        <CardContent>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {FUNDS.map((fund) => (
              <FundTypeChip key={fund} fundType={fund} />
            ))}
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {stacked ? (
                <BarChart data={fundData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="text-border" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={8} />
                  <YAxis axisLine={false} tickLine={false} width={54} tickFormatter={(v) => compactNumber.format(Number(v))} />
                  <Tooltip
                    formatter={(value, name) => [formatMoney(Number(value)), t(`fundTypes.${String(name)}`)]}
                  />
                  {FUNDS.map((fund) => (
                    <Bar key={fund} dataKey={fund} stackId="funds" fill={palette[fund]} />
                  ))}
                </BarChart>
              ) : (
                <LineChart data={fundData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="currentColor"
                    className="text-border"
                  />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={8} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    width={54}
                    tickFormatter={(value) => compactNumber.format(Number(value))}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--popover))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '0.5rem',
                      fontSize: '12px',
                      color: 'hsl(var(--popover-foreground))',
                    }}
                    formatter={(value, name) => [
                      formatMoney(Number(value)),
                      t(`fundTypes.${String(name)}`),
                    ]}
                  />
                  {FUNDS.map((fund) => (
                    <Line
                      key={fund}
                      type="monotone"
                      dataKey={fund}
                      name={fund}
                      stroke={palette[fund]}
                      strokeWidth={2.2}
                      dot={false}
                      activeDot={{ r: 3.5 }}
                    />
                  ))}
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
          <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {t('dashboard.charts.fundNote')}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle>{t('dashboard.charts.masjidsByZone')}</CardTitle>
          <CardDescription>{t('dashboard.charts.masjidsByZoneSubtitle')}</CardDescription>
        </CardHeader>
        <CardContent>
          {zoneData.length === 0 ? (
            <p className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">
              {t('dashboard.charts.noData')}
            </p>
          ) : (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={zoneData}
                  layout="vertical"
                  margin={{ top: 4, right: 12, left: 0, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                    stroke="currentColor"
                    className="text-border"
                  />
                  <XAxis type="number" allowDecimals={false} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={116}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip
                    cursor={{ fill: 'hsl(var(--muted))' }}
                    contentStyle={{
                      backgroundColor: 'hsl(var(--popover))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '0.5rem',
                      fontSize: '12px',
                    }}
                    formatter={(value) => [String(value), t('nav.items.masjids')]}
                  />
                  <Bar dataKey="count" fill={primaryBar} radius={[0, 4, 4, 0]} barSize={14} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {data.institutionsByLandStatus && data.institutionsByLandStatus.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>{t('dashboard.charts.byLandStatus')}</CardTitle>
          </CardHeader>
          <CardContent className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.institutionsByLandStatus.map((item) => ({
                  ...item,
                  label: t(`registry.landStatuses.${item.status}`, { defaultValue: item.status }),
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill={primaryBar} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {data.compareZones && data.compareZones.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>{t('dashboard.charts.compareZones')}</CardTitle>
          </CardHeader>
          <CardContent className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.compareZones.map((z) => ({
                  ...z,
                  label: locale === 'en' ? z.nameEn : z.nameAm,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="institutions" fill={primaryBar} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
