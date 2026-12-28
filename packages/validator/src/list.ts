import { Validator } from './validator';
import type { FieldValidator, TransformRule, Rule } from './types';
import { field, transform } from './general';
import { displayFieldName } from './utils/value';

/**
 * Validates each item in an array field using a `Validator` created with `field()`.
 * Item errors reference each position as `field[0]`, `field[1]`, etc.
 *
 * @example
 * // list of strings
 * tags: field(required(), list(field(string(), string.min(1))))
 *
 * // list of objects
 * items: field(required(), list(field(group(itemSchema))))
 */
export function list(
  itemValidator: Validator | Rule,
  ...rules: Rule[]
): Validator {
  const normalizedItemValidator = itemValidator instanceof Validator
    ? itemValidator
    : field(itemValidator);

  return new Validator(
    [
      {
        metadata: { list: true },
        async validate(fieldName: string | null, value: unknown) {
          if (!Array.isArray(value)) {
            return {
              field: fieldName,
              rule: 'list',
              message: `${displayFieldName(fieldName)} must be an array`,
            };
          }

          return null;
        },
      },
      ...rules,
    ],
    undefined,
    { listItemValidator: normalizedItemValidator },
  );
}

function minSize(min: number, message?: string): FieldValidator<unknown> {
  return {
    metadata: { minSize: min },
    async validate(field, value) {
      const fieldLabel = displayFieldName(field);

      if (!Array.isArray(value) || value.length < min) {
        return {
          field,
          rule: 'minSize',
          message: message ?? `${fieldLabel} must have at least ${min} item(s)`,
        };
      }

      return null;
    },
  };
}

function maxSize(max: number, message?: string): FieldValidator<unknown> {
  return {
    metadata: { maxSize: max },
    async validate(field, value) {
      const fieldLabel = displayFieldName(field);

      if (!Array.isArray(value) || value.length > max) {
        return {
          field,
          rule: 'maxSize',
          message: message ?? `${fieldLabel} must have at most ${max} item(s)`,
        };
      }

      return null;
    },
  };
}

function truncateList(maxItems?: number): TransformRule {
  if (maxItems !== undefined && (!Number.isInteger(maxItems) || maxItems < 0))
    throw new RangeError('maxItems must be a non-negative integer');

  return transform(
    (value, context) => {
      if (!Array.isArray(value))
        return value;

      const limit = maxItems ?? context.metadata.maxSize;

      return typeof limit === 'number' ? value.slice(0, limit) : value;
    },
    { truncate: 'before' },
  );
}

export namespace list {
  export const min = minSize;
  export const max = maxSize;
  export const truncate = truncateList;
}
