import { form } from '@packages/control';
import { field, group, meta, required, string } from '@packages/validator';
import { bindSubmit, renderErrors, setStatus, showState } from '../shared';

const schema = group({
  name: field(
    meta({ label: 'Full name' }),
    required(),
    string(),
    string.min(2),
    string.trim(),
    string.uppercase(),
  ),
  email: field(meta({ label: 'Email' }), required(), string.email()),
});

const control = form({
  schema,
  initialValues: { name: '', email: '' },
  validateOnChange: true,
});

for (const input of document.querySelectorAll<HTMLInputElement>('[name]'))
  control.register(input);

const output = document.querySelector<HTMLElement>('#snapshot')!;
const status = document.querySelector<HTMLElement>('#status')!;

control.subscribe(snapshot => {
  showState(output, snapshot);
  renderErrors(snapshot.visibleErrors);
  setStatus(status, snapshot.isValid ? 'All fields are valid' : snapshot.validationStatus);
});

bindSubmit(control.submit, values => `Saved ${JSON.stringify(values)}`, 'Review the highlighted fields');

document.querySelector<HTMLButtonElement>('#reset')!.addEventListener(
  'click',
  () => {
    HTMLFormElement.prototype.reset.call(document.querySelector('form'));
    void control.reset();
    setStatus(status, 'Profile reset');
  },
);
