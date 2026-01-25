import { Email } from '../value-objects/email.vo';
import { Result } from '../types/result';
import {
  firstNameSchema,
  lastNameSchema,
  genderWithDescriptionSchema,
  dateOfBirthSchema,
  phoneNumberSchema,
  addressSchema,
  type Gender,
  type Address,
} from '@my-workspace/validation';

export type UserStatus = 'active' | 'suspended' | 'deleted';

export interface UserProps {
  firebaseUID: string;
  email: Email;
  firstName: string;
  lastName: string;
  displayName?: string;
  avatarURL?: string;
  role: string;
  status?: UserStatus;
  metadata?: Record<string, unknown>;
  createdAt?: Date;
  updatedAt?: Date;
  // Extended profile fields
  gender?: Gender;
  genderDescription?: string;
  dateOfBirth?: string;
  phoneNumber?: string;
  address?: Address;
}

export interface UpdateProfileProps {
  firstName?: string;
  lastName?: string;
  displayName?: string;
  avatarURL?: string;
  metadata?: Record<string, unknown>;
  // Extended profile fields
  gender?: Gender;
  genderDescription?: string;
  dateOfBirth?: string;
  phoneNumber?: string;
  address?: Address;
}

export class User {
  private constructor(
    public readonly firebaseUID: string,
    public readonly email: Email,
    public readonly firstName: string,
    public readonly lastName: string,
    public readonly displayName: string,
    public readonly avatarURL: string,
    public readonly role: string,
    public readonly status: UserStatus,
    public readonly metadata: Record<string, unknown>,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    // Extended profile fields
    public readonly gender?: Gender,
    public readonly genderDescription?: string,
    public readonly dateOfBirth?: string,
    public readonly phoneNumber?: string,
    public readonly address?: Address,
  ) {}

  static create(props: UserProps): Result<User> {
    // Validate required fields
    if (!props.firebaseUID || props.firebaseUID.trim() === '') {
      return {
        success: false,
        error: new Error('firebaseUID is required and cannot be empty'),
      };
    }

    // Validate firstName using Zod schema
    const firstNameResult = firstNameSchema.safeParse(props.firstName);
    if (!firstNameResult.success) {
      return {
        success: false,
        error: new Error(firstNameResult.error.issues[0].message),
      };
    }

    // Validate lastName using Zod schema
    const lastNameResult = lastNameSchema.safeParse(props.lastName);
    if (!lastNameResult.success) {
      return {
        success: false,
        error: new Error(lastNameResult.error.issues[0].message),
      };
    }

    if (!props.role || props.role.trim() === '') {
      return {
        success: false,
        error: new Error('role is required and cannot be empty'),
      };
    }

    // Validate extended profile fields if provided (not null or undefined)
    if (props.gender != null) {
      // Validate gender with genderDescription if applicable
      const genderValidation = genderWithDescriptionSchema.safeParse({
        gender: props.gender,
        genderDescription: props.genderDescription,
      });
      if (!genderValidation.success) {
        return {
          success: false,
          error: new Error(genderValidation.error.issues[0].message),
        };
      }
    }

    if (props.dateOfBirth != null) {
      const dobResult = dateOfBirthSchema.safeParse(props.dateOfBirth);
      if (!dobResult.success) {
        return {
          success: false,
          error: new Error(dobResult.error.issues[0].message),
        };
      }
    }

    if (props.phoneNumber != null) {
      const phoneResult = phoneNumberSchema.safeParse(props.phoneNumber);
      if (!phoneResult.success) {
        return {
          success: false,
          error: new Error(phoneResult.error.issues[0].message),
        };
      }
    }

    if (props.address != null) {
      const addressResult = addressSchema.safeParse(props.address);
      if (!addressResult.success) {
        return {
          success: false,
          error: new Error(addressResult.error.issues[0].message),
        };
      }
    }

    // Generate displayName if not provided
    const displayName =
      props.displayName || `${firstNameResult.data} ${lastNameResult.data}`;

    const now = new Date();

    return {
      success: true,
      data: new User(
        props.firebaseUID,
        props.email,
        firstNameResult.data,
        lastNameResult.data,
        displayName,
        props.avatarURL || '',
        props.role,
        props.status || 'active',
        props.metadata || {},
        props.createdAt || now,
        props.updatedAt || now,
        props.gender,
        props.genderDescription,
        props.dateOfBirth,
        props.phoneNumber,
        props.address,
      ),
    };
  }

