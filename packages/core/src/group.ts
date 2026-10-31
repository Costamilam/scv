import { Validator } from './validator.js';

/**
 * Creates a group validation schema for an object type.
 * Each field must be a `Validator` created with `field()`.
 *
 * @example
 * const schema = group<User>({
 *   name: field(required(), string(), minLength(2)),
 *   age:  field(required(), number(), min(0)),
 * });
 *
 * const result = schema.validate(data);
 * const result = schema.validateAt('name', data);
 */
export function group<T extends Record<string, unknown> = Record<string, unknown>>(
  fields: { [K in keyof T]?: Validator },
): Validator {
  return new Validator([], fields as Record<string, Validator>);
}
