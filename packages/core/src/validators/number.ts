import type { FieldValidator } from '../types.js';

export function number(message?: string): FieldValidator<unknown> {
  return {
    metadata: { number: true },
    async validate(field, value) {
      if (typeof value !== 'number' || Number.isNaN(value)) {
        return { field, rule: 'number', message: message ?? `${field} must be a valid number` };
      }
      return null;
    },
  };
}

export function integer(message?: string): FieldValidator<unknown> {
  return {
    metadata: { integer: true },
    async validate(field, value) {
      if (typeof value !== 'number' || !Number.isInteger(value)) {
        return { field, rule: 'integer', message: message ?? `${field} must be an integer` };
      }
      return null;
    },
  };
}

/** Value must be >= minimum (inclusive). */
export function min(minimum: number, message?: string): FieldValidator<unknown> {
  return {
    metadata: { min: minimum },
    async validate(field, value) {
      if (typeof value !== 'number' || value < minimum) {
        return {
          field,
          rule: 'min',
          message: message ?? `${field} must be greater than or equal to ${minimum}`,
        };
      }
      return null;
    },
  };
}

/** Value must be <= maximum (inclusive). */
export function max(maximum: number, message?: string): FieldValidator<unknown> {
  return {
    metadata: { max: maximum },
    async validate(field, value) {
      if (typeof value !== 'number' || value > maximum) {
        return {
          field,
          rule: 'max',
          message: message ?? `${field} must be less than or equal to ${maximum}`,
        };
      }
      return null;
    },
  };
}

/** Value must be strictly > than (exclusive). */
export function more(than: number, message?: string): FieldValidator<unknown> {
  return {
    metadata: { more: than },
    async validate(field, value) {
      if (typeof value !== 'number' || value <= than) {
        return {
          field,
          rule: 'more',
          message: message ?? `${field} must be greater than ${than}`,
        };
      }
      return null;
    },
  };
}

/** Value must be strictly < than (exclusive). */
export function less(than: number, message?: string): FieldValidator<unknown> {
  return {
    metadata: { less: than },
    async validate(field, value) {
      if (typeof value !== 'number' || value >= than) {
        return {
          field,
          rule: 'less',
          message: message ?? `${field} must be less than ${than}`,
        };
      }
      return null;
    },
  };
}

export function positive(message?: string): FieldValidator<unknown> {
  return {
    metadata: { positive: true },
    async validate(field, value) {
      if (typeof value !== 'number' || value <= 0) {
        return { field, rule: 'positive', message: message ?? `${field} must be a positive number` };
      }
      return null;
    },
  };
}

export function negative(message?: string): FieldValidator<unknown> {
  return {
    metadata: { negative: true },
    async validate(field, value) {
      if (typeof value !== 'number' || value >= 0) {
        return { field, rule: 'negative', message: message ?? `${field} must be a negative number` };
      }
      return null;
    },
  };
}
