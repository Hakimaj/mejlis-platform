import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, Upload } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { InstitutionType } from '@/types';
import type { ImportSummary, InstitutionListItem } from '@/types/api';
import { useSubCities, useSubCityAliases, useZones } from '@/hooks/use-api-queries';
import { useInstitutionMutations } from '@/hooks/use-registry-mutations';
import { exportExcel } from '@/lib/export';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  autoMapHeader,
  downloadBlankTemplate,
  IMPORT_FIELDS,
  parseSpreadsheetFile,
  validateImportRows,
  type ImportFieldKey,
  type ParsedSheet,
  type ValidatedImportRow,
} from './import-utils';

interface ExcelImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultType: InstitutionType;
  existingItems: InstitutionListItem[];
}

const INSTITUTION_TYPES: InstitutionType[] = [
  'masjid',
  'madrasa',
  'harima',
  'iddir',
  'school',
  'charity',
  'income_property',
];

export function ExcelImportDialog({
  open,
  onOpenChange,
  defaultType,
  existingItems,
}: ExcelImportDialogProps) {
  const { t } = useTranslation();
  const { data: zones = [] } = useZones();
  const { data: subCities = [] } = useSubCities(undefined, true);
  const { data: aliases = [] } = useSubCityAliases();
  const { importRows } = useInstitutionMutations();

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [targetType, setTargetType] = useState<InstitutionType>(defaultType);
  const [sheets, setSheets] = useState<ParsedSheet[]>([]);
  const [sheetIdx, setSheetIdx] = useState(0);
  const [mapping, setMapping] = useState<Record<number, ImportFieldKey | ''>>({});
  const [validated, setValidated] = useState<ValidatedImportRow[]>([]);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [progress, setProgress] = useState(0);

  const currentSheet = sheets[sheetIdx];

  const reset = () => {
    setStep(1);
    setTargetType(defaultType);
    setSheets([]);
    setSheetIdx(0);
    setMapping({});
    setValidated([]);
    setSummary(null);
    setProgress(0);
  };

  const handleFile = async (file: File) => {
    try {
      const parsed = await parseSpreadsheetFile(file);
      if (parsed.length === 0 || parsed[0].headers.length === 0) {
        toast.error(t('import.emptyFile'));
        return;
      }
      setSheets(parsed);
      setSheetIdx(0);
      const initialMap: Record<number, ImportFieldKey | ''> = {};
      parsed[0].headers.forEach((h, i) => {
        initialMap[i] = autoMapHeader(h);
      });
      setMapping(initialMap);
      setStep(2);
    } catch {
      toast.error(t('import.parseError'));
    }
  };

  const runValidation = () => {
    if (!currentSheet) return;
    const rows = validateImportRows(
      currentSheet.rows,
      currentSheet.headers,
      mapping,
      zones,
      subCities,
      aliases,
      existingItems,
    );
    setValidated(rows);
    setStep(4);
  };

  const activeRows = useMemo(
    () => validated.filter((r) => !r.ignored && r.errors.length === 0),
    [validated],
  );
  const blockingCount = useMemo(
    () => validated.filter((r) => !r.ignored && r.errors.length > 0).length,
    [validated],
  );

  const runImport = async () => {
    setStep(5);
    setProgress(25);
    const payload = activeRows.map((r) => ({
      rowIndex: r.rowIndex,
      data: {
        type: targetType,
        nameAm: r.nameAm,
        nameEn: r.nameEn,
        zoneId: r.zoneId,
        subCityId: r.subCityId,
        kebele: r.kebele,
        areaSqm: r.areaSqm,
        yearFounded: r.yearFounded,
        landStatus: r.landStatus,
        notes: r.notes,
      },
    }));
    const res = await importRows.mutateAsync({ type: targetType, rows: payload });
    setProgress(100);
    setSummary({
      ...res,
      skipped: validated.filter((r) => r.ignored).length + res.skipped,
    });
    toast.success(t('import.completedToast', { count: res.created + res.updated }));
  };

  const downloadErrors = async () => {
    const errorRows = validated
      .filter((r) => r.errors.length > 0 || r.warnings.length > 0)
      .map((r) => [
        r.rowIndex,
        r.nameAm,
        r.errors.map((e) => t(`import.messages.${e}`)).join('; '),
        r.warnings.map((w) => t(`import.messages.${w}`)).join('; '),
      ]);
    await exportExcel(
      `import-issues-${targetType}.xlsx`,
      ['Row', 'Name', 'Errors', 'Warnings'],
      errorRows,
      'Issues',
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-primary" />
            {t('import.title')}
          </DialogTitle>
          <DialogDescription>
            {t('import.stepProgress', { step, total: 5 })}
          </DialogDescription>
        </DialogHeader>

        {step === 1 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 p-3">
              <div className="text-xs text-muted-foreground">{t('import.templateHint')}</div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void downloadBlankTemplate(targetType)}
              >
                <Download className="h-4 w-4" />
                {t('import.downloadTemplate')}
              </Button>
            </div>
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-card p-10 text-center hover:border-primary/50">
              <Upload className="h-8 w-8 text-primary" />
              <span className="text-sm font-medium">{t('import.uploadPrompt')}</span>
              <span className="text-xs text-muted-foreground">.xlsx, .csv</span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFile(file);
                }}
              />
            </label>
          </div>
        )}

        {step === 2 && currentSheet && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">{t('import.targetType')}</label>
                <Select
                  value={targetType}
                  onValueChange={(v) => setTargetType(v as InstitutionType)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INSTITUTION_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {t(`registry.types.${type}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">{t('import.sheet')}</label>
                <Select
                  value={String(sheetIdx)}
                  onValueChange={(v) => {
                    const idx = Number(v);
                    setSheetIdx(idx);
                    const nextMap: Record<number, ImportFieldKey | ''> = {};
                    sheets[idx].headers.forEach((h, i) => {
                      nextMap[i] = autoMapHeader(h);
                    });
                    setMapping(nextMap);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {sheets.map((s, idx) => (
                      <SelectItem key={s.name} value={String(idx)}>
                        {s.name} ({s.rows.length})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="max-h-56 overflow-auto rounded-md border">
              <table className="w-full text-xs">
                <thead className="bg-muted">
                  <tr>
                    {currentSheet.headers.map((h, i) => (
                      <th key={i} className="px-2 py-1.5 text-left font-medium">
                        {h || `Col ${i + 1}`}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {currentSheet.rows.slice(0, 5).map((r, ri) => (
                    <tr key={ri}>
                      {r.map((c, ci) => (
                        <td key={ci} className="max-w-[160px] truncate px-2 py-1.5">
                          {c || '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setStep(1)}>
                {t('common.back')}
              </Button>
              <Button type="button" onClick={() => setStep(3)}>
                {t('common.next')}
              </Button>
            </DialogFooter>
          </div>
        )}

        {step === 3 && currentSheet && (
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground">{t('import.mappingHint')}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {currentSheet.headers.map((header, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 rounded-md border p-2">
                  <span className="truncate text-xs font-medium">{header || `Col ${idx + 1}`}</span>
                  <Select
                    value={mapping[idx] || '__skip__'}
                    onValueChange={(v) =>
                      setMapping((prev) => ({
                        ...prev,
                        [idx]: v === '__skip__' ? '' : (v as ImportFieldKey),
                      }))
                    }
                  >
                    <SelectTrigger className="h-8 w-44 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__skip__">{t('import.skipColumn')}</SelectItem>
                      {IMPORT_FIELDS.map((field) => (
                        <SelectItem key={field} value={field}>
                          {t(`import.fields.${field}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setStep(2)}>
                {t('common.back')}
              </Button>
              <Button type="button" onClick={runValidation}>
                {t('import.validate')}
              </Button>
            </DialogFooter>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge variant="success">
                {t('import.readyCount', { count: activeRows.length })}
              </Badge>
              {blockingCount > 0 && (
                <Badge variant="danger">
                  {t('import.errorCount', { count: blockingCount })}
                </Badge>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="ml-auto"
                onClick={() => void downloadErrors()}
              >
                <Download className="h-3.5 w-3.5" />
                {t('import.downloadIssues')}
              </Button>
            </div>
            <div className="max-h-72 overflow-auto rounded-md border">
              <table className="w-full text-xs">
                <thead className="bg-muted">
                  <tr>
                    <th className="px-2 py-1.5 text-left">{t('import.ignore')}</th>
                    <th className="px-2 py-1.5 text-left">#</th>
                    <th className="px-2 py-1.5 text-left">{t('import.fields.nameAm')}</th>
                    <th className="px-2 py-1.5 text-left">{t('import.fields.areaSqm')}</th>
                    <th className="px-2 py-1.5 text-left">{t('import.issues')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {validated.map((row, idx) => (
                    <tr key={row.rowIndex} className={row.ignored ? 'opacity-50' : ''}>
                      <td className="px-2 py-1.5">
                        <Checkbox
                          checked={row.ignored}
                          onCheckedChange={(checked) =>
                            setValidated((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, ignored: Boolean(checked) } : item,
                              ),
                            )
                          }
                        />
                      </td>
                      <td className="px-2 py-1.5 tabular-nums">{row.rowIndex}</td>
                      <td className="px-2 py-1.5">
                        <Input
                          value={row.nameAm}
                          className="h-7 text-xs"
                          onChange={(e) => {
                            const val = e.target.value;
                            setValidated((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      nameAm: val,
                                      errors: val.trim() ? [] : ['missingName'],
                                    }
                                  : item,
                              ),
                            );
                          }}
                        />
                      </td>
                      <td className="px-2 py-1.5 w-24">
                        <Input
                          type="number"
                          value={row.areaSqm ?? ''}
                          className="h-7 text-xs"
                          onChange={(e) => {
                            const num = Number(e.target.value);
                            setValidated((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      areaSqm: num > 0 ? num : undefined,
                                      warnings:
                                        num > 0
                                          ? item.warnings.filter((w) => w !== 'missingArea')
                                          : item.warnings,
                                    }
                                  : item,
                              ),
                            );
                          }}
                        />
                      </td>
                      <td className="px-2 py-1.5 space-y-1">
                        {row.errors.map((err) => (
                          <p key={err} className="font-medium text-destructive">
                            {t(`import.messages.${err}`)}
                          </p>
                        ))}
                        {row.warnings.map((w) => (
                          <p key={w} className="flex items-center gap-1 text-warning">
                            <AlertTriangle className="h-3 w-3 shrink-0" />
                            <span>{t(`import.messages.${w}`)}</span>
                          </p>
                        ))}
                        {row.subCitySuggestion && !row.subCityId && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-6 px-2 text-[11px]"
                            onClick={() =>
                              setValidated((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? {
                                        ...item,
                                        subCityId: row.subCitySuggestion!.id,
                                        warnings: item.warnings.filter(
                                          (w) => w !== 'unknownSubCity',
                                        ),
                                      }
                                    : item,
                                ),
                              )
                            }
                          >
                            {t('import.matchTo', { name: row.subCitySuggestion.label })}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setStep(3)}>
                {t('common.back')}
              </Button>
              <Button
                type="button"
                disabled={activeRows.length === 0 || importRows.isPending}
                onClick={() => void runImport()}
              >
                {t('import.confirmImport', { count: activeRows.length })}
              </Button>
            </DialogFooter>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4 py-4">
            <Progress value={progress} />
            {summary && (
              <div className="space-y-3 rounded-lg border bg-muted/20 p-4">
                <div className="flex items-center gap-2 font-semibold text-success">
                  <CheckCircle2 className="h-5 w-5" />
                  {t('import.summaryTitle')}
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                  <div>{t('import.created')}: <strong>{summary.created}</strong></div>
                  <div>{t('import.updated')}: <strong>{summary.updated}</strong></div>
                  <div>{t('import.skipped')}: <strong>{summary.skipped}</strong></div>
                  <div>{t('import.errorsLabel')}: <strong>{summary.errors.length}</strong></div>
                </div>
                {summary.errors.length > 0 && (
                  <Button type="button" variant="outline" size="sm" onClick={() => void downloadErrors()}>
                    <Download className="h-4 w-4" />
                    {t('import.downloadIssues')}
                  </Button>
                )}
              </div>
            )}
            <DialogFooter>
              <Button type="button" onClick={() => onOpenChange(false)}>
                {t('common.close')}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
