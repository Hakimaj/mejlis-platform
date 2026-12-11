import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { SmartImage } from './SmartImage';
import type { SmartImageKind } from './SmartImage';

interface SmartImageGalleryProps {
  images: string[];
  kind: SmartImageKind;
  className?: string;
  aspectRatio?: string;
}

export function SmartImageGallery({
  images,
  kind,
  className = '',
  aspectRatio = '16 / 9',
}: SmartImageGalleryProps) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const bodyOverflow = useRef('');
  const touchStart = useRef<number>();
  const current = images[index];

  const close = useCallback(() => {
    setOpen(false);
    document.body.style.overflow = bodyOverflow.current;
    requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);
  const step = useCallback((direction: -1 | 1) => {
    setIndex((value) => (value + direction + images.length) % images.length);
  }, [images.length]);

  useEffect(() => {
    if (!open) return;
    bodyOverflow.current = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => closeRef.current?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
      if (event.key === 'ArrowLeft' && images.length > 1) step(-1);
      if (event.key === 'ArrowRight' && images.length > 1) step(1);
      if (event.key === 'Tab' && event.shiftKey && document.activeElement === closeRef.current) {
        event.preventDefault();
        const last = document.querySelector<HTMLElement>('[data-gallery-last-focus]');
        (last ?? closeRef.current)?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = bodyOverflow.current;
    };
  }, [close, images.length, open, step]);

  if (images.length === 0) {
    return <SmartImage kind={kind} className={className} aspectRatio={aspectRatio} showCredit />;
  }

  return (
    <>
      <div className="space-y-2">
        <button
          ref={triggerRef}
          type="button"
          className={`block w-full overflow-hidden rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${className}`}
          aria-label={t('media.openGallery')}
          onClick={() => setOpen(true)}
        >
          <SmartImage src={current} kind={kind} className="h-full w-full" aspectRatio={aspectRatio} showCredit />
        </button>
        {images.length > 1 && (
          <div className="flex gap-2 overflow-x-auto" aria-label={t('media.gallery')}>
            {images.map((image, photoIndex) => (
              <button
                type="button"
                key={`${image}-${photoIndex}`}
                aria-label={t('media.openPhoto', { number: photoIndex + 1 })}
                aria-current={photoIndex === index}
                onClick={() => setIndex(photoIndex)}
                className={`w-20 shrink-0 overflow-hidden rounded-md border-2 ${photoIndex === index ? 'border-primary' : 'border-transparent'}`}
              >
                <SmartImage src={image} kind={kind} className="w-full" aspectRatio="4 / 3" />
              </button>
            ))}
          </div>
        )}
      </div>
      {open && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/90 p-3 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={t('media.gallery')}
          onKeyDown={(event) => {
            if (event.key !== 'Tab') return;
            const focusable = event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled])');
            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) {
              event.preventDefault();
              last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault();
              first.focus();
            }
          }}
        >
          <button ref={closeRef} type="button" className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white" aria-label={t('common.close')} onClick={close}><X /></button>
          {images.length > 1 && <button type="button" className="absolute left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white" aria-label={t('media.previousPhoto')} onClick={() => step(-1)}><ChevronLeft /></button>}
          <div
            className="h-[80vh] w-full max-w-6xl"
            onTouchStart={(event) => { touchStart.current = event.touches[0]?.clientX; }}
            onTouchEnd={(event) => {
              const start = touchStart.current;
              const end = event.changedTouches[0]?.clientX;
              if (start !== undefined && end !== undefined && Math.abs(end - start) > 40 && images.length > 1) step(end < start ? 1 : -1);
              touchStart.current = undefined;
            }}
          >
            <SmartImage src={current} kind={kind} className="h-full w-full bg-transparent" aspectRatio="auto" showCredit fit="contain" />
          </div>
          {images.length > 1 && <button data-gallery-last-focus type="button" className="absolute right-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white" aria-label={t('media.nextPhoto')} onClick={() => step(1)}><ChevronRight /></button>}
          <p className="absolute bottom-3 left-1/2 -translate-x-1/2 text-sm text-white">{index + 1} / {images.length}</p>
        </div>
      )}
    </>
  );
}
