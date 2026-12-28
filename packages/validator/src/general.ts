import { Validator } from './validator';
import type {
  FieldMetadata,
  FieldValidator,
  FieldValidatorGroup,
  TransformMode,
  TransformRule,
  Rule,
  ValidationContext,
} from './types';
import { displayFieldName } from './utils/value';

export type WhenCondition =
  | ((
    value: unknown,
    data: Record<string, unknown>,
    context: ValidationContext,
  ) => boolean | Promise<boolean>)
  | Record<
    string,
    | unknown
    | ((
      value: unknown,
      data: Record<string, unknown>,
      context: ValidationContext,
    ) => boolean | Promise<boolean>)
  >;

export type ConditionalBranch = FieldValidator | FieldValidator[] | null | undefined;

function branchRules(branch: ConditionalBranch): FieldValidator[] {
  const entries = branch == null ? [] : Array.isArray(branch) ? [...branch] : [branch];

  if (
    entries.some(rule =>
      rule instanceof Validator || rule.transform || typeof rule.validate !== 'function'
    )
  )
    throw new TypeError('when branches accept validation rules only');

  return entries;
}

async function matchesCondition(
  condition: WhenCondition,
  value: unknown,
  data: Record<string, unknown>,
  context: ValidationContext,
): Promise<boolean> {
  if (typeof condition === 'function')
    return await condition(value, data, context);

  for (const key in condition) {
    const expected = condition[key];
    const actual = data[key];

    const result = typeof expected === 'function'
      ? await expected(actual, data, context)
      : actual === expected;

    if (!result)
      return false;
  }

  return true;
}

export function when(
  condition: WhenCondition,
  ifTrue: ConditionalBranch,
  ifFalse?: ConditionalBranch,
): FieldValidator<unknown> {
  const trueBranch = branchRules(ifTrue);
  const falseBranch = branchRules(ifFalse);

  return {
    metadata: { when: true },
    async validate(fieldName, value, data, context) {
      const matches = await matchesCondition(condition, value, data, context);
      const errors = [];

      for (const rule of matches ? trueBranch : falseBranch) {
        const error = await rule.validate(fieldName, value, data, context);

        if (error)
          errors.push(...Array.isArray(error) ? error : [error]);

        if (errors.length && context.stopOnFirstError)
          break;
      }

      return errors.length ? errors : null;
    },
  };
}

/**
 * Creates a field validator from a list of rules.
 * Replaces the array syntax `[required(), string()]`.
 *
 * @example
 * field(required(), string(), string.min(2))
 * field(required(), meta({ label: 'Age' }))
 */
export function field(...validators: (Rule | Validator)[]): Validator {
  return new Validator(validators);
}

/**
 * Adds metadata to a field without creating a validation rule.
 * Used inside `field()` to attach UI or schema hints.
 *
 * @example
 * field(string(), meta({ label: 'Full Name', placeholder: 'Enter your name' }))
 */
export function meta(metadata: FieldMetadata): FieldValidator<unknown> {
  return {
    metadata,
    async validate() {
      return null;
    },
  };
}

export function transform<TInput = unknown, TOutput = unknown>(
  fn: (value: TInput, context: ValidationContext) => TOutput,
  metadataOrMode?: FieldMetadata | TransformMode,
  mode?: TransformMode,
): TransformRule<TInput> {
  const metadata = typeof metadataOrMode === 'object' ? metadataOrMode : undefined;

  const metadataMode = metadata
    ? Object.values(metadata).find((value): value is TransformMode =>
      value === 'before' || value === 'after'
    )
    : undefined;

  const transformMode = mode
    ?? (typeof metadataOrMode === 'string' ? metadataOrMode : metadataMode)
    ?? 'before';

  return {
    ...(metadata ? { metadata } : {}),
    transform: fn,
    transformMode,
  };
}

export function required(message?: string): FieldValidator<unknown> {
  return {
    metadata: { required: true },
    async validate(field, value) {
      if (value === null || value === undefined || value === '')
        return { field, rule: 'required', message: message ?? `${displayFieldName(field)} is required` };

      return null;
    },
  };
}

export function oneOf<T>(
  values:
    | T[]
    | ((
      value: unknown,
      data: Record<string, unknown>,
      context: ValidationContext,
    ) => T[] | Promise<T[]>),
  message?: string,
): FieldValidator<unknown> {
  return {
    metadata: { oneOf: Array.isArray(values) ? values : 'dynamic' },
    async validate(field, value, data, context) {
      const fieldLabel = displayFieldName(field);

      const allowedValues = typeof values === 'function'
        ? await values(value, data, context)
        : values;

      if (!allowedValues.includes(value as T)) {
        return {
          field,
          rule: 'oneOf',
          message: message ?? `${fieldLabel} must be one of: ${allowedValues.join(', ')}`,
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
  fn: (
    value: unknown,
    data: TData,
    context: ValidationContext,
  ) => boolean | string | null | undefined | Promise<boolean | string | null | undefined>,
  message?: string,
): FieldValidator<unknown> {
  return {
    metadata: { test: true },
    async validate(field, value, data, context) {
      const fieldLabel = displayFieldName(field);
      const result = await fn(value, data as TData, context);

      if (result === true || result === null || result === undefined)
        return null;

      if (typeof result === 'string')
        return { field, rule: 'test', message: result };

      // result === false
      return { field, rule: 'test', message: message ?? `${fieldLabel} is invalid` };
    },
  };
}
