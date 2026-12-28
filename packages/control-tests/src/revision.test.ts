import { form } from '@packages/control';
import { field, group, list, required, string, test, transform } from '@packages/validator';
import { expect, it, vi } from 'vitest';

function gate() {
  let release!: () => void;

  const wait = new Promise<void>(resolve => {
    release = resolve;
  });

  return { wait, release };
}

it(
  'keeps required errors on blur and hides untouched errors until submit',
  async () => {
    const control = form({
      schema: group({ name: field(required()), city: field(required()) }),
      initialValues: { name: '', city: '' },
    });

    await control.validate();
    await control.blur('name');

    expect(control.getErrors()).toHaveLength(2);
    expect(control.getSnapshot().visibleErrors.map(e => e.field)).toEqual(['name']);
    expect((await control.submit()).status).toBe('invalid');
    expect(control.getSnapshot().visibleErrors).toHaveLength(2);
  },
);

it(
  'never sends an edit made after validation started',
  async () => {
    const { wait, release } = gate();
    const handler = vi.fn();

    const control = form({
      schema: group({
        name: field(test(async v => {
          await wait;

          return v === 'Ada';
        })),
      }),
      initialValues: { name: 'Ada' },
    });

    const pending = control.submit(handler);

    control.setValue('name', '');
    release();

    expect(await pending).toMatchObject({ status: 'cancelled', reason: 'changed' });
    expect(handler).not.toHaveBeenCalled();
    expect(control.getValue('name')).toBe('');
  },
);

it.each(['context', 'reset', 'destroy'] as const)(
  'cancels a validation on %s',
  async action => {
    const { wait, release } = gate();

    const control = form({
      schema: group({
        name: field(test(async () => {
          await wait;

          return true;
        })),
      }),
      initialValues: { name: 'Ada' },
    });

    const handler = vi.fn();
    const pending = control.submit(handler);

    if (action === 'context')
      control.setContext({ role: 'admin' });
    else if (action === 'reset')
      await control.reset();
    else
      control.destroy();

    release();

    expect((await pending).status).toBe('cancelled');
    expect(handler).not.toHaveBeenCalled();
    expect(control.getSnapshot()).toMatchObject({
      submitting: false,
      validating: false,
      isValid: false,
    });
  },
);

it(
  'keeps input raw, awaits the handler and returns its own transformed capture',
  async () => {
    const { wait, release } = gate();
    const started = gate();

    const control = form({
      schema: group({ name: field(string.trim()) }),
      initialValues: { name: ' Ada ' },
      validateOnChange: true,
    });

    const pending = control.submit(async output => {
      expect(output).toEqual({ name: 'Ada' });

      started.release();

      await wait;
    });

    await started.wait;

    expect(control.getSnapshot()).toMatchObject({
      values: { name: ' Ada ' },
      submitting: true,
      validating: false,
    });

    await control.setValue('name', ' Grace ');

    release();

    expect(await pending).toEqual({ status: 'submitted', values: { name: 'Ada' } });
    expect(control.getSnapshot()).toMatchObject({ submitting: false, values: { name: ' Grace ' } });
  },
);

it(
  'keeps the newest validation and supersedes an older submit',
  async () => {
    const first = gate();
    let count = 0;

    const control = form({
      schema: group({
        x: field(test(async () => {
          if (++count > 1)
            return true;

          await first.wait;

          return false;
        })),
      }),
      initialValues: { x: 1 },
    });

    const old = control.submit();

    expect((await control.submit()).status).toBe('submitted');

    first.release();

    expect(await old).toEqual({ status: 'cancelled', reason: 'superseded' });
    expect(control.getSnapshot()).toMatchObject({ isValid: true, errors: [], submitting: false });
  },
);

it(
  'does not promote a partial success and compares indexed paths by segment',
  async () => {
    const control = form({
      schema: group({ items: list(group({ name: field(required()) })) }),
      initialValues: { items: [{ name: '' }, { name: 'Ada' }] },
    });

    await control.validateField('items.1.name');

    expect(control.getSnapshot().isValid).toBe(false);

    await control.getField('items.0.name').blur();

    expect(control.getError('items[0].name')?.rule).toBe('required');
    expect(control.getErrors('items')).toHaveLength(1);
    expect(control.getErrors('items.1')).toHaveLength(0);

    control.setValue('items[0].name', 'Ada');

    expect(control.getSnapshot().dirty).toEqual({ items: [{ name: true }, { name: false }] });
    expect(control.getValue('items.0.name')).toBe('Ada');

    control.getField('items[0].name').setMeta({ label: 'Name' });

    expect(control.getField('items.0.name').meta.label).toBe('Name');

    control.getField('items.0.name').resetMeta();

    expect(control.getField('items[0].name').meta.label).toBeUndefined();
  },
);

it(
  'restores flags on technical failures and forwards mount failures',
  async () => {
    const reported = gate();
    const onError = vi.fn(() => reported.release());

    const control = form({
      schema: field(transform(() => {
        throw Error('broken');
      })),
      initialValues: {},
      validateOnMount: true,
      onError,
    });

    await reported.wait;

    expect(onError).toHaveBeenCalledWith(expect.any(Error), { source: 'mount' });
    await expect(control.submit()).rejects.toThrow('broken');
    expect(control.getSnapshot()).toMatchObject({ submitting: false, validating: false, errors: [] });

    const valid = form({ schema: group({}), initialValues: {} });

    await expect(valid.submit(async () => {
      throw Error('handler');
    })).rejects.toThrow('handler');
    expect(valid.getSnapshot().submitting).toBe(false);
  },
);

it(
  'uses the registered path, deduplicates input/change, reports DOM errors and cleans up',
  async () => {
    const reported = gate();
    const onError = vi.fn(() => reported.release());

    const control = form({
      schema: group({
        name: field(test(() => {
          throw Error('broken');
        })),
      }),
      initialValues: { name: '' },
      validateOnChange: true,
      onError,
    });

    const input = Object.assign(new EventTarget(), { name: 'ignored', value: 'Ada' });

    control.register(input, { path: 'name' });

    for (const type of ['focus', 'input', 'change'])
      input.dispatchEvent(new Event(type));

    await reported.wait;

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(expect.any(Error), { source: 'change', path: 'name' });
    expect(control.getField('name').touched).toBe(true);

    control.destroy();
    input.value = 'other';
    input.dispatchEvent(new Event('input'));

    expect(control.getValue('name')).toBe('Ada');
  },
);
