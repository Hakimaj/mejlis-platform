import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Pencil, Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { PositionBody } from '@/types';
import { useInstitutions, usePersonDetail, useZones } from '@/hooks/use-api-queries';
import { usePeopleMutations } from '@/hooks/use-people-mutations';
import { usePermissions } from '@/hooks/use-permissions';
import { PageHeader } from '@/components/common/PageHeader';
import { PhoneText } from '@/components/common/PhoneText';
import { DateText } from '@/components/common/DateText';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { ErrorState } from '@/components/common/ErrorState';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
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
import { initials } from '@/lib/utils';
import { adminPath } from '@/lib/admin-path';
import { PersonFormDialog } from './PersonFormDialog';

const BODIES: PositionBody[] = [
  'zone_executive',
  'ulama_council',
  'youth',
  'women',
  'scholars',
  'sharia_court',
  'masjid_committee',
];

function isExpiringSoon(termEnd?: string, isActive?: boolean) {
  if (!termEnd || !isActive) return false;
  const diffDays = (new Date(termEnd).getTime() - Date.now()) / 86_400_000;
  return diffDays >= 0 && diffDays <= 30;
}

export default function PersonDetailPage() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { can } = usePermissions();
  const locale = i18n.language === 'en' ? 'en' : 'am';

  const { data, isLoading, isError, refetch } = usePersonDetail(id);
  const { data: zones = [] } = useZones();
  const { data: masjids } = useInstitutions({ type: 'masjid', pageSize: 100 });
  const { addPosition, updatePosition, removePosition, removePerson } = usePeopleMutations(id);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [posOpen, setPosOpen] = useState(false);
  const [posBody, setPosBody] = useState<PositionBody>('zone_executive');
  const [posTitle, setPosTitle] = useState('');
  const [posZoneId, setPosZoneId] = useState('');
  const [posInstId, setPosInstId] = useState('');
  const [posStart, setPosStart] = useState(new Date().toISOString().slice(0, 10));
  const [posEnd, setPosEnd] = useState('');

  if (isLoading) return <LoadingSkeleton variant="page" />;
  if (isError || !data) return <ErrorState onRetry={() => void refetch()} />;

  const { person, positions } = data;

  const handleAddPosition = async () => {
    if (!posTitle.trim()) return;
    await addPosition.mutateAsync({
      id: person.id,
      input: {
        body: posBody,
        title: posTitle.trim(),
        zoneId: posZoneId || undefined,
        institutionId: posInstId || undefined,
        termStart: posStart || undefined,
        termEnd: posEnd || undefined,
        isActive: true,
      },
    });
    setPosOpen(false);
    setPosTitle('');
    toast.success(t('people.positions.addedToast'));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={person.fullName}
        badge={
          <Badge variant={person.isPublic ? 'success' : 'muted'}>
            {person.isPublic ? t('people.publicBadge') : t('people.privateBadge')}
          </Badge>
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => navigate(-1)}>
              <ArrowLeft className="h-4 w-4" />
              {t('common.back')}
            </Button>
            {can('person.edit') && (
              <>
                <Button type="button" size="sm" onClick={() => setEditOpen(true)}>
                  <Pencil className="h-4 w-4" />
                  {t('common.edit')}
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 className="h-4 w-4" />
                  {t('common.delete')}
                </Button>
              </>
            )}
          </div>
        }
      />

      <Card className="flex flex-wrap items-center gap-4 p-5">
        <Avatar className="h-14 w-14">
          <AvatarFallback className="bg-primary/10 text-lg text-primary">
            {initials(person.fullName)}
          </AvatarFallback>
        </Avatar>
        <div className="space-y-1 text-sm">
          <PhoneText phone={person.phone} personId={person.id} />
          {person.email && <p className="text-muted-foreground">{person.email}</p>}
          {person.notes && <p className="text-xs text-muted-foreground">{person.notes}</p>}
        </div>
      </Card>

      <Card className="space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">{t('people.fields.positions')}</h2>
          {can('person.edit') && (
            <Button type="button" size="sm" onClick={() => setPosOpen(true)}>
              <Plus className="h-4 w-4" />
              {t('people.positions.add')}
            </Button>
          )}
        </div>

        {positions.length === 0 ? (
          <EmptyState title={t('people.positions.empty')} />
        ) : (
          <ul className="divide-y">
            {positions.map((pos) => (
              <li key={pos.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{pos.title}</span>
                    <Badge variant="outline">{t(`people.bodies.${pos.body}`)}</Badge>
                    <Badge variant={pos.isActive ? 'success' : 'muted'}>
                      {pos.isActive ? t('status.active') : t('status.inactive')}
                    </Badge>
                    {isExpiringSoon(pos.termEnd, pos.isActive) && (
                      <Badge variant="warning" className="gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        {t('people.positions.expiringSoon')}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {pos.zoneNameAm ?? pos.institutionNameAm ?? '—'}
                    {pos.termStart ? (
                      <>
                        {' · '}
                        <DateText value={pos.termStart} />
                      </>
                    ) : null}
                    {pos.termEnd ? (
                      <>
                        {' – '}
                        <DateText value={pos.termEnd} />
                      </>
                    ) : null}
                  </p>
                </div>
                {can('person.edit') && (
                  <div className="flex items-center gap-2">
                    {pos.isActive && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          void updatePosition.mutateAsync({
                            positionId: pos.id,
                            input: {
                              isActive: false,
                              termEnd: new Date().toISOString().slice(0, 10),
                            },
                          })
                        }
                      >
                        {t('people.positions.endTerm')}
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => void removePosition.mutateAsync(pos.id)}
                    >
                      <Trash2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <PersonFormDialog open={editOpen} onOpenChange={setEditOpen} person={person} />

      <Dialog open={posOpen} onOpenChange={setPosOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('people.positions.add')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium">{t('people.filters.body')}</label>
              <Select value={posBody} onValueChange={(v) => setPosBody(v as PositionBody)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {BODIES.map((b) => (
                    <SelectItem key={b} value={b}>{t(`people.bodies.${b}`)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">{t('people.positions.title')}</label>
              <Input value={posTitle} onChange={(e) => setPosTitle(e.target.value)} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">{t('registry.columns.zone')}</label>
                <Select value={posZoneId || '__none__'} onValueChange={(v) => setPosZoneId(v === '__none__' ? '' : v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">{t('common.none')}</SelectItem>
                    {zones.map((z) => (
                      <SelectItem key={z.id} value={z.id}>{locale === 'en' ? z.nameEn : z.nameAm}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">{t('people.filters.institution')}</label>
                <Select value={posInstId || '__none__'} onValueChange={(v) => setPosInstId(v === '__none__' ? '' : v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">{t('common.none')}</SelectItem>
                    {(masjids?.items ?? []).map((m) => (
                      <SelectItem key={m.id} value={m.id}>{m.nameAm}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">{t('people.positions.termStart')}</label>
                <Input type="date" value={posStart} onChange={(e) => setPosStart(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">{t('people.positions.termEnd')}</label>
                <Input type="date" value={posEnd} onChange={(e) => setPosEnd(e.target.value)} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPosOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="button" onClick={() => void handleAddPosition()} disabled={!posTitle.trim()}>
              {t('common.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={t('people.deleteConfirm.title')}
        description={t('people.deleteConfirm.description', { name: person.fullName })}
        destructive
        onConfirm={async () => {
          await removePerson.mutateAsync(person.id);
          navigate(adminPath('/people/all'), { replace: true });
        }}
      />
    </div>
  );
}
