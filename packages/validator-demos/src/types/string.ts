import { field, string } from '@packages/validator';

/**
 * String demos cover type checking, length bounds, regular expressions, email
 * checks, trimming, and case conversion using the string namespace.
 */
export async function runDemo(): Promise<void> {
  // string() checks the primitive type and reports a field error for non-strings.
  const typeResult = await field(string()).validate('Ada');

  console.log(typeResult);

  // Expected: { isValid: true, errors: [], value: 'Ada' }

  // string.min and string.max compose inclusive character-length constraints.
  const lengthResult = await field(string(), string.min(2), string.max(8)).validate('Lovelace');

  console.log(lengthResult.isValid, lengthResult.errors);

  // Expected: true []

  // string.pattern checks a regular expression and string.email checks email syntax.
  const patternResult = await field(string.pattern(/^[A-Z]/)).validate('Ada');
  const emailResult = await field(string.email()).validate('ada@example.test');

  console.log(patternResult.isValid, emailResult.isValid);

  // Expected: true true

  // The string transforms run before validation by default and return a transformed copy.
  const normalized = await field(string.trim(), string.lowercase()).validate('  ADA  ');
  const uppercase = await field(string.uppercase()).validate('ada');

  console.log(normalized.value, uppercase.value);
  // Expected: 'ada' 'ADA'
}
