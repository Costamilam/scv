import { cloneValue, containsPath } from '@packages/utils';
import { fieldPaths, type State } from './state';
import type { Control, ControlOptions, ControlSubmitResult, ValidationStatus } from './types';

export function createValidation<T extends Record<string, unknown>, Output>(
  state: State<T>,
  options: ControlOptions<T, Output>,
  notify: () => void,
) {
  let validationId = 0;
  let attempt = 0;

  function invalidate() {
    state.revision++;
    validationId++;
    state.status = 'unvalidated';
    state.errors = [];
  }

  async function validate(path?: string) {
    const id = ++validationId;
    const input = cloneValue(state.values);
    const config = { context: cloneValue(state.context), stopOnFirstError: options.stopOnFirstError };
    let next: ValidationStatus = 'unvalidated';

    state.status = 'validating';

    try {
      notify();

      const result = path === undefined
        ? await options.schema.validate(input, config)
        : await options.schema.validateAt(path, input, config);

      if (id === validationId && !state.destroyed) {
        const retained = path === undefined
          ? []
          : state.errors.filter(e => e.field === null || !containsPath(path, e.field));

        state.errors = retained.concat(cloneValue(result.errors));
        next = state.errors.length ? 'invalid' : path === undefined ? 'valid' : 'unvalidated';
      }

      return result;
    } finally {
      if (id === validationId && !state.destroyed) {
        state.status = next;
        notify();
      }
    }
  }

  async function submit(
    control: Control<T, Output>,
    handler = options.onSubmit,
  ): Promise<ControlSubmitResult<Output>> {
    if (state.destroyed)
      return { status: 'cancelled', reason: 'destroyed' };

    const id = ++attempt;
    const { revision, resetId } = state;

    state.submitCount++;

    for (const path of fieldPaths(state))
      state.touched.add(path);

    state.submitting.add(id);

    try {
      const result = await validate();

      if (state.destroyed)
        return { status: 'cancelled', reason: 'destroyed' };

      if (resetId !== state.resetId)
        return { status: 'cancelled', reason: 'reset' };

      if (id !== attempt)
        return { status: 'cancelled', reason: 'superseded' };

      if (revision !== state.revision)
        return { status: 'cancelled', reason: 'changed' };

      if (!result.isValid)
        return { status: 'invalid', errors: result.errors };

      if (handler)
        await handler(cloneValue(result.value), control);

      return { status: 'submitted', values: result.value };
    } finally {
      if (state.submitting.delete(id))
        notify();
    }
  }

  return { validate, invalidate, submit };
}
