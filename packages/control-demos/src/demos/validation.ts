import { form } from '@packages/control';
import { field, group, required, string } from '@packages/validator';
import { bindSubmit, renderErrors, setStatus, showState } from '../shared';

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
});

for (const input of document.querySelectorAll<HTMLInputElement>('[name]'))
  control.register(input);

const output = document.querySelector<HTMLElement>('#snapshot')!;
const states = document.querySelector<HTMLElement>('#field-states')!;
const status = document.querySelector<HTMLElement>('#status')!;
const paths = ['address.street', 'address.city', 'address.postalCode'];

control.subscribe((snapshot) => {
  showState(output, snapshot);
  renderErrors(snapshot.visibleErrors);
  states.innerHTML = paths.map((path) => {
    const field = control.getField(path);

    return `<div class="state-item"><div class="state-label">${path}</div><div class="state-value">touched ${field.touched} · dirty ${field.dirty}</div></div>`;
  }).join('');
  setStatus(status, snapshot.isValid ? 'Address is valid' : snapshot.validationStatus);
});

bindSubmit(control.submit, 'Address accepted', 'Correct the highlighted fields');
