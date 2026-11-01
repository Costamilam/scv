import type { FieldValidator } from '../types.js';

export function boolean(message?: string): FieldValidator<unknown> {
  return {
    metadata: { boolean: true },
    async validate(field, value) {
      if (typeof value !== 'boolean') {
        return { field, rule: 'boolean', message: message ?? `${field} must be a boolean` };
      }
      return null;
    },
  };
}
