import { Validator } from '../validator.js';
import type { FieldMetadata, FieldValidator, FieldValidatorGroup, TransformMode } from '../types.js';

export type WhenCondition =
  | ((value: unknown, data: Record<string, unknown>) => boolean)
  | Record<string, unknown | ((value: unknown, data: Record<string, unknown>) => boolean)>;

export type ConditionalBranch =
  | Validator
  | FieldValidator<unknown>
  | FieldValidator<unknown>[]
  | { mode: 'merge' | 'replace'; validators: FieldValidator<unknown>[] }
  | null
  | undefined;

function asValidator(branch: ConditionalBranch): Validator | null {
  if (branch == null) return null;
  if (branch instanceof Validator) return branch;

  if (Array.isArray(branch)) {
    return field(...branch);
  }

  if ('mode' in branch && Array.isArray(branch.validators)) {
    return field(...branch.validators);
  }

  return field(branch as FieldValidator<unknown>);
}

function matchesCondition(
  condition: WhenCondition,
  value: unknown,
  data: Record<string, unknown>,
): boolean {
  if (typeof condition === 'function') {
    return condition(value, data);
  }

  for (const key in condition) {
    const expected = condition[key];
    const actual = data[key];
    const result = typeof expected === 'function' ? expected(actual, data) : actual === expected;
    if (!result) return false;
  }

  return true;
}

export function merge(...validators: FieldValidator<unknown>[]): { mode: 'merge'; validators: FieldValidator<unknown>[] } {
  return { mode: 'merge', validators };
}

export function replace(...validators: FieldValidator<unknown>[]): { mode: 'replace'; validators: FieldValidator<unknown>[] } {
  return { mode: 'replace', validators };
}

/**
 * Conditionally applies a validation branch based on another field or on the value itself.
 *
 * @example
 * field(
 *   when({ role: 'admin' }, field(required(), string()), field(string(), minLength(3)))
 * )
 *
 * field(
 *   when((value) => value === 'vip', merge(required(), minLength(10)))
 * )
 */
export function when(
  condition: WhenCondition,
  ifTrue: ConditionalBranch,
  ifFalse?: ConditionalBranch,
): FieldValidator<unknown> {
  const trueBranch = asValidator(ifTrue);
  const falseBranch = asValidator(ifFalse ?? null);

  return {
    metadata: { when: true },
    validate(fieldName, value, data) {
      const matches = matchesCondition(condition, value, data);
      const branch = matches ? trueBranch : falseBranch;
      if (!branch) return null;
      return branch._runRules(fieldName, value, data);
    },
  };
}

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

export function minSize(min: number, message?: string): FieldValidator<unknown> {
  return {
    metadata: { minSize: min },
    validate(field, value) {
      if (!Array.isArray(value) || value.length < min) {
        return {
          field,
          rule: 'minSize',
          message: message ?? `${field} must have at least ${min} item(s)`,
        };
      }
      return null;
    },
  };
}

export function maxSize(max: number, message?: string): FieldValidator<unknown> {
  return {
    metadata: { maxSize: max },
    validate(field, value) {
      if (!Array.isArray(value) || value.length > max) {
        return {
          field,
          rule: 'maxSize',
          message: message ?? `${field} must have at most ${max} item(s)`,
        };
      }
      return null;
    },
  };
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

export function transform<T = unknown>(
  fn: (value: T, data: Record<string, unknown>) => T,
  mode: TransformMode = 'before',
): FieldValidator<T> {
  return {
    metadata: { transform: mode },
    transform: fn,
    transformMode: mode,
    validate() {
      return null;
    },
  };
}

export function trim(): FieldValidator<string> {
  return transform<string>((value) => (typeof value === 'string' ? value.trim() : value), 'before');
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
