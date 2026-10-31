import { Validator } from '../validator.js';
import type { FieldMetadata, FieldValidator, FieldValidatorGroup } from '../types.js';

/**
 * Creates a field validator from a list of rules.
 * Replaces the array syntax `[required(), string()]`.
 *
 * @example
 * field(required(), string(), minLength(2))
 * field(required(), number(), min(0)).metadata({ label: 'Age' })
 */
export function field(...validators: FieldValidator<unknown>[]): Validator {
  return new Validator(validators);
}

/**
 * Adds metadata to a field without creating a validation rule.
 * Used inside `field()` to attach UI or schema hints.
 *
 * @example
 * field(string(), metadata({ label: 'Full Name', placeholder: 'Enter your name' }))
 */
export function metadata(meta: FieldMetadata): FieldValidator<unknown> {
  return {
    metadata: meta,
    validate() {
      return null;
    },
  };
}

export function required(message?: string): FieldValidator<unknown> {
  return {
    metadata: { required: true },
    validate(field, value) {
      if (value === null || value === undefined || value === '') {
        return { field, rule: 'required', message: message ?? `${field} is required` };
      }
      return null;
    },
  };
}

export function oneOf<T>(values: T[], message?: string): FieldValidator<unknown> {
  return {
    metadata: { oneOf: values },
    validate(field, value) {
      if (!values.includes(value as T)) {
        return {
          field,
          rule: 'oneOf',
          message: message ?? `${field} must be one of: ${values.join(', ')}`,
        };
      }
      return null;
    },
  };
}

/** Combine multiple validators into a typed field validator group. */
export function rules<T = unknown>(...validators: FieldValidator<T>[]): FieldValidatorGroup<T> {
  return validators;
}

/**
 * Custom validation via a test function.
 *
 * The callback receives `(value, data)` where `data` is the full parent object —
 * useful for cross-field validation.
 *
 * Return values:
 * - `true` or `null` / `undefined` → valid
 * - `false` → invalid, uses the `message` parameter
 * - a `string` → invalid, uses that string as the error message
 *
 * @example
 * // simple check
 * test(value => (value as string).startsWith('A'), 'Must start with A')
 *
 * // cross-field check
 * test<{ password: string }>((value, data) => {
 *   if (value !== data.password) return 'Passwords do not match';
 * })
 */
export function test<TData extends Record<string, unknown> = Record<string, unknown>>(
  fn: (value: unknown, data: TData) => boolean | string | null | undefined,
  message?: string,
): FieldValidator<unknown> {
  return {
    metadata: { test: true },
    validate(field, value, data) {
      const result = fn(value, data as TData);
      if (result === true || result === null || result === undefined) return null;
      if (typeof result === 'string') {
        return { field, rule: 'test', message: result };
      }
      // result === false
      return { field, rule: 'test', message: message ?? `${field} is invalid` };
    },
  };
}
