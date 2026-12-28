import type { FieldValidator, TransformRule } from '../types';
import { transform } from '../general';
import { displayFieldName } from '../utils/value';

export function number(message?: string): FieldValidator<unknown> {
  return {
    metadata: { number: true },
    async validate(field, value) {
      if (typeof value !== 'number' || Number.isNaN(value)) {
        return {
          field,
          rule: 'number',
          message: message ?? `${displayFieldName(field)} must be a valid number`,
        };
      }

      return null;
    },
  };
}

function validateInteger(message?: string): FieldValidator<unknown> {
  return {
    metadata: { integer: true },
    async validate(field, value) {
      if (typeof value !== 'number' || !Number.isInteger(value)) {
        return {
          field,
          rule: 'integer',
          message: message ?? `${displayFieldName(field)} must be an integer`,
        };
      }

      return null;
    },
  };
}

/** Value must be >= minimum (inclusive). */
function validateMin(minimum: number, message?: string): FieldValidator<unknown> {
  return {
    metadata: { min: minimum },
    async validate(field, value) {
      if (typeof value !== 'number' || value < minimum) {
        return {
          field,
          rule: 'min',
          message: message ?? `${displayFieldName(field)} must be greater than or equal to ${minimum}`,
        };
      }

      return null;
    },
  };
}

/** Value must be <= maximum (inclusive). */
function validateMax(maximum: number, message?: string): FieldValidator<unknown> {
  return {
    metadata: { max: maximum },
    async validate(field, value) {
      if (typeof value !== 'number' || value > maximum) {
        return {
          field,
          rule: 'max',
          message: message ?? `${displayFieldName(field)} must be less than or equal to ${maximum}`,
        };
      }

      return null;
    },
  };
}

/** Value must be strictly > than (exclusive). */
function validateMore(than: number, message?: string): FieldValidator<unknown> {
  return {
    metadata: { more: than },
    async validate(field, value) {
      if (typeof value !== 'number' || value <= than) {
        return {
          field,
          rule: 'more',
          message: message ?? `${displayFieldName(field)} must be greater than ${than}`,
        };
      }

      return null;
    },
  };
}

/** Value must be strictly < than (exclusive). */
function validateLess(than: number, message?: string): FieldValidator<unknown> {
  return {
    metadata: { less: than },
    async validate(field, value) {
      if (typeof value !== 'number' || value >= than) {
        return {
          field,
          rule: 'less',
          message: message ?? `${displayFieldName(field)} must be less than ${than}`,
        };
      }

      return null;
    },
  };
}

function validatePositive(message?: string): FieldValidator<unknown> {
  return {
    metadata: { positive: true },
    async validate(field, value) {
      if (typeof value !== 'number' || value <= 0) {
        return {
          field,
          rule: 'positive',
          message: message ?? `${displayFieldName(field)} must be a positive number`,
        };
      }

      return null;
    },
  };
}

function validateNegative(message?: string): FieldValidator<unknown> {
  return {
    metadata: { negative: true },
    async validate(field, value) {
      if (typeof value !== 'number' || value >= 0) {
        return {
          field,
          rule: 'negative',
          message: message ?? `${displayFieldName(field)} must be a negative number`,
        };
      }

      return null;
    },
  };
}

function parseNumber(): TransformRule {
  return transform(
    (value) => {
      if (typeof value === 'number')
        return value;

      if (typeof value !== 'string' || value.trim() === '')
        return value;

      const converted = Number(value);

      return Number.isFinite(converted) ? converted : value;
    },
    { parseNumber: 'before' },
  );
}

export namespace number {
  export const integer = validateInteger;
  export const min = validateMin;
  export const max = validateMax;
  export const more = validateMore;
  export const less = validateLess;
  export const positive = validatePositive;
  export const negative = validateNegative;
  export const parse = parseNumber;
}
