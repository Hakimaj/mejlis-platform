import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, CheckCircle2, KeyRound, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { authApi } from '@/api/auth';
import { adminPath } from '@/lib/admin-path';
import { AuthShell } from './AuthShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';

export default function ResetPasswordPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? 'mock-reset-token';
  const [success, setSuccess] = useState(false);

  const schema = useMemo(
    () =>
      z
        .object({
          password: z
            .string()
            .min(1, t('auth.errors.passwordRequired'))
            .min(6, t('auth.errors.passwordMin')),
          confirmPassword: z.string().min(1, t('auth.errors.passwordRequired')),
        })
        .refine((values) => values.password === values.confirmPassword, {
          path: ['confirmPassword'],
          message: t('auth.errors.passwordMismatch'),
        }),
    [t],
  );
  type FormValues = z.infer<typeof schema>;
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirmPassword: '' },
    mode: 'onTouched',
  });

  const onSubmit = async (values: FormValues) => {
    await authApi.resetPassword({ token, password: values.password });
    setSuccess(true);
  };

  return (
    <AuthShell>
      <div className="space-y-6">
        <div className="space-y-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <KeyRound className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight">{t('auth.reset.title')}</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">{t('auth.reset.subtitle')}</p>
          </div>
        </div>

        {success ? (
          <Alert variant="success" className="space-y-1">
            <CheckCircle2 />
            <AlertTitle>{t('auth.reset.successTitle')}</AlertTitle>
            <AlertDescription>{t('auth.reset.successMessage')}</AlertDescription>
          </Alert>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('auth.reset.newPassword')}</FormLabel>
                    <FormControl>
                      <Input {...field} type="password" autoComplete="new-password" className="h-11" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('auth.reset.confirmPassword')}</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="password"
                        autoComplete="new-password"
                        className="h-11"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="h-11 w-full" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {form.formState.isSubmitting ? t('auth.reset.submitting') : t('auth.reset.submit')}
              </Button>
            </form>
          </Form>
        )}

        <Button asChild variant="ghost" size="sm" className="w-full text-muted-foreground">
          <Link to={adminPath('/login')}>
            <ArrowLeft className="h-4 w-4" />
            {t('auth.reset.backToLogin')}
          </Link>
        </Button>
      </div>
    </AuthShell>
  );
}
