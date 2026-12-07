import { useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, Loader2, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/api/client';
import { useAuthStore } from '@/stores/auth';
import { isDev } from '@/lib/utils';
import { AuthShell } from './AuthShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';

export default function TwoFactorPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const redirect = (location.state as { redirect?: string } | null)?.redirect ?? '/';
  const status = useAuthStore((state) => state.status);
  const challenge = useAuthStore((state) => state.pendingChallenge);
  const verifyTwoFactor = useAuthStore((state) => state.verifyTwoFactor);
  const clearChallenge = useAuthStore((state) => state.clearChallenge);
  const [serverError, setServerError] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      z.object({
        code: z
          .string()
          .regex(/^\d{6}$/, t('auth.twoFactor.invalidCode')),
      }),
    [t],
  );
  type FormValues = z.infer<typeof schema>;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { code: '' },
    mode: 'onTouched',
  });

  if (status === 'authenticated') {
    return <Navigate to={redirect} replace />;
  }
  if (!challenge && status !== 'loading') {
    return <Navigate to="/login" replace />;
  }

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      await verifyTwoFactor(values.code);
      navigate(redirect, { replace: true });
    } catch (error) {
      const code = error instanceof ApiError ? error.code : undefined;
      setServerError(
        code === 'INVALID_CODE' || code === 'CHALLENGE_EXPIRED'
          ? t('auth.twoFactor.invalidCode')
          : t('auth.errors.generic'),
      );
    }
  };

  return (
    <AuthShell>
      <div className="space-y-6">
        <div className="space-y-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight">{t('auth.twoFactor.title')}</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t('auth.twoFactor.subtitle', { destination: challenge?.destination ?? '—' })}
            </p>
          </div>
        </div>

        {serverError && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        )}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <FormField
              control={form.control}
              name="code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('auth.twoFactor.codeLabel')}</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder="••••••"
                      autoFocus
                      className="h-14 text-center text-xl tracking-[0.5em]"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {isDev() && (
              <p className="rounded-md border border-dashed bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                {t('auth.twoFactor.devCode')}
              </p>
            )}

            <Button type="submit" className="h-11 w-full" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {form.formState.isSubmitting ? t('auth.twoFactor.verifying') : t('auth.twoFactor.verify')}
            </Button>
          </form>
        </Form>

        <Button
          asChild
          variant="ghost"
          size="sm"
          className="w-full text-muted-foreground"
          onClick={clearChallenge}
        >
          <Link to="/login">{t('auth.twoFactor.backToLogin')}</Link>
        </Button>
      </div>
    </AuthShell>
  );
}
