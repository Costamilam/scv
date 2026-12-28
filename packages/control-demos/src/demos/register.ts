import { form } from '@packages/control';
import { boolean, field, group, meta, oneOf, required, string } from '@packages/validator';
import { bindSubmit, renderErrors, setStatus, showState } from '../shared';

const schema = group({
  nickname: field(meta({ label: 'Nickname' }), required(), string(), string.min(2)),
  frequency: field(oneOf(['weekly', 'monthly'])),
  consent: field(boolean()),
});

const control = form({
  schema,
  initialValues: { nickname: '', frequency: 'weekly', consent: false },
  validateOnChange: true,
  validateOnBlur: true,
});

control.register(document.querySelector<HTMLInputElement>('[name="nickname"]')!);
control.register(document.querySelector<HTMLSelectElement>('[name="frequency"]')!);
control.register(document.querySelector<HTMLInputElement>('#consent')!, { path: 'consent' });

const output = document.querySelector<HTMLElement>('#snapshot')!;
const status = document.querySelector<HTMLElement>('#status')!;

control.subscribe(snapshot => {
  showState(output, snapshot);
  setStatus(status, snapshot.isValid ? 'Preferences are valid' : snapshot.validationStatus);
});
control.subscribe('visibleErrors', snapshot => renderErrors(snapshot.visibleErrors));

bindSubmit(control.submit, 'Preferences saved', 'Please correct the nickname');
document.querySelector<HTMLButtonElement>('#reset')!.addEventListener(
  'click',
  () => {
    HTMLFormElement.prototype.reset.call(document.querySelector('form'));
    void control.reset();
  },
);
