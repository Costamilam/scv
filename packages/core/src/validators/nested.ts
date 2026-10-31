import { group } from '../group.js';
import type { FieldValidator, FieldValidatorGroup, GroupFields, Schema, ValidationError } from '../types.js';

/**
 * Validates a field as a nested object using a sub-schema created with `group()`.
 * Errors from nested fields are prefixed with the parent field name: `address.city`.
 *
 * @example
 * const addressSchema = group<Address>({ city: [required(), string()] });
 * const schema = group<User>({ address: [required(), subgroup(addressSchema)] });
 */
export function subgroup<T extends Record<string, unknown>>(
  schemaOrFields: Schema<T> | GroupFields<T>,
  message?: string,
): FieldValidator<unknown> {
  const schema = 'validate' in schemaOrFields ? schemaOrFields as Schema<T> : group(schemaOrFields);

  return {
    metadata: { subgroup: true },
    validate(field, value): ValidationError | ValidationError[] | null {
      if (typeof value !== 'object' || value === null || Array.isArray(value))
        return { field, rule: 'subgroup', message: message ?? `${field} must be an object` };

      const result = schema.validate(value as T);

      return !result.valid ? result.errors.map(e => ({ ...e, field: `${field}.${e.field}` })) : null;
    },
  };
}

/**
 * Validates each item in an array field using the provided validator group.
 * Errors reference each item as `field[0]`, `field[1]`, etc.
 *
 * @example
 * // list of strings
 * tags: [required(), list([string(), minLength(1)])]
 *
 * // list of objects
 * items: [required(), list([subgroup(itemSchema)])]
 */
export function list(
  validators: FieldValidatorGroup<unknown>,
  message?: string,
): FieldValidator<unknown> {
  return {
    metadata: { list: true },
    validate(field, value, data): ValidationError | ValidationError[] | null {
      if (!Array.isArray(value)) {
        return { field, rule: 'list', message: message ?? `${field} must be an array` };
      }
      const errors: ValidationError[] = [];
      for (let i = 0; i < value.length; i++) {
        const itemField = `${field}[${i}]`;
        for (const validator of validators) {
          const error = validator.validate(itemField, value[i], data);
          if (error !== null) {
            if (Array.isArray(error)) {
              errors.push(...error);
            } else {
              errors.push(error);
            }
            break;
          }
        }
      }
      return errors.length > 0 ? errors : null;
    },
  };
}
