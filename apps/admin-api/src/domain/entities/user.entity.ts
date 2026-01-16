import { Email } from '../value-objects/email.vo';
import { Result } from '../types/result';
import { firstNameSchema, lastNameSchema } from '@my-workspace/validation';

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
}

export interface UpdateProfileProps {
  firstName?: string;
  lastName?: string;
  displayName?: string;
  avatarURL?: string;
  metadata?: Record<string, unknown>;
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
    public readonly updatedAt: Date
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

    // Generate displayName if not provided
    const displayName =
      props.displayName ||
      `${firstNameResult.data} ${lastNameResult.data}`;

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
        props.updatedAt || now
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
        new Date()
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
        new Date()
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
        new Date()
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
        new Date()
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
        new Date()
      ),
    };
  }
}
