// import { group, required, string, minLength, number, more, subgroup, InferSchemaType } from '@packages/core';

// const schema = group<{ name: string; age: number; address: { street: string; city: string } }>({
//     name: [required(), string(), minLength(2)],
//     age:  [required(), number(), more(0)],
//     address: [required(), subgroup<{ street: string; city: string }>({
//         street: [required(), string(), minLength(2)],
//         city:   [required(), string(), minLength(2)]
//     })]
// });

// // metadata agregado por campo
// console.log(schema.metadata);
// // {
// //   name: { required: true, string: true, minLength: 2 },
// //   age:  { required: true, number: true, more: 0 }
// // }

// // validate está dentro do schema
// const result1 = schema.validate<InferSchemaType<typeof schema>>({ name: '', age: 5, address: { street: 'Main St', city: '' } });
// console.log(result1);

// // parar no primeiro campo com erro
// const result2 = schema.validate({ name: '', age: 5 }, { stopOnFirstError: true });
// console.log(result2);

// // metadata agregado por campo
// console.log(schema.meta);
// // {
// //   name: { required: true, string: true, minLength: 2 },
// //   age: { required: true, number: true, more: 0 },
// //   address: { required: true, subgroup: true },
// //   tags: { required: true, list: true }
// // }
// schema.metadata({ foo: 'bar' });
// console.log(schema.meta);
// // {
// //   name: { required: true, string: true, minLength: 2 },
// //   age: { required: true, number: true, more: 0 },
// //   address: { required: true, subgroup: true },
// //   tags: { required: true, list: true },
// //   foo: 'bar'
// // }
