import { field, list, required, string } from '@packages/validator';
import { describe, expect, it } from 'vitest';

describe(
  'list namespace',
  () => {
    it(
      'validates arrays and rejects non-array values',
      async () => {
        await expect(list(field(string())).validate(['a', 'b'])).resolves.toMatchObject({
          isValid: true,
        });
        await expect(list(field(string())).validate('not an array')).resolves.toMatchObject({
          errors: [{ field: null, rule: 'list', message: 'value must be an array' }],
        });
      },
    );

    it(
      'validates each item and reports indexed error paths',
      async () => {
        const result = await list(field(required(), string())).validate(['valid', '', 3]);

        expect(result.isValid).toBe(false);
        expect(result.errors.map((error) => error.field)).toEqual(['[1]', '[2]']);
        expect(result.errors.map((error) => error.rule)).toEqual(['required', 'string']);
      },
    );

    it(
      'enforces inclusive minimum and maximum list sizes',
      async () => {
        const schema = list(field(string()), list.min(1), list.max(2));

        await expect(schema.validate(['a'])).resolves.toMatchObject({ isValid: true });
        await expect(schema.validate(['a', 'b'])).resolves.toMatchObject({ isValid: true });
        await expect(schema.validate([])).resolves.toMatchObject({ errors: [{ rule: 'minSize' }] });
        await expect(schema.validate(['a', 'b', 'c'])).resolves.toMatchObject({
          errors: [{ rule: 'maxSize' }],
        });
      },
    );

    it(
      'uses list.max as the default list.truncate limit',
      async () => {
        const schema = field(list.truncate(), list(field(string()), list.max(2)));
        const input = ['first', 'second', 'discarded'];
        const result = await schema.validate(input);

        expect(result.value).toEqual(['first', 'second']);
        expect(input).toHaveLength(3);
      },
    );

    it(
      'lets an explicit truncate size override list.max and validates the truncated items',
      async () => {
        const schema = field(list.truncate(1), list(field(required(), string()), list.max(3)));
        const result = await schema.validate(['keep', '', 'discard']);

        expect(result).toMatchObject({ isValid: true, value: ['keep'] });
      },
    );

    it(
      'leaves lists unchanged when truncate has no explicit or schema maximum',
      async () => {
        const result = await field(list.truncate(), list(field(string()))).validate(['a', 'b']);

        expect(result.value).toEqual(['a', 'b']);
      },
    );

    it(
      'rejects invalid explicit truncate limits immediately',
      () => {
        expect(() => list.truncate(-1)).toThrow(RangeError);
        expect(() => list.truncate(1.5)).toThrow(RangeError);
        expect(() => list.truncate(0)).not.toThrow();
      },
    );

    it(
      'validates arrays of object schemas and preserves indexed nested paths',
      async () => {
        const items = list(field({
          metadata: { group: true },
          async validate(_field: string, value: unknown) {
            return value && typeof value === 'object' && 'id' in value
              ? null
              : { field: _field, rule: 'object', message: 'item requires an id' };
          },
        }));

        const result = await items.validate([{ id: 1 }, {}]);

        expect(result.errors).toHaveLength(1);
        expect(result.errors[0]?.field).toBe('[1]');
      },
    );
  },
);
