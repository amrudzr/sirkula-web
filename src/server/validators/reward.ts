import { z } from 'zod';
import { uuidSchema } from './common';

export const createRedemptionRequestSchema = z.object({
  rewardId: uuidSchema,
});
