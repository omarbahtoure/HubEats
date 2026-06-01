import { z } from 'zod';

export const loginSchema = z.object({
  userEmail: z.string().email('E-mail invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().email('E-mail invalide'),
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

/**
 * Reset password ,  règle backend : min 8 caractères.
 * On ajoute le confirm + un .refine pour la correspondance.
 */
export const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, 'Au moins 8 caractères')
      .max(128, 'Trop long (max 128 caractères)'),
    confirmPassword: z.string().min(1, 'Confirmation requise'),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Les mots de passe ne correspondent pas',
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export const menuItemSchema = z.object({
  name: z.string().min(2, 'Min 2 caractères').max(200),
  description: z.string().max(1000).optional().nullable(),
  priceCents: z.coerce.number().int().min(0, 'Prix positif requis'),
  currency: z.string().length(3, 'Code ISO (ex: MAD)'),
  category: z.enum(['SALADES', 'PATES', 'PIZZAS', 'DESSERTS', 'BOISSONS']),
  available: z.boolean(),
});

export type MenuItemFormValues = z.infer<typeof menuItemSchema>;

export const supplementSchema = z.object({
  name: z.string().min(2, 'Min 2 caractères').max(200, 'Max 200 caractères'),
  description: z.string().max(500).optional().nullable().or(z.literal('')),
  priceCents: z.coerce.number().int().min(0, 'Prix ≥ 0'),
  currency: z.string().length(3, 'Code ISO (ex: MAD)'),
  available: z.boolean(),
});

export type SupplementFormValues = z.infer<typeof supplementSchema>;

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

// ============ STOCKS ============

export const stockSchema = z.object({
  name: z.string().min(2, 'Min 2 caractères').max(200, 'Max 200 caractères'),
  sku: z
    .string()
    .min(1, 'SKU requis')
    .max(100, 'Max 100 caractères')
    .regex(/^[A-Z0-9_-]+$/, 'Majuscules + chiffres + tirets / underscores'),
  type: z.enum(['RAW_MATERIAL', 'FINISHED_PRODUCT']),
  unit: z.enum(['KG', 'GRAM', 'LITER', 'ML', 'UNIT', 'PIECE']),
  minThreshold: z.coerce.number().min(0, 'Seuil positif'),
  unitCostCents: z.coerce.number().int().min(0).optional().nullable(),
  currency: z
    .string()
    .length(3, 'Code ISO (ex: MAD)')
    .optional()
    .nullable()
    .or(z.literal('')),
  supplier: z.string().max(255).optional().nullable().or(z.literal('')),
});

export type StockFormValues = z.infer<typeof stockSchema>;

export const movementSchema = z.object({
  type: z.enum(['IN', 'OUT', 'ADJUSTMENT', 'WASTE']),
  quantity: z.coerce.number().min(0.001, 'Quantité > 0'),
  reason: z.string().max(500).optional().or(z.literal('')),
});

export type MovementFormValues = z.infer<typeof movementSchema>;

// ============ EXPENSES ============

export const expenseSchema = z.object({
  category: z.enum([
    'SUPPLIES',
    'UTILITIES',
    'RENT',
    'SALARIES',
    'MAINTENANCE',
    'MARKETING',
    'TAXES',
    'OTHER',
  ]),
  description: z.string().min(1, 'Description requise').max(500),
  amountCents: z.coerce.number().int().min(0, 'Montant ≥ 0'),
  currency: z.string().length(3, 'Code ISO (ex: MAD)'),
  expenseDate: z
    .string()
    .min(1, 'Date requise')
    .refine(
      (d) => !Number.isNaN(new Date(d).getTime()),
      'Date invalide',
    )
    .refine(
      (d) => new Date(d).getTime() <= Date.now() + 24 * 3600 * 1000,
      'La date ne peut pas être dans le futur',
    ),
  supplier: z.string().max(255).optional().nullable().or(z.literal('')),
  invoiceRef: z.string().max(100).optional().nullable().or(z.literal('')),
  notes: z.string().max(2000).optional().nullable().or(z.literal('')),
});

export type ExpenseFormValues = z.infer<typeof expenseSchema>;

// ============ NOTIFICATIONS ADMIN ============

export const testPushSchema = z.object({
  userEmail: z.string().email('E-mail invalide'),
  title: z.string().min(1, 'Titre requis').max(120, 'Max 120 caractères'),
  body: z.string().min(1, 'Corps requis').max(500, 'Max 500 caractères'),
  deepLink: z.string().max(255).optional().or(z.literal('')),
});

export type TestPushFormValues = z.infer<typeof testPushSchema>;

export const broadcastSchema = z.object({
  topic: z
    .string()
    .min(1, 'Topic requis')
    .max(100)
    .regex(
      /^[a-zA-Z0-9-_.~%]+$/,
      'Format topic FCM (lettres, chiffres, - _ . ~ %)',
    ),
  title: z.string().min(1, 'Titre requis').max(120),
  body: z.string().min(1, 'Corps requis').max(500),
  deepLink: z.string().max(255).optional().or(z.literal('')),
});

export type BroadcastFormValues = z.infer<typeof broadcastSchema>;

export const topicSubscribeSchema = z.object({
  fcmToken: z.string().min(20, 'Token FCM trop court').max(500),
  topic: z
    .string()
    .min(1, 'Topic requis')
    .max(100)
    .regex(/^[a-zA-Z0-9-_.~%]+$/, 'Format topic FCM invalide'),
});

export type TopicSubscribeFormValues = z.infer<typeof topicSubscribeSchema>;
