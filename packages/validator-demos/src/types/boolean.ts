import { boolean, field } from '@packages/validator';

/**
 * Boolean demos show strict boolean validation and parsing of common form
 * representations: true/false, on/off, and 1/0.
 */
export async function runDemo(): Promise<void> {
  // boolean() accepts only actual boolean values.
  const strictBoolean = await field(boolean()).validate(true);

  console.log(strictBoolean);

  // Expected: { isValid: true, errors: [], value: true }

  // boolean.parse() normalizes common HTML form and numeric representations before checking.
  const inputs: unknown[] = ['on', 'off', '1', '0'];

  const parsed = await Promise.all(
    inputs.map((input) => field(boolean.parse(), boolean()).validate(input)),
  );

  console.log(parsed.map((result) => result.value));
  // Expected: [true, false, true, false]
}
