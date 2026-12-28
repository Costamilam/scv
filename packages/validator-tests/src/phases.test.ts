import { field, group, list, required, string, test, transform, when } from '@packages/validator';
import { expect, it } from 'vitest';

it(
  'writes nested transformations to the same local key for full and scoped validation',
  async () => {
    const schema = group({ address: group({ city: field(string.trim()) }) });
    const input = { address: { city: '  Foo   Bar  ' } };
    const result = await schema.validate(input);

    expect(result.value).toEqual({ address: { city: 'Foo Bar' } });
    expect(await schema.validateAt('address.city', input)).toEqual(result);
    expect(input.address.city).toBe('  Foo   Bar  ');
  },
);

it(
  'normalizes siblings first, then checks, then transforms children before parents',
  async () => {
    const calls: string[] = [];

    const schema = field(
      group({
        first: field(
          when(
            { last: 'B' },
            test((_v, data) => {
              calls.push('check');

              return data.last === 'B';
            }),
          ),
          transform(
            v => {
              calls.push('after child');

              return v;
            },
            'after',
          ),
        ),
        last: field(
          transform(async () => {
            calls.push('before');

            return 'B';
          }),
          test(() => {
            calls.push('last');

            return false;
          }),
        ),
      }),
      transform(
        v => {
          calls.push('after parent');

          return v;
        },
        'after',
      ),
    );

    expect((await schema.validate({ first: 'A', last: 'b' })).isValid).toBe(false);
    expect(calls).toEqual(['before', 'check', 'last', 'after child', 'after parent']);

    calls.length = 0;

    const result = await schema.validateAt('first', { first: 'A', last: 'b' });

    expect(result).toMatchObject({ isValid: true, value: { first: 'A', last: 'B' } });
    expect(calls).toEqual(['before', 'check', 'after child']);
  },
);

it(
  'resolves canonical paths, validates missing keys and rejects unknown targets',
  async () => {
    const schema = group({ items: list(group({ name: field(required()) }), list.truncate(1)) });
    const input = { items: [{}, {}] };

    for (const path of ['items.0.name', 'items[0].name']) {
      expect(await schema.validateAt(path, input)).toMatchObject({
        errors: [{ field: 'items[0].name' }],
        value: { items: [{}] },
      });
    }

    await expect(schema.validateAt('items.1.name', input)).rejects.toThrow(RangeError);
    await expect(schema.validateAt('items.0.unknown', input)).rejects.toThrow(RangeError);
    expect((await schema.validate(null)).errors[0].rule).toBe('group');
  },
);

it(
  'stops inside a branch on empty and non-empty input without skipping after',
  async () => {
    for (const input of [{}, { city: '' }]) {
      const schema = group({
        city: field(when(
          () => true,
          [
            required(),
            test(() => {
              throw Error('unexpected');
            }),
          ],
        )),
        other: field(required(), transform(() => 'done', 'after')),
      });

      const result = await schema.validate(input, { stopOnFirstError: true });

      expect(result.errors).toHaveLength(1);
      expect(result.value).toMatchObject({ other: 'done' });
    }
  },
);

it(
  'rejects transforms inside conditions',
  () => {
    // @ts-expect-error Only validation rules may be conditional.
    expect(() => when(() => true, string.trim())).toThrow(TypeError);
  },
);
