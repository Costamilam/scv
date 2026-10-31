import type { GroupFields, Schema, ValidateOptions, ValidationResult } from './types.js';

/**
 * Creates a validation schema for an object type.
 *
 * @example
 * const schema = group<User>({
 *   name: [required(), string(), minLength(2)],
 *   age:  [required(), number(), min(0)],
 * });
 *
 * const result = schema.validate({ name: 'Jo', age: -1 });
 */
export function group<T extends Record<string, unknown>>(fields: GroupFields<T>): Schema<T> {
  const metadata = {} as Schema<T>['metadata'];

  for (const key in fields) {
    const validators = fields[key];
    if (!validators) continue;
    const fieldMeta: Record<string, unknown> = {};
    for (const v of validators) {
      Object.assign(fieldMeta, v.metadata);
    }
    metadata[key] = fieldMeta;
  }

  return {
    metadata,
    validate<D = T>(data: D, options?: ValidateOptions): ValidationResult {
      const errors: ValidationResult['errors'] = [];

      for (const key in fields) {
        const fieldValidators = fields[key];
        if (!fieldValidators) continue;

        const value = (data as unknown as T)[key];

        for (const validator of fieldValidators) {
          const error = validator.validate(key, value, data as Record<string, unknown>);
          if (error !== null) {
            if (Array.isArray(error)) {
              errors.push(...error);
            } else {
              errors.push(error);
            }
            break;
          }
        }

        if (options?.stopOnFirstError && errors.length > 0) break;
      }

      return { valid: errors.length === 0, errors };
    },
  };
}
