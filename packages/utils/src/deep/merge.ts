import { isPlainObject } from '../objects';
import { cloneValue } from './clone';

export function mergeDeep(
  base: Record<string, unknown>,
  override: Record<string, unknown>,
): Record<string, unknown> {
  const result = cloneValue(base);
  const seen = new WeakMap<object, object>();

  function merge(target: object, source: object): void {
    seen.set(source, target);

    for (const key of Reflect.ownKeys(source)) {
      const value = Reflect.get(source, key);
      const current = Object.hasOwn(target, key) ? Reflect.get(target, key) : undefined;

      if (isPlainObject(current) && isPlainObject(value) && !seen.has(value)) {
        merge(current, value);
      } else {
        Object.defineProperty(
          target,
          key,
          {
            value: seen.get(value) ?? cloneValue(value),
            enumerable: true,
            writable: true,
            configurable: true,
          },
        );
      }
    }
  }

  merge(result, override);

  return result;
}
