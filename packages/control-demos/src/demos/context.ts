import { form } from '@packages/control';
import { field, group, oneOf, required, string, when } from '@packages/validator';
import { setStatus, showState } from '../shared.js';

const schema = group({
  visibility: field(when(
    (_value, _data, context) => context.userRole === 'admin',
    oneOf(['public', 'private']),
    oneOf(['public']),
  )),
  approval: field(when(
    (_value, _data, context) => context.userRole === 'admin',
    required('Admins must provide an approval code'),
  ), string(), string.min(5, 'Approval code must be at least 5 characters long')),
});

const role = document.querySelector<HTMLSelectElement>('#role')!;
const control = form({
  schema,
  initialValues: { visibility: 'public', approval: '' },
  context: { userRole: role.value },
  validateOnChange: true,
});

control.register(document.querySelector<HTMLSelectElement>('[name="visibility"]')!);
control.register(document.querySelector<HTMLInputElement>('[name="approval"]')!);
role.addEventListener('change', () => void control.setContext({ userRole: role.value }));

const status = document.querySelector<HTMLElement>('#status')!;
const output = document.querySelector<HTMLElement>('#snapshot')!;
control.subscribe((snapshot) => {
  showState(output, snapshot);
  for (const element of document.querySelectorAll<HTMLElement>('[data-error]')) {
    element.textContent = control.getError(element.dataset.error!)?.message ?? '';
  }
  setStatus(status, `Validation role: ${String(snapshot.context.userRole)}`, 'neutral');
});

document.querySelector<HTMLFormElement>('#context-form')!.addEventListener('submit', async (event) => {
  event.preventDefault();
  const result = await control.submit();
  setStatus(status, result.valid ? 'Access configuration accepted' : 'Access configuration rejected', result.valid ? 'success' : 'error');
});
