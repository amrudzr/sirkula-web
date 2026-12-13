import { z } from 'zod';

export const registerRequestSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().trim().toLowerCase(),
  phone: z.string().trim().min(6).max(30),
  password: z.string().min(8).max(128),
});

export const updateProfileRequestSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    phone: z.string().trim().min(6).max(30).nullable().optional(),
    avatarUrl: z.url().nullable().optional(),
  })
  .refine(
    (val) =>
      val.fullName !== undefined || val.phone !== undefined || val.avatarUrl !== undefined,
    { message: 'Minimal satu field profil harus diisi.' }
  );
