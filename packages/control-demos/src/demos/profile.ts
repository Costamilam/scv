import { form } from '@packages/control';
import { field, group, meta, required, string } from '@packages/validator';
import { setStatus, showState } from '../shared.js';

const schema = group({
  name: field(meta({ label: 'Full name' }), required(), string(), string.min(2), string.trim(), string.uppercase()),
  email: field(meta({ label: 'Email' }), required(), string.email()),
});

const control = form({
  schema,
  initialValues: { name: '', email: '' },
  validateOnChange: true,
  validateOnBlur: true,
  onSubmit: async (values) => {
    setStatus(document.querySelector<HTMLElement>('#status')!, `Saved ${values.name}`, 'success');
  },
});

for (const input of document.querySelectorAll<HTMLInputElement>('[name]')) {
  control.register(input);
}

const output = document.querySelector<HTMLElement>('#snapshot')!;
const status = document.querySelector<HTMLElement>('#status')!;
control.subscribe({
  values: (snapshot) => showState(output, snapshot),
  errors: (snapshot) => {
    for (const element of document.querySelectorAll<HTMLElement>('[data-error]')) {
      const path = element.dataset.error!;
      element.textContent = control.getError(path)?.message ?? '';
    }
    if (!snapshot.errors.length) setStatus(status, 'All fields are valid', 'success');
    else setStatus(status, `${snapshot.errors.length} validation issue(s)`, 'error');
  },
});

 document.querySelector<HTMLFormElement>('#profile-form')!.addEventListener('submit', async (event) => {
  event.preventDefault();
  const result = await control.submit();
  if (!result.valid) setStatus(status, 'Review the highlighted fields', 'error');
});

document.querySelector<HTMLButtonElement>('#reset')!.addEventListener('click', () => {
  void control.reset();
  setStatus(status, 'Profile reset');
});
