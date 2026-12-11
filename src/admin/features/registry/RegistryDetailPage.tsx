import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Download,
  FileText,
  Pencil,
  Printer,
  Share2,
  Trash2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useInstitutionDetail } from '@/hooks/use-api-queries';
import { useInstitutionMutations } from '@/hooks/use-registry-mutations';
import { usePermissions } from '@/hooks/use-permissions';
import { gregorianYearToEthiopian } from '@/lib/calendar';
import { computeInstitutionCompleteness } from '@/lib/completeness';
import { formatCount } from '@/lib/money';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DateText } from '@/components/common/DateText';
import { PhoneText } from '@/components/common/PhoneText';
import { MoneyText } from '@/components/common/MoneyText';
import { FundTypeChip } from '@/components/common/FundTypeChip';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { ErrorState } from '@/components/common/ErrorState';
import { EmptyState } from '@/components/common/EmptyState';
import { FileUploader } from '@/components/common/FileUploader';
import { InstitutionMapView } from '@/components/common/map/InstitutionMapView';
import { SmartImage } from '@/components/common/SmartImage';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { NotFoundPage } from '@/features/errors/NotFoundPage';
import { LandStatusBadge } from './LandStatusBadge';
import { CompletenessRing } from './CompletenessRing';
import { getRegistryConfig, REGISTRY_BY_TYPE } from './registryConfig';

