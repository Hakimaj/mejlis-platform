import { useState } from 'react';
import { Compass } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const TOUR_KEY = 'majlis-tour-done';

export function OnboardingTour() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(() => !localStorage.getItem(TOUR_KEY));
  const [step, setStep] = useState(0);

  const steps = [
    { title: t('tour.s1Title'), body: t('tour.s1Body') },
    { title: t('tour.s2Title'), body: t('tour.s2Body') },
    { title: t('tour.s3Title'), body: t('tour.s3Body') },
  ];

  const finish = () => {
    localStorage.setItem(TOUR_KEY, '1');
    setOpen(false);
  };

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && finish()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Compass className="h-5 w-5" />
          </div>
          <DialogTitle>{steps[step].title}</DialogTitle>
          <DialogDescription>{steps[step].body}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={finish}>
            {t('tour.skip')}
          </Button>
          {step < steps.length - 1 ? (
            <Button type="button" onClick={() => setStep((s) => s + 1)}>
              {t('common.next')}
            </Button>
          ) : (
            <Button type="button" onClick={finish}>
              {t('tour.done')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
