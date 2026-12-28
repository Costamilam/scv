import { field, string, transform } from '@packages/validator';

/**
 * Transform demos explain the default before-validation stage, explicit after
 * stage, metadata-driven stage selection, asynchronous transforms, and access
 * to the shared validation context.
 */
export async function runDemo(): Promise<void> {
  // Metadata values 'before' and 'after' select when the transform runs.
  const trimmed = field(
    transform(
      async (value: string) => {
        await Promise.resolve();

        return value.trim();
      },
      { trim: 'before' },
    ),
    string(),
  );

  const beforeResult = await trimmed.validate('  Ada  ');

  console.log(beforeResult);

  // Expected: { isValid: true, errors: [], value: 'Ada' }

  // The positional mode remains available when the metadata does not specify a stage.
  const suffix = field(
    string(),
    transform((value: string) => `${value}!`, { suffix: true }, 'after'),
  );

  const afterResult = await suffix.validate('ready');

  console.log(afterResult.value);

  // Expected: 'ready!'

  // Transforms receive the full shared context and can make normalization conditional.
  const contextual = field(
    transform(
      (value: string, context) => context.external.userRole === 'admin' ? value.toUpperCase() : value,
      { uppercaseForAdmins: 'before' },
    ),
  );

  const contextualResult = await contextual.validate('ada', { context: { userRole: 'admin' } });

  console.log(contextualResult.value);
  // Expected: 'ADA'
}
