import { useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { geographyApi } from '@/api/geography';
import { useCities, useSubCities, useSubCityAliases, useZones } from '@/hooks/use-api-queries';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export default function LookupsAdminPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data: zones = [] } = useZones();
  const { data: cities = [] } = useCities(undefined, true);
  const { data: subCities = [] } = useSubCities(undefined, true);
  const { data: aliases = [] } = useSubCityAliases();

  const [newZoneAm, setNewZoneAm] = useState('');
  const [newZoneEn, setNewZoneEn] = useState('');
  const [newCityZone, setNewCityZone] = useState('z-bahirdar');
  const [newCityAm, setNewCityAm] = useState('');
  const [newCityEn, setNewCityEn] = useState('');
  const [newScCity, setNewScCity] = useState('c-bahirdar');
  const [newScAm, setNewScAm] = useState('');
  const [newScEn, setNewScEn] = useState('');
  const [newAliasSc, setNewAliasSc] = useState('sc-03');
  const [newAliasText, setNewAliasText] = useState('');
  const [edits, setEdits] = useState<Record<string, { nameAm: string; nameEn: string }>>({});

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['geography'] });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('nav.items.settings')}
        description={t('lookups.subtitle')}
      />

      <Tabs defaultValue="zones" className="space-y-4">
        <TabsList>
          <TabsTrigger value="zones">{t('lookups.tabs.zones')}</TabsTrigger>
          <TabsTrigger value="cities">{t('lookups.tabs.cities')}</TabsTrigger>
          <TabsTrigger value="subcities">{t('lookups.tabs.subCities')}</TabsTrigger>
          <TabsTrigger value="aliases">{t('lookups.tabs.aliases')}</TabsTrigger>
        </TabsList>

        <TabsContent value="zones">
          <Card className="space-y-4 p-4">
            <div className="flex flex-wrap gap-2">
              <Input
                value={newZoneAm}
                onChange={(e) => setNewZoneAm(e.target.value)}
                placeholder={t('registry.form.nameAm')}
                className="w-56"
              />
              <Input
                value={newZoneEn}
                onChange={(e) => setNewZoneEn(e.target.value)}
                placeholder={t('registry.form.nameEn')}
                className="w-56"
              />
              <Button
                type="button"
                size="sm"
                onClick={async () => {
                  if (!newZoneAm.trim() || !newZoneEn.trim()) return;
                  await geographyApi.createZone({ nameAm: newZoneAm, nameEn: newZoneEn });
                  setNewZoneAm('');
                  setNewZoneEn('');
                  refresh();
                  toast.success(t('lookups.saved'));
                }}
              >
                <Plus className="h-4 w-4" />
                {t('common.add')}
              </Button>
            </div>
            <ul className="divide-y text-sm">
              {zones.map((z) => {
                const draft = edits[z.id] ?? { nameAm: z.nameAm, nameEn: z.nameEn };
                return (
                  <li key={z.id} className="flex flex-wrap items-center gap-2 py-2">
                    <Input
                      value={draft.nameAm}
                      className="h-8 w-56"
                      onChange={(e) =>
                        setEdits((p) => ({ ...p, [z.id]: { ...draft, nameAm: e.target.value } }))
                      }
                    />
                    <Input
                      value={draft.nameEn}
                      className="h-8 w-56"
                      onChange={(e) =>
                        setEdits((p) => ({ ...p, [z.id]: { ...draft, nameEn: e.target.value } }))
                      }
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      aria-label={t('common.save')}
                      onClick={async () => {
                        await geographyApi.updateZone(z.id, draft);
                        refresh();
                        toast.success(t('lookups.saved'));
                      }}
                    >
                      <Save className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t('common.delete')}
                      onClick={async () => {
                        await geographyApi.deleteZone(z.id);
                        refresh();
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                  </li>
                );
              })}
            </ul>
          </Card>
        </TabsContent>

        <TabsContent value="cities">
          <Card className="space-y-4 p-4">
            <div className="flex flex-wrap gap-2">
              <Select value={newCityZone} onValueChange={setNewCityZone}>
                <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {zones.map((z) => (
                    <SelectItem key={z.id} value={z.id}>{z.nameAm}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                value={newCityAm}
                onChange={(e) => setNewCityAm(e.target.value)}
                placeholder={t('registry.form.nameAm')}
                className="w-48"
              />
              <Input
                value={newCityEn}
                onChange={(e) => setNewCityEn(e.target.value)}
                placeholder={t('registry.form.nameEn')}
                className="w-48"
              />
              <Button
                type="button"
                size="sm"
                onClick={async () => {
                  if (!newCityAm.trim() || !newCityEn.trim()) return;
                  await geographyApi.createCity({
                    zoneId: newCityZone,
                    nameAm: newCityAm,
                    nameEn: newCityEn,
                  });
                  setNewCityAm('');
                  setNewCityEn('');
                  refresh();
                  toast.success(t('lookups.saved'));
                }}
              >
                <Plus className="h-4 w-4" />
                {t('common.add')}
              </Button>
            </div>
            <ul className="divide-y text-sm">
              {cities.map((c) => {
                const draft = edits[c.id] ?? { nameAm: c.nameAm, nameEn: c.nameEn };
                return (
                  <li key={c.id} className="flex flex-wrap items-center gap-2 py-2">
                    <Input
                      value={draft.nameAm}
                      className="h-8 w-48"
                      onChange={(e) =>
                        setEdits((p) => ({ ...p, [c.id]: { ...draft, nameAm: e.target.value } }))
                      }
                    />
                    <Input
                      value={draft.nameEn}
                      className="h-8 w-48"
                      onChange={(e) =>
                        setEdits((p) => ({ ...p, [c.id]: { ...draft, nameEn: e.target.value } }))
                      }
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      onClick={async () => {
                        await geographyApi.updateCity(c.id, draft);
                        refresh();
                        toast.success(t('lookups.saved'));
                      }}
                    >
                      <Save className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={async () => {
                        await geographyApi.deleteCity(c.id);
                        refresh();
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                  </li>
                );
              })}
            </ul>
          </Card>
        </TabsContent>

        <TabsContent value="subcities">
          <Card className="space-y-4 p-4">
            <div className="flex flex-wrap gap-2">
              <Select value={newScCity} onValueChange={setNewScCity}>
                <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {cities.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.nameAm}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                value={newScAm}
                onChange={(e) => setNewScAm(e.target.value)}
                placeholder={t('registry.form.nameAm')}
                className="w-48"
              />
              <Input
                value={newScEn}
                onChange={(e) => setNewScEn(e.target.value)}
                placeholder={t('registry.form.nameEn')}
                className="w-48"
              />
              <Button
                type="button"
                size="sm"
                onClick={async () => {
                  if (!newScAm.trim() || !newScEn.trim()) return;
                  await geographyApi.createSubCity({
                    cityId: newScCity,
                    nameAm: newScAm,
                    nameEn: newScEn,
                  });
                  setNewScAm('');
                  setNewScEn('');
                  refresh();
                  toast.success(t('lookups.saved'));
                }}
              >
                <Plus className="h-4 w-4" />
                {t('common.add')}
              </Button>
            </div>
            <ul className="divide-y text-sm">
              {subCities.map((sc) => {
                const draft = edits[sc.id] ?? { nameAm: sc.nameAm, nameEn: sc.nameEn };
                return (
                  <li key={sc.id} className="flex flex-wrap items-center gap-2 py-2">
                    <Input
                      value={draft.nameAm}
                      className="h-8 w-48"
                      onChange={(e) =>
                        setEdits((p) => ({ ...p, [sc.id]: { ...draft, nameAm: e.target.value } }))
                      }
                    />
                    <Input
                      value={draft.nameEn}
                      className="h-8 w-48"
                      onChange={(e) =>
                        setEdits((p) => ({ ...p, [sc.id]: { ...draft, nameEn: e.target.value } }))
                      }
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      onClick={async () => {
                        await geographyApi.updateSubCity(sc.id, draft);
                        refresh();
                        toast.success(t('lookups.saved'));
                      }}
                    >
                      <Save className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={async () => {
                        await geographyApi.deleteSubCity(sc.id);
                        refresh();
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                  </li>
                );
              })}
            </ul>
          </Card>
        </TabsContent>

        <TabsContent value="aliases">
          <Card className="space-y-4 p-4">
            <div className="flex flex-wrap gap-2">
              <Select value={newAliasSc} onValueChange={setNewAliasSc}>
                <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {subCities.map((sc) => (
                    <SelectItem key={sc.id} value={sc.id}>{sc.nameAm}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                value={newAliasText}
                onChange={(e) => setNewAliasText(e.target.value)}
                placeholder={t('lookups.aliasPlaceholder')}
                className="w-52"
              />
              <Button
                type="button"
                size="sm"
                onClick={async () => {
                  if (!newAliasText.trim()) return;
                  await geographyApi.createAlias({ subCityId: newAliasSc, alias: newAliasText });
                  setNewAliasText('');
                  refresh();
                  toast.success(t('lookups.saved'));
                }}
              >
                <Plus className="h-4 w-4" />
                {t('common.add')}
              </Button>
            </div>
            <ul className="divide-y text-sm">
              {aliases.map((alias) => {
                const sc = subCities.find((item) => item.id === alias.subCityId);
                return (
                  <li key={alias.id} className="flex items-center justify-between py-2">
                    <span>
                      <strong>{alias.alias}</strong> → {sc?.nameAm ?? alias.subCityId}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={async () => {
                        await geographyApi.deleteAlias(alias.id);
                        refresh();
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                  </li>
                );
              })}
            </ul>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
