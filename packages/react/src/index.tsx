import { group, required, string, minLength, number, more, field, list, metadata, minSize, maxSize } from '@packages/core';

const schema = field(
    metadata({ as: 'form' }),
    required(),
    group<{ name: string; age: number; address: { street: string; city: string }, tags: string[] }>({
        name: field(
            metadata({ label: 'Nome' }),
            required(),
            string(),
            minLength(2)
        ),
        age: field(
            metadata({ label: 'Idade' }),
            required(),
            number(),
            more(0)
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
const result1 = schema.validate({ name: '', age: 5, address: { street: 'Main St', city: '' }, tags: ['hello', '1', '', undefined, null] });
console.log(result1);

// parar no primeiro campo com erro
const result2 = schema.validate({ name: '', age: 5 }, { stopOnFirstError: true });
console.log(result2);

// listas
const result3 = list(field(required(), string()), maxSize(2)).validate(['hello', '', 'world']);
console.log(result3);

// Válido
const result4 = schema.validate({ name: 'Guilherme', age: 26, address: { street: 'Main St', city: 'Flores da Cunha' }, tags: ['hello', 'world'] });
console.log(result4);
