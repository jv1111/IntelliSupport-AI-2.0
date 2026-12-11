import { z } from 'zod';

import { passwordSchema } from './password.schema.js';

export const signUpSchema = z.object({
  username: z.string().trim().min(3, 'Username must be at least 3 characters'),
  storeName: z.string().trim().min(1, 'Store name is required'),
  password: passwordSchema,
});

export type SignUpValues = z.infer<typeof signUpSchema>;
