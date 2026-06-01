import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Send,
  Megaphone,
  Hash,
  Mail,
  Sparkles,
  Lock,
  UserPlus,
  UserMinus,
} from '@/lib/lucide-custom';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  broadcastToTopic,
  sendTestPush,
  subscribeTokenToTopic,
  unsubscribeTokenFromTopic,
} from '@/api/notifications';
import { useAuth } from '@/hooks/useAuth';
import { hasPermission } from '@/config/rbac';
import {
  broadcastSchema,
  testPushSchema,
  topicSubscribeSchema,
  type BroadcastFormValues,
  type TestPushFormValues,
  type TopicSubscribeFormValues,
} from '@/lib/schemas';
import { isApiError } from '@/lib/api-error';
import { errorMessage, t } from '@/i18n';
import { cn } from '@/lib/cn';

export function NotificationsAdminPage() {
  const { role } = useAuth();
  const canManageTopics = hasPermission(role, 'manageUsers'); // ADMIN/SUPER_ADMIN

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-nero">
          {t('notifAdmin.title')}
        </h1>
        <p className="mt-1 text-sm text-grigio-500">{t('notifAdmin.subtitle')}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <TestPushSection />
        <BroadcastSection canManageTopics={canManageTopics} />
      </div>

      <TopicsSection canManageTopics={canManageTopics} />
    </div>
  );
}

// =====================================================================
// SECTION 1 ,  TEST PUSH
// =====================================================================

function TestPushSection() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TestPushFormValues>({
    resolver: zodResolver(testPushSchema),
    defaultValues: { userEmail: '', title: '', body: '', deepLink: '' },
  });

  const mutation = useMutation({
    mutationFn: (values: TestPushFormValues) =>
      sendTestPush({
        userEmail: values.userEmail,
        title: values.title,
        body: values.body,
        data: values.deepLink ? { deepLink: values.deepLink } : undefined,
      }),
    onSuccess: (data, vars) => {
      toast.success(
        t('notifAdmin.sentSuccess')
          .replace('{email}', vars.userEmail)
          .replace('{devices}', String(data?.devicesReached ?? 0)),
      );
      reset({ userEmail: '', title: '', body: '', deepLink: '' });
    },
    onError: (e) => {
      const code = isApiError(e) ? e.code : 'default';
      toast.error(errorMessage(code));
    },
  });

  return (
    <Card>
      <div className="mb-3 flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-verde-light text-verde">
          <Sparkles className="h-4 w-4" aria-hidden />
        </span>
        <div>
          <h2 className="font-display text-base font-semibold text-nero">
            {t('notifAdmin.testTitle')}
          </h2>
          <p className="text-xs text-grigio-500">{t('notifAdmin.testSubtitle')}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="space-y-3" noValidate>
        <Input
          label={t('notifAdmin.fieldEmail')}
          type="email"
          placeholder="user@test.com"
          error={errors.userEmail?.message}
          {...register('userEmail')}
        />
        <Input
          label={t('notifAdmin.fieldTitle')}
          placeholder="Votre commande est prête"
          error={errors.title?.message}
          {...register('title')}
        />
        <div className="space-y-1.5">
          <label
            htmlFor="test-body"
            className="block text-sm font-medium text-grigio-700"
          >
            {t('notifAdmin.fieldBody')}
          </label>
          <textarea
            id="test-body"
            rows={2}
            placeholder="Bonjour, votre commande #1234 est prête à être retirée."
            className="flex w-full rounded-lg border border-grigio-200 bg-bianco px-3 py-2 text-sm text-nero placeholder:text-grigio-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde"
            {...register('body')}
          />
          {errors.body && <p className="text-xs text-rosso">{errors.body.message}</p>}
        </div>
        <Input
          label={t('notifAdmin.fieldDeepLink')}
          helper={t('notifAdmin.fieldDeepLinkHint')}
          placeholder="/orders/ord-abc123"
          error={errors.deepLink?.message}
          {...register('deepLink')}
        />

        <div className="flex justify-end pt-1">
          <Button type="submit" variant="primary" size="sm" loading={isSubmitting || mutation.isPending}>
            <Send className="h-4 w-4" aria-hidden />
            {t('notifAdmin.sendTest')}
          </Button>
        </div>
      </form>
    </Card>
  );
}

// =====================================================================
// SECTION 2 ,  BROADCAST
// =====================================================================

