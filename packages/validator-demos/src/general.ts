import {
  field,
  merge,
  meta,
  oneOf,
  replace,
  required,
  rules,
  string,
  test,
  when,
} from '@packages/validator';

/**
 * General demos cover field composition, required values, metadata, oneOf, custom
 * tests, conditional branches, and typed rule groups. Every validation is
 * asynchronous, so the examples await the returned Promise.
 */
export async function runDemo(): Promise<void> {
  // Compose several rules for one field and attach UI metadata without adding a check.
  const name = field(meta({ label: 'Name' }), required(), string(), string.min(2));
  const validName = await name.validate('Ada');
  console.log(validName);
  // Expected: { isValid: true, errors: [], value: 'Ada' }

  // oneOf accepts either a fixed list or a callback that computes allowed values.
  const fixedChoice = await field(oneOf(['draft', 'published'])).validate('published');
  console.log(fixedChoice);
  // Expected: { isValid: true, errors: [], value: 'published' }

  // test supports asynchronous checks and can return a custom message directly.
  const asyncCheck = field(test(async (value) => {
    await Promise.resolve();
    return value === 'ready' || 'The value is not ready';
  }));
  const checkedValue = await asyncCheck.validate('ready');
  console.log(checkedValue);
  // Expected: { isValid: true, errors: [], value: 'ready' }

  // when selects a branch; merge composes rules, while replace uses only its branch.
  const conditional = field(when(
    (_value, _data, context) => context.userRole === 'admin',
    merge(required(), string.min(2)),
    replace(required(), oneOf(['member'])),
  ));
  const adminValue = await conditional.validate('staff', { context: { userRole: 'admin' } });
  const memberValue = await conditional.validate('member', { context: { userRole: 'member' } });
  console.log(adminValue, memberValue);
  // Expected: { isValid: true, errors: [], value: 'staff' } { isValid: true, errors: [], value: 'member' }

  // rules creates a typed reusable group that can be spread into field().
  const sharedRules = rules(required(), string());
  const reusableField = field(...sharedRules, string.min(3));
  const reusableValue = await reusableField.validate('hello');
  console.log(reusableValue);
  // Expected: { isValid: true, errors: [], value: 'hello' }
}
