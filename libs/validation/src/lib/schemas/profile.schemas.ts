import { z } from 'zod';
import { genderSchema } from './gender.schemas';
import { dateOfBirthSchema } from './dob.schemas';
import { phoneNumberSchema } from './phone.schemas';
import { addressSchema } from './address.schemas';

/**
 * Update Profile Fields schema
 * Combines all extended profile field validations (gender, DOB, phone, address)
 *
 * Note: This is separate from the basic user profile fields (firstName, lastName, etc.)
 * which are defined in user.schemas.ts. This schema handles the NEW profile fields.
 *
 * All fields are nullish - allows both null (MongoDB unset fields) and undefined (absent)
 * This matches MongoDB's behavior of storing null for unset optional fields
 * Each field is validated independently using its respective schema
 * Gender + genderDescription handled with conditional validation
 */
export const updateProfileFieldsSchema = z
  .object({
    gender: genderSchema.nullish(),
    genderDescription: z.string().trim().max(100).nullish(),
    dateOfBirth: dateOfBirthSchema.nullish(),
    phoneNumber: phoneNumberSchema.nullish(),
    address: addressSchema.nullish(),
  })
  .refine(
    (data) => {
      // If gender is 'prefer-to-describe', genderDescription is required
      if (data.gender === 'prefer-to-describe') {
        return (
          data.genderDescription !== undefined &&
          data.genderDescription !== null &&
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
export type UpdateProfileFieldsInput = z.infer<
  typeof updateProfileFieldsSchema
>;

/**
 * Note: UpdateProfileResponse would typically be defined in the API layer
 * as it includes additional fields like user ID, timestamps, etc.
 * This export is primarily for frontend form state management
 */
export type UpdateProfileFields = UpdateProfileFieldsInput;
