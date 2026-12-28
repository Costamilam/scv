import {
  canonicalPath,
  collectPaths,
  containsPath,
  formatPath,
  getPath,
  parsePath,
  setPath,
} from '@packages/utils';
import { describe, expect, it } from 'vitest';

describe(
  'path segments',
  () => {
    it.each(['users.0.tags.2', 'users[0].tags[2]'])(
      'normalizes %s',
      path => {
        const parts = parsePath(path);

        expect(parts).toEqual(['users', 0, 'tags', 2]);
        expect(formatPath(parts)).toBe('users[0].tags[2]');
        expect(canonicalPath(path)).toBe('users[0].tags[2]');
      },
    );

    it(
      'formats root and consecutive indices',
      () => {
        expect(formatPath([])).toBe('');
        expect(parsePath('[1][2].name')).toEqual([1, 2, 'name']);
        expect(formatPath([1, 2, 'name'])).toBe('[1][2].name');
      },
    );

    it.each(['', '.name', 'items.', 'x..y', 'x.[2]', 'x[-1]', 'x[2]a', 'x[]'])(
      'rejects %s',
      path => {
        expect(() => parsePath(path)).toThrow(TypeError);
      },
    );

    it(
      'rejects indices beyond safe integer precision',
      () => {
        expect(() => parsePath('x[9007199254740992]')).toThrow(RangeError);
      },
    );

    it(
      'matches only whole segments including an equivalent path',
      () => {
        expect(containsPath('users.1', 'users[1]')).toBe(true);
        expect(containsPath('users', 'users[1].name')).toBe(true);
        expect(containsPath('users[1]', 'users.1.name')).toBe(true);
        expect(containsPath('users.1', 'users[10]')).toBe(false);
        expect(containsPath('user', 'users')).toBe(false);
        expect(containsPath('user.name', 'user')).toBe(false);
      },
    );
  },
);

describe(
  'path access and collection',
  () => {
    it(
      'creates arrays and objects and updates an existing branch',
      () => {
        const data = { users: null };

        setPath(data, 'users.0.name', 'Ada');
        setPath(data, 'users[0].active', false);

        expect(data).toEqual({ users: [{ name: 'Ada', active: false }] });
        expect(getPath(data, 'users.0.active')).toBe(false);
        expect(getPath(data, 'users[0].name')).toBe('Ada');
        expect(getPath(data, 'users.1.name')).toBeUndefined();
        expect(getPath(data, '')).toBe(data);
        expect(getPath(data, 'toString')).toBeUndefined();
      },
    );

    it(
      'collects array containers, nested leaves and both paths to a shared object',
      () => {
        const shared = { at: new Date() };

        expect(collectPaths({ a: shared, b: shared, tags: [['x']], empty: [] }))
          .toEqual(['a.at', 'b.at', 'tags', 'tags[0]', 'tags[0][0]', 'empty']);

        const cycle: Record<string, unknown> = { name: 'Ada' };

        cycle.self = cycle;

        expect(collectPaths(cycle)).toEqual(['name']);
      },
    );
  },
);
