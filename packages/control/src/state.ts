import {
  cloneValue,
  collectPaths,
  containsPath,
  deepEqual,
  getPath,
  isPlainObject,
  mergeDeep,
} from '@packages/utils';
import type {
  BooleanTree,
  ControlOptions,
  ControlSnapshot,
  FieldMetadata,
  ValidationError,
  ValidationStatus,
} from './types';

export function createState<T extends Record<string, unknown>, Output>(
  options: ControlOptions<T, Output>,
) {
  const initialValues = cloneValue(options.initialValues ?? ({} as T));

  return {
    initialValues,
    values: cloneValue(initialValues),
    context: cloneValue(options.context ?? {}),
    schemaMeta: cloneValue(options.schema.meta),
    overrides: cloneValue(options.meta ?? {}),
    errors: new Array<ValidationError>(),
    touched: new Set<string>(),
    status: 'unvalidated' as ValidationStatus,
    submitting: new Set<number>(),
    submitCount: 0,
    revision: 0,
    resetId: 0,
    destroyed: false,
  };
}

export type State<T extends Record<string, unknown>> = ReturnType<typeof createState<T, unknown>>;

export function getMeta(state: { schemaMeta: FieldMetadata; overrides: FieldMetadata }) {
  return mergeDeep(state.schemaMeta, state.overrides);
}

export function fieldPaths<T extends Record<string, unknown>>(state: State<T>) {
  return new Set([...collectPaths(state.initialValues), ...collectPaths(state.values)]);
}

function booleanTree(left: unknown, right: unknown, active: Set<string>, path = ''): BooleanTree {
  if (Array.isArray(left) || Array.isArray(right)) {
    const a = Array.isArray(left) ? left : [];
    const b = Array.isArray(right) ? right : [];

    return Array.from(
      { length: Math.max(a.length, b.length) },
      (_, i) => booleanTree(a[i], b[i], active, `${path}[${i}]`),
    );
  }

  if (isPlainObject(left) || isPlainObject(right)) {
    const a = isPlainObject(left) ? left : {};
    const b = isPlainObject(right) ? right : {};
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);

    return Object.fromEntries([...keys].map(key => [
      key,
      booleanTree(a[key], b[key], active, path ? `${path}.${key}` : key),
    ]));
  }

  return active.has(path);
}

export function snapshot<T extends Record<string, unknown>>(state: State<T>): ControlSnapshot<T> {
  const { values, initialValues, errors, touched, status, submitCount } = state;
  const changed = new Set<string>();

  for (const path of fieldPaths(state)) {
    if (!deepEqual(getPath(initialValues, path), getPath(values, path)))
      changed.add(path);
  }

  const dirty = booleanTree(initialValues, values, changed);
  const validating = status === 'validating';
  const submitting = state.submitting.size > 0;

  const visible = submitCount
    ? errors
    : errors.filter(({ field }) =>
      field !== null && [...touched].some(path => relatedPaths(path, field))
    );

  return {
    values: cloneValue(values),
    initialValues: cloneValue(initialValues),
    context: cloneValue(state.context),
    meta: getMeta(state),
    schemaMeta: cloneValue(state.schemaMeta),
    errors: cloneValue(errors),
    visibleErrors: cloneValue(visible),
    validationStatus: status,
    touched: booleanTree(initialValues, values, touched),
    dirty,
    changed: dirty,
    submitted: submitCount > 0,
    submitCount,
    submitting,
    validating,
    isDirty: changed.size > 0,
    isValid: status === 'valid',
    isValidating: validating,
    isSubmitting: submitting,
  };
}

export function relatedPaths(a: string, b: string): boolean {
  return containsPath(a, b) || containsPath(b, a);
}
