import type { FieldValidator } from '../types.js';

export function string(message?: string): FieldValidator<unknown> {
  return {
    metadata: { string: true },
    async validate(field, value) {
      if (typeof value !== 'string') {
        return { field, rule: 'string', message: message ?? `${field} must be a string` };
      }
      return null;
    },
  };
}

export function minLength(min: number, message?: string): FieldValidator<unknown> {
  return {
    metadata: { minLength: min },
    async validate(field, value) {
      if (typeof value !== 'string' || value.length < min) {
        return {
          field,
          rule: 'minLength',
          message: message ?? `${field} must have at least ${min} characters`,
        };
      }
      return null;
    },
  };
}

export function maxLength(max: number, message?: string): FieldValidator<unknown> {
  return {
    metadata: { maxLength: max },
    async validate(field, value) {
      if (typeof value !== 'string' || value.length > max) {
        return {
          field,
          rule: 'maxLength',
          message: message ?? `${field} must have at most ${max} characters`,
        };
      }
      return null;
    },
  };
}

export function pattern(regex: RegExp, message?: string): FieldValidator<unknown> {
  return {
    metadata: { pattern: regex.source },
    async validate(field, value) {
      if (typeof value !== 'string' || !regex.test(value)) {
        return {
          field,
          rule: 'pattern',
          message: message ?? `${field} does not match the required pattern`,
        };
      }
      return null;
    },
  };
}

export function email(message?: string): FieldValidator<unknown> {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return {
    metadata: { email: true },
    async validate(field, value) {
      if (typeof value !== 'string' || !emailRegex.test(value)) {
        return { field, rule: 'email', message: message ?? `${field} must be a valid email` };
      }
      return null;
    },
  };
}
