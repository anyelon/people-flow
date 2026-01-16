import { Email } from '../value-objects/email.vo';
import { Result } from '../types/result';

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

    if (!props.firstName || props.firstName.trim() === '') {
      return {
        success: false,
        error: new Error('firstName is required and cannot be empty'),
      };
    }

    if (!props.lastName || props.lastName.trim() === '') {
      return {
        success: false,
        error: new Error('lastName is required and cannot be empty'),
      };
    }

    if (!props.role || props.role.trim() === '') {
      return {
        success: false,
        error: new Error('role is required and cannot be empty'),
      };
    }

    // Validate field lengths
    if (props.firstName.length > 50) {
      return {
        success: false,
        error: new Error('firstName must not exceed 50 characters'),
      };
    }

    if (props.lastName.length > 50) {
      return {
        success: false,
        error: new Error('lastName must not exceed 50 characters'),
      };
    }

    // Generate displayName if not provided
    const displayName =
      props.displayName || `${props.firstName} ${props.lastName}`;

    const now = new Date();

    return {
      success: true,
      data: new User(
        props.firebaseUID,
        props.email,
        props.firstName,
        props.lastName,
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
    // Validate updates if provided
    if (updates.firstName !== undefined) {
      if (!updates.firstName || updates.firstName.trim() === '') {
        return {
          success: false,
          error: new Error('firstName cannot be empty'),
        };
      }

      if (updates.firstName.length > 50) {
        return {
          success: false,
          error: new Error('firstName must not exceed 50 characters'),
        };
      }
    }

    if (updates.lastName !== undefined) {
      if (!updates.lastName || updates.lastName.trim() === '') {
        return {
          success: false,
          error: new Error('lastName cannot be empty'),
        };
      }

      if (updates.lastName.length > 50) {
        return {
          success: false,
          error: new Error('lastName must not exceed 50 characters'),
        };
      }
    }

    const newFirstName = updates.firstName || this.firstName;
    const newLastName = updates.lastName || this.lastName;

    // Regenerate displayName if firstName or lastName changed, unless displayName is explicitly provided
    let newDisplayName = this.displayName;
    if (updates.displayName !== undefined) {
      newDisplayName = updates.displayName;
    } else if (updates.firstName !== undefined || updates.lastName !== undefined) {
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
