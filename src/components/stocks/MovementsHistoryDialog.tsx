import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownToLine, ArrowUpFromLine, ClipboardEdit, Trash2, ChevronLeft, ChevronRight, History } from '@/lib/lucide-custom';

import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { listMovements, unitLabel } from '@/api/stocks';
import { formatRelativeOrAbsolute } from '@/lib/format';
import { cn } from '@/lib/cn';
import { t } from '@/i18n';
import type { MovementType, StockResponse } from '@/api/types';

interface MovementsHistoryDialogProps {
  open: boolean;
  onClose: () => void;
  stock: StockResponse | null;
}

const ICON: Record<MovementType, typeof ArrowDownToLine> = {
  IN: ArrowDownToLine,
  OUT: ArrowUpFromLine,
  ADJUSTMENT: ClipboardEdit,
  WASTE: Trash2,
};

// Accents Premium (avec transparence et bordure subtile)
const ACCENT: Record<MovementType, string> = {
  IN: 'bg-verde-light/50 text-verde-dark border-verde/20',
  OUT: 'bg-info-light/50 text-info-dark border-info/20',
  ADJUSTMENT: 'bg-grigio-50 text-grigio-700 border-grigio-200',
  WASTE: 'bg-rosso-light/50 text-rosso-dark border-rosso/20',
};

const SIGN: Record<MovementType, string> = {
  IN: '+',
  OUT: '−',
  ADJUSTMENT: '±',
  WASTE: '−',
};

const PAGE_SIZE = 10;

export function MovementsHistoryDialog({
                                         open,
                                         onClose,
                                         stock,
                                       }: MovementsHistoryDialogProps) {
  const [page, setPage] = useState(0);

  const query = useQuery({
    queryKey: ['stocks', 'movements', stock?.id, page],
    queryFn: () => listMovements(stock!.id, { page, size: PAGE_SIZE }),
    enabled: open && !!stock,
    placeholderData: (prev) => prev,
  });

  if (!stock) return null;

  const data = query.data;
  const rows = data?.content ?? [];

  return (
      <Dialog
          open={open}
          onClose={onClose}
          title={t('stocks.movementHistoryTitle')}
          description={`${stock.name} (${stock.sku})`}
          className="max-w-2xl"
      >
        <div className="mt-4 space-y-4">
          {query.isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full rounded-xl" />
                ))}
              </div>
          ) : rows.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-grigio-100 border-dashed bg-grigio-50/50 py-12 text-center">
                <History className="mb-2 h-10 w-10 text-grigio-300" strokeWidth={1.5} aria-hidden />
                <p className="text-sm font-medium text-grigio-500">{t('stocks.noMovements')}</p>
              </div>
          ) : (
              <ul className="space-y-2">
                {rows.map((m) => {
                  const Icon = ICON[m.type];

                  // 🛡️ BOUCLIER ANTI-CRASH INTÉGRÉ
                  let safeDateText = "Date invalide";
                  try {
                    if (m.performedAt) {
                      if (Array.isArray(m.performedAt)) {
                        // Si le backend envoie un tableau [2024, 5, 23, ...]
                        const [year, month, day, hours = 0, minutes = 0, seconds = 0] = m.performedAt as number[];
                        const validDate = new Date(year, month - 1, day, hours, minutes, seconds);
                        if (!isNaN(validDate.getTime())) {
                          safeDateText = formatRelativeOrAbsolute(validDate.toISOString());
                        }
                      } else {
                        // Si le backend envoie un format classique
                        const checkDate = new Date(m.performedAt as string);
                        if (!isNaN(checkDate.getTime())) {
                          safeDateText = formatRelativeOrAbsolute(m.performedAt as string);
                        }
                      }
                    } else {
                      safeDateText = "Date inconnue";
                    }
                  } catch (err) {
                    console.error("Erreur de formatage pour la date :", m.performedAt);
                  }

                  return (
                      <li
                          key={m.id}
                          className="flex items-start gap-4 rounded-xl border border-grigio-100 bg-bianco p-3 shadow-sm transition-all hover:border-grigio-200 hover:shadow-md"
                      >
                        <div
                            className={cn(
                                'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
                                ACCENT[m.type],
                            )}
                        >
                          <Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-semibold text-nero">
                              {t(`stocks.movement.${m.type}` as `stocks.movement.${MovementType}`)}
                            </p>
                            <span
                                className={cn(
                                    'shrink-0 font-mono text-sm font-bold tabular-nums',
                                    m.type === 'IN'
                                        ? 'text-verde-dark'
                                        : m.type === 'WASTE' || m.type === 'OUT'
                                            ? 'text-rosso-dark'
                                            : 'text-grigio-700',
                                )}
                            >
                        {SIGN[m.type]} {m.quantity} {unitLabel(stock.unit)}
                      </span>
                          </div>
                          {m.reason && (
                              <p className="mt-0.5 line-clamp-2 text-xs text-grigio-600">{m.reason}</p>
                          )}
                          <p className="mt-1.5 text-[11px] font-medium uppercase tracking-wider text-grigio-400">
                            {/* ON UTILISE NOTRE DATE SÉCURISÉE ICI */}
                            {safeDateText} •{' '}
                            <span className="text-grigio-500">{m.performedBy}</span>
                          </p>
                        </div>
                      </li>
                  );
                })}
              </ul>
          )}

          {/* PAGINATION */}
          {data && data.totalPages > 1 && (
              <div className="mt-2 flex items-center justify-center gap-4 border-t border-grigio-100 pt-4">
                <Button
                    variant="outline"
                    size="sm"
                    disabled={data.first}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    aria-label="Page précédente"
                    className="h-8 w-8 p-0"
                >
                  <ChevronLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                </Button>
                <span className="text-xs font-medium text-grigio-500">
              {data.number + 1} / {data.totalPages} · {data.totalElements} mouvement{data.totalElements > 1 ? 's' : ''}
            </span>
                <Button
                    variant="outline"
                    size="sm"
                    disabled={data.last}
                    onClick={() => setPage((p) => p + 1)}
                    aria-label="Page suivante"
                    className="h-8 w-8 p-0"
                >
                  <ChevronRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                </Button>
              </div>
          )}
        </div>
      </Dialog>
  );
}
