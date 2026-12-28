import { field, group, meta, required, string } from '@packages/validator';

/**
 * Group demos show object schemas, nested groups, schema metadata, explicit
 * omission, schema-based truncation, and validating one path asynchronously.
 */
export async function runDemo(): Promise<void> {
  // group maps object properties to field validators and can contain nested groups.
  const person = group({
    name: field(meta({ label: 'Name' }), required(), string(), string.min(2)),
    address: field(group({
      city: field(required(), string()),
    })),
  });

  const nestedResult = await person.validate({ name: 'Ada', address: { city: 'London' } });

  console.log(nestedResult);

  // Expected: { isValid: true, errors: [], value: { name: 'Ada', address: { city: 'London' } } }

  // group.omit hides only the explicitly named property; unrelated extra fields remain.
  const hiddenSecret = field(group.omit('secret'), group({ name: field(string()) }));
  const omitResult = await hiddenSecret.validate({ name: 'Ada', secret: 'private', note: 'keep me' });

  console.log(omitResult.value);

  // Expected: { name: 'Ada', note: 'keep me' }

  // group.truncate keeps only keys declared in the adjacent group schema.
  const strictGroup = field(group.truncate(), group({ name: field(string()), age: field() }));
  const truncateResult = await strictGroup.validate({ name: 'Ada', age: 36, debug: true });

  console.log(truncateResult.value);

  // Expected: { name: 'Ada', age: 36 }

  // validateAt checks one nested path and still returns the copied, transformed root value.
  const pathResult = await person.validateAt(
    'address.city',
    {
      name: 'Ada',
      address: { city: 'London' },
    },
  );

  console.log(pathResult);
  // Expected: { isValid: true, errors: [], value: { name: 'Ada', address: { city: 'London' } } }
}
