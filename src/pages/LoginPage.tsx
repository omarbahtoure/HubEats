import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { AlertCircle, Eye, EyeOff } from '@/lib/lucide-custom';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { loginSchema, type LoginFormValues } from '@/lib/schemas';
import { useAuth } from '@/hooks/useAuth';
import { isApiError } from '@/lib/api-error';
import { errorMessage, t } from '@/i18n';
import { getDefaultHome } from '@/config/rbac';
import { BackOfficeAccessDeniedError } from '@/stores/auth.store';
import { useAuthStore } from '@/stores/auth.store';
import { cn } from '@/lib/cn';

export function LoginPage() {
  const navigate = useNavigate();
  const { login, isLoading } = useAuth();
  const [authError, setAuthError] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { userEmail: 'admin@test.com', password: 'password123' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(null);
    try {
      await login(values.userEmail, values.password);
      const user = useAuthStore.getState().user;
      toast.success('Bienvenue sur HubEats');
      navigate(getDefaultHome(user!.role), { replace: true });
    } catch (e) {
      if (e instanceof BackOfficeAccessDeniedError) {
        await useAuthStore.getState().logout();
        toast.error(errorMessage('BACKOFFICE_ACCESS_DENIED'));
        return;
      }
      const code = isApiError(e) ? e.code : 'default';
      const msg = errorMessage(code);
      setAuthError(msg);
      setShake((s) => s + 1);
      toast.error(msg);
    }
  };

  const hasCredentialsError = authError !== null;

  // Register avec onChange pour clear l'erreur dès que l'utilisateur tape
  const userEmailReg = register('userEmail');
  const passwordReg = register('password');

  return (
    <AuthLayout>
      <motion.div
        key={shake}
        animate={shake > 0 ? { x: [0, -8, 8, -6, 6, -3, 3, 0] } : { x: 0 }}
        transition={{ duration: 0.45 }}
      >
        <Card>
          <div className="mb-6 text-center lg:text-left">
            <h2 className="font-display text-2xl font-bold text-nero lg:hidden">
              <span className="text-verde">Hub</span>
              <span className="text-rosso">Eats</span>
            </h2>
            <h2 className="mt-2 font-display text-xl font-semibold tracking-tight">
              {t('auth.loginTitle')}
            </h2>
            <p className="text-sm text-grigio-500">{t('app.tagline')}</p>
            <p className="mt-2 text-xs text-grigio-500">{t('auth.backofficeHint')}</p>
          </div>

          {authError && (
            <motion.div
              role="alert"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 flex items-start gap-2 rounded-lg border border-rosso/30 bg-rosso-light px-3 py-2.5 text-sm text-rosso-dark"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>{authError}</span>
            </motion.div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Input
              label={t('auth.userEmail')}
              type="email"
              autoComplete="email"
              error={errors.userEmail?.message}
              className={cn(
                hasCredentialsError && !errors.userEmail && 'border-rosso focus-visible:ring-rosso',
              )}
              {...userEmailReg}
              onChange={(e) => {
                if (authError) setAuthError(null);
                void userEmailReg.onChange(e);
              }}
            />

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block text-sm font-medium text-grigio-700"
              >
                {t('auth.password')}
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  aria-invalid={!!errors.password || hasCredentialsError}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                  className={cn(
                    'flex h-10 w-full rounded-lg border bg-bianco px-3 py-2 pr-10 text-sm text-nero placeholder:text-grigio-400',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde focus-visible:ring-offset-0',
                    (errors.password || hasCredentialsError) &&
                      'border-rosso focus-visible:ring-rosso',
                    !errors.password && !hasCredentialsError && 'border-grigio-200',
                  )}
                  {...passwordReg}
                  onChange={(e) => {
                    if (authError) setAuthError(null);
                    void passwordReg.onChange(e);
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-grigio-400 transition-colors hover:text-nero"
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p id="password-error" className="text-xs text-rosso" role="alert">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button type="submit" className="w-full" loading={isSubmitting || isLoading}>
              {t('auth.submit')}
            </Button>
          </form>
        </Card>
      </motion.div>
    </AuthLayout>
  );
}
