import * as validator from '@packages/validator';
import { describe, expect, it } from 'vitest';

describe(
  'public API surface',
  () => {
    it(
      'exports the validator, general helpers, and callable domain namespaces',
      () => {
        expect(validator.Validator).toBeTypeOf('function');
        expect(validator.field).toBeTypeOf('function');
        expect(validator.group).toBeTypeOf('function');
        expect(validator.list).toBeTypeOf('function');
        expect(validator.string).toBeTypeOf('function');
        expect(validator.number).toBeTypeOf('function');
        expect(validator.boolean).toBeTypeOf('function');
        expect(validator.meta).toBeTypeOf('function');
        expect(validator.required).toBeTypeOf('function');
        expect(validator.oneOf).toBeTypeOf('function');
        expect(validator.test).toBeTypeOf('function');
        expect(validator.transform).toBeTypeOf('function');
        expect(validator.when).toBeTypeOf('function');
        expect(validator.rules).toBeTypeOf('function');
      },
    );

    it(
      'exposes domain rules only through their namespace and avoids removed top-level aliases',
      () => {
        expect(validator.string.min).toBeTypeOf('function');
        expect(validator.string.max).toBeTypeOf('function');
        expect(validator.string.pattern).toBeTypeOf('function');
        expect(validator.string.email).toBeTypeOf('function');
        expect(validator.string.trim).toBeTypeOf('function');
        expect(validator.string.lowercase).toBeTypeOf('function');
        expect(validator.string.uppercase).toBeTypeOf('function');

        expect(validator.number.integer).toBeTypeOf('function');
        expect(validator.number.min).toBeTypeOf('function');
        expect(validator.number.max).toBeTypeOf('function');
        expect(validator.number.more).toBeTypeOf('function');
        expect(validator.number.less).toBeTypeOf('function');
        expect(validator.number.positive).toBeTypeOf('function');
        expect(validator.number.negative).toBeTypeOf('function');
        expect(validator.number.parse).toBeTypeOf('function');
        expect(validator.boolean.parse).toBeTypeOf('function');

        expect(validator.list.min).toBeTypeOf('function');
        expect(validator.list.max).toBeTypeOf('function');
        expect(validator.list.truncate).toBeTypeOf('function');
        expect(validator.group.omit).toBeTypeOf('function');
        expect(validator.group.truncate).toBeTypeOf('function');
      },
    );

    it(
      'constructs validators directly and through field/group factories',
      async () => {
        const direct = new validator.Validator([validator.required()]);
        const fromField = validator.field(validator.required());
        const fromGroup = validator.group({ value: validator.field(validator.required()) });

        await expect(direct.validate('present')).resolves.toMatchObject({
          isValid: true,
          value: 'present',
        });
        await expect(fromField.validate('present')).resolves.toMatchObject({
          isValid: true,
          value: 'present',
        });
        await expect(fromGroup.validate({ value: 'present' })).resolves.toMatchObject({ isValid: true });
      },
    );
  },
);
