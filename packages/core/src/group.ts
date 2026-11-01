import { Validator } from './validator.js';
import { transform } from './general.js';
import type { FieldValidator } from './types.js';

/**
 * Creates a validation schema for an object. It also works as the nested schema
 * used by `field(group(...))`.
 *
 * @example
 * const schema = group<User>({
 *   name: field(required(), string(), string.min(2)),
 *   age:  field(required(), number(), number.min(0)),
 * });
 *
 * const address = group({
 *   street: field(required(), string()),
 *   city: field(required(), string()),
 * });
 *
 * const form = group({
 *   address: field(required(), address),
 * });
 */
export function group<T extends Record<string, unknown> = Record<string, unknown>>(
  fields: { [K in keyof T]?: Validator } | Validator,
): Validator {
  if (fields instanceof Validator) return fields;
  return new Validator([], fields as Record<string, Validator>);
}

function omitFields(...fieldNames: string[]): FieldValidator<unknown> {
  return transform((value, context) => {
    if (value === null || typeof value !== 'object' || Array.isArray(value) || value instanceof Date) {
      return value;
    }

    const result = { ...(value as Record<string, unknown>) };
    for (const fieldName of fieldNames) delete result[fieldName];
    return result;
  }, { omit: 'before' });
}

function truncateGroup(): FieldValidator<unknown> {
  return transform((value, context) => {
    if (value === null || typeof value !== 'object' || Array.isArray(value) || value instanceof Date) {
      return value;
    }

    const fields = (context.fields as Record<string, unknown> | undefined) ?? {};
    const source = value as Record<string, unknown>;
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(fields)) {
      if (Object.prototype.hasOwnProperty.call(source, key)) result[key] = source[key];
    }
    return result;
  }, { truncateGroup: 'before' });
}

export namespace group {
  export const omit = omitFields;
  export const truncate = truncateGroup;
}
