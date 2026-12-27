import type {
  FieldMetadata,
  ValidateOptions,
  ValidationContext,
  ValidationError,
  ValidationResult,
  Validator,
} from '@packages/validator';

export type ControlPath = string;

export type BooleanTree = boolean | boolean[] | { [key: string]: BooleanTree };

export type ControlOptions<T extends Record<string, unknown>> = {
  schema: Validator;
  initialValues?: T;
  context?: ValidationContext;
  meta?: FieldMetadata;
  validateOnChange?: boolean;
  validateOnBlur?: boolean;
  validateOnMount?: boolean;
  stopOnFirstError?: boolean;
  onSubmit?: (values: T, control: Control<T>) => void | Promise<void>;
};

export type ControlSnapshot<T extends Record<string, unknown>> = {
  values: T;
  initialValues: T;
  context: ValidationContext;
  meta: FieldMetadata;
  schemaMeta: FieldMetadata;
  errors: ValidationError[];
  touched: BooleanTree;
  dirty: BooleanTree;
  changed: BooleanTree;
  submitted: boolean;
  submitCount: number;
  submitting: boolean;
  validating: boolean;
  isDirty: boolean;
  isValid: boolean;
  isValidating: boolean;
  isSubmitting: boolean;
};

export type ControlSubmitResult<T extends Record<string, unknown>> = {
  submitted: boolean;
  valid: boolean;
  values: T;
  errors: ValidationError[];
};

export type ControlListener<T extends Record<string, unknown>> = (
  snapshot: ControlSnapshot<T>,
) => void;

export type ControlFilter = keyof ControlSnapshot<Record<string, unknown>>;

export type ControlSubscriptions<T extends Record<string, unknown>> = Partial<{
  [K in ControlFilter]: (snapshot: ControlSnapshot<T>) => void;
}>;

export type FieldSnapshot<T = unknown> = {
  path: string;
  value: T;
  initialValue: T;
  touched: boolean;
  dirty: boolean;
  changed: boolean;
  errors: ValidationError[];
  error: ValidationError | null;
  meta: FieldMetadata;
  isValid: boolean;
};

export type FieldControl<T = unknown> = FieldSnapshot<T> & {
  setValue(value: unknown): Promise<ValidationResult<Record<string, unknown>>> | void;
  touch(): void;
  blur(): Promise<ValidationResult<Record<string, unknown>>> | void;
  validate(): Promise<ValidationResult<Record<string, unknown>>>;
  getError(): ValidationError | null;
  setMeta(meta: FieldMetadata): void;
  resetMeta(): void;
};

export type RegisterOptions = {
  path?: string;
  name?: string;
};

export type ControlHandlers = {
  change(event: unknown): Promise<ValidationResult<Record<string, unknown>>> | void;
  focus(event: unknown): void;
  blur(event: unknown): Promise<ValidationResult<Record<string, unknown>>> | void;
};

export type Control<T extends Record<string, unknown>> = {
  getSnapshot(): ControlSnapshot<T>;
  subscribe(listener: ControlListener<T>): () => void;
  subscribe(filter: ControlFilter, listener: ControlListener<T>): () => void;
  subscribe(listeners: ControlSubscriptions<T>): () => void;
  setValue(path: ControlPath, value: unknown): Promise<ValidationResult<T>> | void;
  setValues(values: Partial<T>): Promise<ValidationResult<T>> | void;
  setContext(context: ValidationContext): Promise<ValidationResult<T>> | void;
  getValue(path: ControlPath): unknown;
  getError(path: ControlPath): ValidationError | null;
  getErrors(path?: ControlPath): ValidationError[];
  getField(path: ControlPath): FieldControl;
  getMeta(): FieldMetadata;
  setMeta(meta: FieldMetadata): void;
  resetMeta(): void;
  touch(path: ControlPath): void;
  blur(path: ControlPath): Promise<ValidationResult<T>> | void;
  validateField(path: ControlPath): Promise<ValidationResult<T>>;
  validate(): Promise<ValidationResult<T>>;
  reset(values?: T): Promise<ValidationResult<T>>;
  submit(onSubmit?: (values: T, control: Control<T>) => void | Promise<void>): Promise<ControlSubmitResult<T>>;
  destroy(): void;
  handlers: ControlHandlers;
  register(element: unknown, options?: RegisterOptions): () => void;
};

export type { FieldMetadata, ValidateOptions, ValidationContext, ValidationError, ValidationResult };
