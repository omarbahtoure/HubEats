import { apiClient, apiDelete, apiGet, apiPost, apiPut } from '@/api/client';
import type {
  ImageUploadResponse,
  MenuCategory,
  MenuItemRequest,
  MenuItemResponse,
  Page,
} from '@/api/types';

export interface MenuListParams {
  category?: MenuCategory;
  availableOnly?: boolean;
  page?: number;
  size?: number;
  sort?: string;
}

export function listMenuItems(params: MenuListParams = {}): Promise<Page<MenuItemResponse>> {
  const search = new URLSearchParams();
  if (params.category) search.set('category', params.category);
  if (params.availableOnly !== undefined) {
    search.set('availableOnly', String(params.availableOnly));
  }
  search.set('page', String(params.page ?? 0));
  search.set('size', String(params.size ?? 20));
  search.set('sort', params.sort ?? 'name,asc');
  const qs = search.toString();
  return apiGet<Page<MenuItemResponse>>(`/api/v1/menu/items?${qs}`);
}

export function getMenuItem(id: string): Promise<MenuItemResponse> {
  return apiGet<MenuItemResponse>(`/api/v1/menu/items/${id}`);
}

export function createMenuItem(body: MenuItemRequest): Promise<MenuItemResponse> {
  return apiPost<MenuItemResponse>('/api/v1/menu/items', body);
}

export function updateMenuItem(id: string, body: MenuItemRequest): Promise<MenuItemResponse> {
  return apiPut<MenuItemResponse>(`/api/v1/menu/items/${id}`, body);
}

export function deleteMenuItem(id: string): Promise<void> {
  return apiDelete(`/api/v1/menu/items/${id}`);
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export async function uploadMenuImage(itemId: string, file: File): Promise<ImageUploadResponse> {
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('PAYLOAD_TOO_LARGE');
  }
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await apiClient.post<ImageUploadResponse>(
    `/api/v1/menu/items/${itemId}/image`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return data;
}

export function deleteMenuImage(itemId: string): Promise<void> {
  return apiDelete(`/api/v1/menu/items/${itemId}/image`);
}

export const MENU_CATEGORIES: MenuCategory[] = [
  'SALADES',
  'PATES',
  'PIZZAS',
  'DESSERTS',
  'BOISSONS',
];
