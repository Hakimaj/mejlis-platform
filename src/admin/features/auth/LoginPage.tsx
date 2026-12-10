import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Role } from '@/types';
import { ApiError } from '@/api/client';
import { ROLE_ORDER } from '@/lib/permissions';
import { isValidEthiopianPhone } from '@/lib/phone';
import { isDev } from '@/lib/utils';
import { adminPath } from '@/lib/admin-path';
import { useAuthStore } from '@/stores/auth';
import { AdminSessionEffects } from '@/components/layout/AdminSessionEffects';
import { AuthShell } from './AuthShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';

const DEMO_PASSWORD = 'Demo@1234';

export default function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || adminPath();
  const login = useAuthStore((state) => state.login);
  const devLogin = useAuthStore((state) => state.devLogin);
  const status = useAuthStore((state) => state.status);
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [quickLoading, setQuickLoading] = useState<Role | null>(null);

  const schema = useMemo(
    () =>
      z.object({
        identifier: z
          .string()
          .min(1, t('auth.errors.identifierRequired'))
          .refine((value) => {
            const trimmed = value.trim();
            const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
            return isEmail || isValidEthiopianPhone(trimmed);
          }, t('auth.errors.identifierInvalid')),
        password: z
          .string()
          .min(1, t('auth.errors.passwordRequired'))
          .min(6, t('auth.errors.passwordMin')),
        rememberMe: z.boolean(),
      }),
    [t],
  );

  type FormValues = z.infer<typeof schema>;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { identifier: '', password: '', rememberMe: false },
    mode: 'onTouched',
  });

  if (status === 'authenticated') {
    return <Navigate to={redirect} replace />;
  }

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      await login({
        identifier: values.identifier.trim(),
        password: values.password,
        rememberMe: values.rememberMe,
      });
      navigate(redirect, { replace: true });
    } catch (error) {
      const code = error instanceof ApiError ? error.code : undefined;
      setServerError(
        code === 'INVALID_CREDENTIALS'
          ? t('auth.errors.invalidCredentials')
          : t('auth.errors.generic'),
      );
    }
  };

  const quickLogin = async (role: Role) => {
    setServerError(null);
    setQuickLoading(role);
    try {
      await devLogin(role);
      navigate(redirect, { replace: true });
    } catch {
      setServerError(t('auth.errors.generic'));
    } finally {
      setQuickLoading(null);
    }
  };

  return (
    <AuthShell>
      <AdminSessionEffects />
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('auth.login.title')}</h1>
          <p className="text-sm text-muted-foreground">{t('auth.login.subtitle')}</p>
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

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('auth.login.password')}</FormLabel>
                  <div className="relative">
                    <FormControl>
                      <Input
                        {...field}
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder={t('auth.login.passwordPlaceholder')}
                        className="h-11 pr-10"
                      />
                    </FormControl>
                    <button
                      type="button"
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? t('auth.login.hidePassword') : t('auth.login.showPassword')}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex items-center justify-between gap-3">
              <FormField
                control={form.control}
                name="rememberMe"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center gap-2 space-y-0">
                    <FormControl>
                      <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                    <FormLabel className="cursor-pointer text-sm font-normal">
                      {t('auth.login.rememberMe')}
                    </FormLabel>
                  </FormItem>
                )}
              />
              <Link
                to={adminPath('/forgot-password')}
                className="text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                {t('auth.login.forgotPassword')}
              </Link>
            </div>

            <Button type="submit" className="h-11 w-full" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {form.formState.isSubmitting ? t('auth.login.submitting') : t('auth.login.submit')}
            </Button>
          </form>
        </Form>

        {isDev() && (
          <div className="space-y-3 rounded-lg border border-dashed bg-muted/40 p-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t('auth.login.devOnly')}
              </p>
              <p className="text-xs text-muted-foreground">{t('auth.login.quickLoginHint')}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {ROLE_ORDER.map((role) => (
                <Button
                  key={role}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-auto justify-start whitespace-normal py-2 text-left text-xs"
                  disabled={quickLoading !== null}
                  onClick={() => quickLogin(role)}
                >
                  {quickLoading === role && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {t(`roles.${role}`)}
                </Button>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {t('auth.login.demoPassword', { password: DEMO_PASSWORD })}
            </p>
          </div>
        )}
      </div>
    </AuthShell>
  );
}
