export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object')
    return false;

  const prototype = Object.getPrototypeOf(value);

  return prototype === Object.prototype || prototype === null;
}

export function freezeTree<T>(value: T): Readonly<T> {
  const seen = new WeakSet<object>();

  function visit(item: unknown): void {
    if ((!isPlainObject(item) && !Array.isArray(item)) || seen.has(item))
      return;

    seen.add(item);

    for (const child of Object.values(item))
      visit(child);

    Object.freeze(item);
  }

  visit(value);

  return value;
}
