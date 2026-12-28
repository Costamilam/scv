import { field, number } from '@packages/validator';
import { describe, expect, it } from 'vitest';

describe(
  'number namespace',
  () => {
    it(
      'checks numbers and rejects non-numbers and NaN',
      async () => {
        await expect(field(number()).validate(0)).resolves.toMatchObject({ isValid: true });
        await expect(field(number()).validate('4')).resolves.toMatchObject({
          errors: [{ rule: 'number' }],
        });
        await expect(field(number()).validate(Number.NaN)).resolves.toMatchObject({
          errors: [{ rule: 'number' }],
        });
      },
    );

    it(
      'parses valid numeric strings and preserves invalid input for validation',
      async () => {
        await expect(field(number.parse(), number()).validate(' 42 ')).resolves.toMatchObject({
          value: 42,
          isValid: true,
        });
        await expect(field(number.parse(), number()).validate('')).resolves.toMatchObject({
          isValid: false,
          value: '',
        });
        await expect(field(number.parse(), number()).validate('abc')).resolves.toMatchObject({
          isValid: false,
          value: 'abc',
        });
        await expect(field(number.parse(), number()).validate('1e3')).resolves.toMatchObject({
          value: 1000,
          isValid: true,
        });
      },
    );

    it(
      'enforces integer and inclusive min/max boundaries',
      async () => {
        const validator = field(number.integer(), number.min(1), number.max(5));

        await expect(validator.validate(1)).resolves.toMatchObject({ isValid: true });
        await expect(validator.validate(5)).resolves.toMatchObject({ isValid: true });
        await expect(validator.validate(1.5)).resolves.toMatchObject({ errors: [{ rule: 'integer' }] });
        await expect(validator.validate(0)).resolves.toMatchObject({ errors: [{ rule: 'min' }] });
        await expect(validator.validate(6)).resolves.toMatchObject({ errors: [{ rule: 'max' }] });
      },
    );

    it(
      'enforces exclusive bounds and sign constraints',
      async () => {
        await expect(field(number.more(0)).validate(1)).resolves.toMatchObject({ isValid: true });
        await expect(field(number.more(0)).validate(0)).resolves.toMatchObject({
          errors: [{ rule: 'more' }],
        });
        await expect(field(number.less(5)).validate(4)).resolves.toMatchObject({ isValid: true });
        await expect(field(number.less(5)).validate(5)).resolves.toMatchObject({
          errors: [{ rule: 'less' }],
        });
        await expect(field(number.positive()).validate(1)).resolves.toMatchObject({ isValid: true });
        await expect(field(number.negative()).validate(-1)).resolves.toMatchObject({ isValid: true });
        await expect(field(number.positive()).validate(0)).resolves.toMatchObject({
          errors: [{ rule: 'positive' }],
        });
        await expect(field(number.negative()).validate(0)).resolves.toMatchObject({
          errors: [{ rule: 'negative' }],
        });
      },
    );
  },
);
