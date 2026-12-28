import type { FieldValidator, TransformRule } from '../types';
import { transform } from '../general';
import { displayFieldName } from '../utils/value';

export function boolean(message?: string): FieldValidator<unknown> {
  return {
    metadata: { boolean: true },
    async validate(field, value) {
      if (typeof value !== 'boolean') {
        return {
          field,
          rule: 'boolean',
          message: message ?? `${displayFieldName(field)} must be a boolean`,
        };
      }

      return null;
    },
  };
}

function parseBoolean(): TransformRule {
  return transform(
    (value) => {
      if (typeof value === 'boolean')
        return value;

      if (value === 1 || value === 0)
        return value === 1;

      if (typeof value !== 'string')
        return value;

      const normalized = value.trim().toLowerCase();

      if (normalized === 'true' || normalized === 'on' || normalized === '1')
        return true;

      if (normalized === 'false' || normalized === 'off' || normalized === '0')
        return false;

      return value;
    },
    { parseBoolean: 'before' },
  );
}

export namespace boolean {
  export const parse = parseBoolean;
}
