import { deepEqual } from '@packages/utils';
import type {
  Control,
  ControlFilter,
  ControlListener,
  ControlSnapshot,
  ControlSubscriptions,
} from './types';

export function createSubscriptions<T extends Record<string, unknown>>(
  snapshot: () => ControlSnapshot<T>,
) {
  type Registration = { filter?: ControlFilter; listener: ControlListener<T> };

  const subscriptions = new Set<Registration>();
  let previous = snapshot();
  let destroyed = false;

  function notify() {
    if (destroyed)
      return;

    const last = previous;
    const current = snapshot();

    previous = current;

    for (const { filter, listener } of subscriptions) {
      if (previous !== current)
        break;

      if (!filter || !deepEqual(last[filter], current[filter]))
        listener(current);
    }
  }

  const subscribe: Control<T>['subscribe'] = (
    input: ControlFilter | ControlListener<T> | ControlSubscriptions<T>,
    callback?: ControlListener<T>,
  ) => {
    const entries: Registration[] = [];

    if (typeof input === 'function') {
      entries.push({ listener: input });
    } else if (typeof input === 'string' && callback) {
      entries.push({ filter: input, listener: callback });
    } else {
      for (const [filter, listener] of Object.entries(input))
        entries.push({ filter: filter as ControlFilter, listener });
    }

    for (const entry of entries) {
      subscriptions.add(entry);
      entry.listener(snapshot());
    }

    return () => {
      for (const entry of entries)
        subscriptions.delete(entry);
    };
  };

  return {
    notify,
    subscribe,
    destroy() {
      destroyed = true;
      subscriptions.clear();
    },
  };
}
