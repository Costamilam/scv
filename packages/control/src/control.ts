import type { Validator, ValidationError, ValidationResult } from '@packages/validator';
import type {
  Control,
  ControlFilter,
  ControlListener,
  ControlOptions,
  ControlSubscriptions,
  ControlSnapshot,
  FieldControl,
  FieldMetadata,
  RegisterOptions,
  ValidationContext,
} from './types.js';

function clone<T>(value: T, seen = new WeakMap<object, unknown>()): T {
  if (value === null || typeof value !== 'object') return value;
  const cached = seen.get(value);
  if (cached) return cached as T;
  if (value instanceof Date) {
    const copy = new Date(value.getTime());
    seen.set(value, copy);
    return copy as T;
  }
  if (value instanceof RegExp) {
    const copy = new RegExp(value.source, value.flags);
    seen.set(value, copy);
    return copy as T;
  }
  if (value instanceof Map) {
    const copy = new Map();
    seen.set(value, copy);
    for (const [key, entry] of value) copy.set(clone(key, seen), clone(entry, seen));
    return copy as T;
  }
  if (value instanceof Set) {
    const copy = new Set();
    seen.set(value, copy);
    for (const entry of value) copy.add(clone(entry, seen));
    return copy as T;
  }
  if (ArrayBuffer.isView(value)) {
    const buffer = clone(value.buffer, seen);
    const copy = value instanceof DataView
      ? new DataView(buffer, value.byteOffset, value.byteLength)
      : new (value.constructor as new (buffer: ArrayBufferLike, offset: number, length: number) => ArrayBufferView)(
          buffer,
          value.byteOffset,
          (value as unknown as { length: number }).length,
        );
    seen.set(value, copy);
    return copy as T;
  }
  if (value instanceof ArrayBuffer) {
    const copy = value.slice(0);
    seen.set(value, copy);
    return copy as T;
  }
  const copy = Array.isArray(value) ? [] : Object.create(Object.getPrototypeOf(value));
  seen.set(value, copy);
  for (const key of Reflect.ownKeys(value)) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor) continue;
    if ('value' in descriptor) descriptor.value = clone(descriptor.value, seen);
    Object.defineProperty(copy, key, descriptor);
  }
  return copy;
}

function getPath(source: unknown, path: string): unknown {
  if (path === '') return source;
  let current = source;
  for (const segment of path.split('.')) {
    if (current === null || current === undefined) return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

function setPath(source: Record<string, unknown>, path: string, value: unknown): void {
  if (path === '') return;
  const segments = path.split('.');
  let current: Record<string, unknown> = source;
  for (let index = 0; index < segments.length - 1; index++) {
    const segment = segments[index];
    const next = current[segment];
    if (next === null || typeof next !== 'object') {
      current[segment] = {};
    }
    current = current[segment] as Record<string, unknown>;
  }
  current[segments[segments.length - 1]] = value;
}

function deepEqual(left: unknown, right: unknown, seen = new WeakMap<object, object>()): boolean {
  if (Object.is(left, right)) return true;
  if (left === null || right === null || typeof left !== 'object' || typeof right !== 'object') return false;
  if (left instanceof Date || right instanceof Date) return left instanceof Date && right instanceof Date && left.getTime() === right.getTime();
  if (left instanceof RegExp || right instanceof RegExp) return left instanceof RegExp && right instanceof RegExp && left.source === right.source && left.flags === right.flags;
  if (seen.get(left as object) === right) return true;
  seen.set(left as object, right as object);
  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) return false;
    return left.every((item, index) => deepEqual(item, right[index], seen));
  }
  if (left instanceof Map || right instanceof Map) {
    if (!(left instanceof Map) || !(right instanceof Map) || left.size !== right.size) return false;
    for (const [key, item] of left) {
      if (!right.has(key) || !deepEqual(item, right.get(key), seen)) return false;
    }
    return true;
  }
  if (left instanceof Set || right instanceof Set) {
    if (!(left instanceof Set) || !(right instanceof Set) || left.size !== right.size) return false;
    return [...left].every((item) => [...right].some((candidate) => deepEqual(item, candidate, seen)));
  }
  const leftKeys = Reflect.ownKeys(left);
  const rightKeys = Reflect.ownKeys(right);
  if (leftKeys.length !== rightKeys.length) return false;
  return leftKeys.every((key) => rightKeys.includes(key) && deepEqual(
    (left as Record<PropertyKey, unknown>)[key],
    (right as Record<PropertyKey, unknown>)[key],
    seen,
  ));
}

