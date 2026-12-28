import { parsePath } from './segments';

export function getPath(source: unknown, path: string): unknown {
  if (!path)
    return source;

  let current = source;

  for (const key of parsePath(path)) {
    if (current == null || !Object.hasOwn(Object(current), key))
      return undefined;

    current = Reflect.get(Object(current), key);
  }

  return current;
}

export function setPath(source: object, path: string, value: unknown): void {
  const parts = parsePath(path);
  let current = source;

  for (const [i, key] of parts.entries()) {
    const last = i === parts.length - 1;
    const existing = Object.hasOwn(current, key) ? Reflect.get(current, key) : undefined;

    if (!last && existing !== null && typeof existing === 'object') {
      current = existing;

      continue;
    }

    const next = typeof parts[i + 1] === 'number' ? [] : {};

    Object.defineProperty(
      current,
      key,
      {
        value: last ? value : next,
        writable: true,
        enumerable: true,
        configurable: true,
      },
    );

    if (!last)
      current = next;
  }
}
