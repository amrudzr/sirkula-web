import { z } from 'zod';

export const uuidSchema = z.uuid();

export const materialCategorySchema = z.enum(['PET', 'ALUMINUM', 'CUP', 'UNKNOWN']);
export const nonRejectedMaterialSchema = z.enum(['PET', 'ALUMINUM', 'CUP']);
export const machineStatusSchema = z.enum(['online', 'warning', 'offline', 'maintenance']);
export const sessionStatusSchema = z.enum(['ACTIVE', 'COMPLETED', 'EXPIRED']);
export const sessionClosedReasonSchema = z.enum([
  'USER_BUTTON',
  'MACHINE_BUTTON',
  'IDLE_TIMEOUT',
  'ADMIN_FORCE',
]);
export const transactionStatusSchema = z.enum([
  'ACCEPTED',
  'REJECTED',
  'FAILED',
  'PENDING',
  'NEEDS_REVIEW',
  'CANCELLED',
]);
export const batchStatusSchema = z.enum(['OPEN', 'SEALED', 'IN_TRANSIT', 'DELIVERED']);
export const anomalySeveritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);
export const anomalyStatusSchema = z.enum(['PENDING', 'INVESTIGATING', 'RESOLVED']);
export const rewardCategorySchema = z.enum(['Voucher', 'Food', 'Merchandise', 'E-Wallet']);
export const redemptionStatusSchema = z.enum(['PENDING', 'COMPLETED', 'CANCELLED']);

export const verificationStagesSchema = z.object({
  qrAuthorized: z.boolean(),
  aiInspected: z.boolean(),
  weightValidated: z.boolean(),
  actuatorConfirmed: z.boolean(),
  ledgerRecorded: z.boolean(),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
