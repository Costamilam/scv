import {
  canonicalPath,
  cloneValue,
  deepEqual,
  getPath,
  isPlainObject,
  mergeDeep,
  parsePath,
  setPath,
} from '@packages/utils';
import { getMeta, relatedPaths, type State } from './state';
import type { Control, FieldMetadata } from './types';

function metaPath(path: string): string {
  return parsePath(path).flatMap(key => typeof key === 'number' ? ['items'] : ['fields', key]).join('.');
}

export function createFields<T extends Record<string, unknown>, Output>(
  state: State<T>,
  actions: Pick<Control<T, Output>, 'setValue' | 'touch' | 'blur' | 'validateField'>,
  notify: () => void,
) {
  const getErrors = (path?: string) =>
    cloneValue(
      !path
        ? state.errors
        : state.errors.filter(e => e.field !== null && relatedPaths(path, e.field)),
    );

  const getError = (path: string) => getErrors(path)[0] ?? null;

  const getField: Control<T, Output>['getField'] = input => {
    const path = canonicalPath(input);
    const errors = getErrors(path);
    const key = metaPath(path);
    const metadata = getPath(getMeta(state), key);
    const value = getPath(state.values, path);
    const initialValue = getPath(state.initialValues, path);
    const dirty = !deepEqual(initialValue, value);

    return {
      path,
      value: cloneValue(value),
      initialValue: cloneValue(initialValue),
      touched: state.touched.has(path),
      dirty,
      changed: dirty,
      errors,
      error: errors[0] ?? null,
      isValid: !errors.length,
      meta: isPlainObject(metadata) ? metadata : {},
      setValue: next => actions.setValue(path, next),
      touch: () => actions.touch(path),
      blur: () => actions.blur(path),
      validate: () => actions.validateField(path),
      getError: () => getError(path),
      setMeta(meta) {
        const previous = getPath(state.overrides, key);

        setPath(state.overrides, key, mergeDeep(isPlainObject(previous) ? previous : {}, meta));
        notify();
      },
      resetMeta() {
        const parts = key.split('.');
        const last = parts.pop()!;
        const parent = getPath(state.overrides, parts.join('.'));

        if (isPlainObject(parent))
          delete parent[last];

        notify();
      },
    };
  };

  return {
    getErrors,
    getError,
    getField,
    getMeta: () => getMeta(state),
    setMeta(meta: FieldMetadata) {
      state.overrides = mergeDeep(state.overrides, meta);
      notify();
    },
    resetMeta() {
      state.overrides = {};
      notify();
    },
  };
}
