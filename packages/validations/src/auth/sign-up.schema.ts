import { z } from 'zod';

export const signUpSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters'),
  password: z
    .string()
    .regex(
      /^(?=.*[A-Za-z])(?=.*\d).+$/,
      'Password must contain at least one letter and one number',
    ),
});

export type SignUpValues = z.infer<typeof signUpSchema>;
