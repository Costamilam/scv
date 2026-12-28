import { field, group, oneOf, string, test, transform, when } from '@packages/validator';

/**
 * Context demos show how values passed to validate() are available to when,
 * dynamic oneOf callbacks, async test functions, and transforms. External data
 * is independent of both local and schema metadata.
 */
export async function runDemo(): Promise<void> {
  // The same external context is available to every rule in the schema.
  const accessSchema = group({
    plan: field(string()),
    status: field(when(
      (_value, _data, context) => context.external.userRole === 'admin',
      oneOf(['draft', 'live']),
      oneOf(['draft']),
    )),
    target: field(oneOf(async (_value, data, context) => {
      await Promise.resolve();

      return context.external.userRole === 'admin' ? [data.plan, 'private'] : ['public'];
    })),
    displayName: field(
      transform(
        (value: string, context) => context.external.userRole === 'admin' ? value.trim() : value,
        { trim: 'before' },
      ),
    ),
    approved: field(test(async (value, _data, context) => {
      await Promise.resolve();

      return (context.external.userRole === 'admin' && value === true)
        || 'Approval requires an administrator';
    })),
  });

  const adminResult = await accessSchema.validate(
    { plan: 'pro', status: 'live', target: 'private', displayName: ' Ada ', approved: true },
    { context: { userRole: 'admin' } },
  );

  console.log(adminResult);

  // Expected: { isValid: true, errors: [], value: { plan: 'pro', status: 'live', target: 'private', displayName: 'Ada', approved: true } }

  // A non-admin receives different allowed values and cannot approve the record.
  const userResult = await accessSchema.validate(
    { plan: 'pro', status: 'live', target: 'public', displayName: ' Ada ', approved: false },
    { context: { userRole: 'user' } },
  );

  console.log(userResult.isValid, userResult.errors.map((error) => error.field));
  // Expected: false ['status', 'approved']
}