  updateProfile(updates: UpdateProfileProps): Result<User> {
    // Validate firstName update using Zod schema
    let newFirstName = this.firstName;
    if (updates.firstName !== undefined) {
      const firstNameResult = firstNameSchema.safeParse(updates.firstName);
      if (!firstNameResult.success) {
        return {
          success: false,
          error: new Error(firstNameResult.error.issues[0].message),
        };
      }
      newFirstName = firstNameResult.data;
    }

    // Validate lastName update using Zod schema
    let newLastName = this.lastName;
    if (updates.lastName !== undefined) {
      const lastNameResult = lastNameSchema.safeParse(updates.lastName);
      if (!lastNameResult.success) {
        return {
          success: false,
          error: new Error(lastNameResult.error.issues[0].message),
        };
      }
      newLastName = lastNameResult.data;
    }

    // Validate extended profile fields if provided
    let newGender = this.gender;
    let newGenderDescription = this.genderDescription;
    if (
      updates.gender !== undefined ||
      updates.genderDescription !== undefined
    ) {
      // Use the updated values or keep existing
      const genderToValidate =
        updates.gender !== undefined ? updates.gender : this.gender;
      const descriptionToValidate =
        updates.genderDescription !== undefined
          ? updates.genderDescription
          : this.genderDescription;

      if (genderToValidate !== undefined) {
        const genderValidation = genderWithDescriptionSchema.safeParse({
          gender: genderToValidate,
          genderDescription: descriptionToValidate,
        });
        if (!genderValidation.success) {
          return {
            success: false,
            error: new Error(genderValidation.error.issues[0].message),
          };
        }
        newGender = genderToValidate;
        newGenderDescription = descriptionToValidate;

        // Clear genderDescription if gender changes away from 'prefer-to-describe'
        // This ensures the invariant: genderDescription only exists with 'prefer-to-describe'
        if (
          newGender !== 'prefer-to-describe' &&
          updates.genderDescription === undefined
        ) {
          newGenderDescription = undefined;
        }
      }
    }

    let newDateOfBirth = this.dateOfBirth;
    if (updates.dateOfBirth !== undefined) {
      const dobResult = dateOfBirthSchema.safeParse(updates.dateOfBirth);
      if (!dobResult.success) {
        return {
          success: false,
          error: new Error(dobResult.error.issues[0].message),
        };
      }
      newDateOfBirth = dobResult.data;
    }

    let newPhoneNumber = this.phoneNumber;
    if (updates.phoneNumber !== undefined) {
      const phoneResult = phoneNumberSchema.safeParse(updates.phoneNumber);
      if (!phoneResult.success) {
        return {
          success: false,
          error: new Error(phoneResult.error.issues[0].message),
        };
      }
      newPhoneNumber = phoneResult.data;
    }

    let newAddress = this.address;
    if (updates.address !== undefined) {
      const addressResult = addressSchema.safeParse(updates.address);
      if (!addressResult.success) {
        return {
          success: false,
          error: new Error(addressResult.error.issues[0].message),
        };
      }
      newAddress = addressResult.data;
    }

    // Regenerate displayName if firstName or lastName changed, unless displayName is explicitly provided
    let newDisplayName = this.displayName;
    if (updates.displayName !== undefined) {
      newDisplayName = updates.displayName;
    } else if (
      updates.firstName !== undefined ||
      updates.lastName !== undefined
    ) {
      newDisplayName = `${newFirstName} ${newLastName}`;
    }

    // Merge metadata
    const newMetadata = updates.metadata
      ? { ...this.metadata, ...updates.metadata }
      : this.metadata;

    return {
      success: true,
      data: new User(
        this.firebaseUID,
        this.email,
        newFirstName,
        newLastName,
        newDisplayName,
        updates.avatarURL !== undefined ? updates.avatarURL : this.avatarURL,
        this.role,
        this.status,
        newMetadata,
        this.createdAt,
        new Date(),
        newGender,
        newGenderDescription,
        newDateOfBirth,
        newPhoneNumber,
        newAddress,
      ),
    };
  }

  changeRole(newRole: string): Result<User> {
    if (!newRole || newRole.trim() === '') {
      return {
        success: false,
        error: new Error('role is required and cannot be empty'),
      };
    }

    return {
      success: true,
      data: new User(
        this.firebaseUID,
        this.email,
        this.firstName,
        this.lastName,
        this.displayName,
        this.avatarURL,
        newRole,
        this.status,
        this.metadata,
        this.createdAt,
        new Date(),
        this.gender,
        this.genderDescription,
        this.dateOfBirth,
        this.phoneNumber,
        this.address,
      ),
    };
  }

  suspend(): Result<User> {
    if (this.status === 'deleted') {
      return {
        success: false,
        error: new Error('Cannot suspend a deleted user'),
      };
    }

    return {
      success: true,
      data: new User(
        this.firebaseUID,
        this.email,
        this.firstName,
        this.lastName,
        this.displayName,
        this.avatarURL,
        this.role,
        'suspended',
        this.metadata,
        this.createdAt,
        new Date(),
        this.gender,
        this.genderDescription,
        this.dateOfBirth,
        this.phoneNumber,
        this.address,
      ),
    };
  }

  unsuspend(): Result<User> {
    if (this.status === 'deleted') {
      return {
        success: false,
        error: new Error('Cannot unsuspend a deleted user'),
      };
    }

    return {
      success: true,
      data: new User(
        this.firebaseUID,
        this.email,
        this.firstName,
        this.lastName,
        this.displayName,
        this.avatarURL,
        this.role,
        'active',
        this.metadata,
        this.createdAt,
        new Date(),
        this.gender,
        this.genderDescription,
        this.dateOfBirth,
        this.phoneNumber,
        this.address,
      ),
    };
  }

  softDelete(): Result<User> {
    return {
      success: true,
      data: new User(
        this.firebaseUID,
        this.email,
        this.firstName,
        this.lastName,
        this.displayName,
        this.avatarURL,
        this.role,
        'deleted',
        this.metadata,
        this.createdAt,
        new Date(),
        this.gender,
        this.genderDescription,
        this.dateOfBirth,
        this.phoneNumber,
        this.address,
      ),
    };
  }
}
