import { z } from 'zod';

export const loginSchema = z.object({
  userEmail: z.string().email('E-mail invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const menuItemSchema = z.object({
  name: z.string().min(2, 'Min 2 caractères').max(200),
  description: z.string().max(1000).optional().nullable(),
  priceCents: z.coerce.number().int().min(0, 'Prix positif requis'),
  currency: z.string().length(3, 'Code ISO (ex: MAD)'),
  category: z.enum(['SALADES', 'PATES', 'PIZZAS', 'DESSERTS', 'BOISSONS']),
  available: z.boolean(),
});

export type MenuItemFormValues = z.infer<typeof menuItemSchema>;

/** Pattern flag name : `^[a-z][a-z0-9._-]*$` (cf. BFF) */
export const flagNameSchema = z
  .string()
  .min(1, 'Nom requis')
  .max(100, 'Max 100 caractères')
  .regex(
    /^[a-z][a-z0-9._-]*$/,
    'Lowercase, doit commencer par une lettre (a-z), puis a-z 0-9 . _ -',
  );

export const createFlagSchema = z.object({
  name: flagNameSchema,
  description: z.string().max(500, 'Max 500 caractères').optional().or(z.literal('')),
  enabled: z.boolean(),
});

export type CreateFlagFormValues = z.infer<typeof createFlagSchema>;
