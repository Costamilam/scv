import { field, group, list, meta, oneOf, test, transform, when } from '@packages/validator';
import { describe, expect, it } from 'vitest';

describe(
  'validation context',
  () => {
    it(
      'makes validate context available to when, test, oneOf, and transform',
      async () => {
        const observations: unknown[] = [];

        const schema = group({
          status: field(when(
            (_value, _data, context) => context.external.userRole === 'admin',
            oneOf(['draft', 'published']),
            oneOf(['draft']),
          )),
          target: field(
            oneOf((_value, _data, context) =>
              context.external.userRole === 'admin' ? ['private'] : ['public']
            ),
          ),
          title: field(transform(
            (value: string, context) => {
              observations.push(context.external.userRole);

              return context.external.userRole === 'admin' ? value.trim() : value;
            },
            { trim: 'before' },
          )),
          approved: field(
            test((value, _data, context) => context.external.userRole === 'admin' && value === true),
          ),
        });

        const result = await schema.validate(
          { status: 'published', target: 'private', title: ' Admin ', approved: true },
          { context: { userRole: 'admin' } },
        );

        expect(result.isValid).toBe(true);
        expect(result.value).toMatchObject({ title: 'Admin' });
        expect(observations).toEqual(['admin']);
      },
    );

    it(
      'separates schema, local metadata, external values and execution properties',
      async () => {
        let receivedContext;

        const schema = field(
          meta({ userRole: 'schema', schemaOnly: true }),
          group({
            name: field(
              meta({ userRole: 'field', fieldOnly: true }),
              transform(
                (value, context) => {
                  receivedContext = context;

                  return value;
                },
                { userRole: 'transform', transformOnly: true },
              ),
            ),
          }),
        );

        const external = { userRole: 'request', field: 42, root: false, stopOnFirstError: 'external' };

        await schema.validate({ name: 'Ada' }, { context: external });

        expect(receivedContext).toMatchObject({
          external,
          schema: { userRole: 'schema', schemaOnly: true },
          metadata: { userRole: 'transform', fieldOnly: true, transformOnly: true },
          stopOnFirstError: false,
          root: { name: 'Ada' },
          field: 'name',
          data: { name: 'Ada' },
        });
      },
    );

    it(
      'cannot override structural metadata through validate options',
      async () => {
        const schema = field(
          group.truncate(),
          group({
            tags: list(field(), list.max(2), list.truncate()),
          }),
        );

        const result = await schema.validate(
          { tags: [1, 2, 3], extra: true },
          { context: { fields: { extra: {} }, maxSize: 1, metadata: { maxSize: 0 } } },
        );

        expect(result.value).toEqual({ tags: [1, 2] });
      },
    );

    it(
      'supports asynchronous conditions and predicates over other fields',
      async () => {
        const schema = group({
          role: field(oneOf(['admin', 'member'])),
          access: field(when(
            {
              role: async (role: unknown) => {
                await Promise.resolve();

                return role === 'admin';
              },
            },
            oneOf(['private', 'public']),
            oneOf(['public']),
          )),
        });

        await expect(schema.validate({ role: 'admin', access: 'private' })).resolves.toMatchObject({
          isValid: true,
        });
        await expect(schema.validate({ role: 'member', access: 'private' })).resolves.toMatchObject({
          isValid: false,
        });
      },
    );

    it(
      'allows an omitted false branch to leave the field unchanged',
      async () => {
        const schema = group({
          code: field(
            when((_value, _data, context) => context.external.enabled === true, oneOf(['enabled'])),
          ),
        });

        await expect(schema.validate({ code: 'anything' }, { context: { enabled: false } }))
          .resolves.toMatchObject({ isValid: true, value: { code: 'anything' } });
        await expect(schema.validate({ code: 'anything' }, { context: { enabled: true } }))
          .resolves.toMatchObject({ isValid: false });
      },
    );

    it(
      'passes context through validateAt',
      async () => {
        const schema = group({
          role: field(test((_value, _data, context) => context.external.userRole === 'admin')),
        });

        await expect(schema.validateAt('role', { role: 'admin' }, { context: { userRole: 'admin' } }))
          .resolves.toMatchObject({ isValid: true });
      },
    );
  },
);
