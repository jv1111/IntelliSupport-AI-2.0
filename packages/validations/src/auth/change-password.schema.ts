import { z } from 'zod';

import { passwordSchema } from './password.schema.js';

export const changePasswordSchema = z
  .object({
    currentPassword: z.string(),
    newPassword: passwordSchema.min(
      8,
      'Password must be at least 8 characters',
    ),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine(
    (values) =>
      !values.newPassword ||
      !values.confirmPassword ||
      values.currentPassword.length > 0,
    {
      message: 'Current password is required',
      path: ['currentPassword'],
    },
  )
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: 'New passwords do not match',
    path: ['confirmPassword'],
  });

export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
