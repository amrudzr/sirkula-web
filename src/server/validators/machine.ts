import { z } from 'zod';
import {
  machineStatusSchema,
  materialCategorySchema,
  transactionStatusSchema,
  uuidSchema,
  verificationStagesSchema,
} from './common';

export const machineCompleteSessionRequestSchema = z.object({
  closedReason: z.enum(['MACHINE_BUTTON', 'IDLE_TIMEOUT', 'ADMIN_FORCE']),
});

/**
 * sessionId is strictly non-null UUID per Plan 003 / Plan 005 (no anonymous deposits in V1).
 */
export const machineTransactionRequestSchema = z.object({
  sessionId: uuidSchema,
  idempotencyKey: z.string().trim().min(6).max(128),
  materialType: materialCategorySchema,
  status: transactionStatusSchema,
  weightGrams: z.number().min(0).max(50000),
  metalDetected: z.boolean(),
  visionConfidence: z.number().min(0).max(1),
  modelVersion: z.string().trim().min(1).max(64),
  cycleDurationMs: z.number().int().min(0).max(120000),
  verificationStages: verificationStagesSchema,
  rejectReason: z.string().trim().max(500).nullable().optional(),
  machineTimestamp: z.iso.datetime({ offset: true }),
});

export const machineHeartbeatRequestSchema = z.object({
  status: machineStatusSchema,
  tempC: z.number().min(-20).max(120),
  wifiRssi: z.number().int().min(-120).max(0),
  cvModel: z.string().trim().min(1).max(64),
  uptimePct: z.number().min(0).max(100),
  sensorDiagnostics: z.record(z.string(), z.unknown()).optional(),
});
