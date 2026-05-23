import { motion } from 'framer-motion';
import type { LucideIcon } from '@/lib/lucide-custom';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/cn';

interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: LucideIcon;
  loading?: boolean;
  trend?: { value: number; label: string };
  className?: string;
}

export function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  loading,
  trend,
  className,
}: MetricCardProps) {
  if (loading) {
    return (
      <Card className={className}>
        <Skeleton className="h-4 w-24 mb-3" />
        <Skeleton className="h-9 w-32 mb-2" />
        <Skeleton className="h-3 w-20" />
      </Card>
    );
  }

  return (
    <Card hover className={cn('relative overflow-hidden', className)}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-grigio-500">{title}</p>
          <motion.p
            className="mt-2 font-display text-3xl font-bold tracking-tight text-nero"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {value}
          </motion.p>
          {subtitle && <p className="mt-1 text-xs text-grigio-500">{subtitle}</p>}
          {trend && (
            <p
              className={cn(
                'mt-2 text-xs font-medium',
                trend.value >= 0 ? 'text-verde' : 'text-rosso',
              )}
            >
              {trend.value >= 0 ? '+' : ''}
              {trend.value}% {trend.label}
            </p>
          )}
        </div>
        {/* Conteneur élargi + fond neutre : laisse parler les couleurs natives
            des icônes PNG 3D. Pour les icônes Lucide monochromes, on garde
            une teinte verde via `text-verde`. */}
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-grigio-50 text-verde">
          <Icon className="h-12 w-12" aria-hidden />
        </div>
      </div>
    </Card>
  );
}
