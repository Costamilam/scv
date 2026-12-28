import { field, list, required, string } from '@packages/validator';

/**
 * List demos cover item schemas, minimum and maximum lengths, and truncation.
 * When no explicit truncate length is passed, list.truncate uses list.max.
 */
export async function runDemo(): Promise<void> {
  // list validates every item with the supplied field validator.
  const boundedTags = list(field(required(), string(), string.min(2)), list.min(1), list.max(3));
  const validTags = await boundedTags.validate(['ts', 'types']);

  console.log(validTags);

  // Expected: { isValid: true, errors: [], value: ['ts', 'types'] }

  // list.truncate() reads the maximum from the same list schema before validation.
  const truncatedTags = field(list.truncate(), list(field(string()), list.max(2)));
  const truncateResult = await truncatedTags.validate(['one', 'two', 'three']);

  console.log(truncateResult);

  // Expected: { isValid: true, errors: [], value: ['one', 'two'] }

  // An explicit truncate length overrides list.max and can be used without a max rule.
  const explicitlyTruncated = field(list.truncate(1), list(field(string())));
  const explicitResult = await explicitlyTruncated.validate(['first', 'second']);

  console.log(explicitResult.value);

  // Expected: ['first']

  // Minimum-size validation returns an error while preserving the original value in the result.
  const tooFew = await list(field(string()), list.min(2)).validate(['only']);

  console.log(tooFew.isValid, tooFew.errors[0]?.rule, tooFew.value);
  // Expected: false 'minSize' ['only']
}