function BroadcastSection({ canManageTopics }: { canManageTopics: boolean }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BroadcastFormValues>({
    resolver: zodResolver(broadcastSchema),
    defaultValues: { topic: 'all-users', title: '', body: '', deepLink: '' },
  });

  const mutation = useMutation({
    mutationFn: (values: BroadcastFormValues) =>
      broadcastToTopic(values.topic, {
        title: values.title,
        body: values.body,
        data: values.deepLink ? { deepLink: values.deepLink } : undefined,
      }),
    onSuccess: (_data, vars) => {
      toast.success(t('notifAdmin.broadcastSuccess').replace('{topic}', vars.topic));
      reset({ topic: vars.topic, title: '', body: '', deepLink: '' });
    },
    onError: (e) => {
      const code = isApiError(e) ? e.code : 'default';
      toast.error(errorMessage(code));
    },
  });

  return (
    <Card className={cn(!canManageTopics && 'opacity-60')}>
      <div className="mb-3 flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-rosso-light text-rosso">
          <Megaphone className="h-4 w-4" aria-hidden />
        </span>
        <div className="flex-1">
          <h2 className="font-display text-base font-semibold text-nero">
            {t('notifAdmin.broadcastTitle')}
          </h2>
          <p className="text-xs text-grigio-500">{t('notifAdmin.broadcastSubtitle')}</p>
        </div>
        {!canManageTopics && <Lock className="h-4 w-4 text-grigio-400" aria-hidden />}
      </div>

      {!canManageTopics ? (
        <p className="rounded-lg border border-grigio-200 bg-grigio-50 px-3 py-2 text-xs text-grigio-500">
          {t('notifAdmin.needsAdmin')}
        </p>
      ) : (
        <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="space-y-3" noValidate>
          <Input
            label={t('notifAdmin.fieldTopic')}
            helper={t('notifAdmin.fieldTopicHint')}
            placeholder="all-users"
            error={errors.topic?.message}
            {...register('topic')}
          />
          <Input
            label={t('notifAdmin.fieldTitle')}
            placeholder="Promo flash"
            error={errors.title?.message}
            {...register('title')}
          />
          <div className="space-y-1.5">
            <label
              htmlFor="broadcast-body"
              className="block text-sm font-medium text-grigio-700"
            >
              {t('notifAdmin.fieldBody')}
            </label>
            <textarea
              id="broadcast-body"
              rows={2}
              placeholder="-20% sur toutes les pizzas ce soir !"
              className="flex w-full rounded-lg border border-grigio-200 bg-bianco px-3 py-2 text-sm text-nero placeholder:text-grigio-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verde"
              {...register('body')}
            />
            {errors.body && <p className="text-xs text-rosso">{errors.body.message}</p>}
          </div>
          <Input
            label={t('notifAdmin.fieldDeepLink')}
            helper={t('notifAdmin.fieldDeepLinkHint')}
            placeholder="/menu/pizzas"
            error={errors.deepLink?.message}
            {...register('deepLink')}
          />

          <div className="flex justify-end pt-1">
            <Button type="submit" variant="destructive" size="sm" loading={isSubmitting || mutation.isPending}>
              <Megaphone className="h-4 w-4" aria-hidden />
              {t('notifAdmin.sendBroadcast')}
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}

// =====================================================================
// SECTION 3 ,  TOPICS (subscribe / unsubscribe)
// =====================================================================

function TopicsSection({ canManageTopics }: { canManageTopics: boolean }) {
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<TopicSubscribeFormValues>({
    resolver: zodResolver(topicSubscribeSchema),
    defaultValues: { fcmToken: '', topic: '' },
  });

  const subscribeMutation = useMutation({
    mutationFn: (values: TopicSubscribeFormValues) =>
      subscribeTokenToTopic(values.fcmToken, values.topic),
    onSuccess: (_data, vars) => {
      toast.success(t('notifAdmin.subscribed').replace('{topic}', vars.topic));
    },
    onError: (e) => {
      const code = isApiError(e) ? e.code : 'default';
      toast.error(errorMessage(code));
    },
  });

  const unsubscribeMutation = useMutation({
    mutationFn: (values: TopicSubscribeFormValues) =>
      unsubscribeTokenFromTopic(values.fcmToken, values.topic),
    onSuccess: (_data, vars) => {
      toast.success(t('notifAdmin.unsubscribed').replace('{topic}', vars.topic));
    },
    onError: (e) => {
      const code = isApiError(e) ? e.code : 'default';
      toast.error(errorMessage(code));
    },
  });

  const isPending = subscribeMutation.isPending || unsubscribeMutation.isPending;

  const handleUnsubscribe = handleSubmit(() => {
    const values = getValues();
    unsubscribeMutation.mutate(values);
  });

  return (
    <Card className={cn(!canManageTopics && 'opacity-60')}>
      <CardHeader
        title={t('notifAdmin.topicsTitle')}
        description={t('notifAdmin.topicsSubtitle')}
        action={
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-info-light text-info-dark">
            <Hash className="h-4 w-4" aria-hidden />
          </span>
        }
      />

      {!canManageTopics ? (
        <p className="rounded-lg border border-grigio-200 bg-grigio-50 px-3 py-2 text-xs text-grigio-500">
          {t('notifAdmin.needsAdmin')}
        </p>
      ) : (
        <form
          onSubmit={handleSubmit((v) => subscribeMutation.mutate(v))}
          className="space-y-3"
          noValidate
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label={t('notifAdmin.fieldFcmToken')}
              helper={t('notifAdmin.fieldFcmTokenHint')}
              placeholder="fF8c5… (token complet)"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              error={errors.fcmToken?.message}
              {...register('fcmToken')}
            />
            <Input
              label={t('notifAdmin.fieldTopic')}
              placeholder="vip"
              error={errors.topic?.message}
              {...register('topic')}
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="destructive-outline"
              size="sm"
              loading={unsubscribeMutation.isPending}
              disabled={isPending}
              onClick={() => void handleUnsubscribe()}
            >
              <UserMinus className="h-4 w-4" aria-hidden />
              {t('notifAdmin.unsubscribe')}
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={subscribeMutation.isPending}
              disabled={isSubmitting || isPending}
            >
              <UserPlus className="h-4 w-4" aria-hidden />
              {t('notifAdmin.subscribe')}
            </Button>
          </div>
        </form>
      )}

      <p className="mt-4 flex items-start gap-2 rounded-lg border border-info/20 bg-info-light/40 px-3 py-2 text-[11px] text-info-dark">
        <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
        <span>
          Récupère un token FCM directement depuis un device en regardant les logs au lancement
          de l'app HubEats mobile, ou via l'API admin <code className="font-mono">GET /devices/me</code>.
        </span>
      </p>
    </Card>
  );
}
