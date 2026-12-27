import { form } from '@packages/control';
import { boolean, field, group, meta, oneOf, required, string } from '@packages/validator';
import { setStatus, showState } from '../shared.js';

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
control.subscribe('values', (snapshot) => showState(output, snapshot));
control.subscribe('errors', (snapshot) => {
  for (const element of document.querySelectorAll<HTMLElement>('[data-error]')) {
    element.textContent = control.getError(element.dataset.error!)?.message ?? '';
  }
  setStatus(status, snapshot.isValid ? 'Preferences are valid' : 'Check the nickname', snapshot.isValid ? 'success' : 'error');
});

document.querySelector<HTMLFormElement>('#preferences-form')!.addEventListener('submit', async (event) => {
  event.preventDefault();
  const result = await control.submit();
  setStatus(status, result.valid ? 'Preferences saved' : 'Please correct the nickname', result.valid ? 'success' : 'error');
});
document.querySelector<HTMLButtonElement>('#reset')!.addEventListener('click', () => void control.reset());
