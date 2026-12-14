import { z } from 'zod';

export const emailInputSchema = z.string().trim().max(320).pipe(z.email());
