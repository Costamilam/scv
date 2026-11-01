export type ValidationError = {
  field: string;
  rule: string;
  message: string;
};

export type ValidationResult = {
  valid: boolean;
  errors: ValidationError[];
};

export type ValidateOptions = {
  /** Stop validating remaining fields after the first field that produces an error. */
  stopOnFirstError?: boolean;
};

export type FieldMetadata = Record<string, unknown>;

export type TransformMode = 'before' | 'after';

export type FieldValidator<T = unknown> = {
  metadata?: FieldMetadata;
  transform?: (value: T, data: Record<string, unknown>) => T;
  transformMode?: TransformMode;
  /**
   * @param data - The full parent object being validated. Use for cross-field validation.
   */
  validate(
    field: string,
    value: T,
    data: Record<string, unknown>,
  ): ValidationError | ValidationError[] | null;
};

export type FieldValidatorGroup<T = unknown> = FieldValidator<T>[];

/** Input shape passed to `group()` — maps each field to its validator list. */
export type GroupFields<T extends Record<string, unknown>> = {
  [K in keyof T]?: FieldValidatorGroup<T[K]>;
};

/** Schema object returned by `group()`. */
export type Schema<T extends Record<string, unknown>> = {
  metadata: { [K in keyof T]?: FieldMetadata };
  validate<D = T>(data: D, options?: ValidateOptions): ValidationResult;
};

export type InferSchemaType<S> = S extends Schema<infer T> ? T : never;
