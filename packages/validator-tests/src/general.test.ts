import { field, group, meta, oneOf, required, rules, string, test, when } from '@packages/validator';
import { describe, expect, it } from 'vitest';

describe(
  'general rules and builders',
  () => {
    it.each([null, undefined, ''])(
      'required rejects %s',
      async (value) => {
        const result = await field(required()).validate(value);

        expect(result.isValid).toBe(false);
        expect(result.errors).toEqual([{ field: null, rule: 'required', message: 'value is required' }]);
      },
    );

    it(
      'allows non-empty values and custom required messages',
      async () => {
        const result = await field(required('Enter a value')).validate(0);

        expect(result).toMatchObject({ isValid: true, errors: [], value: 0 });

        const missing = await field(required('Enter a value')).validate('');

        expect(missing.errors[0]?.message).toBe('Enter a value');
      },
    );

    it(
      'attaches metadata without creating a validation error',
      async () => {
        const schema = field(meta({ label: 'Display name', custom: true }), string());

        expect(schema.meta).toMatchObject({ label: 'Display name', custom: true, string: true });
        await expect(schema.validate('Ada')).resolves.toMatchObject({ isValid: true, errors: [] });
      },
    );

    it(
      'validates fixed and dynamic oneOf values, including async option callbacks',
      async () => {
        await expect(field(oneOf(['red', 'blue'])).validate('red')).resolves.toMatchObject({
          isValid: true,
        });

        const invalid = await field(oneOf(['red', 'blue'])).validate('green');

        expect(invalid.errors[0]).toEqual({
          field: null,
          rule: 'oneOf',
          message: 'value must be one of: red, blue',
        });

        const dynamic = field(oneOf(async (_value, _data, context) => {
          await Promise.resolve();

          return context.external.isAdmin ? ['standard', 'admin'] : ['standard'];
        }));

        await expect(dynamic.validate('admin', { context: { isAdmin: true } })).resolves.toMatchObject({
          isValid: true,
        });
        await expect(dynamic.validate('admin', { context: { isAdmin: false } })).resolves.toMatchObject({
          isValid: false,
        });
      },
    );

    it(
      'supports all documented test callback outcomes',
      async () => {
        await expect(field(test(() => true)).validate('x')).resolves.toMatchObject({ isValid: true });
        await expect(field(test(() => null)).validate('x')).resolves.toMatchObject({ isValid: true });
        await expect(field(test(() => undefined)).validate('x')).resolves.toMatchObject({
          isValid: true,
        });
        await expect(field(test(() => false, 'Rejected')).validate('x')).resolves.toMatchObject({
          isValid: false,
          errors: [{ field: null, rule: 'test', message: 'Rejected' }],
        });
        await expect(field(test(() => 'Specific reason')).validate('x')).resolves.toMatchObject({
          errors: [{ field: null, rule: 'test', message: 'Specific reason' }],
        });
      },
    );

    it(
      'awaits asynchronous test callbacks and supplies data and context',
      async () => {
        const validator = field(test(async (value, data, context) => {
          await Promise.resolve();

          return value === data.confirmed && context.external.allowed === true;
        }));

        const result = await group({ answer: validator }).validateAt(
          'answer',
          { answer: 'same', confirmed: 'same' },
          { context: { allowed: true } },
        );

        expect(result.isValid).toBe(true);
      },
    );

    it(
      'returns reusable rule arrays for branches',
      async () => {
        const shared = rules(required(), string());

        expect(shared).toHaveLength(2);
        expect((await field(when(() => true, shared)).validate(null)).errors).toHaveLength(2);
      },
    );

    it(
      'uses null rather than a synthetic field name when validating a standalone value',
      async () => {
        const result = await field(string()).validate(42);

        expect(result.errors[0]?.field).toBeNull();
        expect(result.errors[0]?.message).toContain('value');
      },
    );
  },
);
