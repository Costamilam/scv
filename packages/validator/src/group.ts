import { isPlainObject } from '@packages/utils';
import { Validator } from './validator';
import { transform } from './general';
import type { TransformRule, GroupFields } from './types';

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
  fields: GroupFields<T> | Validator,
): Validator {
  if (fields instanceof Validator)
    return fields;

  return new Validator([], fields as Record<string, Validator>);
}

function omitFields(...fieldNames: string[]): TransformRule {
  return transform(
    value => {
      if (!isPlainObject(value))
        return value;

      const result = { ...value };

      for (const fieldName of fieldNames)
        delete result[fieldName];

      return result;
    },
    { omit: 'before' },
  );
}

function truncateGroup(): TransformRule {
  return transform(
    (value, context) => {
      if (!isPlainObject(value))
        return value;

      const fields = context.metadata.fields;

      if (!isPlainObject(fields))
        return {};

      const result: Record<string, unknown> = {};

      for (const key of Object.keys(fields)) {
        if (Object.prototype.hasOwnProperty.call(value, key))
          result[key] = value[key];
      }

      return result;
    },
    { truncateGroup: 'before' },
  );
}

export namespace group {
  export const omit = omitFields;
  export const truncate = truncateGroup;
}
