import { useEffect, useId, useRef, useState, type DragEvent } from 'react';
import { CheckCircle2, FileText, Image as ImageIcon, Loader2, UploadCloud, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface FileUploaderProps {
  onChange?: (file: File | null) => void;
  accept?: string;
  maxSizeMb?: number;
  disabled?: boolean;
  className?: string;
}

export function FileUploader({
  onChange,
  accept = '.pdf,.jpg,.jpeg,.png',
  maxSizeMb = 5,
  disabled,
  className,
}: FileUploaderProps) {
  const { t } = useTranslation();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<'idle' | 'uploading' | 'done'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const validateAndSet = (selected: File) => {
    setError(null);
    const extension = `.${selected.name.split('.').pop()?.toLowerCase() ?? ''}`;
    const allowed = accept
      .split(',')
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean);
    if (allowed.length > 0 && !allowed.includes(extension)) {
      setError(t('upload.invalidType'));
      return;
    }
    if (selected.size > maxSizeMb * 1024 * 1024) {
      setError(t('upload.tooLarge'));
      return;
    }
    setFile(selected);
    setStatus('uploading');
    setProgress(12);
    onChange?.(selected);
    if (selected.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(selected));
    } else {
      setPreviewUrl(null);
    }
    let value = 12;
    const interval = setInterval(() => {
      value = Math.min(100, value + 18);
      setProgress(value);
      if (value >= 100) {
        clearInterval(interval);
        setStatus('done');
      }
    }, 180);
  };

  const clear = () => {
    setFile(null);
    setPreviewUrl(null);
    setProgress(0);
    setStatus('idle');
    setError(null);
    onChange?.(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const dropped = event.dataTransfer.files?.[0];
    if (dropped) validateAndSet(dropped);
  };

  return (
    <div className={cn('space-y-3', className)}>
      {!file ? (
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            'flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-card px-6 py-8 text-center transition-colors',
            dragging && 'border-primary bg-primary/5',
            disabled && 'opacity-60',
          )}
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/5 text-primary">
            <UploadCloud className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="text-sm font-medium">{t('upload.dragDrop')}</p>
          <p className="text-xs text-muted-foreground">
            {t('upload.maxSize', { size: `${maxSizeMb} MB` })}
          </p>
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={accept}
            disabled={disabled}
            className="sr-only"
            onChange={(event) => {
              const selected = event.target.files?.[0];
              if (selected) validateAndSet(selected);
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            {t('upload.browse')}
          </Button>
          <label htmlFor={inputId} className="sr-only">
            {t('upload.browse')}
          </label>
        </div>
      ) : (
        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
              {previewUrl ? <ImageIcon className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="truncate text-sm font-medium">{file.name}</p>
              <p className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              {status === 'uploading' && (
                <div className="space-y-1 pt-1">
                  <Progress value={progress} aria-label={t('upload.uploading')} />
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    {t('upload.uploading')}
                  </p>
                </div>
              )}
              {status === 'done' && (
                <p className="flex items-center gap-1 text-xs font-medium text-success">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {t('upload.uploaded')}
                </p>
              )}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t('upload.remove')}
              onClick={clear}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          {previewUrl && (
            <img
              src={previewUrl}
              alt={file.name}
              className="mt-3 max-h-40 rounded-md border object-contain"
            />
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
