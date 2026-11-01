import { Validator } from '../validator.js';
import type {
  FieldMetadata,
  FieldValidator,
  FieldValidatorGroup,
  TransformMode,
  ValidationContext,
} from '../types.js';

export type WhenCondition =
  | ((value: unknown, data: Record<string, unknown>, context: ValidationContext) => boolean | Promise<boolean>)
  | Record<string, unknown | ((value: unknown, data: Record<string, unknown>, context: ValidationContext) => boolean | Promise<boolean>)>;

export type ConditionalBranch =
  | Validator
  | FieldValidator<any>
  | FieldValidator<any>[]
  | { mode: 'merge' | 'replace'; validators: FieldValidator<any>[] }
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

async function matchesCondition(
  condition: WhenCondition,
  value: unknown,
  data: Record<string, unknown>,
  context: ValidationContext,
): Promise<boolean> {
  if (typeof condition === 'function') {
    return await condition(value, data, context);
  }

  for (const key in condition) {
    const expected = condition[key];
    const actual = data[key];
    const result = typeof expected === 'function' ? await expected(actual, data, context) : actual === expected;
    if (!result) return false;
  }

  return true;
}

export function merge(...validators: FieldValidator<any>[]): { mode: 'merge'; validators: FieldValidator<any>[] } {
  return { mode: 'merge', validators };
}

export function replace(...validators: FieldValidator<any>[]): { mode: 'replace'; validators: FieldValidator<any>[] } {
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
    async validate(fieldName, value, data, context) {
      const validationContext = context?.context ?? {};
      const matches = await matchesCondition(condition, value, data, context ?? {});
      const branch = matches ? trueBranch : falseBranch;
      if (!branch) return null;
      return await branch._runRules(
        fieldName,
        value,
        data,
        undefined,
        true,
        context?.schema ?? branch.meta,
        validationContext,
      );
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
export function field(...validators: (FieldValidator<any> | Validator)[]): Validator {
  const rules = validators.map((validator): FieldValidator<unknown> => {
    if (!(validator instanceof Validator)) return validator;

    return {
      metadata: validator.meta,
      async validate(fieldName, value, data, context) {
        const valueResult = { value };
        const error = await validator._runRules(
          fieldName,
          value,
          data,
          valueResult,
          true,
          context?.schema ?? validator.meta,
          context?.context,
        );
        if (Object.prototype.hasOwnProperty.call(data, fieldName)) {
          data[fieldName] = valueResult.value;
        }
        return error;
      },
    };
  });

  return new Validator(rules);
}

export function minSize(min: number, message?: string): FieldValidator<unknown> {
  return {
    metadata: { minSize: min },
    async validate(field, value) {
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
    async validate(field, value) {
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
    async validate() {
      return null;
    },
  };
}

export function transform<TInput = unknown, TOutput = unknown>(
  fn: (value: TInput, context: ValidationContext) => TOutput,
  metadataOrMode?: FieldMetadata | TransformMode,
  mode?: TransformMode,
): FieldValidator<TInput> {
  const metadata = typeof metadataOrMode === 'object' ? metadataOrMode : undefined;
  const metadataMode = metadata
    ? Object.values(metadata).find((value): value is TransformMode => value === 'before' || value === 'after')
    : undefined;
  const transformMode = mode ?? (typeof metadataOrMode === 'string' ? metadataOrMode : metadataMode) ?? 'before';

  return {
    ...(metadata ? { metadata } : {}),
    transform: fn,
    transformMode,
    async validate() {
      return null;
    },
  };
}

export function trim(): FieldValidator<string> {
  return transform<unknown, unknown>(
    (value) => (typeof value === 'string' ? value.trim() : value),
    { trim: 'before' },
  ) as FieldValidator<string>;
}

export function lowercase(): FieldValidator<unknown> {
  return transform((value) => (typeof value === 'string' ? value.toLowerCase() : value), { lowercase: 'before' });
}

export function uppercase(): FieldValidator<unknown> {
  return transform((value) => (typeof value === 'string' ? value.toUpperCase() : value), { uppercase: 'before' });
}

export function toNumber(): FieldValidator<unknown> {
  return transform((value) => {
    if (typeof value === 'number') return value;
    if (typeof value !== 'string' || value.trim() === '') return value;

    const converted = Number(value);
    return Number.isFinite(converted) ? converted : value;
  }, { toNumber: 'before' });
}

export function toBoolean(): FieldValidator<unknown> {
  return transform((value) => {
    if (typeof value === 'boolean') return value;
    if (value === 1 || value === 0) return value === 1;
    if (typeof value !== 'string') return value;

    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === 'on' || normalized === '1') return true;
    if (normalized === 'false' || normalized === 'off' || normalized === '0') return false;
    return value;
  }, { toBoolean: 'before' });
}

export function omit(...props: string[]): FieldValidator<unknown> {
  return transform((value, context) => {
    if (value === null || typeof value !== 'object' || Array.isArray(value) || value instanceof Date) {
      return value;
    }

    const source = value as Record<string, unknown>;
    const allowedProps = props.length > 0
      ? Object.keys(source).filter((prop) => !props.includes(prop))
      : Object.keys((context.fields as FieldMetadata | undefined) ?? {});
    const result: Record<string, unknown> = {};
    for (const prop of allowedProps) {
      if (Object.prototype.hasOwnProperty.call(source, prop)) result[prop] = source[prop];
    }
    return result;
  }, { omit: 'before' });
}

export function truncate(maxItems?: number): FieldValidator<unknown> {
  if (maxItems !== undefined && (!Number.isInteger(maxItems) || maxItems < 0)) {
    throw new RangeError('maxItems must be a non-negative integer');
  }

  return transform((value, context) => {
    if (!Array.isArray(value)) return value;
    const limit = maxItems ?? context.maxSize;
    return typeof limit === 'number' ? value.slice(0, limit) : value;
  }, { truncate: 'before' });
}

export function required(message?: string): FieldValidator<unknown> {
  return {
    metadata: { required: true },
    async validate(field, value) {
      if (value === null || value === undefined || value === '') {
        return { field, rule: 'required', message: message ?? `${field} is required` };
      }
      return null;
    },
  };
}

export function oneOf<T>(
  values: T[] | ((value: unknown, data: Record<string, unknown>, context: ValidationContext) => T[] | Promise<T[]>),
  message?: string,
): FieldValidator<unknown> {
  return {
    metadata: { oneOf: Array.isArray(values) ? values : 'dynamic' },
    async validate(field, value, data, context) {
      const allowedValues = typeof values === 'function'
        ? await values(value, data, context ?? {})
        : values;
      if (!allowedValues.includes(value as T)) {
        return {
          field,
          rule: 'oneOf',
          message: message ?? `${field} must be one of: ${allowedValues.join(', ')}`,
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
  fn: (value: unknown, data: TData, context: ValidationContext) => boolean | string | null | undefined | Promise<boolean | string | null | undefined>,
  message?: string,
): FieldValidator<unknown> {
  return {
    metadata: { test: true },
    async validate(field, value, data, context) {
      const result = await fn(value, data as TData, context ?? {});
      if (result === true || result === null || result === undefined) return null;
      if (typeof result === 'string') {
        return { field, rule: 'test', message: result };
      }
      // result === false
      return { field, rule: 'test', message: message ?? `${field} is invalid` };
    },
  };
}
