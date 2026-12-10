import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { authApi } from '@/api/auth';
import { isValidEthiopianPhone } from '@/lib/phone';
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

export default function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [sent, setSent] = useState(false);

  const schema = useMemo(
    () =>
      z.object({
        identifier: z
          .string()
          .min(1, t('auth.errors.identifierRequired'))
          .refine((value) => {
            const trimmed = value.trim();
            return (
              /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) || isValidEthiopianPhone(trimmed)
            );
          }, t('auth.errors.identifierInvalid')),
      }),
    [t],
  );
  type FormValues = z.infer<typeof schema>;
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { identifier: '' },
    mode: 'onTouched',
  });

  const onSubmit = async (values: FormValues) => {
    await authApi.forgotPassword(values.identifier.trim());
    setSent(true);
  };

  return (
    <AuthShell>
      <div className="space-y-6">
        <div className="space-y-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Mail className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight">{t('auth.forgot.title')}</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">{t('auth.forgot.subtitle')}</p>
          </div>
        </div>

        {sent ? (
          <Alert variant="success" className="space-y-1">
            <CheckCircle2 />
            <AlertTitle>{t('auth.forgot.sentTitle')}</AlertTitle>
            <AlertDescription>{t('auth.forgot.sentMessage')}</AlertDescription>
          </Alert>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <FormField
                control={form.control}
                name="identifier"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('auth.login.identifier')}</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        autoComplete="username"
                        placeholder={t('auth.login.identifierPlaceholder')}
                        className="h-11"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="h-11 w-full" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {form.formState.isSubmitting ? t('auth.forgot.submitting') : t('auth.forgot.submit')}
              </Button>
            </form>
          </Form>
        )}

        <Button asChild variant="ghost" size="sm" className="w-full text-muted-foreground">
          <Link to={adminPath('/login')}>
            <ArrowLeft className="h-4 w-4" />
            {t('auth.forgot.backToLogin')}
          </Link>
        </Button>
      </div>
    </AuthShell>
  );
}
