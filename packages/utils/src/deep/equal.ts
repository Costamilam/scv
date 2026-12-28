export function deepEqual(left: unknown, right: unknown): boolean {
  const active = new WeakMap<object, object>();
  const reverse = new WeakMap<object, object>();

  function sameBytes(a: Uint8Array, b: Uint8Array) {
    return a.length === b.length && a.every((value, index) => b[index] === value);
  }

  function equal(a: unknown, b: unknown): boolean {
    if (Object.is(a, b))
      return true;

    if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object')
      return false;

    if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b))
      return false;

    if (a instanceof Date && b instanceof Date)
      return Object.is(a.getTime(), b.getTime());

    if (a instanceof RegExp && b instanceof RegExp)
      return a.source === b.source && a.flags === b.flags;

    if (ArrayBuffer.isView(a) && ArrayBuffer.isView(b)) {
      return sameBytes(
        new Uint8Array(a.buffer, a.byteOffset, a.byteLength),
        new Uint8Array(b.buffer, b.byteOffset, b.byteLength),
      );
    }

    if (a instanceof ArrayBuffer && b instanceof ArrayBuffer)
      return sameBytes(new Uint8Array(a), new Uint8Array(b));

    if (active.has(a) || reverse.has(b))
      return active.get(a) === b && reverse.get(b) === a;

    active.set(a, b);
    reverse.set(b, a);

    try {
      if (a instanceof Map && b instanceof Map)
        return match([...a], [...b]);

      if (a instanceof Set && b instanceof Set)
        return match([...a], [...b]);

      const keys = Reflect.ownKeys(a);

      return keys.length === Reflect.ownKeys(b).length
        && keys.every(key => Object.hasOwn(b, key) && equal(Reflect.get(a, key), Reflect.get(b, key)));
    } finally {
      active.delete(a);
      reverse.delete(b);
    }
  }

  function match(items: unknown[], remaining: unknown[]): boolean {
    if (items.length !== remaining.length)
      return false;

    for (const item of items) {
      const index = remaining.findIndex(candidate => equal(item, candidate));

      if (index < 0)
        return false;

      remaining.splice(index, 1);
    }

    return true;
  }

  return equal(left, right);
}
