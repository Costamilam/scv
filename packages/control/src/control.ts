import { canonicalPath, cloneValue, getPath, setPath } from '@packages/utils';
import type { Control, ControlOptions } from './types';
import { createDom } from './dom';
import { createFields } from './fields';
import { createState, snapshot } from './state';
import { createSubscriptions } from './subscriptions';
import { createValidation } from './validation';

export function form<T extends Record<string, unknown>, Output = unknown>(
  options: ControlOptions<T, Output>,
): Control<T, Output> {
  const state = createState(options);
  const getSnapshot = () => snapshot(state);
  const subscriptions = createSubscriptions(getSnapshot);
  const { notify, subscribe } = subscriptions;
  const { invalidate, validate, submit } = createValidation(state, options, notify);

  function changed() {
    invalidate();

    if (options.validateOnChange)
      return validate();

    notify();
  }

  function touch(path: string) {
    state.touched.add(canonicalPath(path));
    notify();
  }

  function blur(path: string) {
    state.touched.add(canonicalPath(path));

    if (options.validateOnBlur !== false)
      return validate();

    notify();
  }

  function setValue(path: string, value: unknown) {
    setPath(state.values, path, cloneValue(value));

    return changed();
  }

  const getValue = (path: string) => cloneValue(getPath(state.values, path));
  const validateField = async (path: string) => validate(canonicalPath(path));
  const fields = createFields<T, Output>(state, { setValue, touch, blur, validateField }, notify);
  const dom = createDom<T, Output>({ getValue, setValue, touch, blur }, options.onError);

  const control: Control<T, Output> = {
    ...fields,
    getSnapshot,
    subscribe,
    getValue,
    setValue,
    touch,
    blur,
    validateField,
    handlers: dom.handlers,
    register: dom.register,
    validate: () => validate(),
    submit: handler => submit(control, handler),
    setValues(next) {
      state.values = cloneValue({ ...state.values, ...next });

      return changed();
    },
    setContext(next) {
      state.context = cloneValue(next);

      return changed();
    },
    async reset(next) {
      if (next)
        state.initialValues = cloneValue(next);

      state.values = cloneValue(state.initialValues);
      state.context = cloneValue(options.context ?? {});
      invalidate();
      state.touched.clear();
      state.submitCount = 0;
      state.submitting.clear();
      state.resetId++;

      if (options.validateOnMount)
        return validate();

      notify();
    },
    destroy() {
      state.destroyed = true;
      subscriptions.destroy();
      dom.destroy();
      state.submitting.clear();

      if (state.status === 'validating')
        state.status = 'unvalidated';

      state.revision++;
    },
  };

  if (options.validateOnMount)
    dom.automatic({ source: 'mount' }, control.validate);

  return control;
}
