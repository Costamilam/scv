import type { Validator } from './validator';

export type ValidationError = {
  field: string | null;
  rule: string;
  message: string;
};

export type ValidationResult<T = unknown> = {
  isValid: boolean;
  errors: ValidationError[];
  value: T;
};

export type ValidateOptions = {
  /** Stop the validation phase at the first error, without skipping after transforms. */
  stopOnFirstError?: boolean;
  context?: ExternalContext;
};

export type FieldMetadata = Record<string, unknown>;

export type ExternalContext = Record<string, unknown>;

export type ValidationContext = Readonly<{
  field: string | null;
  data: Record<string, unknown>;
  external: Readonly<ExternalContext>;
  metadata: Readonly<FieldMetadata>;
  schema: Readonly<FieldMetadata>;
  root: unknown;
  stopOnFirstError: boolean;
}>;

export type TransformMode = 'before' | 'after';

export type TransformRule<T = unknown> = {
  metadata?: FieldMetadata;
  transform(value: T, context: ValidationContext): unknown;
  transformMode?: TransformMode;
};

export type FieldValidator<T = unknown> = {
  metadata?: FieldMetadata;
  transform?: never;
  /**
   * @param data - The full parent object being validated. Use for cross-field validation.
   */
  validate(
    field: string | null,
    value: T,
    data: Record<string, unknown>,
    context: ValidationContext,
  ): Promise<ValidationError | ValidationError[] | null>;
};

export type FieldValidatorGroup<T = unknown> = FieldValidator<T>[];

export type Rule = FieldValidator | TransformRule;

export type GroupFields<T extends Record<string, unknown>> = {
  [K in keyof T]?: Validator;
};

export type Schema<Output = unknown> = {
  readonly meta: FieldMetadata;
  validate(data: unknown, options?: ValidateOptions): Promise<ValidationResult<Output>>;
  validateAt(path: string, data: unknown, options?: ValidateOptions): Promise<ValidationResult<Output>>;
};

export type InferSchemaType<S> = S extends Schema<infer T> ? T : never;
