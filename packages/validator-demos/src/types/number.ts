import { field, number } from '@packages/validator';

/**
 * Number demos cover primitive validation, parsing, integer checks, inclusive
 * bounds, exclusive bounds, and sign checks through the number namespace.
 */
export async function runDemo(): Promise<void> {
  // number() rejects numeric strings; number.parse() converts valid numeric input first.
  const parsed = await field(number.parse(), number()).validate('42');

  console.log(parsed);

  // Expected: { isValid: true, errors: [], value: 42 }

  // number.integer, min, and max can be combined for a bounded integer.
  const integer = await field(number.integer(), number.min(1), number.max(10)).validate(5);

  console.log(integer.isValid, integer.errors);

  // Expected: true []

  // more and less are exclusive bounds, unlike min and max.
  const exclusive = await field(number.more(0), number.less(10)).validate(9);

  console.log(exclusive.isValid);

  // Expected: true

  // positive and negative express sign constraints for numeric values.
  const positive = await field(number.positive()).validate(1);
  const negative = await field(number.negative()).validate(-1);

  console.log(positive.isValid, negative.isValid);
  // Expected: true true
}
