import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock } from '@/lib/lucide-custom';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { resetPassword } from '@/api/auth';
import { resetPasswordSchema, type ResetPasswordFormValues } from '@/lib/schemas';
import { isApiError } from '@/lib/api-error';
import { errorMessage, t } from '@/i18n';
import { cn } from '@/lib/cn';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';

  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [showPwd2, setShowPwd2] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  // Token absent → message d'erreur immédiat (pas la peine d'afficher le form)
  useEffect(() => {
    if (!token) setServerError(t('auth.resetTokenMissing'));
  }, [token]);

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setServerError(null);
    try {
      await resetPassword(token, values.newPassword);
      setDone(true);
      // Redirection auto après 3s
      window.setTimeout(() => navigate('/login', { replace: true }), 3000);
    } catch (e) {
      const code = isApiError(e) ? e.code : 'default';
      const apiMsg = errorMessage(code);
      const msg = apiMsg && apiMsg !== code ? apiMsg : t('auth.resetFailedDefault');
      setServerError(msg);
      toast.error(msg);
    }
  };

  if (done) {
    return (
      <AuthLayout>
        <Card>
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4 text-center"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-verde-light text-verde-dark">
              <CheckCircle2 className="h-7 w-7" aria-hidden />
            </div>
            <h2 className="font-display text-xl font-semibold tracking-tight">
              {t('auth.resetSuccessTitle')}
            </h2>
            <p className="text-sm text-grigio-500">{t('auth.resetSuccessBody')}</p>
            <Link
              to="/login"
              className="inline-block text-sm font-semibold text-verde hover:text-verde-dark"
            >
              {t('auth.goToLoginNow')}
            </Link>
          </motion.div>
        </Card>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <Card>
        <div className="mb-6 text-center lg:text-left">
          <h2 className="font-display text-2xl font-bold text-nero lg:hidden">
            <span className="text-verde">Hub</span>
            <span className="text-rosso">Eats</span>
          </h2>
          <h2 className="mt-2 font-display text-xl font-semibold tracking-tight">
            {t('auth.resetTitle')}
          </h2>
          <p className="mt-1 text-sm text-grigio-500">{t('auth.resetSubtitle')}</p>
        </div>

        {serverError && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 flex items-start gap-2 rounded-lg border border-rosso/30 bg-rosso-light px-3 py-2.5 text-sm text-rosso-dark"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>{serverError}</span>
          </motion.div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {/* Nouveau mot de passe */}
          <div className="space-y-1.5">
            <label htmlFor="newPassword" className="block text-sm font-medium text-grigio-700">
              {t('auth.newPassword')}
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-grigio-400"
                aria-hidden
              />
              <input
                id="newPassword"
                type={showPwd ? 'text' : 'password'}
                autoComplete="new-password"
                aria-invalid={!!errors.newPassword}
                className={cn(
                  'flex h-10 w-full rounded-lg border bg-bianco px-3 py-2 pl-10 pr-10 text-sm text-nero placeholder:text-grigio-400',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde',
                  errors.newPassword
                    ? 'border-rosso focus-visible:ring-rosso'
                    : 'border-grigio-200',
                )}
                placeholder={t('auth.newPasswordPlaceholder')}
                disabled={!token}
                {...register('newPassword')}
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-grigio-400 hover:text-nero"
                aria-label={showPwd ? 'Masquer' : 'Afficher'}
                tabIndex={-1}
              >
                {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.newPassword && (
              <p className="text-xs text-rosso" role="alert">
                {errors.newPassword.message}
              </p>
            )}
          </div>

          {/* Confirmation */}
          <div className="space-y-1.5">
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-grigio-700">
              {t('auth.confirmPassword')}
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-grigio-400"
                aria-hidden
              />
              <input
                id="confirmPassword"
                type={showPwd2 ? 'text' : 'password'}
                autoComplete="new-password"
                aria-invalid={!!errors.confirmPassword}
                className={cn(
                  'flex h-10 w-full rounded-lg border bg-bianco px-3 py-2 pl-10 pr-10 text-sm text-nero placeholder:text-grigio-400',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde',
                  errors.confirmPassword
                    ? 'border-rosso focus-visible:ring-rosso'
                    : 'border-grigio-200',
                )}
                placeholder={t('auth.confirmPasswordPlaceholder')}
                disabled={!token}
                {...register('confirmPassword')}
              />
              <button
                type="button"
                onClick={() => setShowPwd2((v) => !v)}
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-grigio-400 hover:text-nero"
                aria-label={showPwd2 ? 'Masquer' : 'Afficher'}
                tabIndex={-1}
              >
                {showPwd2 ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="text-xs text-rosso" role="alert">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          <Button type="submit" className="w-full" loading={isSubmitting} disabled={!token}>
            {t('auth.resetSubmit')}
          </Button>

          <div className="pt-2 text-center">
            <Link to="/login" className="text-sm font-medium text-grigio-500 hover:text-nero">
              {t('auth.backToLogin')}
            </Link>
          </div>
        </form>
      </Card>
    </AuthLayout>
  );
}
