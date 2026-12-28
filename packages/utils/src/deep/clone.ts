export function cloneValue<T>(value: T): T {
  return copyValue(value, new WeakMap());
}

function copyValue<T>(value: T, seen: WeakMap<object, unknown>): T {
  if (value === null || typeof value !== 'object')
    return value;

  const cached = seen.get(value);

  if (cached)
    return cached as T;

  if (value instanceof Date) {
    const copy = new Date(value.getTime());

    seen.set(value, copy);

    return copy as T;
  }

  if (value instanceof RegExp) {
    const copy = new RegExp(value.source, value.flags);

    copy.lastIndex = value.lastIndex;
    seen.set(value, copy);

    return copy as T;
  }

  if (value instanceof Map) {
    const copy = new Map();

    seen.set(value, copy);

    for (const [key, entry] of value)
      copy.set(copyValue(key, seen), copyValue(entry, seen));

    return copy as T;
  }

  if (value instanceof Set) {
    const copy = new Set();

    seen.set(value, copy);

    for (const entry of value)
      copy.add(copyValue(entry, seen));

    return copy as T;
  }

  if (value instanceof ArrayBuffer) {
    const copy = value.slice(0);

    seen.set(value, copy);

    return copy as T;
  }

  if (ArrayBuffer.isView(value)) {
    const buffer = copyValue(value.buffer, seen);

    const copy = value instanceof DataView
      ? new DataView(buffer, value.byteOffset, value.byteLength)
      : new (value.constructor as new(
        buffer: ArrayBufferLike,
        offset: number,
        length: number,
      ) => ArrayBufferView)(
        buffer,
        value.byteOffset,
        (value as unknown as { length: number }).length,
      );

    seen.set(value, copy);

    return copy as T;
  }

  const copy = Array.isArray(value) ? [] : Object.create(Object.getPrototypeOf(value));

  seen.set(value, copy);

  for (const key of Reflect.ownKeys(value)) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);

    if (!descriptor)
      continue;

    if ('value' in descriptor)
      descriptor.value = copyValue(descriptor.value, seen);

    Object.defineProperty(copy, key, descriptor);
  }

  return copy;
}
