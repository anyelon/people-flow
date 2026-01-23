import { z } from 'zod';
import { genderSchema } from './gender.schemas';
import { dateOfBirthSchema } from './dob.schemas';
import { phoneNumberSchema } from './phone.schemas';
import { addressSchema } from './address.schemas';

/**
 * Update Profile schema
 * Combines all profile field validations into a single schema
 *
 * All fields are optional - allows partial updates
 * Each field is validated independently using its respective schema
 * Gender + genderDescription handled with conditional validation
 */
export const updateProfileSchema = z
  .object({
    gender: genderSchema.optional(),
    genderDescription: z.string().trim().max(100).optional(),
    dateOfBirth: dateOfBirthSchema.optional(),
    phoneNumber: phoneNumberSchema.optional(),
    address: addressSchema.optional(),
  })
  .refine(
    (data) => {
      // If gender is 'prefer-to-describe', genderDescription is required
      if (data.gender === 'prefer-to-describe') {
        return (
          data.genderDescription !== undefined &&
          data.genderDescription.length > 0
        );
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
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

/**
 * Note: UpdateProfileResponse would typically be defined in the API layer
 * as it includes additional fields like user ID, timestamps, etc.
 * This export is primarily for frontend form state management
 */
export type UpdateProfile = UpdateProfileInput;
