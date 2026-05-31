import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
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
import { useGoogleSignIn } from '@/hooks/useGoogleSignIn';
import { IS_GOOGLE_LOGIN_ENABLED } from '@/config/env';
import { cn } from '@/lib/cn';

/** Logo "G" multicolore officiel Google (inline SVG, pas besoin de PNG). */
function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8c1.8-4.3 6-7.5 11.1-7.5 3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.4 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.5 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.2 4.3-4.1 5.7l6.2 5.2c-.4.4 6.6-4.8 6.6-14.9 0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const { login, isLoading } = useAuth();
  const [authError, setAuthError] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement>(null);

  // Bouton Google : déclenche le login Google quand l'utilisateur consent.
  useGoogleSignIn(googleBtnRef, async (idToken) => {
    setAuthError(null);
    // Log temporaire pour debug ,  à retirer en prod
    console.log('[Google login] idToken reçu, longueur:', idToken.length);
    try {
      await useAuthStore.getState().loginGoogle(idToken);
      const user = useAuthStore.getState().user;
      toast.success('Bienvenue sur HubEats');
      navigate(getDefaultHome(user!.role), { replace: true });
    } catch (e) {
      // === Debug détaillé ===
      console.error('[Google login] erreur brute :', e);
      if (isApiError(e)) {
        console.error('[Google login] API error détaillée :', {
          status: e.status,
          code: e.code,
          message: e.message,
          path: e.path,
          details: e.details,
        });
      }
      // === Fin debug ===

      if (e instanceof BackOfficeAccessDeniedError) {
        await useAuthStore.getState().logout();
        toast.error(errorMessage('BACKOFFICE_ACCESS_DENIED'));
        return;
      }
      const code = isApiError(e) ? e.code : 'default';
      const msg = errorMessage(code);
      // En dev, on affiche aussi le code brut pour qu'on sache ce qui a pété
      const displayedMsg =
        import.meta.env.DEV && code !== 'default'
          ? `${msg} (code: ${code})`
          : msg;
      setAuthError(displayedMsg);
      setShake((s) => s + 1);
      toast.error(displayedMsg);
    }
  });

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

            {/* Lien "Mot de passe oublié ?" */}
            <div className="text-right">
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-grigio-500 hover:text-verde-dark"
              >
                {t('auth.forgotLink')}
              </Link>
            </div>
          </form>

          {/* Séparateur + login Google (toujours visible) */}
          <div className="mt-6">
            <div className="relative my-4 flex items-center">
              <span className="h-px flex-1 bg-grigio-200" />
              <span className="px-3 text-[11px] font-semibold uppercase tracking-wider text-grigio-400">
                {t('auth.or')}
              </span>
              <span className="h-px flex-1 bg-grigio-200" />
            </div>

            {/* Conteneur Google ,  si GSI est chargé il remplit ce div avec son
                bouton officiel ; sinon on garde le fallback maison ci-dessous. */}
            <div ref={googleBtnRef} className="flex min-h-[44px] justify-center">
              {!IS_GOOGLE_LOGIN_ENABLED && (
                <button
                  type="button"
                  onClick={() => toast.error(t('auth.googleNotConfigured'))}
                  className="inline-flex h-11 w-full max-w-[320px] items-center justify-center gap-3 rounded-lg border border-grigio-200 bg-bianco px-4 text-sm font-semibold text-grigio-700 transition-colors hover:bg-grigio-50 active:scale-[0.99]"
                >
                  <GoogleLogo />
                  {t('auth.continueWithGoogle')}
                </button>
              )}
            </div>
          </div>
        </Card>
      </motion.div>
    </AuthLayout>
  );
}
