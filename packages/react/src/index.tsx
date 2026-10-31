import { group, required, string, minLength, number, more, subgroup, field, list } from '@packages/core';

const schema = group<{ name: string; age: number; address: { street: string; city: string }, tags: string[] }>({
    name: field(required(), string(), minLength(2)),
    age:  field(required(), number(), more(0)),
    address: field(required(), subgroup<{ street: string; city: string }>({
        street: field(required(), string(), minLength(2)),
        city:   field(required(), string(), minLength(2))
    })),
    tags: field(required(), list(field(string(), required(), minLength(3))))
});

// metadata agregado por campo
console.log(schema.meta);
// {
//   name: { required: true, string: true, minLength: 2 },
//   age: { required: true, number: true, more: 0 },
//   address: { required: true, subgroup: true },
//   tags: { required: true, list: true }
// }
schema.metadata({ foo: 'bar' });
console.log(schema.meta);
// {
//   name: { required: true, string: true, minLength: 2 },
//   age: { required: true, number: true, more: 0 },
//   address: { required: true, subgroup: true },
//   tags: { required: true, list: true },
//   foo: 'bar'
// }

// validate está dentro do schema
const result1 = schema.validate({ name: '', age: 5, address: { street: 'Main St', city: '' }, tags: ['hello', '1', '', undefined, null] });
console.log(result1);

// parar no primeiro campo com erro
const result2 = schema.validate({ name: '', age: 5 }, { stopOnFirstError: true });
console.log(result2);

// listas
// const result3 = list(field(required(), string())).validate(['hello', '', 'world']);
// console.log(result3);