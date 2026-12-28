import { form } from '@packages/control';
import { field, group, meta, required, string, test } from '@packages/validator';
import { describe, expect, it, vi } from 'vitest';

describe(
  'control state manager',
  () => {
    it(
      'tracks values, touched, dirty, changed and submission state',
      async () => {
        const checkout = form({
          schema: group({
            user: group({ name: field(required(), string()) }),
          }),
          initialValues: { user: { name: '' } },
        });

        expect(checkout.getSnapshot()).toMatchObject({
          isDirty: false,
          isValid: false,
          validationStatus: 'unvalidated',
          submitted: false,
          submitCount: 0,
          touched: { user: { name: false } },
          dirty: { user: { name: false } },
          changed: { user: { name: false } },
        });

        await checkout.setValue('user.name', 'Ada');

        checkout.touch('user.name');

        expect(checkout.getSnapshot()).toMatchObject({
          isDirty: true,
          isValid: false,
          touched: { user: { name: true } },
          dirty: { user: { name: true } },
          changed: { user: { name: true } },
        });

        const submitted = await checkout.submit();

        expect(submitted.status).toBe('submitted');
        expect(checkout.getSnapshot().submitted).toBe(true);
        expect(checkout.getSnapshot().submitCount).toBe(1);
      },
    );

    it(
      'returns field errors through getError/getErrors and getField',
      async () => {
        const checkout = form({
          schema: group({
            address: group({ city: field(required(), string()) }),
          }),
          initialValues: { address: { city: '' } },
        });

        await checkout.validate();

        expect(checkout.getError('address.city')?.rule).toBe('required');
        expect(checkout.getErrors('address')).toHaveLength(1);

        const fieldState = checkout.getField('address.city');

        expect(fieldState.path).toBe('address.city');
        expect(fieldState.value).toBe('');
        expect(fieldState.initialValue).toBe('');
        expect(fieldState.error?.rule).toBe('required');
        expect(fieldState.isValid).toBe(false);

        await fieldState.setValue('London');

        expect(checkout.getError('address.city')).toBeNull();
      },
    );

    it(
      'supports subscribe by string, by object map, and without a filter',
      async () => {
        const checkout = form({
          schema: group({ name: field(required(), string()) }),
          initialValues: { name: '' },
        });

        const anyListener = vi.fn();
        const touchedListener = vi.fn();
        const contextListener = vi.fn();
        const errorsListener = vi.fn();

        checkout.subscribe(anyListener);
        checkout.subscribe('touched', touchedListener);
        checkout.subscribe({ context: contextListener, errors: errorsListener });

        checkout.touch('name');

        await checkout.setContext({ userRole: 'admin' });

        expect(anyListener).toHaveBeenCalled();
        expect(touchedListener).toHaveBeenCalled();
        expect(contextListener).toHaveBeenCalled();
        expect(errorsListener).toHaveBeenCalled();
      },
    );

    it(
      'merges control metadata with schema metadata and allows field metadata overrides',
      () => {
        const checkout = form({
          schema: group({
            user: group({ name: field(meta({ label: 'Name' }), string()) }),
          }),
          initialValues: { user: { name: 'Ada' } },
          meta: { form: 'checkout' },
        });

        expect(checkout.getSnapshot().meta).toMatchObject({
          form: 'checkout',
          fields: { user: { fields: { name: { label: 'Name', string: true } } } },
        });

        checkout.setMeta({ variant: 'compact' });

        expect(checkout.getMeta()).toMatchObject({ form: 'checkout', variant: 'compact' });

        checkout.getField('user.name').setMeta({ label: 'Full name' });

        expect(checkout.getField('user.name').meta.label).toBe('Full name');

        checkout.getField('user.name').resetMeta();

        expect(checkout.getField('user.name').meta.label).toBe('Name');

        checkout.resetMeta();

        expect(checkout.getMeta()).not.toHaveProperty('variant');
      },
    );

    it(
      'provides generic change, focus and blur handlers and register cleanup',
      () => {
        const checkout = form({
          schema: group({ name: field(string()) }),
          initialValues: { name: '' },
          validateOnChange: false,
          validateOnBlur: false,
        });

        checkout.handlers.focus({ target: { name: 'name' } });

        expect(checkout.getSnapshot().touched).toEqual({ name: true });

        checkout.handlers.change({ target: { name: 'name', value: 'Ada' } });

        expect(checkout.getValue('name')).toBe('Ada');

        checkout.handlers.blur({ target: { name: 'name' } });

        expect(checkout.getSnapshot().touched).toEqual({ name: true });

        const listeners = new Map<string, (event: unknown) => void>();

        const element = {
          name: 'name',
          value: 'Grace',
          checked: false,
          type: 'text',
          addEventListener(type: string, listener: (event: unknown) => void) {
            listeners.set(type, listener);
          },
          removeEventListener(type: string) {
            listeners.delete(type);
          },
        };

        const unregister = checkout.register(element);

        listeners.get('change')?.({ target: element });

        expect(checkout.getValue('name')).toBe('Grace');

        unregister();

        expect(listeners.size).toBe(0);
      },
    );

    it(
      'register accepts an explicit path and supports checkbox values',
      () => {
        const checkout = form({
          schema: group({ agreed: field(test(() => true)) }),
          initialValues: { agreed: false },
          validateOnChange: false,
        });

        const listeners = new Map<string, (event: unknown) => void>();

        const element = {
          name: 'ignored',
          type: 'checkbox',
          checked: true,
          addEventListener(type: string, listener: (event: unknown) => void) {
            listeners.set(type, listener);
          },
          removeEventListener(type: string) {
            listeners.delete(type);
          },
        };

        checkout.register(element, { path: 'agreed' });
        listeners.get('change')?.({ target: element });

        expect(checkout.getValue('agreed')).toBe(true);
      },
    );

    it(
      'reset restores the baseline and clears touched/submitted/errors',
      async () => {
        const checkout = form({
          schema: group({ name: field(required(), string()) }),
          initialValues: { name: 'Ada' },
        });

        await checkout.setValue('name', '');
        await checkout.submit();
        await checkout.reset({ name: 'Grace' });

        const snapshot = checkout.getSnapshot();

        expect(snapshot.values).toEqual({ name: 'Grace' });
        expect(snapshot.initialValues).toEqual({ name: 'Grace' });
        expect(snapshot.errors).toEqual([]);
        expect(snapshot.touched).toEqual({ name: false });
        expect(snapshot.submitted).toBe(false);
        expect(snapshot.submitCount).toBe(0);
        expect(snapshot.isDirty).toBe(false);
      },
    );

    it(
      'destroy removes subscriptions and prevents notifications',
      () => {
        const checkout = form({
          schema: group({ name: field(string()) }),
          initialValues: { name: '' },
        });

        const listener = vi.fn();

        checkout.subscribe(listener);
        checkout.destroy();
        checkout.touch('name');
        checkout.setValue('name', 'Ada');

        expect(listener).toHaveBeenCalledTimes(1);
      },
    );
  },
);
