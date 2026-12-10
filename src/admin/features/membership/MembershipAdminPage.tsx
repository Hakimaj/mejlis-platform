import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/common/PageHeader';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function MembershipAdminPage() {
  const { t }=useTranslation();
  const [tab,setTab]=useState('schedules');
  return <div className="space-y-4">
    <PageHeader title={t('membershipAdmin.title')} />
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList className="flex-wrap">
        <TabsTrigger value="schedules">{t('membershipAdmin.schedules')}</TabsTrigger>
        <TabsTrigger value="members">{t('membershipAdmin.members')}</TabsTrigger>
        <TabsTrigger value="payments">{t('membershipAdmin.payments')}</TabsTrigger>
        <TabsTrigger value="registrations">{t('membershipAdmin.registrations')}</TabsTrigger>
        <TabsTrigger value="reports">{t('membershipAdmin.reports')}</TabsTrigger>
      </TabsList>
      <TabsContent value="schedules"><Card className="p-5"><div className="flex items-center justify-between"><div><h2 className="font-semibold">2019 EC Ramadan Membership Fee</h2><p className="text-sm text-muted-foreground">Adult 1,200 · Student 600 · Family 3,000 · Elder 800 ETB</p></div><Badge variant="success">Active</Badge></div><div className="mt-4 flex gap-2"><Button size="sm">{t('common.edit')}</Button><Button size="sm" variant="outline">{t('membershipAdmin.close')}</Button></div></Card></TabsContent>
      <TabsContent value="members"><Card className="p-5"><p className="text-sm">300 {t('membershipAdmin.membersSeeded')}</p><div className="mt-4 flex gap-2"><Button size="sm">{t('common.add')}</Button><Button size="sm" variant="outline">{t('membershipAdmin.import')}</Button></div></Card></TabsContent>
      <TabsContent value="payments"><Card className="p-5"><p className="text-sm">{t('membershipAdmin.paymentsManaged')}</p><div className="mt-4"><Button size="sm">{t('membershipAdmin.recordOffline')}</Button></div></Card></TabsContent>
      <TabsContent value="registrations"><Card className="p-5"><p className="text-sm">{t('membershipAdmin.pendingRegistrations')}</p></Card></TabsContent>
      <TabsContent value="reports"><Card className="p-5 space-y-3"><h2 className="font-semibold">{t('membershipAdmin.settlement')}</h2><div className="grid gap-3 sm:grid-cols-3"><Card className="p-3"><p className="text-xs text-muted-foreground">Masjid</p><strong>70%</strong></Card><Card className="p-3"><p className="text-xs text-muted-foreground">Zone</p><strong>20%</strong></Card><Card className="p-3"><p className="text-xs text-muted-foreground">Region</p><strong>10%</strong></Card></div></Card></TabsContent>
    </Tabs>
  </div>;
}