export default function RegistryDetailPage() {
  const { type: slug, id } = useParams();
  const config = getRegistryConfig(slug);
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { can } = usePermissions();
  const locale = i18n.language === 'en' ? 'en' : 'am';

  const { data, isLoading, isError, refetch } = useInstitutionDetail(id);
  const { remove, uploadDoc, verifyDoc } = useInstitutionMutations(id);
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (!config) return <NotFoundPage />;
  if (isLoading) return <LoadingSkeleton variant="page" />;
  if (isError || !data) {
    return <ErrorState onRetry={() => void refetch()} />;
  }

  const inst = data.institution;
  const Icon = config.icon;
  const completeness = computeInstitutionCompleteness(inst, data.documents.length);

  const shareLink = async () => {
    await navigator.clipboard?.writeText(window.location.href);
    toast.success(t('registry.detail.linkCopied'));
  };

  return (
    <div className="space-y-6">
      <div className="hidden border-b pb-4 print:block">
        <p className="text-lg font-bold">{t('app.name')}</p>
        <p className="text-xs text-muted-foreground">{t('registry.detail.printSubtitle')}</p>
      </div>

      <PageHeader
        title={inst.nameAm}
        description={inst.nameEn}
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="gap-1">
              <Icon className="h-3.5 w-3.5" />
              {t(config.singularKey)}
            </Badge>
            <StatusBadge status={inst.status} />
            <StatusBadge status={inst.approvalStatus} />
            <CompletenessRing percent={completeness.percent} />
          </div>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {can('institution.edit') && (
              <Button asChild size="sm">
                <Link to={`/registry/${slug}/${inst.id}/edit`}>
                  <Pencil className="h-4 w-4" />
                  {t('common.edit')}
                </Link>
              </Button>
            )}
            <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              {t('registry.detail.print')}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => void shareLink()}>
              <Share2 className="h-4 w-4" />
              {t('registry.detail.share')}
            </Button>
            {can('institution.edit') && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 className="h-4 w-4" />
                {t('common.delete')}
              </Button>
            )}
          </div>
        }
      />

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="print:hidden">
          <TabsTrigger value="overview">{t('registry.detail.tabs.overview')}</TabsTrigger>
          <TabsTrigger value="people">
            {t('registry.detail.tabs.people')} ({data.people.length})
          </TabsTrigger>
          <TabsTrigger value="documents">
            {t('registry.detail.tabs.documents')} ({data.documents.length})
          </TabsTrigger>
          <TabsTrigger value="linked">
            {t('registry.detail.tabs.linked')} (
            {data.linkedInstitutions.length + data.linkedCampaigns.length})
          </TabsTrigger>
          <TabsTrigger value="history">
            {t('registry.detail.tabs.history')} ({data.auditLogs.length})
          </TabsTrigger>
          <TabsTrigger value="public">{t('registry.publicProfile.title')}</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{t('registry.detail.keyFacts')}</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">{t('registry.columns.zone')}</p>
                  <p className="font-medium">{locale === 'en' ? data.zoneNameEn : data.zoneNameAm}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t('registry.filters.city')}</p>
                  <p className="font-medium">{locale === 'en' ? data.cityNameEn : data.cityNameAm}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t('masjids.columns.location')}</p>
                  <p className="font-medium">
                    {(locale === 'en' ? data.subCityNameEn : data.subCityNameAm) ?? '—'} ·{' '}
                    {inst.kebele ?? '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t('masjids.columns.area')}</p>
                  <p className="font-medium">
                    {inst.areaSqm ? `${formatCount(inst.areaSqm)} m²` : t('masjids.areaMissing')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t('masjids.columns.founded')}</p>
                  <p className="font-medium">
                    {inst.yearFounded
                      ? t('masjids.yearBoth', {
                          gregorian: inst.yearFounded,
                          ethiopian: gregorianYearToEthiopian(inst.yearFounded),
                        })
                      : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t('masjids.columns.landHolding')}</p>
                  <LandStatusBadge status={inst.landStatus} />
                </div>
                {data.parentInstitution && (
                  <div className="col-span-2">
                    <p className="text-xs text-muted-foreground">{t('registry.form.parentInstitution')}</p>
                    <Link
                      to={`/registry/${REGISTRY_BY_TYPE[data.parentInstitution.type].slug}/${data.parentInstitution.id}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {data.parentInstitution.nameAm}
                    </Link>
                  </div>
                )}
                {inst.notes && (
                  <div className="col-span-2">
                    <p className="text-xs text-muted-foreground">{t('registry.form.sections.6')}</p>
                    <p className="text-sm">{inst.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t('registry.detail.locationMap')}</CardTitle>
              </CardHeader>
              <CardContent>
                <InstitutionMapView
                  items={[
                    {
                      ...inst,
                      zoneNameAm: data.zoneNameAm,
                      subCityNameAm: data.subCityNameAm,
                    },
                  ]}
                  typeSlug={slug!}
                  heightClassName="h-[280px]"
                />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="people">
          <Card className="p-4">
            {data.people.length === 0 ? (
              <EmptyState title={t('registry.detail.noPeople')} />
            ) : (
              <ul className="divide-y">
                {data.people.map(({ person, position }) => (
                  <li key={position.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <Link to={`/people/${person.id}`} className="font-medium hover:text-primary">
                        {person.fullName}
                      </Link>
                      <p className="text-xs text-muted-foreground">{position.title}</p>
                    </div>
                    <PhoneText phone={person.phone} personId={person.id} className="text-sm" />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="documents" className="space-y-4">
          {can('institution.edit') && (
            <Card className="p-4 print:hidden">
              <FileUploader
                onChange={(file) => {
                  if (file) {
                    void uploadDoc
                      .mutateAsync({
                        id: inst.id,
                        input: { kind: 'deed_map', fileName: file.name, url: `/mock/${file.name}` },
                      })
                      .then(() => toast.success(t('upload.uploaded')));
                  }
                }}
              />
            </Card>
          )}
          <Card className="p-4">
            {data.documents.length === 0 ? (
              <EmptyState title={t('registry.detail.noDocuments')} />
            ) : (
              <ul className="divide-y">
                {data.documents.map((doc) => (
                  <li key={doc.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <div className="flex items-center gap-2.5">
                      <FileText className="h-4 w-4 text-primary" />
                      <div>
                        <p className="font-medium">{doc.fileName}</p>
                        <p className="text-xs text-muted-foreground">
                          {t(`registry.docKinds.${doc.kind}`)} · <DateText value={doc.uploadedAt} />
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {doc.verified && (
                        <Badge variant="success" className="gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          {t('registry.verified')}
                        </Badge>
                      )}
                      {can('institution.approve') && (
                        <Switch
                          checked={doc.verified}
                          onCheckedChange={(v) =>
                            void verifyDoc.mutateAsync({ docId: doc.id, verified: v })
                          }
                          aria-label={t('registry.verified')}
                        />
                      )}
                      <Button asChild variant="outline" size="sm">
                        <a href={doc.url} download={doc.fileName}>
                          <Download className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="linked" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-4">
              <h3 className="mb-3 font-semibold">{t('registry.detail.linkedInstitutions')}</h3>
              {data.linkedInstitutions.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t('common.none')}</p>
              ) : (
                <ul className="divide-y text-sm">
                  {data.linkedInstitutions.map((child) => (
                    <li key={child.id} className="flex items-center justify-between py-2">
                      <Link
                        to={`/registry/${REGISTRY_BY_TYPE[child.type].slug}/${child.id}`}
                        className="font-medium hover:text-primary"
                      >
                        {child.nameAm}
                      </Link>
                      <StatusBadge status={child.status} />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card className="p-4">
              <h3 className="mb-3 font-semibold">{t('registry.detail.linkedCampaigns')}</h3>
              {data.linkedCampaigns.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t('common.none')}</p>
              ) : (
                <ul className="divide-y text-sm">
                  {data.linkedCampaigns.map((camp) => (
                    <li key={camp.id} className="flex items-center justify-between py-2">
                      <div>
                        <p className="font-medium">{camp.titleAm}</p>
                        <FundTypeChip fundType={camp.fundType} />
                      </div>
                      <MoneyText amount={camp.raisedAmount} className="font-semibold" />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="public">
          <Card className="space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold">{t('registry.publicProfile.title')}</h2>
                <p className="text-sm text-muted-foreground">{t('registry.publicProfile.explanation')}</p>
              </div>
              {['masjid','madrasa','school','charity'].includes(inst.type) && (
                <Button asChild variant="outline" size="sm"><a href={`/directory/${inst.type}/${inst.id}`} target="_blank" rel="noreferrer">{t('registry.publicProfile.openPublic')}</a></Button>
              )}
            </div>
            <SmartImage src={inst.photos?.[0]} kind={inst.type === 'masjid' ? 'mosque' : inst.type === 'madrasa' ? 'madrasa' : inst.type === 'school' ? 'school' : 'charity'} className="h-48 w-full rounded-lg" aspectRatio="16 / 9" />
            <h3 className="text-lg font-semibold">{locale === 'en' ? inst.nameEn ?? inst.nameAm : inst.nameAm}</h3>
            <p className="text-sm text-muted-foreground">{locale === 'en' ? inst.publicDescriptionEn ?? inst.publicDescriptionAm : inst.publicDescriptionAm}</p>
            <div className="flex flex-wrap gap-2">
              {inst.amenities?.map((amenity) => <Badge key={amenity} variant="outline">{amenity}</Badge>)}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card className="p-4">
            {data.auditLogs.length === 0 ? (
              <EmptyState title={t('registry.detail.noHistory')} />
            ) : (
              <ul className="divide-y text-xs">
                {data.auditLogs.map((log) => (
                  <li key={log.id} className="space-y-1 py-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{log.action}</span>
                      <DateText value={log.createdAt} withTime className="text-muted-foreground" />
                    </div>
                    {log.before && (
                      <p className="text-muted-foreground">Before: {JSON.stringify(log.before)}</p>
                    )}
                    {log.after && (
                      <p className="text-foreground">After: {JSON.stringify(log.after)}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={t('registry.deleteConfirm.title')}
        description={t('registry.deleteConfirm.description', { name: inst.nameAm })}
        destructive
        loading={remove.isPending}
        onConfirm={async () => {
          await remove.mutateAsync(inst.id);
          toast.success(t('registry.deletedToast'));
          navigate(`/registry/${slug}`, { replace: true });
        }}
      />
    </div>
  );
}
