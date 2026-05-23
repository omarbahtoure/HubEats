import { Link } from 'react-router-dom';
import { ShieldOff } from '@/lib/lucide-custom';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { getDefaultHome } from '@/config/rbac';
import { t } from '@/i18n';

export function AccessDeniedPage() {
  const { role } = useAuth();
  const home = role ? getDefaultHome(role) : '/login';

  return (
    <Card className="mx-auto max-w-lg text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rosso-light text-rosso">
        <ShieldOff className="h-7 w-7" aria-hidden />
      </div>
      <h1 className="mt-4 text-xl font-semibold text-nero">{t('accessDenied.title')}</h1>
      <p className="mt-2 text-sm text-grigio-500">{t('accessDenied.body')}</p>
      <Link to={home} className="mt-6 inline-block">
        <Button variant="primary">{t('accessDenied.backHome')}</Button>
      </Link>
    </Card>
  );
}
