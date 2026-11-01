import {
    group, required, string, minLength, number, more, field, list, metadata, minSize, maxSize,
    boolean, omit, oneOf, toBoolean, toNumber, transform, trim, truncate, when,
} from '@packages/core';

const schema = field(
    metadata({ as: 'form' }),
    required(),
    omit(),
    group<{ name: string; age: number; active: boolean; address: { street: string; city: string }, tags: string[] }>({
        name: field(
            metadata({ label: 'Nome' }),
            required(),
            string(),
            minLength(2),
            trim(),
            transform((value: string, context) => context.preserveWhitespace === true ? value : value.replace(/\s+/g, ' '), { normalizeWhitespace: 'before' })
        ),
        age: field(
            metadata({ label: 'Idade' }),
            required(),
            toNumber(),
            number(),
            more(0)
        ),
        active: field(
            metadata({ label: 'Ativo' }),
            required(),
            toBoolean(),
            boolean(),
        ),
        address: field(
            required(),
            group<{ street: string; city: string }>({
                street: field(
                    metadata({ label: 'Rua' }),
                    required(),
                    string(),
                    minLength(2)
                ),
                city: field(
                    metadata({ label: 'Cidade' }),
                    required(),
                    string(),
                    minLength(2)
                ),
            })
        ),
        tags: field(
            required(),
            truncate(),
            list(
                field(
                    metadata({ label: 'Tag' }),
                    string(),
                    required(),
                    minLength(3)
                ),
                minSize(1),
                maxSize(10)
            )
        )
    })
);

const roleSchema = group({
    status: field(when(
        (_value, _data, context) => context.userRole === 'adm',
        oneOf(['draft', 'published']),
        oneOf(['draft']),
    )),
});

async function runDemo() {
console.log(await roleSchema.validate(
    { status: 'published' },
    { context: { userRole: 'adm' } },
));

console.log(schema.meta);
// {
//   as: 'form',
//   required: true,
//   fields: {
//     name: { label: 'Nome', required: true, string: true, minLength: 2 },
//     age: { label: 'Idade', required: true, number: true, more: 0 },
//     address: { required: true, fields: { street: { ... }, city: { ... } } },
//     tags: { required: true, list: true, of: { label: 'Tag', string: true, required: true, minLength: 3 }, minSize: 1, maxSize: 10 }
//   }
// }
console.log(list(field(required(), string(), metadata({ is: 'list' })), maxSize(2), metadata({ label: 'Tags' })).meta);
// { list: true, maxSize: 2, label: 'Tags', of: { is: 'list', required: true, string: true } }
console.log(list(group<{ name: string }>({ name: field(required(), string(), metadata({ label: 'Name' })) }), maxSize(2), metadata({ label: 'Names' })).meta);
// { list: true, maxSize: 2, label: 'Names', of: { fields: { name: { label: 'Name', required: true, string: true } } } }

// validate está dentro do schema
const result1 = await schema.validate({ name: '', age: 5, active: 'on', internal: 'remove-me', address: { street: 'Main St', city: '' }, tags: ['hello', '1', '', undefined, null] });
console.log(result1);

// parar no primeiro campo com erro
const result2 = await schema.validate({ name: '', age: 5, active: 'off' }, { stopOnFirstError: true });
console.log(result2);

// listas
const result3 = await list(field(required(), string()), maxSize(2)).validate(['hello', '', 'world']);
console.log(result3);

// Válido
const result4 = await schema.validate({ name: ' Guilherme ', age: '26', active: '1', internal: 'remove-me', address: { street: 'Main St', city: 'Flores da Cunha' }, tags: ['hello', 'world'] });
console.log(result4);
}

void runDemo();
