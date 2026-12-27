import { form } from '@packages/control';
import { field, group, required, string } from '@packages/validator';
import { setStatus, showState } from '../shared.js';

const schema = group({
  address: group({
    street: field(required(), string(), string.min(3)),
    city: field(required(), string()),
    postalCode: field(required(), string(), string.pattern(/^[0-9A-Z -]{4,10}$/i)),
  }),
});

const control = form({
  schema,
  initialValues: { address: { street: '', city: '', postalCode: '' } },
  validateOnChange: true,
  validateOnBlur: true,
});

for (const input of document.querySelectorAll<HTMLInputElement>('[name]')) control.register(input);

const output = document.querySelector<HTMLElement>('#snapshot')!;
const states = document.querySelector<HTMLElement>('#field-states')!;
const status = document.querySelector<HTMLElement>('#status')!;
const paths = ['address.street', 'address.city', 'address.postalCode'];

control.subscribe((snapshot) => {
  showState(output, snapshot);
  states.innerHTML = paths.map((path) => {
    const field = control.getField(path);
    return `<div class="state-item"><div class="state-label">${path}</div><div class="state-value">touched ${field.touched} · dirty ${field.dirty}</div><div class="error">${field.error?.message ?? 'No error'}</div></div>`;
  }).join('');
  setStatus(status, snapshot.isValid ? 'Address is valid' : `${snapshot.errors.length} issue(s)`, snapshot.isValid ? 'success' : 'error');
});

document.querySelector<HTMLFormElement>('#address-form')!.addEventListener('submit', async (event) => {
  event.preventDefault();
  const result = await control.submit();
  setStatus(status, result.valid ? 'Address accepted' : 'Correct the highlighted fields', result.valid ? 'success' : 'error');
});
