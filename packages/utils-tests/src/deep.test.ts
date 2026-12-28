import { cloneValue, deepEqual, freezeTree, isPlainObject, mergeDeep } from '@packages/utils';
import { describe, expect, it } from 'vitest';

describe(
  'object helpers',
  () => {
    it(
      'recognizes plain objects with or without a prototype',
      () => {
        expect(isPlainObject({})).toBe(true);
        expect(isPlainObject(Object.create(null))).toBe(true);

        for (const value of [null, [], 1, new Date(), new Set(), new (class {})()])
          expect(isPlainObject(value)).toBe(false);
      },
    );

    it(
      'freezes nested records and arrays once, without freezing built-ins',
      () => {
        const date = new Date();
        const input: Record<string, unknown> = { items: [{ date }] };

        input.self = input;

        expect(freezeTree(input)).toBe(input);
        expect(Object.isFrozen(input)).toBe(true);
        expect(Object.isFrozen(input.items)).toBe(true);
        expect(Object.isFrozen((input.items as object[])[0])).toBe(true);
        expect(Object.isFrozen(date)).toBe(false);
      },
    );
  },
);

describe(
  'cloneValue',
  () => {
    it(
      'keeps aliases, symbols, descriptors and circular references',
      () => {
        const key = Symbol('key');
        const shared = { name: 'Ada' };
        const original = { [key]: shared, shared, self: null as object | null };

        original.self = original;
        Object.defineProperty(original, 'hidden', { value: shared });

        const copy = cloneValue(original);

        expect(copy.self).toBe(copy);
        expect(copy.shared).not.toBe(shared);
        expect(copy[key]).toBe(copy.shared);
        expect(Object.getOwnPropertyDescriptor(copy, 'hidden')).toMatchObject({
          enumerable: false,
          value: copy.shared,
        });
      },
    );

    it(
      'clones built-in values and retains the buffer shared by views',
      () => {
        const buffer = new ArrayBuffer(8);

        const input = {
          buffer,
          bytes: new Uint8Array(buffer, 2, 4),
          view: new DataView(buffer, 2),
          regex: /abc/g,
          date: new Date(100),
          map: new Map([[{ a: 1 }, new Set(['abc'])]]),
        };

        input.regex.lastIndex = 2;

        const copy = cloneValue(input);

        expect(copy.regex.lastIndex).toBe(2);
        expect(copy.date).not.toBe(input.date);
        expect(copy.map).not.toBe(input.map);
        expect(copy.bytes.buffer).toBe(copy.buffer);
        expect(copy.view.buffer).toBe(copy.buffer);
        expect(copy.buffer).not.toBe(buffer);
        expect(deepEqual(input, copy)).toBe(true);

        copy.bytes[0] = 5;

        expect(copy.view.getUint8(0)).toBe(5);
        expect(input.bytes[0]).toBe(0);
        expect(deepEqual(input, copy)).toBe(false);
      },
    );
  },
);

describe(
  'deepEqual and mergeDeep',
  () => {
    it(
      'compares cycles, collection contents and distinct values',
      () => {
        const a: Record<string, unknown> = { x: [1, 2] };

        a.self = a;

        expect(deepEqual(a, cloneValue(a))).toBe(true);
        expect(deepEqual(a, { x: [1, 3] })).toBe(false);
        expect(deepEqual(new Set([1, 2]), new Set([2, 1]))).toBe(true);
        expect(deepEqual(new Set([{ x: 1 }, { x: 1 }]), new Set([{ x: 1 }, { x: 2 }]))).toBe(false);
        expect(deepEqual(new Date(0), new Date(1))).toBe(false);
        expect(deepEqual(/a/i, /a/g)).toBe(false);
        expect(deepEqual(new Map(), {})).toBe(false);
        expect(deepEqual(null, undefined)).toBe(false);
      },
    );

    it(
      'merges plain objects, replaces arrays and isolates both inputs',
      () => {
        const base = { nested: { a: 1 }, list: [0, 1] };
        const override = { nested: { b: 2 }, list: [3] };
        const result = mergeDeep(base, override);

        expect(result).toEqual({ nested: { a: 1, b: 2 }, list: [3] });

        if (isPlainObject(result.nested))
          result.nested.a = 10;

        if (Array.isArray(result.list))
          result.list.push(8);

        expect(base).toEqual({ nested: { a: 1 }, list: [0, 1] });
        expect(override).toEqual({ nested: { b: 2 }, list: [3] });
      },
    );
  },
);
