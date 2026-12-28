import { boolean, field } from '@packages/validator';
import { describe, expect, it } from 'vitest';

describe(
  'boolean namespace',
  () => {
    it(
      'validates strict boolean values',
      async () => {
        await expect(field(boolean()).validate(true)).resolves.toMatchObject({
          isValid: true,
          value: true,
        });
        await expect(field(boolean()).validate(false)).resolves.toMatchObject({
          isValid: true,
          value: false,
        });
        await expect(field(boolean()).validate('true')).resolves.toMatchObject({
          errors: [{ rule: 'boolean' }],
        });
      },
    );

    it.each([
      ['true', true],
      ['false', false],
      ['on', true],
      ['off', false],
      ['1', true],
      ['0', false],
      [1, true],
      [0, false],
    ])(
      'parses %s to %s',
      async (input, expected) => {
        await expect(field(boolean.parse(), boolean()).validate(input)).resolves.toMatchObject({
          isValid: true,
          value: expected,
        });
      },
    );

    it(
      'preserves unrecognized values so strict validation can reject them',
      async () => {
        await expect(field(boolean.parse(), boolean()).validate('yes')).resolves.toMatchObject({
          isValid: false,
          value: 'yes',
          errors: [{ rule: 'boolean' }],
        });
      },
    );
  },
);
