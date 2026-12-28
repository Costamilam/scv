export function parsePath(path: string): (string | number)[] {
  if (/\](?![.[]|$)|\.\[/.test(path))
    throw new TypeError(`Invalid path: ${path}`);

  const normalized = path.replace(/\[(\d+)\]/g, '.$1');
  const parts = (path.startsWith('[') ? normalized.slice(1) : normalized).split('.');

  return parts.map(part => {
    if (!part || /[\[\]]/.test(part))
      throw new TypeError(`Invalid path: ${path}`);

    if (!/^\d+$/.test(part))
      return part;

    const index = Number(part);

    if (!Number.isSafeInteger(index))
      throw new RangeError(`Invalid index: ${part}`);

    return index;
  });
}

export function formatPath(parts: readonly (string | number)[]): string {
  return parts.map((part, i) => typeof part === 'number' ? `[${part}]` : `${i ? '.' : ''}${part}`)
    .join('');
}

export function canonicalPath(path: string): string {
  return formatPath(parsePath(path));
}

export function containsPath(parent: string, child: string): boolean {
  const base = canonicalPath(parent);
  const path = canonicalPath(child);

  return path === base || path.startsWith(`${base}.`) || path.startsWith(`${base}[`);
}
