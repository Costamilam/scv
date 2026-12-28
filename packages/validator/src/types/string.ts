import type { FieldValidator, TransformRule } from '../types';
import { transform } from '../general';
import { displayFieldName } from '../utils/value';

export function string(message?: string): FieldValidator<unknown> {
  return {
    metadata: { string: true },
    async validate(field, value) {
      if (typeof value !== 'string') {
        return {
          field,
          rule: 'string',
          message: message ?? `${displayFieldName(field)} must be a string`,
        };
      }

      return null;
    },
  };
}

function validateMinLength(min: number, message?: string): FieldValidator<unknown> {
  return {
    metadata: { minLength: min },
    async validate(field, value) {
      if (typeof value !== 'string' || value.length < min) {
        return {
          field,
          rule: 'minLength',
          message: message ?? `${displayFieldName(field)} must have at least ${min} characters`,
        };
      }

      return null;
    },
  };
}

function validateMaxLength(max: number, message?: string): FieldValidator<unknown> {
  return {
    metadata: { maxLength: max },
    async validate(field, value) {
      if (typeof value !== 'string' || value.length > max) {
        return {
          field,
          rule: 'maxLength',
          message: message ?? `${displayFieldName(field)} must have at most ${max} characters`,
        };
      }

      return null;
    },
  };
}

function validatePattern(regex: RegExp, message?: string): FieldValidator<unknown> {
  const stableRegex = new RegExp(regex.source, regex.flags.replace(/[gy]/g, ''));

  return {
    metadata: { pattern: regex.source },
    async validate(field, value) {
      if (typeof value !== 'string' || !stableRegex.test(value)) {
        return {
          field,
          rule: 'pattern',
          message: message ?? `${displayFieldName(field)} does not match the required pattern`,
        };
      }

      return null;
    },
  };
}

function validateEmail(message?: string): FieldValidator<unknown> {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  return {
    metadata: { email: true },
    async validate(field, value) {
      if (typeof value !== 'string' || !emailRegex.test(value)) {
        return {
          field,
          rule: 'email',
          message: message ?? `${displayFieldName(field)} must be a valid email`,
        };
      }

      return null;
    },
  };
}

function trimString(): TransformRule {
  return transform(
    (value) => (typeof value === 'string' ? value.trim().replace(/\s\s+/g, ' ') : value),
    { trim: 'before' },
  );
}

function lowercaseString(): TransformRule {
  return transform(
    (value) => (typeof value === 'string' ? value.toLowerCase() : value),
    {
      lowercase: 'before',
    },
  );
}

function uppercaseString(): TransformRule {
  return transform(
    (value) => (typeof value === 'string' ? value.toUpperCase() : value),
    {
      uppercase: 'before',
    },
  );
}

export namespace string {
  export const min = validateMinLength;
  export const max = validateMaxLength;
  export const pattern = validatePattern;
  export const email = validateEmail;
  export const trim = trimString;
  export const lowercase = lowercaseString;
  export const uppercase = uppercaseString;
}
