import {
    group, required, string, number, boolean, field, list, meta, oneOf, transform, when,
} from '@packages/validator';

const schema = field(
    meta({ as: 'form' }),
    required(),
    group.truncate(),
    group<{ name: string; age: number; active: boolean; address: { street: string; city: string }, tags: string[] }>({
        name: field(
            meta({ label: 'Nome' }),
            required(),
            string(),
            string.min(2),
            string.trim(),
            transform((value: string, context) => context.external.preserveWhitespace === true ? value : value.replace(/\s+/g, ' '), { normalizeWhitespace: 'before' })
        ),
        age: field(
            meta({ label: 'Idade' }),
            required(),
            number.parse(),
            number(),
            number.min(1)
        ),
        active: field(
            meta({ label: 'Ativo' }),
            required(),
            boolean.parse(),
            boolean(),
        ),
        address: field(
            required(),
            group<{ street: string; city: string }>({
                street: field(
                    meta({ label: 'Rua' }),
                    required(),
                    string(),
                    string.min(2)
                ),
                city: field(
                    meta({ label: 'Cidade' }),
                    required(),
                    string(),
                    string.min(2)
                ),
            })
        ),
        tags: field(
            required(),
            list.truncate(),
            list(
                field(
                    meta({ label: 'Tag' }),
                    string(),
                    required(),
                    string.min(3)
                ),
                list.min(1),
                list.max(10)
            )
        )
    })
);

const roleSchema = group({
    status: field(when(
        (_value, _data, context) => context.external.userRole === 'adm',
        oneOf(['draft', 'published']),
        oneOf(['draft']),
    )),
});

!async function() {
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
//     tags: { required: true, list: true, items: { label: 'Tag', string: true, required: true, minLength: 3 }, minSize: 1, maxSize: 10 }
//   }
// }
console.log(list(field(required(), string(), meta({ is: 'list' })), list.max(2), meta({ label: 'Tags' })).meta);
// { list: true, maxSize: 2, label: 'Tags', items: { is: 'list', required: true, string: true } }
console.log(list(group<{ name: string }>({ name: field(required(), string(), meta({ label: 'Name' })) }), list.max(2), meta({ label: 'Names' })).meta);
// { list: true, maxSize: 2, label: 'Names', items: { fields: { name: { label: 'Name', required: true, string: true } } } }

// validate está dentro do schema
const result1 = await schema.validate({ name: '', age: 5, active: 'on', internal: 'remove-me', address: { street: 'Main St', city: '' }, tags: ['hello', '1', '', undefined, null] });
console.log(result1);

// parar no primeiro campo com erro
const result2 = await schema.validate({ name: '', age: 5, active: 'off' }, { stopOnFirstError: true });
console.log(result2);

// listas
const result3 = await list(field(required(), string()), list.max(2)).validate(['hello', '', 'world']);
console.log(result3);

// Válido
const result4 = await schema.validate({ name: ' Guilherme ', age: '26', active: '1', internal: 'remove-me', address: { street: 'Main St', city: 'Flores da Cunha' }, tags: ['hello', 'world'] });
console.log(result4);
}();
