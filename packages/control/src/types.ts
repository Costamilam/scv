import type {
  ExternalContext,
  FieldMetadata,
  ValidateOptions,
  ValidationContext,
  ValidationError,
  ValidationResult,
  Schema,
} from '@packages/validator';

export type ControlPath = string;

export type BooleanTree = boolean | BooleanTree[] | { [key: string]: BooleanTree };

export type ValidationStatus = 'unvalidated' | 'validating' | 'valid' | 'invalid';

export type ErrorSource = { source: 'mount' | 'change' | 'blur'; path?: string };

export type ControlOptions<T extends Record<string, unknown>, Output = unknown> = {
  schema: Schema<Output>;
  initialValues?: T;
  context?: ExternalContext;
  meta?: FieldMetadata;
  validateOnChange?: boolean;
  validateOnBlur?: boolean;
  validateOnMount?: boolean;
  stopOnFirstError?: boolean;
  onSubmit?: (values: Output, control: Control<T, Output>) => void | Promise<void>;
  onError?: (error: unknown, source: ErrorSource) => void;
};

export type ControlSnapshot<T extends Record<string, unknown>> = {
  values: T;
  initialValues: T;
  context: ExternalContext;
  meta: FieldMetadata;
  schemaMeta: FieldMetadata;
  errors: ValidationError[];
  visibleErrors: ValidationError[];
  validationStatus: ValidationStatus;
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

export type ControlSubmitResult<Output = unknown> =
  | { status: 'submitted'; values: Output }
  | { status: 'invalid'; errors: ValidationError[] }
  | { status: 'cancelled'; reason: 'changed' | 'reset' | 'destroyed' | 'superseded' };

export type ControlListener<T extends Record<string, unknown>> = (
  snapshot: ControlSnapshot<T>,
) => void;

export type ControlFilter = keyof ControlSnapshot<Record<string, unknown>>;

export type ControlSubscriptions<T extends Record<string, unknown>> = Partial<
  {
    [K in ControlFilter]: (snapshot: ControlSnapshot<T>) => void;
  }
>;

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

export type FieldControl<T = unknown, Output = unknown> =
  & FieldSnapshot<T>
  & {
    setValue(value: unknown): Promise<ValidationResult<Output>> | void;
    touch(): void;
    blur(): Promise<ValidationResult<Output>> | void;
    validate(): Promise<ValidationResult<Output>>;
    getError(): ValidationError | null;
    setMeta(meta: FieldMetadata): void;
    resetMeta(): void;
  };

export type RegisterOptions = {
  path?: string;
  name?: string;
};

export type ControlHandlers<Output = unknown> = {
  change(event: unknown): Promise<ValidationResult<Output>> | void;
  focus(event: unknown): void;
  blur(event: unknown): Promise<ValidationResult<Output>> | void;
};

export type Control<T extends Record<string, unknown>, Output = unknown> = {
  getSnapshot(): ControlSnapshot<T>;
  subscribe(listener: ControlListener<T>): () => void;
  subscribe(filter: ControlFilter, listener: ControlListener<T>): () => void;
  subscribe(listeners: ControlSubscriptions<T>): () => void;
  setValue(path: ControlPath, value: unknown): Promise<ValidationResult<Output>> | void;
  setValues(values: Partial<T>): Promise<ValidationResult<Output>> | void;
  setContext(context: ExternalContext): Promise<ValidationResult<Output>> | void;
  getValue(path: ControlPath): unknown;
  getError(path: ControlPath): ValidationError | null;
  getErrors(path?: ControlPath): ValidationError[];
  getField(path: ControlPath): FieldControl<unknown, Output>;
  getMeta(): FieldMetadata;
  setMeta(meta: FieldMetadata): void;
  resetMeta(): void;
  touch(path: ControlPath): void;
  blur(path: ControlPath): Promise<ValidationResult<Output>> | void;
  validateField(path: ControlPath): Promise<ValidationResult<Output>>;
  validate(): Promise<ValidationResult<Output>>;
  reset(values?: T): Promise<ValidationResult<Output> | void>;
  submit(onSubmit?: ControlOptions<T, Output>['onSubmit']): Promise<ControlSubmitResult<Output>>;
  destroy(): void;
  handlers: ControlHandlers<Output>;
  register(element: unknown, options?: RegisterOptions): () => void;
};

export type {
  ExternalContext,
  FieldMetadata,
  ValidateOptions,
  ValidationContext,
  ValidationError,
  ValidationResult,
};
