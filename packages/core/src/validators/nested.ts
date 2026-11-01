import { Validator } from '../validator.js';
import { group } from '../group.js';
import type { FieldValidator } from '../types.js';
import { field } from './general.js';

export type SubgroupRule = FieldValidator<unknown> & { _schema: Validator };
export type ListRule = FieldValidator<unknown> & { _itemValidator: Validator };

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
export function list(
  itemValidator: Validator | FieldValidator<unknown>,
  ...rules: FieldValidator<unknown>[]
): Validator {
  const normalizedItemValidator = itemValidator instanceof Validator ? itemValidator : field(itemValidator);

  return new Validator(
    [
      {
        metadata: { list: true },
        validate(fieldName, value) {
          if (!Array.isArray(value)) {
            return { field: fieldName, rule: 'list', message: `${fieldName} must be an array` };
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

