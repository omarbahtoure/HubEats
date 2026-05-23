import { apiClient, apiDelete, apiGet, apiPost, apiPut } from '@/api/client';
import type {
  ExpenseByCategoryEntry,
  ExpenseCategory,
  ExpenseRequest,
  ExpenseResponse,
  ExpenseStatsSummary,
  Page,
} from '@/api/types';

export interface ListExpensesParams {
  category?: ExpenseCategory;
  fromDate?: string;
  toDate?: string;
  page?: number;
  size?: number;
}

function buildSearch(params: ListExpensesParams): URLSearchParams {
  const search = new URLSearchParams();
  if (params.category) search.set('category', params.category);
  if (params.fromDate) search.set('fromDate', params.fromDate);
  if (params.toDate) search.set('toDate', params.toDate);
  search.set('page', String(params.page ?? 0));
  search.set('size', String(params.size ?? 20));
  return search;
}

export function listExpenses(
  params: ListExpensesParams = {},
): Promise<Page<ExpenseResponse>> {
  return apiGet<Page<ExpenseResponse>>(
    `/api/v1/admin/expenses?${buildSearch(params).toString()}`,
  );
}

export function getExpense(id: string): Promise<ExpenseResponse> {
  return apiGet<ExpenseResponse>(`/api/v1/admin/expenses/${id}`);
}

export function createExpense(body: ExpenseRequest): Promise<ExpenseResponse> {
  return apiPost<ExpenseResponse>('/api/v1/admin/expenses', body);
}

export function updateExpense(
  id: string,
  body: ExpenseRequest,
): Promise<ExpenseResponse> {
  return apiPut<ExpenseResponse>(`/api/v1/admin/expenses/${id}`, body);
}

export function deleteExpense(id: string): Promise<void> {
  return apiDelete(`/api/v1/admin/expenses/${id}`);
}

export function getExpensesSummary(): Promise<ExpenseStatsSummary> {
  return apiGet<ExpenseStatsSummary>('/api/v1/admin/expenses/stats/summary').then(
    (data) => ({
      todayCents: data?.todayCents ?? 0,
      monthCents: data?.monthCents ?? 0,
      yearCents: data?.yearCents ?? 0,
      totalCents: data?.totalCents ?? 0,
      currency: data?.currency ?? 'MAD',
    }),
  );
}

const VALID_CATEGORIES: ReadonlySet<ExpenseCategory> = new Set<ExpenseCategory>([
  'SUPPLIES',
  'UTILITIES',
  'RENT',
  'SALARIES',
  'MAINTENANCE',
  'MARKETING',
  'TAXES',
  'OTHER',
]);

function isValidCategory(s: string): s is ExpenseCategory {
  return VALID_CATEGORIES.has(s as ExpenseCategory);
}

/**
 * Normalise la réponse `stats/by-category` :
 *  - tableau natif `[{ category, amountCents, count? }]`
 *  - objet Java Map sérialisé `{ SUPPLIES: 1500, UTILITIES: 300, ... }`
 *  - wrapper `{ data | content : [...] }`
 */
export async function getExpensesByCategory(
  fromDate?: string,
  toDate?: string,
): Promise<ExpenseByCategoryEntry[]> {
  const search = new URLSearchParams();
  if (fromDate) search.set('fromDate', fromDate);
  if (toDate) search.set('toDate', toDate);
  const qs = search.toString();
  const raw = await apiGet<unknown>(
    `/api/v1/admin/expenses/stats/by-category${qs ? `?${qs}` : ''}`,
  );
  return normalizeByCategory(raw);
}

function normalizeByCategory(raw: unknown): ExpenseByCategoryEntry[] {
  if (Array.isArray(raw)) {
    return raw
      .filter(
        (e): e is { category: string; amountCents?: number; amount?: number; count?: number } =>
          e != null && typeof e === 'object' && 'category' in e,
      )
      .filter((e) => isValidCategory(e.category))
      .map((e) => ({
        category: e.category as ExpenseCategory,
        amountCents:
          typeof e.amountCents === 'number'
            ? e.amountCents
            : typeof e.amount === 'number'
              ? e.amount
              : 0,
        count: typeof e.count === 'number' ? e.count : undefined,
      }));
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.data)) return normalizeByCategory(obj.data);
    if (Array.isArray(obj.content)) return normalizeByCategory(obj.content);
    // Map { SUPPLIES: 1500, UTILITIES: 300 }
    return Object.entries(obj)
      .filter(([k, v]) => typeof v === 'number' && isValidCategory(k))
      .map(([category, amountCents]) => ({
        category: category as ExpenseCategory,
        amountCents: amountCents as number,
      }));
  }
  return [];
}

export async function exportExpensesCsv(
  params: { category?: ExpenseCategory; fromDate?: string; toDate?: string } = {},
): Promise<Blob> {
  const search = new URLSearchParams();
  if (params.category) search.set('category', params.category);
  if (params.fromDate) search.set('fromDate', params.fromDate);
  if (params.toDate) search.set('toDate', params.toDate);
  const qs = search.toString();
  const { data } = await apiClient.get<Blob>(
    `/api/v1/admin/expenses/export${qs ? `?${qs}` : ''}`,
    { responseType: 'blob' },
  );
  return data;
}

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'SUPPLIES',
  'UTILITIES',
  'RENT',
  'SALARIES',
  'MAINTENANCE',
  'MARKETING',
  'TAXES',
  'OTHER',
];
