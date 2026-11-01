import * as core from '@packages/core';
import { describe, expect, it } from 'vitest';

describe('public API surface', () => {
  it('exports the validator, general helpers, and callable domain namespaces', () => {
    expect(core.Validator).toBeTypeOf('function');
    expect(core.field).toBeTypeOf('function');
    expect(core.group).toBeTypeOf('function');
    expect(core.list).toBeTypeOf('function');
    expect(core.string).toBeTypeOf('function');
    expect(core.number).toBeTypeOf('function');
    expect(core.boolean).toBeTypeOf('function');
    expect(core.meta).toBeTypeOf('function');
    expect(core.required).toBeTypeOf('function');
    expect(core.oneOf).toBeTypeOf('function');
    expect(core.test).toBeTypeOf('function');
    expect(core.transform).toBeTypeOf('function');
    expect(core.when).toBeTypeOf('function');
    expect(core.merge).toBeTypeOf('function');
    expect(core.replace).toBeTypeOf('function');
    expect(core.rules).toBeTypeOf('function');
  });

  it('exposes domain rules only through their namespace and avoids removed top-level aliases', () => {
    expect(core.string.min).toBeTypeOf('function');
    expect(core.string.max).toBeTypeOf('function');
    expect(core.string.pattern).toBeTypeOf('function');
    expect(core.string.email).toBeTypeOf('function');
    expect(core.string.trim).toBeTypeOf('function');
    expect(core.string.lowercase).toBeTypeOf('function');
    expect(core.string.uppercase).toBeTypeOf('function');

    expect(core.number.integer).toBeTypeOf('function');
    expect(core.number.min).toBeTypeOf('function');
    expect(core.number.max).toBeTypeOf('function');
    expect(core.number.more).toBeTypeOf('function');
    expect(core.number.less).toBeTypeOf('function');
    expect(core.number.positive).toBeTypeOf('function');
    expect(core.number.negative).toBeTypeOf('function');
    expect(core.number.parse).toBeTypeOf('function');
    expect(core.boolean.parse).toBeTypeOf('function');

    expect(core.list.min).toBeTypeOf('function');
    expect(core.list.max).toBeTypeOf('function');
    expect(core.list.truncate).toBeTypeOf('function');
    expect(core.group.omit).toBeTypeOf('function');
    expect(core.group.truncate).toBeTypeOf('function');

    for (const removed of ['minLength', 'min', 'minSize', 'maxSize', 'truncate', 'omit', 'metadata', 'toNumber', 'toBoolean']) {
      expect(core).not.toHaveProperty(removed);
    }
  });

  it('constructs validators directly and through field/group factories', async () => {
    const direct = new core.Validator([core.required()]);
    const fromField = core.field(core.required());
    const fromGroup = core.group({ value: core.field(core.required()) });

    await expect(direct.validate('present')).resolves.toMatchObject({ isValid: true, value: 'present' });
    await expect(fromField.validate('present')).resolves.toMatchObject({ isValid: true, value: 'present' });
    await expect(fromGroup.validate({ value: 'present' })).resolves.toMatchObject({ isValid: true });
  });
});
