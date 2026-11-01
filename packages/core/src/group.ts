import { Validator } from './validator.js';

/**
 * Creates a validation schema for an object. It also works as the nested schema
 * used by `field(group(...))`.
 *
 * @example
 * const schema = group<User>({
 *   name: field(required(), string(), minLength(2)),
 *   age:  field(required(), number(), min(0)),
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
