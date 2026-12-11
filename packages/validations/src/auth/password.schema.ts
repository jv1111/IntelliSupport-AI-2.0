import { z } from 'zod';

export const passwordSchema = z
  .string()
  .regex(
    /^(?=.*[A-Za-z])(?=.*\d).+$/,
    'Password must contain at least one letter and one number',
  );
