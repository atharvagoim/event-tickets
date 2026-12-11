import { z } from 'zod';

const email = z.string().trim().toLowerCase().pipe(z.email().max(254));

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(100),
  email,
  // 72 bytes is bcrypt's limit, which Supabase Auth uses.
  password: z.string().min(8, 'Use at least 8 characters').max(72),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password').max(72),
});
