import { group, required, string, minLength, number, more, subgroup, field } from '@packages/core';

const schema = group<{ name: string; age: number; address: { street: string; city: string } }>({
    name: field(required(), string(), minLength(2)),
    age:  field(required(), number(), more(0)),
    // subgroup<{ street: string; city: string }>
    address: field(required(), subgroup<{ street: string; city: string }>({
        street: field(required(), string(), minLength(2)),
        city:   field(required(), string(), minLength(2))
    }))
});

// metadata agregado por campo
console.log(schema.metadata);
// {
//   name: { required: true, string: true, minLength: 2 },
//   age:  { required: true, number: true, more: 0 }
// }

// validate está dentro do schema
const result1 = schema.validate({ name: '', age: 5, address: { street: 'Main St', city: '' } });
console.log(result1);

// parar no primeiro campo com erro
const result2 = schema.validate({ name: '', age: 5 }, { stopOnFirstError: true });
console.log(result2);