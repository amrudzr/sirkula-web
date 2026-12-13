import { z } from 'zod';
import { materialCategorySchema, paginationQuerySchema, transactionStatusSchema } from './common';

export const claimSessionRequestSchema = z.object({
  qrToken: z.string().trim().min(5).max(128),
});

export const userTransactionsQuerySchema = paginationQuerySchema.extend({
  status: transactionStatusSchema.optional(),
  material: materialCategorySchema.optional(),
});
