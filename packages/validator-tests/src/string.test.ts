import { field, group, string } from '@packages/validator';
import { describe, expect, it } from 'vitest';

describe(
  'string namespace',
  () => {
    it(
      'checks primitive strings and uses the field-specific error name',
      async () => {
        await expect(field(string()).validate('text')).resolves.toMatchObject({ isValid: true });
        await expect(group({ name: field(string()) }).validate({ name: 42 })).resolves.toMatchObject({
          errors: [{ field: 'name', rule: 'string', message: 'name must be a string' }],
        });
      },
    );

    it(
      'enforces inclusive min and max length boundaries',
      async () => {
        const validator = field(string(), string.min(2), string.max(4));

        await expect(validator.validate('ab')).resolves.toMatchObject({ isValid: true });
        await expect(validator.validate('abcd')).resolves.toMatchObject({ isValid: true });
        await expect(validator.validate('a')).resolves.toMatchObject({
          errors: [{ rule: 'minLength' }],
        });
        await expect(validator.validate('abcde')).resolves.toMatchObject({
          errors: [{ rule: 'maxLength' }],
        });
      },
    );

    it(
      'supports custom messages, pattern matching, and email validation',
      async () => {
        await expect(field(string.min(3, 'Too short')).validate('ab')).resolves.toMatchObject({
          errors: [{ message: 'Too short' }],
        });
        await expect(field(string.pattern(/^[A-Z]/)).validate('Ada')).resolves.toMatchObject({
          isValid: true,
        });
        await expect(field(string.pattern(/^[A-Z]/, 'Must start uppercase')).validate('ada')).resolves
          .toMatchObject({
            errors: [{ message: 'Must start uppercase' }],
          });
        await expect(field(string.email()).validate('ada@example.test')).resolves.toMatchObject({
          isValid: true,
        });
        await expect(field(string.email()).validate('not-an-email')).resolves.toMatchObject({
          errors: [{ rule: 'email' }],
        });
      },
    );

    it(
      'normalizes whitespace and case without mutating its input',
      async () => {
        const input = '  Ada  ';
        const result = await field(string.trim(), string.lowercase()).validate(input);

        expect(result.value).toBe('ada');
        expect(input).toBe('  Ada  ');
        await expect(field(string.uppercase()).validate('ada')).resolves.toMatchObject({ value: 'ADA' });
      },
    );

    it(
      'does not make global or sticky regular expressions alternate results',
      async () => {
        const validator = field(string.pattern(/^a/g));

        await expect(validator.validate('ada')).resolves.toMatchObject({ isValid: true });
        await expect(validator.validate('ada')).resolves.toMatchObject({ isValid: true });
      },
    );
  },
);
