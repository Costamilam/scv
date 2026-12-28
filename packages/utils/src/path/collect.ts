import { isPlainObject } from '../objects';
import { formatPath } from './segments';

export function collectPaths(value: unknown): string[] {
  const paths: string[] = [];
  const ancestors = new WeakSet<object>();

  function visit(item: unknown, parts: (string | number)[]): void {
    if (parts.length && !isPlainObject(item))
      paths.push(formatPath(parts));

    if ((!isPlainObject(item) && !Array.isArray(item)) || ancestors.has(item))
      return;

    ancestors.add(item);

    if (Array.isArray(item)) {
      item.forEach((child, i) => visit(child, [...parts, i]));
    } else {
      for (const [key, child] of Object.entries(item))
        visit(child, [...parts, key]);
    }

    ancestors.delete(item);
  }

  visit(value, []);

  return paths;
}
