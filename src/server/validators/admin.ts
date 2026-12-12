import { z } from 'zod';
import {
  anomalySeveritySchema,
  anomalyStatusSchema,
  batchStatusSchema,
  materialCategorySchema,
  nonRejectedMaterialSchema,
  paginationQuerySchema,
  rewardCategorySchema,
  transactionStatusSchema,
  uuidSchema,
} from './common';

export const adminTransactionsQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  status: transactionStatusSchema.optional(),
  material: materialCategorySchema.optional(),
});

export const adminUpdateMachineRequestSchema = z
  .object({
    status: z.enum(['online', 'maintenance', 'offline']).optional(),
    resetBins: z.boolean().optional(),
  })
  .refine((val) => val.status !== undefined || val.resetBins !== undefined, {
    message: 'Minimal satu aksi pembaruan mesin harus dipilih.',
  });

export const updatePointRuleItemSchema = z.object({
  id: uuidSchema,
  pointsPerUnit: z.number().int().min(0).max(100000),
  estMarketPricePerKg: z.number().min(0).max(10000000),
  minWeightG: z.number().min(0).max(50000).nullable().optional(),
  maxWeightG: z.number().min(0).max(50000).nullable().optional(),
});

export const updatePointRulesRequestSchema = z.array(updatePointRuleItemSchema).min(1);

export const togglePointRuleRequestSchema = z.object({
  isActive: z.boolean(),
});

export const createRewardRequestSchema = z.object({
  title: z.string().trim().min(2).max(150),
  description: z.string().trim().max(1000).default(''),
  category: rewardCategorySchema,
  pointsCost: z.number().int().min(1).max(1000000),
  imageUrl: z.url().nullable().optional(),
  stock: z.number().int().min(0).max(1000000),
  isActive: z.boolean(),
});

export const updateRewardRequestSchema = z
  .object({
    title: z.string().trim().min(2).max(150).optional(),
    description: z.string().trim().max(1000).optional(),
    category: rewardCategorySchema.optional(),
    pointsCost: z.number().int().min(1).max(1000000).optional(),
    imageUrl: z.url().nullable().optional(),
    stock: z.number().int().min(0).max(1000000).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((val) => Object.values(val).some((v) => v !== undefined), {
    message: 'Minimal satu field reward harus diisi.',
  });

export const updateRedemptionStatusRequestSchema = z.object({
  status: z.enum(['COMPLETED', 'CANCELLED']),
});

export const createBatchRequestSchema = z.object({
  machineId: uuidSchema,
  materialType: nonRejectedMaterialSchema,
  destinationPartner: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const updateBatchRequestSchema = z
  .object({
    status: batchStatusSchema.optional(),
    physicalWeightG: z.number().min(0).max(5000000).optional(),
    destinationPartner: z.string().trim().max(200).optional(),
    notes: z.string().trim().max(1000).optional(),
  })
  .refine((val) => Object.values(val).some((v) => v !== undefined), {
    message: 'Minimal satu field batch harus diisi.',
  });

export const adminAnomaliesQuerySchema = z.object({
  status: anomalyStatusSchema.optional(),
  severity: anomalySeveritySchema.optional(),
});

export const updateAnomalyRequestSchema = z.object({
  status: anomalyStatusSchema,
  notes: z.string().trim().max(1000).optional(),
});
