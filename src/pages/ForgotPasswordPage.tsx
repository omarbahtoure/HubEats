import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { CheckCircle2, Mail } from '@/lib/lucide-custom';

import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { requestPasswordReset } from '@/api/auth';
import { forgotPasswordSchema, type ForgotPasswordFormValues } from '@/lib/schemas';
import { t } from '@/i18n';

export function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    // Le back renvoie 204 systématique (anti-énumération). On affiche le même
    // message de confirmation dans tous les cas, même en cas d'erreur réseau,
    // pour ne pas distinguer "compte existe / n'existe pas".
    try {
      await requestPasswordReset(values.email);
    } catch {
      /* silencieux */
    }
    setSubmitted(true);
  };

  return (
    <AuthLayout>
      <Card>
        <div className="mb-6 text-center lg:text-left">
          <h2 className="font-display text-2xl font-bold text-nero lg:hidden">
            <span className="text-verde">Hub</span>
            <span className="text-rosso">Eats</span>
          </h2>
          <h2 className="mt-2 font-display text-xl font-semibold tracking-tight">
            {t('auth.forgotTitle')}
          </h2>
          <p className="mt-1 text-sm text-grigio-500">{t('auth.forgotSubtitle')}</p>
        </div>

        {submitted ? (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div className="flex items-start gap-3 rounded-lg border border-verde/30 bg-verde-light/40 px-4 py-3 text-sm text-verde-dark">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
              <div>
                <p className="font-semibold">{t('auth.forgotSentTitle')}</p>
                <p className="mt-1 text-verde-dark/80">{t('auth.forgotSentBody')}</p>
              </div>
            </div>
            <p className="text-xs text-grigio-500">{t('auth.forgotTtl')}</p>
            <Link
              to="/login"
              className="block text-center text-sm font-semibold text-verde hover:text-verde-dark"
            >
              {t('auth.backToLogin')}
            </Link>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Input
              label={t('auth.userEmail')}
              type="email"
              autoComplete="email"
              leftElement={<Mail className="h-4 w-4" />}
              placeholder="nom@exemple.com"
              error={errors.email?.message}
              {...register('email')}
            />

            <Button type="submit" className="w-full" loading={isSubmitting}>
              {t('auth.forgotSubmit')}
            </Button>

            <div className="pt-2 text-center">
              <Link
                to="/login"
                className="text-sm font-medium text-grigio-500 hover:text-nero"
              >
                {t('auth.backToLogin')}
              </Link>
            </div>
          </form>
        )}
      </Card>
    </AuthLayout>
  );
}
