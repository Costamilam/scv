import { field, group, meta, required, string, test, Validator } from '@packages/validator';
import { describe, expect, it } from 'vitest';

describe(
  'group namespace and Validator',
  () => {
    it(
      'validates flat and nested object schemas',
      async () => {
        const schema = group({
          name: field(required(), string(), string.min(2)),
          address: field(group({ city: field(required(), string()) })),
        });

        const result = await schema.validate({ name: 'Ada', address: { city: 'London' } });

        expect(result).toMatchObject({ isValid: true, errors: [] });
      },
    );

    it(
      'prefixes errors from nested groups with their full path',
      async () => {
        const schema = group({ profile: field(group({ email: field(required(), string.email()) })) });
        const result = await schema.validate({ profile: { email: 'invalid' } });

        expect(result.errors).toEqual([{
          field: 'profile.email',
          rule: 'email',
          message: 'profile.email must be a valid email',
        }]);
      },
    );

    it(
      'aggregates field metadata and exposes group.truncate as a schema allowlist',
      async () => {
        const schema = field(
          meta({ label: 'Person' }),
          group.truncate(),
          group({ name: field(meta({ label: 'Name' }), string()) }),
        );

        expect(schema.meta).toMatchObject({ fields: { name: { label: 'Name', string: true } } });

        const result = await schema.validate({ name: 'Ada', extra: 'remove' });

        expect(result.value).toEqual({ name: 'Ada' });
      },
    );

    it(
      'group.omit removes only explicit fields and leaves other extras intact',
      async () => {
        const schema = field(group.omit('secret'), group({ name: field(string()) }));
        const input = { name: 'Ada', secret: 'private', extra: 'keep' };
        const result = await schema.validate(input);

        expect(result.value).toEqual({ name: 'Ada', extra: 'keep' });
        expect(input.secret).toBe('private');
      },
    );

    it(
      'group.omit with no names does not remove any fields',
      async () => {
        const schema = field(group.omit(), group({ name: field(string()) }));

        await expect(schema.validate({ name: 'Ada', extra: 'keep' })).resolves.toMatchObject({
          value: { name: 'Ada', extra: 'keep' },
        });
      },
    );

    it(
      'supports direct Validator construction and a Validator passed to group()',
      async () => {
        const direct = new Validator([], { name: field(string()) });

        await expect(group(direct).validate({ name: 'Ada' })).resolves.toMatchObject({ isValid: true });
      },
    );

    it(
      'validateAt checks only the requested nested path and transforms a copied root',
      async () => {
        const schema = group({
          name: field(string()),
          address: field(group({ city: field(string.trim(), string.min(2)) })),
        });

        const input = { name: 'Ada', address: { city: ' London ' } };
        const result = await schema.validateAt('address.city', input);

        expect(result).toMatchObject({
          isValid: true,
          value: { name: 'Ada', address: { city: 'London' } },
        });
        expect(input.address.city).toBe(' London ');
      },
    );

    it(
      'honors stopOnFirstError for fields in schema order',
      async () => {
        const schema = group({
          first: field(required()),
          second: field(required()),
        });

        const result = await schema.validate({ first: '', second: '' }, { stopOnFirstError: true });

        expect(result.errors).toHaveLength(1);
        expect(result.errors[0]?.field).toBe('first');
      },
    );

    it(
      'returns a Promise for every public validation entry point',
      () => {
        const schema = group({ value: field(test(() => true)) });

        expect(schema.validate({ value: 'ok' })).toBeInstanceOf(Promise);
        expect(schema.validateAt('value', { value: 'ok' })).toBeInstanceOf(Promise);
        expect(field(test(() => true)).validate('ok')).toBeInstanceOf(Promise);
      },
    );
  },
);
