import { z } from 'zod';

/**
 * Gender enum schema
 * Validates one of the predefined gender options
 */
export const genderSchema = z.enum(
  ['male', 'female', 'non-binary', 'prefer-not-to-say', 'prefer-to-describe'],
  {
    errorMap: () => ({ message: 'Invalid gender value' }),
  },
);

/**
 * Gender with optional description schema
 * If gender is 'prefer-to-describe', description is required
 */
export const genderWithDescriptionSchema = z
  .object({
    gender: genderSchema,
    genderDescription: z
      .string()
      .trim()
      .max(100, {
        message: 'Gender description must be 100 characters or less',
      })
      .optional(),
  })
  .refine(
    (data) => {
      if (data.gender === 'prefer-to-describe') {
        return data.genderDescription && data.genderDescription.length > 0;
      }
      return true;
    },
    {
      message:
        'Gender description is required when gender is "prefer-to-describe"',
      path: ['genderDescription'],
    },
  );

// Type exports
export type Gender = z.infer<typeof genderSchema>;
export type GenderWithDescription = z.infer<typeof genderWithDescriptionSchema>;
