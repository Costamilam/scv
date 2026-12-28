import { deepEqual } from '@packages/utils';
import type {
  Control,
  ControlHandlers,
  ControlOptions,
  ErrorSource,
  ValidationResult,
} from './types';

type ElementLike =
  & Partial<Pick<EventTarget, 'addEventListener' | 'removeEventListener'>>
  & {
    name?: string;
    type?: string;
    value?: unknown;
    checked?: boolean;
    files?: unknown;
    multiple?: boolean;
    options?: ArrayLike<{ selected: boolean; value: unknown }>;
  };

function targetOf(event: unknown) {
  return (event as { target?: ElementLike } | null)?.target;
}

function elementValue(target: ElementLike) {
  if (target.type === 'checkbox')
    return target.checked ?? false;

  if (target.type === 'radio')
    return target.checked ? target.value : undefined;

  if (target.type === 'file')
    return target.files;

  if (target.multiple && target.options)
    return Array.from(target.options).filter(option => option.selected).map(option => option.value);

  return target.value;
}

export function createDom<T extends Record<string, unknown>, Output>(
  actions: Pick<Control<T, Output>, 'getValue' | 'setValue' | 'blur' | 'touch'>,
  onError: ControlOptions<T, Output>['onError'],
) {
  const cleanups = new Set<() => void>();
  let destroyed = false;

  function automatic(source: ErrorSource, action: () => Promise<ValidationResult<Output>> | void) {
    const report = (error: unknown) => {
      if (onError)
        onError(error, source);
      else
        console.error('Automatic validation failed', source, error);
    };

    try {
      action()?.catch(report);
    } catch (error) {
      report(error);
    }
  }

  const handlers: ControlHandlers<Output> = {
    change(event) {
      const target = targetOf(event);

      if (target?.name)
        return actions.setValue(target.name, elementValue(target));
    },
    focus(event) {
      const path = targetOf(event)?.name;

      if (path)
        actions.touch(path);
    },
    blur(event) {
      const path = targetOf(event)?.name;

      if (path)
        return actions.blur(path);
    },
  };

  const register: Control<T, Output>['register'] = (element, options) => {
    const target = element as ElementLike | null;
    const path = options?.path ?? options?.name ?? target?.name;

    if (destroyed || !path || !target?.addEventListener || !target.removeEventListener)
      return () => undefined;

    let lastInput: { value: unknown } | undefined;

    const change = (event: Event) => {
      const value = elementValue(target);

      const duplicate = event.type === 'change'
        && lastInput
        && deepEqual(lastInput.value, value)
        && deepEqual(actions.getValue(path), value);

      lastInput = event.type === 'input' ? { value } : undefined;

      if (!duplicate)
        automatic({ source: 'change', path }, () => actions.setValue(path, value));
    };

    const listeners = {
      focus: () => actions.touch(path),
      change,
      input: change,
      blur: () => automatic({ source: 'blur', path }, () => actions.blur(path)),
    };

    for (const [name, listener] of Object.entries(listeners))
      target.addEventListener(name, listener);

    const cleanup = () => {
      if (!cleanups.delete(cleanup))
        return;

      for (const [name, listener] of Object.entries(listeners))
        target.removeEventListener?.(name, listener);
    };

    cleanups.add(cleanup);

    return cleanup;
  };

  return {
    automatic,
    handlers,
    register,
    destroy() {
      destroyed = true;

      for (const cleanup of cleanups)
        cleanup();
    },
  };
}
