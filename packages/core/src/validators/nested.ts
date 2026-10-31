import { Validator } from '../validator.js';
import type { FieldValidator, ValidationError } from '../types.js';
import { group } from '../group.js';

export type SubgroupRule = FieldValidator<unknown> & { _schema: Validator };
export type ListRule = FieldValidator<unknown> & { _itemValidator: Validator };

/**
 * Validates a field as a nested object using a `Validator` created with `group()`.
 * Nested field errors are prefixed with the parent field name: `address.city`.
 *
 * @example
 * const addressSchema = group({ city: field(required(), string()) });
 * const schema = group({ address: field(required(), subgroup(addressSchema)) });
 */
export function subgroup<T extends Record<string, unknown> = Record<string, unknown>>(fields: { [K in keyof T]?: Validator }, message?: string): SubgroupRule {
  return {
    metadata: { subgroup: true },
    _schema: group(fields),
    validate(field, value): ValidationError | ValidationError[] | null {
      if (typeof value !== 'object' || value === null || Array.isArray(value))
        return { field, rule: 'subgroup', message: message ?? `${field} must be an object` };

      const result = this._schema.validate(value as Record<string, unknown>);
      return !result.valid ? result.errors.map(e => ({ ...e, field: `${field}.${e.field}` })) : null;
    },
  };
}

/**
 * Validates each item in an array field using a `Validator` created with `field()`.
 * Item errors reference each position as `field[0]`, `field[1]`, etc.
 *
 * @example
 * // list of strings
 * tags: field(required(), list(field(string(), minLength(1))))
 *
 * // list of objects
 * items: field(required(), list(field(subgroup(itemSchema))))
 */
export function list(itemValidator: Validator, message?: string): ListRule {
  return {
    metadata: { list: true },
    _itemValidator: itemValidator,
    validate(field, value, data): ValidationError | ValidationError[] | null {
      if (!Array.isArray(value))
        return { field, rule: 'list', message: message ?? `${field} must be an array` };

      const errors: ValidationError[] = [];
      for (let i = 0; i < value.length; i++) {
        const error = itemValidator._runRules(`${field}[${i}]`, value[i], data);
        if (error !== null) {
          if (Array.isArray(error)) errors.push(...error);
          else errors.push(error);
        }
      }
      return errors.length > 0 ? errors : null;
    },
  };
}

