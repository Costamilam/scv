import { field, group, string, test, transform } from '@packages/validator';
import { describe, expect, it } from 'vitest';

describe(
  'transform API',
  () => {
    it(
      'runs before-validation transforms by default and supports asynchronous transforms',
      async () => {
        const schema = field(
          transform(async (value: string) => {
            await Promise.resolve();

            return value.trim();
          }),
          string(),
        );

        await expect(schema.validate('  Ada  ')).resolves.toMatchObject({ isValid: true, value: 'Ada' });
      },
    );

    it(
      'selects the stage from metadata or an explicit positional mode',
      async () => {
        const metadataAfter = field(
          string(),
          transform((value: string) => `${value}!`, { suffix: 'after' }),
        );

        const positionalAfter = field(
          string(),
          transform((value: string) => `${value}?`, { suffix: true }, 'after'),
        );

        await expect(metadataAfter.validate('ready')).resolves.toMatchObject({ value: 'ready!' });
        await expect(positionalAfter.validate('ready')).resolves.toMatchObject({ value: 'ready?' });
      },
    );

    it(
      'runs after transforms even when a validation rule returns an error',
      async () => {
        const schema = field(
          string.min(3),
          transform((value: string) => `${value}!`, { suffix: 'after' }),
        );

        const result = await schema.validate('x');

        expect(result.isValid).toBe(false);
        expect(result.value).toBe('x!');
        expect(result.errors[0]?.rule).toBe('minLength');
      },
    );

    it(
      'returns a transformed deep copy and preserves built-in object types and cycles',
      async () => {
        const buffer = new ArrayBuffer(4);

        new Uint8Array(buffer)[0] = 7;

        const byteView = new Uint8Array(buffer);
        const dataView = new DataView(buffer);
        const expression = /ada/gi;

        expression.lastIndex = 1;

        const original: {
          name: string;
          createdAt: Date;
          values: Map<string, Set<number>>;
          buffer: ArrayBuffer;
          byteView: Uint8Array;
          dataView: DataView;
          expression: RegExp;
          self?: unknown;
        } = {
          name: ' Ada ',
          createdAt: new Date('2024-01-02T03:04:05.000Z'),
          values: new Map([['scores', new Set([1, 2])]]),
          buffer,
          byteView,
          dataView,
          expression,
        };

        original.self = original;

        const schema = group({
          name: field(string.trim(), string.min(2)),
          createdAt: field(test((value) => value instanceof Date)),
        });

        const result = await schema.validate(original);
        const copied = result.value as typeof original;

        expect(copied).not.toBe(original);
        expect(copied.name).toBe('Ada');
        expect(original.name).toBe(' Ada ');
        expect(copied.createdAt).toBeInstanceOf(Date);
        expect(copied.createdAt).not.toBe(original.createdAt);
        expect(copied.self).toBe(copied);
        expect(copied.values).not.toBe(original.values);
        expect(copied.values.get('scores')).not.toBe(original.values.get('scores'));
        expect([...copied.values.get('scores') ?? []]).toEqual([1, 2]);
        expect(copied.buffer).not.toBe(buffer);
        expect(copied.byteView).toBeInstanceOf(Uint8Array);
        expect(copied.byteView).not.toBe(byteView);
        expect(copied.byteView.buffer).toBe(copied.buffer);
        expect(copied.dataView).toBeInstanceOf(DataView);
        expect(copied.dataView.buffer).toBe(copied.buffer);
        expect(copied.expression).toBeInstanceOf(RegExp);
        expect(copied.expression).not.toBe(expression);
        expect(copied.expression.lastIndex).toBe(1);
      },
    );

    it(
      'propagates rejected asynchronous transforms as rejected validation promises',
      async () => {
        const schema = field(transform(async () => {
          throw new Error('transform failed');
        }));

        await expect(schema.validate('input')).rejects.toThrow('transform failed');
      },
    );
  },
);