function collectPaths(value: unknown, prefix = ''): string[] {
  if (value === null || typeof value !== 'object' || value instanceof Date) {
    return prefix ? [prefix] : [];
  }
  if (Array.isArray(value)) return prefix ? [prefix] : [];
  const paths: string[] = [];
  for (const key of Object.keys(value as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${key}` : key;
    paths.push(...collectPaths((value as Record<string, unknown>)[key], path));
  }
  return paths;
}

function mergeErrors(errors: ValidationError[]): Record<string, ValidationError[]> {
  const result: Record<string, ValidationError[]> = {};
  for (const error of errors) {
    if (error.field === null) continue;
    (result[error.field] ??= []).push(error);
  }
  return result;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function mergeDeep<T extends Record<string, unknown>>(base: T, override: Record<string, unknown>): T {
  const result = clone(base);
  const mergeInto = (target: Record<string, unknown>, source: Record<string, unknown>) => {
    for (const key of Reflect.ownKeys(source)) {
      const value = source[key as keyof typeof source];
      if (isPlainObject(value) && isPlainObject(target[key as string])) {
        mergeInto(target[key as string] as Record<string, unknown>, value);
      } else {
        target[key as string] = clone(value);
      }
    }
  };
  mergeInto(result as Record<string, unknown>, override);
  return result;
}

function unionKeys(left: unknown, right: unknown): string[] {
  const keys = new Set<string>();
  if (isPlainObject(left)) for (const key of Object.keys(left)) keys.add(key);
  if (isPlainObject(right)) for (const key of Object.keys(right)) keys.add(key);
  return [...keys];
}

function buildBooleanTree(left: unknown, right: unknown, activePaths: Set<string>, prefix = ''): unknown {
  if (Array.isArray(left) || Array.isArray(right)) {
    const length = Math.max(Array.isArray(left) ? left.length : 0, Array.isArray(right) ? right.length : 0);
    return Array.from({ length }, (_, index) => {
      const path = prefix ? `${prefix}.${index}` : String(index);
      const leftItem = Array.isArray(left) ? left[index] : undefined;
      const rightItem = Array.isArray(right) ? right[index] : undefined;
      if (isPlainObject(leftItem) || isPlainObject(rightItem) || Array.isArray(leftItem) || Array.isArray(rightItem)) {
        return buildBooleanTree(leftItem, rightItem, activePaths, path);
      }
      return activePaths.has(path) || activePaths.has(prefix);
    });
  }
  if (isPlainObject(left) || isPlainObject(right)) {
    const result: Record<string, unknown> = {};
    for (const key of unionKeys(left, right)) {
      const path = prefix ? `${prefix}.${key}` : key;
      result[key] = buildBooleanTree(
        isPlainObject(left) ? left[key] : undefined,
        isPlainObject(right) ? right[key] : undefined,
        activePaths,
        path,
      );
    }
    return result;
  }
  return activePaths.has(prefix);
}

function getMetaAtPath(metadata: Record<string, unknown>, path: string): Record<string, unknown> {
  let current = metadata;
  for (const segment of path.split('.')) {
    const fields = current.fields as Record<string, unknown> | undefined;
    if (fields && segment in fields) {
      current = fields[segment] as Record<string, unknown>;
      continue;
    }
    const items = current.items as Record<string, unknown> | undefined;
    if (items && /^\d+$/.test(segment)) {
      current = items;
      continue;
    }
    return {};
  }
  return current;
}

function setMetaAtPath(metadata: Record<string, unknown>, path: string, value: Record<string, unknown>): void {
  const segments = path.split('.').filter((segment) => !/^\d+$/.test(segment));
  if (segments.length === 0) return;
  let current = metadata;
  for (let index = 0; index < segments.length - 1; index++) {
    const fields = (current.fields ??= {}) as Record<string, unknown>;
    const segment = segments[index];
    fields[segment] ??= {};
    current = fields[segment] as Record<string, unknown>;
  }
  const fields = (current.fields ??= {}) as Record<string, unknown>;
  const last = segments[segments.length - 1];
  fields[last] = mergeDeep((fields[last] as Record<string, unknown>) ?? {}, value);
}

function resetMetaAtPath(metadata: Record<string, unknown>, path: string): void {
  const segments = path.split('.').filter((segment) => !/^\d+$/.test(segment));
  if (segments.length === 0) return;
  let current = metadata;
  for (let index = 0; index < segments.length - 1; index++) {
    const fields = current.fields as Record<string, unknown> | undefined;
    if (!fields?.[segments[index]]) return;
    current = fields[segments[index]] as Record<string, unknown>;
  }
  const fields = current.fields as Record<string, unknown> | undefined;
  if (fields) delete fields[segments[segments.length - 1]];
}

function eventPath(event: unknown, options?: RegisterOptions): string | null {
  const target = (event as { target?: unknown } | null)?.target as
    | { name?: string }
    | undefined;
  return options?.path ?? target?.name ?? options?.name ?? null;
}

function eventValue(event: unknown): unknown {
  const target = (event as { target?: unknown } | null)?.target as {
    type?: string;
    name?: string;
    value?: unknown;
    checked?: boolean;
    files?: unknown;
    multiple?: boolean;
    options?: ArrayLike<{ selected: boolean; value: unknown }>;
  } | undefined;
  if (!target) return undefined;
  if (target.type === 'checkbox') return target.checked ?? false;
  if (target.type === 'radio') return target.checked ? target.value : undefined;
  if (target.type === 'file') return target.files;
  if (target.multiple && target.options) {
    return Array.from(target.options)
      .filter((option) => option.selected)
      .map((option) => option.value);
  }
  return target.value;
}

function elementPath(element: unknown, options?: RegisterOptions): string | null {
  const namedElement = element as { name?: string } | null;
  return options?.path ?? options?.name ?? namedElement?.name ?? null;
}

function elementValue(element: unknown): unknown {
  const target = element as {
    type?: string;
    value?: unknown;
    checked?: boolean;
    files?: unknown;
    multiple?: boolean;
    options?: ArrayLike<{ selected: boolean; value: unknown }>;
  } | null;
  if (!target) return undefined;
  if (target.type === 'checkbox') return target.checked ?? false;
  if (target.type === 'radio') return target.checked ? target.value : undefined;
  if (target.type === 'file') return target.files;
  if (target.multiple && target.options) {
    return Array.from(target.options)
      .filter((option) => option.selected)
      .map((option) => option.value);
  }
  return target.value;
}

export function form<T extends Record<string, unknown>>(
  options: ControlOptions<T>,
): Control<T> {
  let initialValues = clone(options.initialValues ?? ({} as T));
  let values = clone(initialValues);
  let context = clone(options.context ?? {});
  let controlMetaOverrides = clone(options.meta ?? {});
  let errors: ValidationError[] = [];
  let touchedFields = new Set<string>();
  let validating = false;
  let submitting = false;
  let submitted = false;
  let submitCount = 0;
  let revision = 0;
  let destroyed = false;
  const subscriptions = new Set<{
    filter?: keyof ControlSnapshot<T>;
    listener: ControlListener<T>;
  }>();

  const schema: Validator = options.schema;
  const schemaMeta = clone(schema.meta);

  const getChangedFields = (): Set<string> => {
    const paths = new Set([...collectPaths(initialValues), ...collectPaths(values)]);
    const changed = new Set<string>();
    for (const path of paths) {
      if (!deepEqual(getPath(initialValues, path), getPath(values, path))) changed.add(path);
    }
    return changed;
  };

  const getMeta = (): Record<string, unknown> =>
    mergeDeep(schemaMeta as Record<string, unknown>, controlMetaOverrides);

  const snapshot = (): ControlSnapshot<T> => {
    const changedFields = getChangedFields();
    return {
      values: clone(values),
      initialValues: clone(initialValues),
      context: clone(context),
      meta: clone(getMeta()),
      schemaMeta: clone(schemaMeta),
      errors: clone(errors),
      touched: buildBooleanTree(initialValues, values, touchedFields) as unknown as ControlSnapshot<T>['touched'],
      dirty: buildBooleanTree(initialValues, values, changedFields) as unknown as ControlSnapshot<T>['dirty'],
      changed: buildBooleanTree(initialValues, values, changedFields) as unknown as ControlSnapshot<T>['changed'],
      submitted,
      submitCount,
      submitting,
      validating,
      isDirty: changedFields.size > 0,
      isValid: errors.length === 0,
      isValidating: validating,
      isSubmitting: submitting,
    };
  };

  let previousSnapshot = snapshot();
  const notify = () => {
    if (destroyed) return;
    const current = snapshot();
    for (const subscription of subscriptions) {
      if (!subscription.filter) {
        subscription.listener(current);
      } else if (!deepEqual(previousSnapshot[subscription.filter], current[subscription.filter])) {
        subscription.listener(current);
      }
    }
    previousSnapshot = current;
  };

  const runValidation = async (): Promise<ValidationResult<T>> => {
    const currentRevision = ++revision;
    validating = true;
    notify();
    try {
      const result = await schema.validate(clone(values) as T, {
        context,
        stopOnFirstError: options.stopOnFirstError,
      });
      if (currentRevision !== revision || destroyed) {
        return result as ValidationResult<T>;
      }
      values = clone(result.value as T);
      errors = clone(result.errors);
      validating = false;
      notify();
      return result as ValidationResult<T>;
    } catch (error) {
      if (currentRevision === revision) {
        validating = false;
        notify();
      }
      throw error;
    }
  };

  const setValue = (path: string, value: unknown): Promise<ValidationResult<T>> | void => {
    setPath(values as Record<string, unknown>, path, clone(value));
    notify();
    if (options.validateOnChange !== false) return runValidation();
  };

  const setValues = (nextValues: Partial<T>): Promise<ValidationResult<T>> | void => {
    values = clone({ ...values, ...nextValues });
    notify();
    if (options.validateOnChange !== false) return runValidation();
  };

  const setContext = (nextContext: ValidationContext): Promise<ValidationResult<T>> | void => {
    context = clone(nextContext);
    notify();
    if (options.validateOnChange !== false) return runValidation();
  };

  const validateField = async (path: string): Promise<ValidationResult<T>> => {
    const parentSegments = path.split('.').slice(0, -1);
    let parent: unknown = values;
    for (const segment of parentSegments) parent = getPath(parent, segment);
    const parentObject = (parent && typeof parent === 'object' ? parent : {}) as Record<string, unknown>;
    const fieldName = path.split('.').at(-1) ?? path;
    const value = getPath(values, path);
    const result = await schema.validate(fieldName, value, parentObject, {
      context,
      stopOnFirstError: options.stopOnFirstError,
    });

    const fieldErrors = result.isValid
      ? []
      : result.errors.filter((error) => error.field !== null && (
        error.field === fieldName || error.field.startsWith(`${fieldName}.`) || error.field === path
      ));
    errors = [
      ...errors.filter((error) => error.field === null || (
        error.field !== fieldName && error.field !== path &&
        !error.field.startsWith(`${path}.`) && !error.field.startsWith(`${fieldName}.`)
      )),
      ...fieldErrors,
    ];
    notify();
    return result as ValidationResult<T>;
  };

  const getErrors = (path?: string): ValidationError[] => {
    if (!path) return clone(errors);
    return clone(errors.filter((error) =>
      error.field !== null && (
        error.field === path || error.field.startsWith(`${path}.`) || path.startsWith(`${error.field}.`)
      ),
    ));
  };

  const getError = (path: string): ValidationError | null =>
    getErrors(path)[0] ?? null;

  const getField = (path: string): FieldControl => {
    const currentSnapshot = snapshot();
    const fieldErrors = getErrors(path);
    const changed = getChangedFields();
    const fieldMeta = getMetaAtPath(currentSnapshot.meta as Record<string, unknown>, path);

    return {
      path,
      value: getPath(values, path),
      initialValue: getPath(initialValues, path),
      touched: touchedFields.has(path),
      dirty: changed.has(path),
      changed: changed.has(path),
      errors: fieldErrors,
      error: fieldErrors[0] ?? null,
      meta: clone(fieldMeta) as FieldMetadata,
      isValid: fieldErrors.length === 0,
      setValue: (value) => setValue(path, value),
      touch: () => {
        touchedFields.add(path);
        notify();
      },
      blur: () => {
        touchedFields.add(path);
        notify();
        return options.validateOnBlur !== false ? validateField(path) : undefined;
      },
      validate: () => validateField(path),
      getError: () => getError(path),
      setMeta: (meta) => {
        setMetaAtPath(controlMetaOverrides, path, meta);
        notify();
      },
      resetMeta: () => {
        resetMetaAtPath(controlMetaOverrides, path);
        notify();
      },
    };
  };

  const setMeta = (meta: FieldMetadata) => {
    controlMetaOverrides = mergeDeep(controlMetaOverrides, meta);
    notify();
  };

  const resetMeta = () => {
    controlMetaOverrides = {};
    notify();
  };

  const control: Control<T> = {
    getSnapshot: snapshot,
    subscribe(
      filterOrListener: ControlFilter | ControlListener<T> | ControlSubscriptions<T>,
      maybeListener?: ControlListener<T>,
    ) {
      const registrations: Array<{ filter?: ControlFilter; listener: ControlListener<T> }> = [];

      if (typeof filterOrListener === 'function') {
        registrations.push({ listener: filterOrListener });
      } else if (typeof maybeListener === 'function') {
        registrations.push({ filter: filterOrListener as ControlFilter, listener: maybeListener });
      } else {
        for (const [filter, listener] of Object.entries(filterOrListener) as [ControlFilter, ControlListener<T>][]) {
          registrations.push({ filter, listener });
        }
      }

      for (const registration of registrations) {
        subscriptions.add(registration);
        registration.listener(snapshot());
      }

      return () => {
        for (const registration of registrations) subscriptions.delete(registration);
      };
    },
    setValue,
    setValues,
    setContext,
    getValue(path) {
      return getPath(values, path);
    },
    getError,
    getErrors,
    getField,
    getMeta,
    setMeta,
    resetMeta,
    touch(path) {
      touchedFields.add(path);
      notify();
    },
    blur(path) {
      touchedFields.add(path);
      notify();
      if (options.validateOnBlur !== false) return validateField(path);
    },
    validateField,
    validate: runValidation,
    async reset(nextValues?: T) {
      const resetValues = clone(nextValues ?? initialValues);
      if (nextValues) initialValues = clone(nextValues);
      values = clone(resetValues);
      context = clone(options.context ?? {});
      errors = [];
      touchedFields = new Set();
      submitted = false;
      submitCount = 0;
      submitting = false;
      validating = false;
      revision++;
      notify();
      if (options.validateOnMount) return runValidation();
      return { isValid: true, errors: [], value: clone(resetValues) } as ValidationResult<T>;
    },
    async submit(onSubmit) {
      submitted = true;
      submitCount++;
      for (const path of [...collectPaths(initialValues), ...collectPaths(values)]) touchedFields.add(path);
      submitting = true;
      notify();
      const result = await runValidation();
      submitting = false;
      notify();

      if (result.isValid) {
        const handler = onSubmit
          ? (submitValues: T) => onSubmit(submitValues, control)
          : options.onSubmit;
        if (handler) await handler(values, control);
      }

      return {
        submitted: true,
        valid: result.isValid,
        values: clone(values),
        errors: clone(result.errors),
      };
    },
    destroy() {
      destroyed = true;
      subscriptions.clear();
      revision++;
    },
    handlers: {
      change(event) {
        const path = eventPath(event);
        if (!path) return;
        return setValue(path, eventValue(event));
      },
      focus(event) {
        const path = eventPath(event);
        if (path) touchedFields.add(path);
        notify();
      },
      blur(event) {
        const path = eventPath(event);
        if (!path) return;
        touchedFields.add(path);
        notify();
        if (options.validateOnBlur !== false) return validateField(path);
      },
    },
    register(element, optionsForField) {
      const path = elementPath(element, optionsForField);
      if (!path) return () => undefined;

      const target = element as {
        addEventListener?: (type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) => void;
        removeEventListener?: (type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) => void;
      } | null;
      if (!target?.addEventListener || !target.removeEventListener) return () => undefined;

      const addListener = target.addEventListener;
      const removeListener = target.removeEventListener;

      const focusListener = (event: Event) => control.handlers.focus(event);
      const changeListener = (event: Event) => {
        if (optionsForField?.path ?? optionsForField?.name) {
          const value = elementValue(element);
          setValue(path, value);
        } else {
          void control.handlers.change(event);
        }
      };
      const blurListener = (event: Event) => {
        touchedFields.add(path);
        notify();
        if (options.validateOnBlur !== false) void validateField(path);
      };

      addListener('focus', focusListener);
      addListener('change', changeListener);
      addListener('input', changeListener);
      addListener('blur', blurListener);

      return () => {
        removeListener('focus', focusListener);
        removeListener('change', changeListener);
        removeListener('input', changeListener);
        removeListener('blur', blurListener);
      };
    },
  };

  if (options.validateOnMount) {
    void runValidation();
  }

  return control;
}
